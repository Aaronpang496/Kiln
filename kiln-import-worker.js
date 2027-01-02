// Kiln import worker (Dedicated Worker).
//
// Writes model chunks streamed from the Train page into this browser's private
// storage (OPFS) off the UI thread, and computes the final SHA-256 of the
// assembled file. The Chat page talks to this worker through kiln-chat.js
// (openImportSink); if Workers are not available it does the same writes on the
// main thread instead.
//
// Messages in : { id, op, ... }   (buffers arrive transferred, never copied)
//   open  { dir, file, keep, total, flushedAt }  get the file, keep existing
//                               bytes when resuming from `flushedAt` (bytes
//                               before it are already on disk), pre-grow to
//                               `total` once when known
//   write { position, buffer }  write one chunk at its byte offset, fold the
//                               bytes into the running SHA-256, and flush
//                               to disk every ~32 MB (close/abort/flush too);
//                               replies { written, safe } where `safe` is the
//                               byte offset up to which everything is on disk
//   flush {}                    force a flush now; replies { safe }
//   close {}                    finish the file (flush + close)
//   abort {}                    stop without deleting what is already written
//   hash  {}                    SHA-256 + size of the whole file (instant when
//                               every byte was hashed as it was written)
//   remove { dir, file }        delete a file (quarantine / cleanup)
// Messages out: { id, ok: true, ... } or { id, ok: false, error }
"use strict";

// Sync access handles are flushed in ~32 MB steps rather than after every chunk.
const FLUSH_BYTES = 32 * 1024 * 1024;
// `S.safe` (a.k.a. flushedAt) is the honest resume point: bytes before it were
// flushed to disk. `S.end` is the end of the contiguous bytes written so far.
let S = null; // the open file: { dir, handle, mode, sync, writable, flushedAt, end }
let LAST = null; // the just-closed file: { handle }, kept so hash can run after close
// Running SHA-256 of bytes written strictly in order from offset 0, so the
// finished file never has to be read back at 99% (a 379 MB read on iPad costs
// seconds in the worst moment). Any out-of-order or repeated write drops it
// and hashFile() falls back to streaming the file in 1 MB slices.
let HS = null; // { st: sha256 state, at: next expected offset }
let TOTAL = 0; // the size the open file was pre-grown to (0 when unknown)

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function sha256Init() {
  return {
    h: new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]),
    buf: new Uint8Array(64), buflen: 0, total: 0,
  };
}
function sha256Compress(h, p, o) {
  const w = new Uint32Array(64);
  for (let i = 0; i < 16; i++) w[i] = ((p[o + i * 4] << 24) | (p[o + i * 4 + 1] << 16) | (p[o + i * 4 + 2] << 8) | p[o + i * 4 + 3]) >>> 0;
  for (let i = 16; i < 64; i++) {
    const x = w[i - 15], y = w[i - 2];
    const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
    const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
    w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
  }
  let a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7];
  for (let i = 0; i < 64; i++) {
    const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
    const t1 = (hh + S1 + ((e & f) ^ (~e & g)) + SHA256_K[i] + w[i]) >>> 0;
    const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
    const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
    hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
  }
  h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0; h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0;
  h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0; h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + hh) >>> 0;
}
function sha256Update(st, bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let off = 0;
  st.total += b.length;
  if (st.buflen) {
    const take = Math.min(64 - st.buflen, b.length);
    st.buf.set(b.subarray(0, take), st.buflen);
    st.buflen += take; off += take;
    if (st.buflen === 64) { sha256Compress(st.h, st.buf, 0); st.buflen = 0; }
  }
  while (off + 64 <= b.length) { sha256Compress(st.h, b, off); off += 64; }
  if (off < b.length) { st.buf.set(b.subarray(off), 0); st.buflen = b.length - off; }
  return st;
}
function sha256Hex(st) {
  const s = { h: new Uint32Array(st.h), buf: new Uint8Array(st.buf), buflen: st.buflen, total: st.total };
  const bitLen = s.total * 8;
  sha256Update(s, new Uint8Array([0x80]));
  const zeros = new Uint8Array(64);
  if (s.buflen > 56) sha256Update(s, zeros.subarray(0, 64 - s.buflen + 56));
  else if (s.buflen < 56) sha256Update(s, zeros.subarray(0, 56 - s.buflen));
  const hi = Math.floor(bitLen / 4294967296) >>> 0, lo = bitLen % 4294967296 >>> 0;
  sha256Update(s, new Uint8Array([(hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255,
    (lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255]));
  let out = "";
  for (let i = 0; i < 8; i++) out += s.h[i].toString(16).padStart(8, "0");
  return out;
}

async function closeFile() {
  const cur = S;
  S = null;
  if (!cur) return;
  // Remember the handle: Chat hashes the finished file right after close, and
  // the closed sync handle can no longer be read, so hashFile() falls back to
  // handle.getFile() streaming.
  LAST = { handle: cur.handle, buf: cur.buf || null };
  if (cur.mode === "sync") {
    try { cur.sync.flush(); } catch (e) { /* already flushed */ }
    try { cur.sync.close(); } catch (e) { /* already closed */ }
  } else if (cur.writable) {
    await cur.writable.close();
  }
}
async function abortFile() {
  const cur = S;
  S = null;
  if (!cur) return { safe: 0 };
  LAST = { handle: cur.handle, buf: cur.buf || null };
  try {
    if (cur.mode === "sync") {
      cur.sync.flush();
      cur.flushedAt = Math.max(cur.flushedAt, cur.end);
      cur.sync.close();
    }
    // Commit buffered writable-mode data instead of discarding it: the receipt
    // records what was written, so a later resume can verify it and continue.
    else if (cur.writable) await cur.writable.close();
  } catch (e) { /* already gone */ }
  return { safe: cur.flushedAt || 0 };
}

async function openFile(m) {
  if (S) await closeFile();
  LAST = null;
  HS = null;
  TOTAL = Number(m.total) > 0 ? Math.floor(Number(m.total)) : 0;
  // A resumed file starts with bytes [0, flushedAt) already on disk; new
  // writes continue from there, so those bytes stay part of the safe prefix.
  const resume = Math.max(0, Math.floor(Number(m.flushedAt) || 0));
  const root = await navigator.storage.getDirectory();
  const dir = await root.getDirectoryHandle(m.dir, { create: true });
  const handle = await dir.getFileHandle(m.file, { create: true });
  if (typeof handle.createSyncAccessHandle === "function") {
    // Workers-only fast path (Chrome, Safari 15.2+): synchronous positioned
    // writes to the real file, no writable stream in the way.
    const sync = await handle.createSyncAccessHandle();
    const total = Number(m.total) > 0 ? Math.floor(Number(m.total)) : 0;
    if (total > 0) {
      // Pre-grow once: fewer extent changes while the big file streams in. On
      // resume the committed prefix is kept; Chat still resumes from its
      // receipt, never from the file size.
      try {
        if (!m.keep) sync.truncate(0);
        if (sync.getSize() < total) sync.truncate(total);
      } catch (e) { /* truncate not supported: plain writes still work */ }
    } else if (!m.keep) {
      try { sync.truncate(0); } catch (e) { /* new file is empty already */ }
    }
    S = { dir, handle, mode: "sync", sync, flushedAt: resume, end: resume };
    return { mode: "sync", safe: resume };
  }
  const writable = await handle.createWritable(m.keep ? { keepExistingData: true } : { keepExistingData: false });
  // Writable streams only commit on close(), so new writes are not on disk
  // until then: `safe` stays at the resume baseline and a later resume
  // verifies the receipt's chunks instead.
  S = { dir, handle, mode: "writable", writable, flushedAt: resume, end: resume };
  return { mode: "writable", safe: resume };
}

async function writeChunk(m) {
  if (!S) throw new Error("no model file is open");
  const bytes = new Uint8Array(m.buffer);
  if (!(bytes.byteLength > 0)) return { written: 0, safe: S.flushedAt };
  // Fold the chunk into the running hash only when it lands exactly where the
  // previous one ended (the normal, in-order stream). Anything else disables
  // the shortcut for this file; the bytes are still written either way.
  if (HS && HS.at === m.position) {
    sha256Update(HS.st, bytes);
    HS.at += bytes.byteLength;
  } else if (!HS && m.position === 0) {
    HS = { st: sha256Init(), at: 0 };
    sha256Update(HS.st, bytes);
    HS.at = bytes.byteLength;
  } else {
    HS = null;
  }
  if (S.mode === "sync") {
    let done = 0;
    while (done < bytes.byteLength) {
      const n = S.sync.write(bytes.subarray(done), { at: m.position + done });
      if (!(n > 0)) throw new Error("the disk write stopped early");
      done += n;
    }
    // Track the contiguous end of what was written: only a prefix that has no
    // gaps in it can ever be called safe. (The normal stream is in order.)
    const end = m.position + done;
    if (m.position === S.end) S.end = end;
    else if (m.position < S.end) S.end = Math.max(S.end, end);
    // Cadenced flush: every ~32 MB instead of every chunk (fewer stalls), and
    // close()/abort()/flush flush whatever is left so nothing is lost on pause.
    if (S.end - S.flushedAt >= FLUSH_BYTES) {
      S.sync.flush();
      S.flushedAt = S.end;
    }
    return { written: done, safe: S.flushedAt };
  }
  await S.writable.write({ type: "write", position: m.position, data: m.buffer });
  return { written: bytes.byteLength, safe: S.flushedAt };
}

async function flushFile() {
  if (!S) return { safe: 0 };
  if (S.mode === "sync") {
    try {
      S.sync.flush();
      S.flushedAt = Math.max(S.flushedAt, S.end);
    } catch (e) { /* handle already closed: report the last known safe offset */ }
  }
  return { safe: S.flushedAt };
}

async function hashFile() {
  const cur = S;
  const closed = !cur ? LAST : null;
  const handle = cur ? cur.handle : (closed && closed.handle);
  if (!handle) throw new Error("no model file is open");
  // Fast path: every byte was hashed as it was written and nothing else is in
  // the file. Confirm the size when the browser can tell us cheaply.
  if (HS) {
    // When the file was pre-grown to the expected total and every byte up to
    // it was hashed as it landed, nothing else can be in the file: no probe.
    let size = TOTAL > 0 && HS.at === TOTAL ? TOTAL : -1;
    if (size < 0) {
      try {
        size = cur && cur.sync ? cur.sync.getSize() : ((await handle.getFile()).size || 0);
      } catch (e) { size = HS.at; }
    }
    if (HS.at === size) return { sha256: sha256Hex(HS.st), size };
  }
  const st = sha256Init();
  if (cur && cur.mode === "sync" && cur.sync) {
    // Still open with a sync access handle: read it directly, 1 MB at a time.
    const size = cur.sync.getSize();
    const scratch = new Uint8Array(1024 * 1024);
    for (let at = 0; at < size;) {
      const n = cur.sync.read(scratch, { at });
      if (!(n > 0)) break;
      sha256Update(st, scratch.subarray(0, n));
      at += n;
    }
    return { sha256: sha256Hex(st), size };
  }
  // Closed (or writable mode): stream the file in 1 MB slices, never all in RAM.
  const file = await handle.getFile();
  const size = file.size || 0;
  for (let at = 0; at < size; at += 1024 * 1024) {
    const part = await file.slice(at, Math.min(size, at + 1024 * 1024)).arrayBuffer();
    sha256Update(st, new Uint8Array(part));
  }
  return { sha256: sha256Hex(st), size };
}

async function removeFile(m) {
  if (S && S.mode !== "sync") { /* nothing */ }
  const root = await navigator.storage.getDirectory();
  const dir = await root.getDirectoryHandle(m.dir, { create: true });
  await dir.removeEntry(m.file);
  return {};
}

self.onmessage = async (event) => {
  const m = event.data || {};
  const id = m.id;
  try {
    let out = {};
    if (m.op === "open") out = await openFile(m);
    else if (m.op === "write") out = await writeChunk(m);
    else if (m.op === "flush") out = await flushFile();
    else if (m.op === "close") { await closeFile(); }
    else if (m.op === "abort") out = await abortFile();
    else if (m.op === "hash") out = await hashFile();
    else if (m.op === "remove") out = await removeFile(m);
    else throw new Error("unknown operation " + String(m.op));
    self.postMessage({ id, ok: true, ...out });
  } catch (err) {
    self.postMessage({ id, ok: false, error: String((err && err.message) || err).slice(0, 200) });
  }
};
