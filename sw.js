/* Kiln offline shell service worker.
   Caches the app shell (pages, styles, scripts, manifest, icons) so Kiln installs to
   the Home Screen and boots with no signal. Model weights are NOT cached here: wllama
   stores them in OPFS and downloads them directly, so range requests and /api/ calls
   always go straight to the network.

   Rules that keep updates and Safari/iOS happy:
   - Navigations are network-first with a short timeout, falling back to the cached
     page, then to the cached index.html. The network is always tried first, so a
     fresh publish shows up on the next reload when online.
   - Redirected responses are never cached (a redirected response served from cache
     breaks navigations); they are rebuilt with `new Response(...)` when reused.
   - navigator.onLine is only a hint; no forced reloads happen inside the worker.
   - Bump VERSION together with the ?v= tag in index.html / docs.html / kiln-chat.js. */
const VERSION = "20270101l";
const CACHE = "kiln-shell-" + VERSION;
const SHELL = [
  "./",
  "index.html",
  "cloud.html",
  "docs.html",
  "chat.css",
  "pages.css",
  "kiln-chat.js",
  "kiln-pages.js",
  "kiln-import-worker.js",
  "index.js",
  "manifest.json",
  "icon-192.png",
  "icon-512.png",
];
// wllama.wasm is large (~10 MB) and never changes within a version; it is cached on
// first successful download instead of during install, so install stays quick.
const WASM = "wllama.wasm";

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(SHELL.map(async (url) => {
      try {
        const res = await fetch(new Request(url, { cache: "reload" }));
        if (!res.ok || res.redirected) return;
        await cache.put(url, res);
      } catch { /* offline install: the runtime cache below still fills in later */ }
    }));
  })());
  // Do not call skipWaiting() here: a waiting worker lets the page ask the person
  // before switching, so an open chat never swaps scripts mid-session.
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith("kiln-shell-") && k !== CACHE).map((k) => caches.delete(k)));
    try { await self.clients.claim(); } catch { /* ignore */ }
  })());
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "SKIP_WAITING") {
    try { self.skipWaiting(); } catch { /* ignore */ }
  } else if (data.type === "PURGE_SHELL") {
    event.waitUntil((async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith("kiln-shell-")).map((k) => caches.delete(k)));
      try { if (event.source) event.source.postMessage({ type: "KILN_SHELL_PURGED" }); } catch { /* ignore */ }
    })());
  }
});

// A redirected response cannot be used to answer a navigation; rebuild it as a plain 200.
async function plain(res) {
  if (!res.redirected) return res;
  const body = await res.blob();
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
}

async function cacheable(res) {
  return !!(res && res.ok && res.status === 200 && !res.redirected);
}

async function networkFirstPage(request, fallbackUrl) {
  const cache = await caches.open(CACHE);
  const key = fallbackUrl || request;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    let res;
    try {
      res = await fetch(request, { signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
    if (res && res.ok) {
      if (await cacheable(res)) { try { await cache.put(key, res.clone()); } catch { /* quota */ } }
      return await plain(res);
    }
    if (res && res.status && res.type === "opaqueredirect") throw new Error("redirect");
    return res || (await cache.match(key)) || (await cache.match("index.html")) || Response.error();
  } catch {
    const hit = (await cache.match(request, { ignoreSearch: true })) || (await cache.match(key)) || (await cache.match("index.html"));
    if (hit) return await plain(hit);
    return new Response("Kiln is offline and this page is not cached yet.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request, { ignoreSearch: false });
  const network = fetch(request).then(async (res) => {
    if (await cacheable(res)) { try { await cache.put(request, res.clone()); } catch { /* quota */ } }
    return res;
  }).catch(() => null);
  if (hit) return await plain(hit);
  const res = await network;
  if (res) return res;
  return new Response("", { status: 504, statusText: "Offline" });
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request) || (request.url.includes(WASM) ? await cache.match(WASM) : null);
  if (hit) return await plain(hit);
  try {
    const res = await fetch(request);
    if (await cacheable(res)) {
      const key = request.url.includes(WASM) ? WASM : request;
      try { await cache.put(key, res.clone()); } catch { /* quota */ }
    }
    return res;
  } catch {
    return new Response("", { status: 504, statusText: "Offline" });
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  let url;
  try { url = new URL(request.url); } catch { return; }
  if (url.origin !== self.location.origin) return;
  // Never touch API calls, model downloads (which use Range requests), or imports.
  if (url.pathname.includes("/api/") || request.headers.has("range")) return;
  const scopePath = new URL(self.registration.scope).pathname;
  const rel = url.pathname.startsWith(scopePath) ? url.pathname.slice(scopePath.length) : url.pathname.replace(/^\//, "");
  if (/\.gguf$/i.test(rel)) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirstPage(request, rel || "index.html"));
    return;
  }
  // Versioned scripts/styles (kiln-chat.js?v=..., chat.css?v=...) and the wasm binary
  // are immutable for a given tag: cache-first keeps boots instant and offline.
  const versioned = url.searchParams.has("v");
  if (rel === WASM) { event.respondWith(cacheFirst(request)); return; }
  if (versioned) { event.respondWith(cacheFirst(request)); return; }
  if (SHELL.includes(rel)) { event.respondWith(staleWhileRevalidate(request)); return; }
  event.respondWith(staleWhileRevalidate(request));
});
