/*! Kiln chat script - single-file bundle for index.html.
 *  Sections: site.config.js, models.js, chat.js.
 *  The wllama engine is the vendored pair index.js + wllama.wasm next to this file. */
import { Wllama, LoggerWithoutDebug } from "./index.js?v=20270101l";

const APP_TAG = "20270101l"; // shown in the copied diagnostics, so a bug report says which build it came from

/* ============================================================
   site.config.js
   ============================================================ */
// One place to configure the public site.
//
// GitHub Pages needs no edit here: when this site runs at
// https://<you>.github.io/<repo>/, the address and repo are detected automatically.
// Set `repo` / `pagesUrl` below only for a custom domain or a different host.

const staticConfig = {
  name: "Kiln",
  repo: "", // optional, e.g. "ada-lovelace/kiln-ai"
  branch: "main",
  pagesUrl: "", // optional, e.g. "https://kiln.example.com"
};

function detectGitHubPages() {
  if (typeof location === "undefined" || !/\.github\.io$/i.test(location.hostname)) return null;
  const owner = location.hostname.split(".")[0];
  const first = location.pathname.split("/").filter(Boolean)[0] || "";
  const project = first && !first.includes(".") ? first : `${owner}.github.io`;
  const base = `${location.origin}${first && !first.includes(".") ? `/${first}` : ""}`;
  return { repo: `${owner}/${project}`, base };
}

const detected = detectGitHubPages();
const repo = staticConfig.repo || detected?.repo || "";
const repoReady = Boolean(repo && !/YOUR_GITHUB_USERNAME|your-username/i.test(repo));
const [owner, name] = repo.split("/");

const config = {
  ...staticConfig,
  repo,
  owner: owner || "",
  project: name || "",
};

const pagesBase = (
  staticConfig.pagesUrl || detected?.base || (repoReady ? `https://${owner}.github.io/${name}` : "")
).replace(/\/+$/, "");

/** Cloud training destinations. */
// Where the notebook sits inside the GitHub repository, in order of likelihood:
//  1. the files of this folder (public/) were uploaded to the repo root — the
//     normal GitHub Pages setup, and the layout the files ship in
//  2. the repo keeps the public/ folder and the bundled Pages workflow deploys it
// page.js asks GitHub which one exists before building the Colab link.
const notebookPaths = [
  "kiln_studio.ipynb",
  "public/kiln_studio.ipynb",
  "kiln_finetune.ipynb",
  "public/kiln_finetune.ipynb",
];

/** One-click Colab import URL for a notebook path inside the repository. */
function colabUrlFor(path) {
  return `https://colab.research.google.com/github/${repo}/blob/${config.branch}/${path}`;
}

const cloud = {
  // Colab can only open the notebook by itself when the repository is public
  // and its address is known; otherwise the button can only open Colab's home.
  colabUrl: repoReady ? colabUrlFor(notebookPaths[0]) : "https://colab.research.google.com/",
  kaggleUrl: "https://www.kaggle.com/code/new",
  notebookDownload: "kiln_studio.ipynb",
  githubUrl: repoReady ? `https://github.com/${repo}` : "",
  colabOneClick: repoReady,
  repo,
  branch: config.branch,
};


/* ============================================================
   models.js
   ============================================================ */
// The models Kiln knows about.
//
// Chat models are small GGUF files that run inside the browser tab. Sizes are
// the real file sizes on Hugging Face (checked at build time) so progress and
// storage numbers match what is downloaded.

// Only small, phone-safe models live here. Every file is under 650 MB (most
// are under 500 MB) and opens comfortably on a phone or a 4 GB laptop, so a
// non-coder can pick any of them without worrying about crashes. Bigger model
// files can still be opened by hand from the "Advanced" toggle in the model
// sheet (with a memory warning in docs), or saved into the app from the Train
// page. Sizes are the exact Content-Length reported by Hugging Face.
//
// Each model is shown by a plain use-case label ("plain") and its file size
// first; the real model name is kept as a small secondary line. `tag` is the
// short badge next to the plain label.
const MODELS = [
  {
    id: "qwen2.5-0.5b",
    name: "Qwen2.5 0.5B",
    family: "Qwen2.5-0.5B-Instruct",
    params: "0.5B",
    plain: "Everyday chat",
    bytes: 491400032,
    repo: "Qwen/Qwen2.5-0.5B-Instruct-GGUF",
    file: "qwen2.5-0.5b-instruct-q4_k_m.gguf",
    tag: "Best all-round",
    needs: "about 1.5 GB free memory",
    ramNote: "~1.5 GB RAM \u00b7 Phone & browser safe",
    blurb: "Fast and capable for its size. The best first model for drafts, summaries and everyday questions.",
  },
  {
    id: "qwen3-0.6b",
    name: "Qwen3 0.6B",
    family: "Qwen3-0.6B",
    params: "0.6B",
    plain: "Smartest answers",
    bytes: 396705472,
    repo: "unsloth/Qwen3-0.6B-GGUF",
    file: "Qwen3-0.6B-Q4_K_M.gguf",
    tag: "Smartest",
    needs: "about 1.5 GB free memory",
    ramNote: "~1.5 GB RAM \u00b7 Phone & browser safe",
    blurb: "The newest model here and the strongest of the small ones. Fast, direct answers and still comfortable on a phone.",
    // Qwen3 models "think" before answering unless the chat template is told
    // not to. Thinking would spend the whole reply budget on hidden notes, so
    // ask for the direct answer instead (supported by Qwen3's template).
    chatArgs: { enable_thinking: false },
  },
  {
    id: "smollm2-360m",
    name: "SmolLM2 360M",
    family: "SmolLM2-360M-Instruct",
    params: "360M",
    plain: "Fast & light",
    bytes: 270590880,
    repo: "bartowski/SmolLM2-360M-Instruct-GGUF",
    file: "SmolLM2-360M-Instruct-Q4_K_M.gguf",
    tag: "Older devices",
    needs: "about 1 GB free memory",
    ramNote: "~1 GB RAM \u00b7 Phone & browser safe",
    blurb: "A small download that writes mostly sensible sentences. A good pick for older laptops and phones.",
  },
  {
    id: "gemma-3-270m",
    name: "Gemma 3 270M",
    family: "Gemma 3 270M Instruct (Google)",
    params: "270M",
    plain: "Quick short replies",
    bytes: 253115168,
    repo: "bartowski/google_gemma-3-270m-it-GGUF",
    file: "google_gemma-3-270m-it-Q4_K_M.gguf",
    tag: "Tiny",
    needs: "about 1 GB free memory",
    ramNote: "~1 GB RAM \u00b7 Phone & browser safe",
    blurb: "Google's smallest chat model. Very light on memory and storage; best for short, simple answers.",
  },
  {
    id: "smollm2-135m",
    name: "SmolLM2 135M",
    family: "SmolLM2-135M-Instruct",
    params: "135M",
    plain: "Just trying it out",
    bytes: 105454432,
    repo: "bartowski/SmolLM2-135M-Instruct-GGUF",
    file: "SmolLM2-135M-Instruct-Q4_K_M.gguf",
    tag: "Smallest",
    needs: "about 0.5 GB free memory",
    ramNote: "~0.5 GB RAM \u00b7 Phone & browser safe",
    blurb: "The tiniest download — fine for testing that chat works, but too small for real conversations: it often drifts off-topic. Pick Everyday chat or Smartest answers for real chats.",
  },
  {
    id: "qwen3.5-0.8b",
    name: "Qwen3.5 0.8B",
    family: "Qwen3.5-0.8B",
    params: "0.8B",
    plain: "Newest all-round",
    bytes: 532517120,
    repo: "unsloth/Qwen3.5-0.8B-GGUF",
    file: "Qwen3.5-0.8B-Q4_K_M.gguf",
    tag: "Newest",
    needs: "about 2 GB free memory",
    ramNote: "~2 GB RAM · Phone & browser safe",
    blurb: "The newest and largest of the phone-safe picks. A good step up when answers from the 0.5B models feel too simple; it needs a little more memory and a bit longer to open.",
  },
  {
    id: "lfm2.5-350m",
    name: "LFM2.5 350M",
    family: "LFM2.5-350M (Liquid AI)",
    params: "350M",
    plain: "Quick, tidy replies",
    bytes: 229312224,
    repo: "LiquidAI/LFM2.5-350M-GGUF",
    file: "LFM2.5-350M-Q4_K_M.gguf",
    tag: "New & light",
    needs: "about 1 GB free memory",
    ramNote: "~1 GB RAM · Phone & browser safe",
    blurb: "Liquid AI's newest small model, built for quick on-device chat. A very light download with a small memory footprint.",
  },
  {
    id: "lfm2.5-230m",
    name: "LFM2.5 230M",
    family: "LFM2.5-230M (Liquid AI)",
    params: "230M",
    plain: "Tiniest new model",
    bytes: 153406304,
    repo: "LiquidAI/LFM2.5-230M-GGUF",
    file: "LFM2.5-230M-Q4_K_M.gguf",
    tag: "New & tiny",
    needs: "about 0.8 GB free memory",
    ramNote: "~0.8 GB RAM · Phone & browser safe",
    blurb: "The smallest of the newer models. Good for very quick, short replies; like any model this small it will miss details a bigger one would catch.",
  },
  {
    id: "qwen2.5-coder-0.5b",
    name: "Qwen2.5 Coder 0.5B",
    family: "Qwen2.5-Coder-0.5B-Instruct",
    params: "0.5B",
    plain: "Coding helper",
    bytes: 491400064,
    repo: "Qwen/Qwen2.5-Coder-0.5B-Instruct-GGUF",
    file: "qwen2.5-coder-0.5b-instruct-q4_k_m.gguf",
    tag: "For code",
    needs: "about 1.5 GB free memory",
    ramNote: "~1.5 GB RAM · Phone & browser safe",
    blurb: "Made for code questions and short scripts — the same model the Coding helper training example starts from. For everyday chat, Everyday chat is the better pick.",
  },
  {
    id: "qwen3-0.6b-q8",
    name: "Qwen3 0.6B 8-bit",
    family: "Qwen3-0.6B (Q8_0)",
    params: "0.6B",
    plain: "Sharpest 0.6B",
    bytes: 639447744,
    repo: "unsloth/Qwen3-0.6B-GGUF",
    file: "Qwen3-0.6B-Q8_0.gguf",
    tag: "8-bit",
    needs: "about 2 GB free memory",
    ramNote: "~2 GB RAM · Phone & browser safe",
    blurb: "The same Qwen3 0.6B kept at higher precision: a bigger download and a little more memory, in exchange for answers closer to the full-quality model.",
    chatArgs: { enable_thinking: false },
  },
  {
    id: "smollm2-360m-q8",
    name: "SmolLM2 360M 8-bit",
    family: "SmolLM2-360M-Instruct (Q8_0)",
    params: "360M",
    plain: "Clearer 360M",
    bytes: 386405280,
    repo: "bartowski/SmolLM2-360M-Instruct-GGUF",
    file: "SmolLM2-360M-Instruct-Q8_0.gguf",
    tag: "8-bit",
    needs: "about 1.2 GB free memory",
    ramNote: "~1.2 GB RAM · Phone & browser safe",
    blurb: "The light 360M model at higher precision — a bit more download and memory for slightly cleaner wording.",
  },
  {
    id: "gemma-3-270m-q8",
    name: "Gemma 3 270M 8-bit",
    family: "Gemma 3 270M Instruct (Q8_0, Google)",
    params: "270M",
    plain: "Clearer short replies",
    bytes: 291545888,
    repo: "bartowski/google_gemma-3-270m-it-GGUF",
    file: "google_gemma-3-270m-it-Q8_0.gguf",
    tag: "8-bit",
    needs: "about 1 GB free memory",
    ramNote: "~1 GB RAM · Phone & browser safe",
    blurb: "Google's tiny model at higher precision. Still quick to load; good for short answers with slightly cleaner wording than the 4-bit copy.",
  },
  {
    id: "dolphin3-0.5b",
    name: "Dolphin 3.0 0.5B",
    family: "Dolphin3.0-Qwen2.5-0.5B",
    params: "0.5B",
    plain: "Playful chat",
    bytes: 397811008,
    repo: "bartowski/Dolphin3.0-Qwen2.5-0.5B-GGUF",
    file: "Dolphin3.0-Qwen2.5-0.5B-Q4_K_M.gguf",
    tag: "Playful",
    needs: "about 1.5 GB free memory",
    ramNote: "~1.5 GB RAM \u00b7 Phone & browser safe",
    blurb: "A friendly, playful 0.5B chat model built on Qwen2.5. Less filtered than the default picks, so good for creative writing; keep it to light use on shared devices.",
  },
  {
    id: "minicpm4-0.5b",
    name: "MiniCPM4 0.5B",
    family: "MiniCPM4-0.5B",
    params: "0.5B",
    plain: "Bilingual chat (\u4e2d/EN)",
    bytes: 265307040,
    repo: "openbmb/MiniCPM4-0.5B-QAT-Int4-GGUF",
    file: "MiniCPM4-0.5B-QAT-Int4_gptq_aware_q4_0.gguf",
    tag: "Chinese + English",
    needs: "about 1.2 GB free memory",
    ramNote: "~1.2 GB RAM \u00b7 Phone & browser safe",
    blurb: "OpenBMB's tiny bilingual model: good Chinese and English in a 265 MB download. The official 4-bit build is quality-checked for its size.",
  },
];

// How the chat list is grouped in the model sheet. Each group is shown as a
// horizontal row of cards you can swipe or drag sideways (see wireCarousel).
const MODEL_GROUPS = [
  { id: "picks", label: "Best picks", hint: "All under 550 MB · swipe sideways for more", ids: ["qwen3.5-0.8b", "qwen2.5-0.5b", "qwen3-0.6b", "smollm2-360m", "lfm2.5-350m", "qwen2.5-coder-0.5b", "dolphin3-0.5b", "minicpm4-0.5b"] },
  { id: "sharp", label: "8-bit copies", hint: "Higher precision · bigger download, closer to the original", ids: ["qwen3-0.6b-q8", "smollm2-360m-q8", "gemma-3-270m-q8"] },
  { id: "tiny", label: "Tiny & fastest", hint: "Smallest downloads and lightest on memory", ids: ["gemma-3-270m", "lfm2.5-230m", "smollm2-135m"] },
];

function modelUrl(model) {
  return `https://huggingface.co/${model.repo}/resolve/main/${model.file}`;
}

function modelById(id) {
  return MODELS.find((m) => m.id === id) || null;
}

function formatSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  // Decimal units, matching the sizes on Hugging Face and in the docs table
  // (491 MB, not 469 MiB, for the 491,400,032-byte Qwen2.5 0.5B file).
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(2)} GB`;
  if (bytes < 1e6) return `${Math.max(1, Math.round(bytes / 1e3))} KB`;
  return `${Math.round(bytes / 1e6)} MB`;
}

// Suggestion chips on the empty chat screen. `icon` picks a small glyph and
// `tone` a colour in chat.css.
const SUGGESTIONS = [
  { text: "Explain how a small language model works, in plain words.", icon: "bulb", tone: "amber" },
  { text: "Write a short, friendly email asking to move a meeting to Thursday.", icon: "pen", tone: "violet" },
  { text: "Plan three easy dinners with simple ingredients.", icon: "bowl", tone: "mint" },
  { text: "Draft a polite reply that declines a sales pitch.", icon: "chat", tone: "rose" },
];


/* ============================================================
   chat.js
   ============================================================ */
// Kiln chat — runs small GGUF models entirely in this browser tab.
// Engine: wllama (llama.cpp compiled to WebAssembly), bundled beside this file as index.js + wllama.wasm.

const $ = (sel, root = document) => root.querySelector(sel);
const make = (tag, cls) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  return node;
};

const LS_CHATS = "kiln.chats.v1";
const LS_MYMODELS = "kiln.mymodels.v1"; // models saved inside Kiln ("Your models")
const MY_MODELS_DIR = "kiln-models"; // folder in this browser's private storage (OPFS)
const LS_MODEL = "kiln.model.v1";
const LS_CURRENT = "kiln.current.v1"; // which chat was open, so a reload lands back in it
const LS_LOADING = "kiln.loading.v1"; // set while a model opens; survives a tab crash
const LS_GEN = "kiln.gen.v1"; // set while a reply is being written; survives a tab crash
const LS_NOTES = "kiln.notes.v1"; // reference notes the model may quote (stay in this browser)
const LS_DEEP = "kiln.deepcheck.v1"; // "1" when Deep Check is switched on
const NOTES_MAX_FILES = 6;
const NOTES_MAX_EACH = 24000; // characters per note
const NOTES_MAX_CHARS = 60000; // characters across all notes (localStorage is small)
const WASM_URL = new URL("./wllama.wasm", location.href).href;
const SYSTEM_PROMPT =
  "You are a helpful, friendly assistant. Give clear, accurate answers and keep them concise unless the user asks for more detail.";
// The tiniest instruct models (SmolLM2 135M/360M) were trained mostly without
// long system prompts and start free-associating when one is added, so they get
// a one-line prompt and a tighter sampler. See samplingFor().
const TINY_SYSTEM_PROMPT = "You are a helpful AI assistant.";
const MAX_CHATS = 40;
// Memory budget.
//
// wllama 4 defaults to n_gpu_layers: 99999, i.e. it offloads every layer to
// the GPU through WebGPU as soon as the download finishes. On plenty of
// machines — and inside embedded browsers or webviews — that GPU allocation is
// what closes the tab right after a model has downloaded. Kiln therefore
// always asks for the CPU (WebAssembly) backend with n_gpu_layers: 0, and
// scales the context window, batch and reply length to the file size.
function limitFor(bytes) {
  // The batch size matters most: llama.cpp reserves one logits row per token
  // in a batch, and for models with a ~150k vocabulary that buffer alone is
  // tens of megabytes. Keeping batches small leaves room for the reply.
  let lim;
  if (bytes > 1.4e9) lim = { ctx: 1024, batch: 32, maxTokens: 256, history: 2200 };
  else if (bytes > 600e6) lim = { ctx: 1536, batch: 48, maxTokens: 320, history: 3000 };
  else lim = { ctx: 2048, batch: 64, maxTokens: 384, history: 4200 };
  // Phones, iPads and low-memory browsers get a much shorter context: Safari
  // closes a tab once total page memory climbs past roughly 1.5-2 GB, and the
  // KV cache plus batch scratch buffers grow with n_ctx and n_batch. 512 tokens
  // with a 32-token batch keeps those buffers small next to a 500-900 MB model.
  const mem = Number(navigator.deviceMemory) || 0;
  if ((isTouchDevice() || isSmallScreen() || (mem > 0 && mem <= 4)) && lim.ctx > 512) {
    lim = { ...lim, ctx: 512, batch: Math.min(lim.batch, 32), maxTokens: Math.min(lim.maxTokens, 320), history: Math.min(lim.history, 1800) };
  }
  return lim;
}

// Loading options shared by every model. n_gpu_layers: 0 keeps wllama on the CPU
// backend (the WebGPU default is what crashed tabs). cache_type_k/v q8_0 makes the
// KV cache about half the size of f16, saving hundreds of MB during long chats.
function plainLoadOptions(lim) {
  // embeddings: false skips building the unused embedding output (a little
  // less memory and work at load time); engines that don't know the key ignore it.
  return { n_gpu_layers: 0, n_ctx: lim.ctx, n_batch: lim.batch, n_ubatch: lim.batch, n_threads: threadCount(), embeddings: false, use_mlock: false };
}
function isKvOptionError(err) {
  return /cache_type|kv cache|type_k|type_v|flash.?attn|flash attention|quantized.*(cache|v)/i.test(String(err?.message || err || ""));
}
// Tries the smallest-memory settings first (q8_0 keys and values with flash
// attention), then q8_0 keys only, then the plain defaults, so an engine or model
// that rejects them still opens normally.
async function openWithMemoryOptions(run, lim) {
  const tries = [
    { ...plainLoadOptions(lim), cache_type_k: "q8_0", cache_type_v: "q8_0", flash_attn: true },
    { ...plainLoadOptions(lim), cache_type_k: "q8_0", cache_type_v: "f16" },
    plainLoadOptions(lim),
  ];
  for (let i = 0; i < tries.length; i += 1) {
    try { return await run(tries[i]); }
    catch (err) {
      if (i === tries.length - 1 || !isKvOptionError(err)) throw err;
    }
  }
}

const FLAME =
  '<svg viewBox="0 0 28 32" aria-hidden="true"><path d="M14 1.5c1.2 6.4 8.8 9.6 8.8 18.2A8.8 8.8 0 0 1 14 28.5a8.8 8.8 0 0 1-8.8-8.8c0-3.7 1.9-6.4 4.2-8.7.2 3 1.3 4.8 2.7 5.8-.5-5.6 1.2-10.2 1.9-15.3z" fill="currentColor"/><path d="M14 24.5a3.6 3.6 0 0 0 3.6-3.6c0-2.2-1.7-3.7-2.8-5.4-.8 1.5-4.4 3-4.4 5.6a3.6 3.6 0 0 0 3.6 3.4z" fill="#fff"/></svg>';
const ICON_COPY =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="11" height="11" rx="2.5"/><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8"/></svg>';
const ICON_TRASH =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l.8 11.2A1.8 1.8 0 0 0 9.6 20h4.8a1.8 1.8 0 0 0 1.8-1.8L17 7"/></svg>';

const state = {
  chats: loadChats(),
  currentId: null,
  engine: null, // { wllama, modelId, local }
  installed: new Map(), // catalog id -> { size, model }
  myModels: loadMyModels(), // "Your models": files kept inside Kiln on this device
  notes: [], // reference notes attached with the paperclip (filled in boot)
  deepCheck: false, // review + rewrite every reply with a second pass
  modelSupport: true,
  busy: null, // null | "loading" | "generating"
  load: null, // { name, fromCache, controller, id, local, mode }
  gen: null, // AbortController
  progress: new Map(), // catalog id -> { loaded, total }
  streamEl: null,
  diag: [], // last 200 events (ring buffer) for "Copy diagnostics"; never sent anywhere by itself
  storageNote: "", // one-line summary of browser storage, filled in by refreshStorageNote()
  trainedSys: "", // the system prompt a Train run was fine-tuned with, when applied to the loaded model
};

/* ---------- Elements ---------- */
const app = $("#app");
const side = $("#side");
const scrim = $("#scrim");
const stage = $("#stage");
const emptyEl = $("#empty");
const emptySub = $("#empty-sub");
const emptyCta = $("#empty-cta");
const promptsEl = $("#prompts");
const threadEl = $("#thread");
const loaderEl = $("#loader");
const loaderTitle = $("#loader-title");
const loaderText = $("#loader-text");
const loaderBar = $("#loader-bar");
const loaderFill = $("#loader-fill");
const loaderPct = $("#loader-pct");
const loaderDetail = $("#loader-detail");
const loaderCancel = $("#loader-cancel");
const chip = $("#model-chip");
const chipName = $("#chip-name");
const netPill = $("#net-pill");
const chatList = $("#chat-list");
const chatListEmpty = $("#chat-list-empty");
const clearChatsBtn = $("#clear-chats");
const exportChatsBtn = $("#export-chats");
const importChatsBtn = $("#import-chats");
const importFileInput = $("#import-file");
const modelsCount = $("#models-count");
const composer = $("#composer");
const input = $("#input");
const sendBtn = $("#send");
const hint = $("#hint");
const notesBar = $("#notes-bar");
const notesBtn = $("#notes-btn");
const notesInput = $("#notes-file");
const deepCheckBtn = $("#deep-check");
const noticeEl = $("#notice");
const noticeText = $("#notice-text");
const noticeAction = $("#notice-action");
const sheet = $("#sheet");
const sheetScrim = $("#sheet-scrim");
const sheetTitle = $("#sheet-title");
const sheetLede = $("#sheet-lede");
const sheetFoot = $("#sheet-foot");
const modelGroups = $("#model-groups");
const sheetAdv = $("#sheet-adv");
const sheetNote = $("#sheet-note");
const storageInfo = $("#storage-info");
const removeAllBtn = $("#remove-all");
const localFileInput = $("#local-file");
const dockMeta = $("#dock-meta");
const toastEl = $("#toast");

/* ---------- Small helpers ---------- */
// Speed numbers attached to a reply: { ttft, ms, tps } (milliseconds to the first
// word, milliseconds spent writing, estimated tokens per second). Kept tiny and
// numeric so old saved chats load without them.
function cleanStats(s) {
  if (!s || typeof s !== "object") return undefined;
  const tps = Math.round((Number(s.tps) || 0) * 10) / 10;
  const ms = Math.round(Number(s.ms) || 0);
  if (!(tps > 0) || !(ms > 0)) return undefined;
  return { ttft: Math.max(0, Math.round(Number(s.ttft) || 0)), ms, tps };
}
function statsTime(ms) {
  const n = Math.max(0, Number(ms) || 0);
  return n < 1000 ? `${Math.round(n)} ms` : `${(n / 1000).toFixed(1)} s`;
}

// Turn anything chat-shaped (saved storage, or an exported file) into safe chat
// objects. Unknown fields are dropped, roles other than user/assistant are
// ignored, and message text is kept as plain strings (it is only ever rendered
// with textContent).
function cleanChats(data) {
  if (!Array.isArray(data)) return [];
  return data
    .filter((c) => c && typeof c.id === "string" && Array.isArray(c.messages))
    .map((c) => ({
      id: c.id,
      title: typeof c.title === "string" ? c.title.slice(0, 120) : "New chat",
      updatedAt: Number(c.updatedAt) || Date.now(),
      messages: c.messages
        .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
        .slice(-80)
        .map((m) => ({
          role: m.role, content: m.content, error: !!m.error, stopped: !!m.stopped,
          checked: m.checked || false,
          stats: cleanStats(m.stats),
          notes: Array.isArray(m.notes) ? m.notes.filter((x) => typeof x === "string").slice(0, 4) : undefined,
        })),
    }));
}

function loadChats() {
  try {
    return cleanChats(JSON.parse(localStorage.getItem(LS_CHATS) || "[]"));
  } catch {
    return [];
  }
}

// Export / import chats as one JSON file (schema-versioned so a later version
// can migrate old files). The file never leaves the device unless the person
// saves or shares it themselves.
const CHATS_EXPORT_FORMAT = "kiln.chats.export.v1";
function exportChats() {
  const payload = {
    format: CHATS_EXPORT_FORMAT,
    app: "kiln",
    tag: APP_TAG,
    exported_at: new Date().toISOString(),
    chats: state.chats.map((c) => ({
      id: c.id, title: c.title, updatedAt: c.updatedAt,
      messages: c.messages.slice(-80).map((m) => ({
        role: m.role, content: m.content, error: !!m.error, stopped: !!m.stopped,
        checked: m.checked || false, stats: cleanStats(m.stats),
        notes: Array.isArray(m.notes) && m.notes.length ? m.notes : undefined,
      })),
    })),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = make("a");
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `kiln-chats-${stamp}.json`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  diagLog("chats.export", { count: payload.chats.length });
  toast(`Exported ${payload.chats.length} chat${payload.chats.length === 1 ? "" : "s"} to a JSON file.`);
}

async function importChatsFile(file) {
  try {
    if (!file) return;
    if (file.size > 4e6) { setNotice("That file is too big to be a Kiln chat export (over 4 MB).", "warn"); return; }
    const parsed = JSON.parse(await file.text());
    const list = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.chats) ? parsed.chats : null);
    if (!list) { setNotice("That file doesn't look like a Kiln chat export. Choose the JSON file made by Export.", "warn"); return; }
    const incoming = cleanChats(list).filter((c) => c.messages.length);
    if (!incoming.length) { setNotice("No readable chats were found in that file.", "warn"); return; }
    const existing = new Set(state.chats.map((c) => c.id));
    let added = 0;
    for (const chat of incoming) {
      if (existing.has(chat.id)) chat.id = `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
      existing.add(chat.id);
      state.chats.push(chat);
      added += 1;
    }
    // Keep the newest MAX_CHATS, the same rule saveChats() applies.
    if (state.chats.length > MAX_CHATS) {
      const keep = new Set(state.chats.slice().sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_CHATS));
      state.chats = state.chats.filter((c) => keep.has(c));
    }
    saveChats();
    renderAll();
    diagLog("chats.import", { added });
    toast(`Imported ${added} chat${added === 1 ? "" : "s"}.`);
  } catch (err) {
    console.warn("Kiln: couldn't import chats", err);
    setNotice("Couldn't read that file as JSON. Choose the chat export file made by Export.", "warn");
  }
}

// Write the chats to localStorage. This must never swap the live chat or
// message objects for copies: generate() keeps writing into the message it
// was handed, and renderThread() reads the ones in state.chats. Replacing
// them here is what used to make a finished reply vanish.
function saveChats() {
  try {
    if (state.chats.length > MAX_CHATS) {
      const keep = new Set(state.chats.slice().sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_CHATS));
      state.chats = state.chats.filter((c) => keep.has(c));
    }
    // Stored copies leave out the transient `pending` flag, so a chat that
    // was mid-reply when the tab closed doesn't show "Thinking" forever on
    // the next visit (boot() uses the kiln.gen.v1 marker to explain it).
    const payload = state.chats.map((c) => ({
      id: c.id,
      title: c.title,
      updatedAt: c.updatedAt,
      messages: c.messages.slice(-80).map((m) => ({
        role: m.role, content: m.content, error: !!m.error, stopped: !!m.stopped,
        checked: m.checked || false, stats: cleanStats(m.stats),
        notes: Array.isArray(m.notes) && m.notes.length ? m.notes : undefined,
      })),
    }));
    localStorage.setItem(LS_CHATS, JSON.stringify(payload));
  } catch {
    /* storage full or unavailable: the chat still works for this visit */
  }
}

function rememberModel(id) {
  try { if (id) localStorage.setItem(LS_MODEL, id); else localStorage.removeItem(LS_MODEL); } catch { /* ignore */ }
}
function rememberedModel() {
  try { return localStorage.getItem(LS_MODEL); } catch { return null; }
}

// A marker set while a model is opening. If the tab crashes or is reloaded
// mid-load, the marker is still there next time and boot() knows not to try
// the same (possibly too heavy) model again automatically.
function markLoading(id) {
  try { if (id) localStorage.setItem(LS_LOADING, id); else localStorage.removeItem(LS_LOADING); } catch { /* ignore */ }
}
function takeInterruptedLoad() {
  try {
    const id = localStorage.getItem(LS_LOADING);
    if (id) localStorage.removeItem(LS_LOADING);
    return id;
  } catch { return null; }
}

// Same idea for replies: if the tab closes while a model is writing, the
// marker is still there on the next visit, so the chat is reopened and the
// half-written reply is explained instead of silently vanishing.
function markGenerating(chatId) {
  try { if (chatId) localStorage.setItem(LS_GEN, chatId); else localStorage.removeItem(LS_GEN); } catch { /* ignore */ }
}
function takeInterruptedReply() {
  try {
    const id = localStorage.getItem(LS_GEN);
    if (id) localStorage.removeItem(LS_GEN);
    return id;
  } catch { return null; }
}

function saveCurrent() {
  try { if (state.currentId) localStorage.setItem(LS_CURRENT, state.currentId); else localStorage.removeItem(LS_CURRENT); } catch { /* ignore */ }
}
function rememberedCurrent() {
  try { return localStorage.getItem(LS_CURRENT); } catch { return null; }
}

function isSmallScreen() {
  return window.matchMedia("(max-width: 720px)").matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

// iPads report a big screen but still have a touch limit on tab memory.
function isTouchDevice() {
  return (navigator.maxTouchPoints || 0) > 0 || "ontouchstart" in window;
}

// Rough browser RAM a model needs: the file plus KV cache and overhead.
function browserRamGb(bytes) {
  return Math.max(0.1, Math.round((Number(bytes) || 0) / 1e9 * 1.35 * 10) / 10);
}

// Rough memory guidance. navigator.deviceMemory is coarse (and missing in
// Firefox/Safari), so it only ever makes us more careful, never less.
function lowMemoryDevice() {
  const mem = Number(navigator.deviceMemory) || 0;
  return (mem > 0 && mem <= 4) || isSmallScreen();
}

function threadCount() {
  const cores = Number(navigator.hardwareConcurrency) || 2;
  const mem = Number(navigator.deviceMemory) || 0;
  // Phones and tablets: one or two threads only. Each WASM worker brings its own
  // stack and heap, and fewer threads means a smaller startup spike right when
  // Safari is already near its per-tab memory limit. Desktop keeps 2-4.
  if (isTouchDevice() || isSmallScreen()) {
    const cap = (mem > 0 && mem <= 2) || cores <= 2 ? 1 : 2;
    return Math.max(1, Math.min(cap, cores));
  }
  return Math.max(1, Math.min(lowMemoryDevice() ? 2 : 4, cores));
}

// Ask before starting a download that a constrained device will struggle to
// open. Returns true when it is fine to continue.
function confirmHeavy(model) {
  const bytes = Number(model.bytes) || 0;
  const mem = Number(navigator.deviceMemory) || 0;
  const touch = isTouchDevice() || isSmallScreen() || (mem > 0 && mem <= 4);
  // iPads and phones: Safari kills a tab somewhere past ~1.5-2 GB of page
  // memory, so anything over 750 MB gets a warning before it downloads. On a
  // computer the old, higher limits still apply.
  const tooBig = touch
    ? bytes > 750e6 || (mem > 0 && mem <= 4 && bytes > 500e6) || (mem > 0 && mem <= 2 && bytes > 350e6)
    : bytes > 2.3e9 || (mem > 0 && mem <= 4 && bytes > 900e6) || (mem > 0 && mem <= 2 && bytes > 350e6);
  if (!tooBig) return true;
  const size = formatSize(bytes);
  return confirm(
    `This model needs about ${browserRamGb(bytes)} GB of page memory while it runs (${model.plain || model.name || "the model"} is ${size}).\n\n` +
    (touch
      ? "On an iPad or phone, Safari can close the tab once the page passes about 1.5-2 GB, and this one is over the 750 MB comfortable limit. Close other tabs and apps first. A Q3_K_M or IQ3_XS export (under 650 MB) is much safer — the Train page's recovery mode can re-export your adapter that way.\n\n"
      : "Close other tabs first, and use a Q3_K_M or IQ3_XS export when you can, to stop Safari or Chrome from reloading this page.\n\n") +
    "Press OK to try it anyway."
  );
}

// Device + browser check, run once when the page starts. Browsers hide most of
// these numbers, so "unknown" is normal: we only get more careful when a
// device reports low memory or few cores, never less. The result picks one
// starter model ("Best for this device") and decides whether chat can run at
// all (it needs WebAssembly).
function detectDevice() {
  const mem = Number(navigator.deviceMemory) || 0; // GB, coarse; missing on Safari/Firefox
  const cores = Number(navigator.hardwareConcurrency) || 0;
  const touch = (navigator.maxTouchPoints || 0) > 0 || "ontouchstart" in window;
  const small = isSmallScreen();
  let wasm = false;
  try { wasm = typeof WebAssembly === "object" && typeof WebAssembly.instantiate === "function"; } catch { wasm = false; }
  let canSave = false;
  try { canSave = !!(navigator.storage && typeof navigator.storage.getDirectory === "function"); } catch { canSave = false; }
  // Capability probe for the "This browser & device" panel. None of these
  // change what chat does on its own: they explain the mode it is running in.
  let persist = false;
  try { persist = !!(navigator.storage && typeof navigator.storage.persist === "function"); } catch { persist = false; }
  let sab = false;
  try { sab = typeof SharedArrayBuffer !== "undefined"; } catch { sab = false; }
  const isolated = !!window.crossOriginIsolated;
  let webgpu = false;
  try { webgpu = !!(navigator.gpu && typeof navigator.gpu.requestAdapter === "function"); } catch { webgpu = false; }
  const ua = navigator.userAgent || "";
  const handset = /iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua) || (small && touch);
  const tier = handset ? "phone" : (small || touch ? "tablet" : "desktop");
  const low = (mem > 0 && mem <= 2) || (cores > 0 && cores <= 2);
  const strong = !small && mem >= 8 && cores >= 8;
  const recommendId = !wasm ? null : low ? "smollm2-360m" : strong ? "qwen3-0.6b" : "qwen2.5-0.5b";
  const why = low
    ? "This device reports limited memory or processor speed, so Kiln picked the lighter model."
    : strong
      ? "This device has plenty of memory and processor cores, so Kiln picked the newest model."
      : isSmallScreen()
        ? "This looks like a phone, so Kiln picked the safest all-round model."
        : "This is a safe first pick for most laptops and tablets.";
  // Safe execution profile: single-thread WASM unless the host sends the COOP /
  // COEP headers that SharedArrayBuffer needs (GitHub Pages cannot set them),
  // and a shorter context window on phones and tablets so the tab survives.
  const multi = isolated && sab;
  const restricted = touch || small || (mem > 0 && mem <= 4);
  const ctxCap = restricted ? 512 : 2048;
  const threads = threadCount();
  return { mem, cores, small, touch, wasm, canSave, persist, sab, isolated, webgpu, tier, multi, ctxCap, threads, low, strong, recommendId, why };
}
const device = detectDevice();
function recommendedModel() {
  return device.recommendId ? modelById(device.recommendId) : null;
}

let toastTimer = 0;
function toast(text) {
  toastEl.textContent = text;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.hidden = true; }, 3200);
}

// Optional third argument: { label, onClick } adds a small action button to the
// notice (e.g. "Apply trained system prompt" after a fine-tune is saved).
let noticeHandler = null;
function setNotice(text, tone = "warn", action = null) {
  noticeHandler = action && typeof action.onClick === "function" ? action.onClick : null;
  if (noticeAction) {
    noticeAction.hidden = !noticeHandler;
    noticeAction.textContent = noticeHandler ? (action.label || "Apply") : "";
  }
  if (!text) { noticeEl.hidden = true; noticeHandler = null; return; }
  noticeText.textContent = text;
  noticeEl.dataset.tone = tone;
  noticeEl.hidden = false;
}
if (noticeAction) noticeAction.addEventListener("click", () => { const run = noticeHandler; if (run) run(); });

/* ---------- Diagnostics: an in-memory ring buffer of the last 200 events ---------- */
// Events hold short labels and numbers only — never message text, prompts or
// note contents. "Copy diagnostics" turns them into text the person can choose
// to paste into a help request; nothing is sent anywhere by itself.
function diagLog(type, detail) {
  try {
    const entry = { t: new Date().toISOString().slice(11, 19), type: String(type).slice(0, 60) };
    if (detail !== undefined && detail !== null) {
      entry.detail = typeof detail === "string" ? detail.slice(0, 240) : detail;
    }
    state.diag.push(entry);
    if (state.diag.length > 200) state.diag.splice(0, state.diag.length - 200);
  } catch { /* diagnostics must never break chat */ }
}
function diagShort(err) {
  return String(err?.message || err || "unknown").replace(/\s+/g, " ").slice(0, 160);
}

function diagnosticsText() {
  let chatChars = -1;
  try { chatChars = (localStorage.getItem(LS_CHATS) || "").length; } catch { chatChars = -1; }
  const caps = {
    wasm: device.wasm, tier: device.tier, profile: device.multi ? "multi-thread" : "single-thread",
    crossOriginIsolated: device.isolated, sharedArrayBuffer: device.sab, opfs: device.canSave,
    persist: device.persist, webgpuDetected: device.webgpu, deviceMemoryGb: device.mem || "unknown",
    cores: device.cores || "unknown", ctxCap: device.ctxCap, threads: device.threads,
  };
  const installed = [...state.installed.entries()].map(([id, e]) => `${id}:${Math.round((Number(e.size) || 0) / 1e6)}MB`);
  const lines = [
    "Kiln chat diagnostics",
    `tag: ${APP_TAG}`,
    `when: ${new Date().toISOString()}`,
    `page: ${location.pathname}`,
    `ua: ${navigator.userAgent}`,
    `caps: ${JSON.stringify(caps)}`,
    `model: ${state.engine?.modelId || (state.engine?.local ? "local file" : "none")}`,
    `limits: ${JSON.stringify(state.engine?.limits || null)}`,
    `busy: ${state.busy || "idle"}`,
    `chats: ${state.chats.length} (localStorage chars: ${chatChars})`,
    `installed: ${installed.join(", ") || "none"}`,
    `savedModels: ${state.myModels.length}`,
    `storage: ${state.storageNote || "unknown"}`,
    `events (oldest first, last ${Math.min(state.diag.length, 80)}):`,
    ...state.diag.slice(-80).map((e) => `${e.t} ${e.type}${e.detail !== undefined ? " " + (typeof e.detail === "string" ? e.detail : JSON.stringify(e.detail)) : ""}`),
  ];
  return lines.join("\n");
}

async function copyDiagnostics() {
  const ok = await copyText(diagnosticsText());
  toast(ok
    ? "Diagnostics copied (settings and last events only — no chat text). Paste them into a message if you need help."
    : "Couldn't copy automatically. Open the browser console, or ask for help describing what happened.");
}

function friendlyError(err) {
  const raw = String(err?.message || err || "Unknown error");
  const status = Number(err?.status) || Number((raw.match(/\b(401|403|404|429)\b/) || [])[1]) || 0;
  if (/memory|alloc|out of bounds|bad_alloc|aborted\(\)|array buffer|too large|unreachable/i.test(raw)) return "the browser ran out of memory opening the model. The download may still be saved — close other tabs, reload, and try a smaller model if it happens again.";
  if (/quota|storage|space/i.test(raw)) return "this browser is out of storage space. Remove a model you no longer use, then try again.";
  // Translate the model host's HTTP answers into something a person can act on.
  if (status === 401 || status === 403) return "the model's host refused the download (401/403). It is probably gated or private and needs a Hugging Face login token — pick another model from the list, or download the GGUF yourself and open it under Advanced → Open a GGUF file.";
  if (status === 404) return "the model file wasn't found at its download address (404). Pick another model from the list.";
  if (status === 429) return "the model host is asking for fewer requests (429). Wait a minute, then press Download again.";
  if (status >= 500) return "the model host had a temporary problem (5xx). Press Download again in a minute.";
  if (/cors|cross-origin|opaque response/i.test(raw)) return "the model's host didn't allow this page to download it (CORS). Pick another model from the list.";
  if (/fetch|network|load failed|failed to fetch/i.test(raw)) return "the download was interrupted. Check your connection and try again.";
  if (/gguf|magic|invalid|corrupt/i.test(raw)) return "this doesn't look like a valid GGUF model file.";
  return raw.length > 150 ? `${raw.slice(0, 150)}…` : raw;
}

function isModelReady() {
  return !!(state.engine && (state.engine.modelId || state.engine.local));
}

function currentChat() {
  return state.chats.find((c) => c.id === state.currentId) || null;
}

function modelLabel() {
  const engine = state.engine;
  if (!engine) return "Choose a model";
  if (engine.modelId) return modelById(engine.modelId)?.name || "Model";
  if (engine.local) return engine.local.name.replace(/\.gguf$/i, "");
  return "Choose a model";
}

/* ---------- Engine ---------- */
function engineInstance() {
  if (!state.engine) {
    const wllama = new Wllama({ default: WASM_URL }, { logger: LoggerWithoutDebug, allowOffline: true });
    state.engine = { wllama, modelId: null, local: null };
  }
  return state.engine;
}

async function disposeEngine() {
  const engine = state.engine;
  state.engine = null;
  state.trainedSys = "";
  if (!engine) return;
  engine.modelId = null;
  engine.local = null;
  engine.limits = null;
  try { await engine.wllama.exit(); } catch { /* already released */ }
  // Pause briefly so the browser can free the WASM memory before the next
  // model allocates, so peak RAM doesn't double during a model swap.
  await new Promise((resolve) => setTimeout(resolve, 80));
}

/* ---------- Storage headroom ---------- */
// Ask the browser how much room this site has left. Returns null when the
// browser won't say, in which case a download is simply tried.
async function freeStorageBytes() {
  try {
    if (!navigator.storage?.estimate) return null;
    const est = await navigator.storage.estimate();
    if (!est || typeof est.quota !== "number" || !est.quota) return null;
    return Math.max(0, est.quota - (Number(est.usage) || 0));
  } catch { return null; }
}

// Before a catalog download: a model needs its own size again while it is
// written in chunks, so keep a 30% margin. If the browser reports too little
// room, ask first (the person may still know better than the estimate).
async function hasRoomFor(model) {
  const need = Math.round((Number(model.bytes) || 0) * 1.3);
  const free = await freeStorageBytes();
  if (free === null) return true;
  diagLog("storage.check", { freeMb: Math.round(free / 1e6), needMb: Math.round(need / 1e6) });
  if (free >= need) return true;
  diagLog("storage.low", { freeMb: Math.round(free / 1e6), needMb: Math.round(need / 1e6) });
  return confirm(
    `There may not be enough storage for ${model.plain || model.name || "this model"} (${formatSize(model.bytes)}).\n\n` +
    `This browser reports about ${formatSize(free)} free for Kiln, and the download plus its temporary copy needs about ${formatSize(need)}. ` +
    "Remove a model you no longer use from the list, or press OK to try anyway."
  );
}

async function refreshStorageNote() {
  try {
    if (!navigator.storage?.estimate) { state.storageNote = "this browser doesn't report storage use"; return; }
    const est = await navigator.storage.estimate();
    const quota = Number(est?.quota) || 0;
    const usage = Number(est?.usage) || 0;
    state.storageNote = quota
      ? `${formatSize(Math.max(0, quota - usage))} free of ${formatSize(quota)} this site may use`
      : "this browser doesn't report storage use";
  } catch { state.storageNote = "this browser doesn't report storage use"; }
  renderCompat();
}

// "This browser & device": plain-language rows that explain the execution
// profile picked at startup (see detectDevice) and why it is active.
function compatRows() {
  const rows = [];
  rows.push(["Chat engine", device.wasm ? "WebAssembly is available, so models can run here" : "WebAssembly is missing, so chat can't run in this browser"]);
  rows.push(["Speed mode", device.multi
    ? `Multi-thread (up to ${device.threads} threads): this host sends the COOP/COEP headers.`
    : "Single-thread: this host doesn't send the COOP/COEP headers that multi-threaded WASM needs. That is normal on GitHub Pages; chat works fine, just more slowly."]);
  rows.push(["Context limit", `up to ${device.ctxCap.toLocaleString()} tokens on this ${device.tier}${device.mem ? ` (the browser reports about ${device.mem} GB of memory)` : ""}`]);
  rows.push(["Saved models", device.canSave ? "kept in this browser's private storage, so they open offline" : "can't be kept between visits here (private windows often block it)"]);
  rows.push(["Persistent storage", device.persist ? "Kiln asks the browser to keep models; it may still clear them when the device runs low on space" : "not offered by this browser, so models may be cleared when space runs low"]);
  rows.push(["Graphics (WebGPU)", device.webgpu ? "detected, but switched off on purpose: the CPU backend is what keeps tabs from crashing" : "not available — chat uses the CPU anyway"]);
  rows.push(["Free space", state.storageNote || "checking…"]);
  return rows;
}

function renderCompat() {
  const list = $("#compat-list");
  if (!list) return;
  list.replaceChildren();
  for (const [label, text] of compatRows()) {
    const li = make("li");
    const b = make("strong");
    b.textContent = `${label}: `;
    li.append(b, document.createTextNode(text));
    list.append(li);
  }
}

async function refreshInstalled() {
  try {
    const engine = engineInstance();
    const models = await engine.wllama.modelManager.getModels();
    const map = new Map();
    for (const m of models) {
      const catalog = MODELS.find((c) => modelUrl(c) === m.url);
      if (catalog && m.size > 0) map.set(catalog.id, { size: m.size, model: m });
    }
    state.installed = map;
    state.modelSupport = true;
  } catch (err) {
    console.warn("Kiln: browser storage for models is unavailable.", err);
    state.modelSupport = false;
  }
}

async function loadCatalogModel(model, { auto = false } = {}) {
  if (state.busy) return;
  if (!auto && !confirmHeavy(model)) return;
  // Storage preflight: only for fresh downloads (a saved model needs no room).
  if (!state.installed.has(model.id) && !(await hasRoomFor(model))) return;
  if (state.busy) return;
  closeSheet();
  const fromCache = state.installed.has(model.id);
  await disposeEngine();
  state.busy = "loading";
  const loadStartedAt = performance.now();
  state.load = { id: model.id, name: model.name, fromCache, controller: new AbortController(), samples: [] };
  state.progress.delete(model.id);
  markLoading(fromCache ? `${model.id}:open` : model.id);
  renderAll();
  focusInput({ silent: true });

  // Repaint the loader at most once per animation frame. Big files report
  // progress dozens of times a second; painting every tick is wasteful while
  // the browser is already busy downloading and writing to storage.
  let paintFrame = 0;
  const queuePaint = (loaded, total) => {
    if (paintFrame) return;
    paintFrame = requestAnimationFrame(() => {
      paintFrame = 0;
      if (state.load && state.load.id === model.id) paintLoader(loaded, total);
    });
  };

  const engine = engineInstance();
  diagLog("model.load.start", { id: model.id, fromCache, mb: Math.round((Number(model.bytes) || 0) / 1e6) });
  try {
    if (!fromCache && navigator.storage?.persist) navigator.storage.persist().catch(() => {});
    const lim = limitFor(model.bytes);
    await openWithMemoryOptions((opts) => engine.wllama.loadModelFromUrl(modelUrl(model), {
      ...opts,
      useCache: true,
      signal: state.load.controller.signal,
      progressCallback: ({ loaded, total }) => {
        if (!state.load) return;
        const size = total || model.bytes;
        state.progress.set(model.id, { loaded, total: size });
        state.load.fromCache = false;
        // Keep a few timestamps so the loader can show speed and time left.
        const samples = state.load.samples;
        const now = performance.now();
        if (!samples.length || now - samples[samples.length - 1].t > 900) {
          samples.push({ t: now, loaded });
          if (samples.length > 8) samples.shift();
        }
        queuePaint(loaded, size);
      },
    }), lim);
    engine.modelId = model.id;
    engine.limits = lim;
    rememberModel(model.id);
    state.trainedSys = "";
    setNotice("");
    diagLog("model.load.done", { id: model.id, fromCache, ms: Math.round(performance.now() - loadStartedAt), ctx: lim.ctx });
    refreshStorageNote();
    if (!auto) toast(`${model.name} is ready. Your chats stay in this browser.`);
  } catch (err) {
    const aborted = state.load?.controller.signal.aborted || err?.name === "AbortError";
    await disposeEngine();
    diagLog(aborted ? "model.load.cancelled" : "model.load.failed", aborted
      ? { id: model.id, ms: Math.round(performance.now() - loadStartedAt) }
      : { id: model.id, ms: Math.round(performance.now() - loadStartedAt), error: diagShort(err) });
    if (aborted) {
      setNotice(auto ? "" : `Download cancelled. Press Download again whenever you like — saved parts are reused.`, "ok");
    } else if (!navigator.onLine) {
      setNotice("You're offline. Reconnect to download a model.", "warn");
    } else {
      console.error(err);
      const saved = state.installed.has(model.id);
      setNotice(
        saved
          ? `${model.name} finished downloading but the browser ran out of memory opening it. Close other tabs, reload, and press Open. If it keeps happening, remove ${model.name} and pick a smaller model.`
          : `Couldn't load ${model.name}: ${friendlyError(err)}`,
        "warn"
      );
    }
  } finally {
    if (paintFrame) cancelAnimationFrame(paintFrame);
    markLoading(null);
    state.busy = null;
    state.load = null;
    state.progress.delete(model.id);
    await refreshInstalled();
    renderAll();
  }
}

async function loadLocalFile(file) {
  if (state.busy) return;
  if (!/\.gguf$/i.test(file.name)) { setNotice("Choose a .gguf model file.", "warn"); return; }
  if (!confirmHeavy({ plain: file.name, bytes: file.size })) return;
  closeSheet();
  await disposeEngine();
  state.busy = "loading";
  state.load = { id: null, name: file.name.replace(/\.gguf$/i, ""), fromCache: false, local: true, controller: null };
  const t0 = performance.now();
  renderAll();
  const engine = engineInstance();
  diagLog("model.openLocal.start", { mb: Math.round((Number(file.size) || 0) / 1e6) });
  try {
    const lim = limitFor(file.size);
    await openWithMemoryOptions((opts) => engine.wllama.loadModel([file], opts), lim);
    engine.local = { name: file.name, bytes: file.size };
    engine.limits = lim;
    engine.modelId = null;
    state.trainedSys = "";
    setNotice("");
    diagLog("model.openLocal.done", { ms: Math.round(performance.now() - t0), ctx: lim.ctx });
    toast(`${state.load.name} is open in this tab. It won't be kept after you close it.`);
  } catch (err) {
    console.error(err);
    await disposeEngine();
    diagLog("model.openLocal.failed", { error: diagShort(err) });
    setNotice(`Couldn't open ${file.name}: ${friendlyError(err)}`, "warn");
  } finally {
    state.busy = null;
    state.load = null;
    renderAll();
  }
}

async function removeInstalled(model) {
  if (state.busy) return;
  const entry = state.installed.get(model.id);
  if (!entry) return;
  try {
    await entry.model.remove();
    await refreshInstalled();
    if (state.engine?.modelId === model.id) await disposeEngine();
    toast(`${model.name} was removed from this browser.`);
  } catch (err) {
    console.error(err);
    setNotice(`Couldn't remove ${model.name}: ${friendlyError(err)}`, "warn");
  }
  renderAll();
  if (!sheet.hidden) renderModels();
}

async function removeAllInstalled() {
  if (state.busy) return;
  const loadedId = state.engine?.modelId || null;
  const targets = [...state.installed.entries()].filter(([id]) => id !== loadedId);
  if (!targets.length) {
    toast(loadedId ? "The model in use can't be removed. Switch to another model or reload first." : "Nothing to remove.");
    return;
  }
  for (const [, entry] of targets) {
    try { await entry.model.remove(); } catch (err) { console.error(err); }
  }
  await refreshInstalled();
  const removed = targets.length;
  toast(`Removed ${removed} model${removed === 1 ? "" : "s"} from this browser.`);
  renderAll();
  if (!sheet.hidden) renderModels();
}

/* ---------- Your models: kept inside Kiln on this device ---------- */
// Models saved here live in the browser's private storage (OPFS) and are
// listed from a small manifest in localStorage. Unlike the downloaded catalog
// models, these can be any file — typically the kiln_model.gguf a Colab run
// exported, saved by "Open in Kiln" streaming from the Train page. They stay after the
// tab (and Colab) closes, so chat keeps working without the notebook running.

function loadMyModels() {
  try {
    const data = JSON.parse(localStorage.getItem(LS_MYMODELS) || "[]");
    if (!Array.isArray(data)) return [];
    return data.filter((m) => m && typeof m.id === "string" && typeof m.file === "string" && typeof m.name === "string");
  } catch {
    return [];
  }
}
function saveMyModels() {
  try { localStorage.setItem(LS_MYMODELS, JSON.stringify(state.myModels)); } catch { /* storage full */ }
}
async function myModelsDir(create = true) {
  if (!device.canSave) throw new Error("This browser cannot keep saved models between visits (private windows often block it).");
  const root = await navigator.storage.getDirectory();
  return root.getDirectoryHandle(MY_MODELS_DIR, { create });
}
function cleanModelName(name, fallback) {
  const text = String(name || "").replace(/\.gguf$/i, "").replace(/\s+/g, " ").trim().slice(0, 60);
  return text || fallback || "My model";
}

// Drop manifest rows whose file is no longer in storage (e.g. the person
// cleared site data for one part of the storage but not the other).
async function refreshMyModels() {
  state.myModels = loadMyModels();
  if (!device.canSave || !state.myModels.length) return;
  try {
    const dir = await myModelsDir(false);
    const alive = [];
    for (const m of state.myModels) {
      try { await dir.getFileHandle(m.file); alive.push(m); } catch { /* file is gone */ }
    }
    if (alive.length !== state.myModels.length) {
      state.myModels = alive;
      saveMyModels();
    }
  } catch { /* no folder saved yet */ }
}

// How many parallel HTTP Range connections a "?keep=" save uses. Free Colab
// tunnels (pinggy, trycloudflare) throttle a single connection, so splitting
// the file usually moves it several times faster; see saveRangesToApp.
const RANGE_PARTS = 4;
const RANGE_MIN_BYTES = 8 * 1024 * 1024; // smaller files are not worth splitting

// Remember how fast a save is moving so the loader can show speed and time
// left, and store the latest numbers for the next re-render.
let savePaintFrame = 0;
function noteSaveProgress(loaded, total) {
  state.progress.set("__save__", { loaded, total });
  const load = state.load;
  if (load && load.mode === "save") {
    if (!Array.isArray(load.samples)) load.samples = [];
    const samples = load.samples;
    const now = performance.now();
    if (!samples.length || now - samples[samples.length - 1].t > 900) {
      samples.push({ t: now, loaded });
      if (samples.length > 8) samples.shift();
    }
  }
  if (savePaintFrame) return;
  savePaintFrame = requestAnimationFrame(() => {
    savePaintFrame = 0;
    const p = state.progress.get("__save__");
    if (p && state.load && state.load.mode === "save") paintSaveLoader(p.loaded, p.total);
  });
}

async function beginSaveTarget(rawName) {
  if (!device.canSave) throw new Error("this browser cannot keep saved models between visits (private windows often block it).");
  const id = `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const file = `${id}.gguf`;
  const dir = await myModelsDir(true);
  const handle = await dir.getFileHandle(file, { create: true });
  return { id, file, dir, handle, rawName };
}
async function dropSaveTarget(target) {
  try { await target.dir.removeEntry(target.file); } catch { /* nothing written */ }
}
async function finishSaveTarget(target, loaded) {
  if (loaded <= 0) {
    await dropSaveTarget(target);
    throw new Error("the download was empty.");
  }
  const entry = { id: target.id, name: cleanModelName(target.rawName, "My model"), file: target.file, bytes: loaded, addedAt: Date.now() };
  state.myModels.unshift(entry);
  saveMyModels();
  return entry;
}

// Ask the server for one byte with a Range header. A 206 with
// "Content-Range: bytes 0-0/<total>" means every piece can be fetched on its
// own connection; anything else (including a CORS block) means "not supported"
// and the caller uses one plain stream instead.
async function rangeTotal(url, signal) {
  let res;
  try {
    res = await fetch(url, { signal, cache: "no-store", headers: { Range: "bytes=0-0" } });
  } catch (err) {
    if (err && err.name === "AbortError") throw err;
    return 0;
  }
  try {
    if (res.status !== 206) return 0;
    const m = /^bytes\s+0-0\/(\d+)$/i.exec((res.headers.get("content-range") || "").trim());
    const total = m ? Number(m[1]) : 0;
    return Number.isFinite(total) && total > 0 ? total : 0;
  } finally {
    try { await res.body?.cancel(); } catch { /* already read or empty */ }
  }
}

// Download a file in parallel byte ranges and write each piece straight to its
// offset in Kiln's storage (no whole file held in memory). Throws on any
// mismatch so downloadToApp can start over with one plain stream.
async function saveRangesToApp(url, total, rawName, { signal } = {}) {
  const target = await beginSaveTarget(rawName);
  const writable = await target.handle.createWritable();
  const parts = Math.max(2, Math.min(RANGE_PARTS, Math.ceil(total / (32 * 1024 * 1024))));
  const size = Math.ceil(total / parts);
  const controller = new AbortController();
  const abortAll = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener("abort", abortAll, { once: true });
  }
  let loaded = 0;
  let lastNotify = 0;
  try {
    await Promise.all(Array.from({ length: parts }, async (_, i) => {
      const start = i * size;
      const end = Math.min(total - 1, start + size - 1);
      if (start > end) return;
      const res = await fetch(url, { cache: "no-store", signal: controller.signal, headers: { Range: `bytes=${start}-${end}` } });
      if (res.status !== 206) throw new Error(`part ${i + 1} was not answered as a byte range (${res.status}).`);
      const want = `bytes ${start}-${end}/${total}`;
      if ((res.headers.get("content-range") || "").trim().toLowerCase() !== want) throw new Error("the server sent a different byte range.");
      const reader = res.body.getReader();
      let offset = start;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (offset + value.byteLength > end + 1) throw new Error("the server sent more bytes than asked for.");
        await writable.write({ type: "write", position: offset, data: value });
        offset += value.byteLength;
        loaded += value.byteLength;
        noteSaveProgress(loaded, total);
        const now = performance.now();
        if (now - lastNotify >= 150) {
          lastNotify = now;
          if (typeof state.load?.onSaveProgress === "function") { try { state.load.onSaveProgress(loaded, total); } catch { /* ignore */ } }
        }
      }
      if (offset !== end + 1) throw new Error("a part of the download stopped early.");
    }));
    if (loaded !== total) throw new Error("the file did not arrive in full.");
    await writable.close();
  } catch (err) {
    if (!controller.signal.aborted) controller.abort();
    try { await writable.abort(); } catch { /* already closed */ }
    await dropSaveTarget(target);
    throw err;
  } finally {
    if (signal) signal.removeEventListener("abort", abortAll);
  }
  if (typeof state.load?.onSaveProgress === "function") { try { state.load.onSaveProgress(loaded, total); } catch { /* ignore */ } }
  return finishSaveTarget(target, loaded);
}

// Stream a model file from a URL straight into Kiln's storage. Used by the
// fallback link from the Train page (index.html?keep=<file>&name=<title>), used
// when the browser blocks the pop-up that "Open in Kiln" needs.
async function downloadToApp(url, rawName, { signal } = {}) {
  if (!device.canSave) throw new Error("this browser cannot keep saved models between visits (private windows often block it).");
  const total = await rangeTotal(url, signal);
  if (total >= RANGE_MIN_BYTES) {
    try {
      return await saveRangesToApp(url, total, rawName, { signal });
    } catch (err) {
      if (err && (err.name === "AbortError" || signal?.aborted)) throw err;
      console.warn("Range download did not work; using a single stream instead.", err);
      diagLog("save.rangeFallback", { error: String(err?.message || err).slice(0, 120) });
    }
  }
  const res = await fetch(url, { signal, cache: "no-store" });
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) throw new Error("the save link has expired. Start the notebook again, finish a run, and press Open in Kiln while the session is open.");
    throw new Error(`the training session answered with an error (${res.status}).`);
  }
  const len = Number(res.headers.get("content-length")) || 0;
  return saveStreamToApp(res.body, len, rawName);
}

// Copy a model file into Kiln's own storage (OPFS "Your models") from either a
// fetch stream or a Blob handed over by the Train page. Writes in chunks so a
// large model never has to sit fully in memory twice, and paints the progress
// bar while it goes. `onProgress(loaded, total)` is told how far it has got.
// Returns the manifest entry.
async function saveStreamToApp(body, total, rawName, { onProgress } = {}) {
  const target = await beginSaveTarget(rawName);
  const writable = await target.handle.createWritable();
  let loaded = 0;
  let lastNotify = 0;
  const notify = typeof onProgress === "function" ? onProgress : state.load?.onSaveProgress;
  const tick = () => {
    noteSaveProgress(loaded, total);
    if (typeof notify !== "function") return;
    const now = performance.now();
    if (now - lastNotify < 150) return;
    lastNotify = now;
    try { notify(loaded, total); } catch { /* ignore */ }
  };
  try {
    if (body && typeof body.getReader === "function") {
      const reader = body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        await writable.write(value);
        loaded += value.byteLength;
        tick();
      }
    } else if (body && typeof body.size === "number" && typeof body.slice === "function") {
      // Blob (handed over from the Train tab): slice it so each chunk is small.
      const CHUNK = 4 * 1024 * 1024;
      for (let offset = 0; offset < body.size; offset += CHUNK) {
        const part = body.slice(offset, Math.min(body.size, offset + CHUNK));
        const buf = await part.arrayBuffer();
        await writable.write(new Uint8Array(buf));
        loaded += buf.byteLength;
        tick();
      }
    } else {
      throw new Error("the model file could not be read.");
    }
    await writable.close();
  } catch (err) {
    try { await writable.abort(); } catch { /* already closed */ }
    await dropSaveTarget(target);
    throw err;
  }
  if (typeof notify === "function") { try { notify(loaded, total || loaded); } catch { /* ignore */ } }
  return finishSaveTarget(target, loaded);
}

// The Train page can pass the system prompt a model was fine-tuned with (?sys= or a
// KILN_IMPORT_GGUF message). Kiln Chat normally uses its own prompt, so it is kept
// on the "Your models" entry and only used once the person applies it.
function cleanTrainedSys(raw) {
  return String(raw || "").replace(/\s+/g, " ").trim().slice(0, 420);
}
function rememberTrainedPrompt(entry, rawSys) {
  const sys = cleanTrainedSys(rawSys);
  if (!entry) return "";
  if (sys) { entry.sys = sys; entry.useSys = false; saveMyModels(); }
  else if (entry.sys) { delete entry.sys; delete entry.useSys; saveMyModels(); }
  return sys;
}
function sysAction(entry) {
  return entry && entry.sys ? { label: "Apply trained system prompt", onClick: () => applyTrainedPrompt(entry) } : null;
}
function applyTrainedPrompt(entry) {
  if (!entry || !entry.sys) return;
  entry.useSys = true;
  saveMyModels();
  const loadedHere = !!(state.engine && state.engine.local && state.engine.local.myId === entry.id);
  if (loadedHere) {
    state.trainedSys = entry.sys;
    setNotice(`Trained system prompt applied. New replies from ${entry.name} use it — start a new chat or ask again for fresh answers.`, "ok");
  } else {
    setNotice(`Saved: ${entry.name} will use its trained system prompt as soon as you open it under Your models.`, "ok");
  }
}

// The Train page can hand a finished model straight to this tab across origins
// (e.g. a Colab tunnel page -> the published GitHub Pages site) without either
// side fetching from the other's storage. The model streams in small chunks:
//   Train -> KILN_IMPORT_BEGIN  { key, session, name, size, sys, sha256 }
//   Chat  -> KILN_IMPORT_READY  { session, offset, total, resumed, rolledBack, chunks, sha256 }
//   Train -> KILN_IMPORT_CHUNK  { session, offset, data }  (ArrayBuffer 1-4 MB, transferred)
//   Chat  -> KILN_IMPORT_ACK    { session, offset, total }  (offset = bytes safely in OPFS)
//   Train -> KILN_IMPORT_PING   { session }  -> answered with ACK { offset, ping: true }
//   ... repeat ...
//   Chat  -> KILN_IMPORT_PROGRESS { loaded, total } and KILN_IMPORT_DONE { ok, ... }
// Each chunk is written straight to the OPFS file at its byte offset (in a
// Dedicated Worker when the browser has one; see openImportSink) and dropped
// before the next one is sent, so the whole model is never held in memory.
// The partial file, its chunk receipt (offsets + CRC32) and the expected
// SHA-256 survive a dropped link, a locked screen or a reload: the next BEGIN
// for the same key resumes from the last byte that is both recorded AND on
// disk. The receipt's `safe` field is the flushed prefix (the writer flushes
// every ~32 MB and on pause); anything beyond it is re-checked chunk by chunk
// against its CRC32 and the byte offset rolls back to the first damaged chunk.
// The finished file is only listed after its SHA-256 matches. A mismatched
// copy is re-checked the same way: if the damage can be pinned to a chunk the
// file is kept and rolled back to that boundary so the next Open in Kiln
// repairs just the tail; only when nothing can be trusted is it removed.
// Older Train tabs that still send the whole-file KILN_IMPORT_GGUF keep working.
// Leave the import pending record alone in v1 (found under the old key) is
// handled by clearPendingImport; the v2 record is the chunk map + offset receipt:
//   { v: 2, key (runId:name), id, file, loaded (bytes written), safe (bytes
//     flushed to disk), total, name, sys, sha256 (expected, "" if none),
//     chunks: [[offset, length, crc32], ...] }
// Every acknowledged chunk adds one [offset, length, crc32] entry. Receipts
// from older builds have no `safe` field; they are treated as safe = 0 and the
// recorded chunks are verified forwards before anything is reused.
const IMPORT_PENDING_KEY = "kiln.import.pending.v2";
const IMPORT_PENDING_KEY_V1 = "kiln.import.pending.v1";
const IMPORT_MAX_CHUNK = 16 * 1024 * 1024; // sanity cap; the Train page sends 1-4 MB chunks
const IMPORT_RECEIPT_MAX = 512; // newest chunk receipts kept for resume verification
const IMPORT_IDLE_MS = 5 * 60 * 1000; // pause an import after 5 min with no chunks (frees the tab lock)

// ---- CRC32: cheap per-chunk checksum for the resume receipt ----
const IMPORT_CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();
function importCrc32(bytes) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) c = IMPORT_CRC_TABLE[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

// ---- Incremental SHA-256 in plain JS ----
// Used for the final whole-file check (in the Worker when available, on the
// main thread otherwise) and testable on its own.
const IMPORT_SHA_K = new Uint32Array([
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
    const t1 = (hh + S1 + ((e & f) ^ (~e & g)) + IMPORT_SHA_K[i] + w[i]) >>> 0;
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

// ---- Writers: the model chunks go straight into OPFS ----
// `openImportSink` returns { mode, write(offset, buffer), close(), abort(), hash(), terminate() }.
// With a Worker available (public/kiln-import-worker.js) every chunk buffer is
// transferred to it and written there with a sync access handle, so the chat UI
// stays free; otherwise the same calls run on the main thread.
function importWorkerInfo() {
  try {
    if (typeof Worker !== "function") return null;
    const base = (typeof document !== "undefined" && document.baseURI) || (typeof location !== "undefined" && location.href) || "";
    if (!base) return null;
    const dir = typeof MY_MODELS_DIR === "string" ? MY_MODELS_DIR : "kiln-models";
    const tag = typeof APP_TAG === "string" ? "?v=" + APP_TAG : "";
    return { url: new URL("kiln-import-worker.js" + tag, base).href, dir };
  } catch { return null; }
}
function workerImportSink(worker, dir, file, keep, total) {
  let seq = 0;
  const waiting = new Map();
  worker.onmessage = (e) => {
    const m = e.data || {};
    const p = waiting.get(m.id);
    if (!p) return;
    waiting.delete(m.id);
    if (m.ok) p.resolve(m);
    else p.reject(new Error(m.error || "the import worker failed."));
  };
  worker.onerror = () => {
    const err = new Error("the import worker stopped.");
    for (const p of waiting.values()) p.reject(err);
    waiting.clear();
  };
  const call = (msg, transfer) => new Promise((resolve, reject) => {
    const id = ++seq;
    waiting.set(id, { resolve, reject });
    try { worker.postMessage({ ...msg, id }, transfer || []); }
    catch (err) { waiting.delete(id); reject(err); }
  });
  return {
    mode: "worker",
    // flushedAt: bytes [0, flushedAt) of a resumed file are already on disk.
    async open(flushedAt) { const r = await call({ op: "open", dir, file, keep: !!keep, total: Number(total) || 0, flushedAt: Number(flushedAt) || 0 }); this.safe = Number(r.safe) || 0; return this; },
    // Resolves to { written, safe }: `safe` is the byte offset up to which the
    // worker has flushed the file to disk (the only offset a crash can trust).
    async write(offset, buffer) { const r = await call({ op: "write", position: offset, buffer }, [buffer]); return { written: Number(r.written) || 0, safe: Number(r.safe) || 0 }; },
    async flush() { const r = await call({ op: "flush" }); this.safe = Math.max(this.safe || 0, Number(r.safe) || 0); return this.safe; },
    async close() { await call({ op: "close" }); },
    async abort() {
      try {
        const r = await call({ op: "abort" });
        this.safe = Math.max(this.safe || 0, Number(r.safe) || 0);
      } catch { /* already gone */ }
      return this.safe || 0;
    },
    async hash() { const r = await call({ op: "hash" }); return { sha256: r.sha256, size: r.size }; },
    terminate() { try { worker.terminate(); } catch { /* already gone */ } },
  };
}
function mainImportSink(handle, keep) {
  let writable = null;
  let closed = false;
  // Running SHA-256 for bytes written strictly in order (same idea as the
  // worker): the finished file is not read back unless a write was out of order.
  let hs = null;
  return {
    mode: "main",
    async open() { writable = await handle.createWritable(keep ? { keepExistingData: true } : {}); return this; },
    // A writable stream commits nothing until close(), so `safe` is always the
    // offset the sink opened at (already verified on disk when resuming).
    async write(offset, buffer) {
      if (closed || !writable) throw new Error("the model file is closed.");
      const len = buffer && typeof buffer.byteLength === "number" ? buffer.byteLength : 0;
      if (hs && hs.at === offset) {
        sha256Update(hs.st, new Uint8Array(buffer));
        hs.at += len;
      } else if (!hs && offset === 0) {
        hs = { st: sha256Init(), at: 0 };
        sha256Update(hs.st, new Uint8Array(buffer));
        hs.at = len;
      } else {
        hs = null;
      }
      await writable.write({ type: "write", position: offset, data: buffer });
      return { written: len, safe: this.safe || 0 };
    },
    async flush() { return this.safe || 0; },
    async close() { if (closed) return; closed = true; if (writable) await writable.close(); },
    async abort() { if (closed) return this.safe || 0; closed = true; try { if (writable) await writable.close(); } catch { /* already closed */ } return this.safe || 0; },
    async hash() {
      const file = await handle.getFile();
      if (hs && hs.at === (file.size || 0)) return { sha256: sha256Hex(hs.st), size: file.size || 0 };
      const size = file.size || 0;
      const st = sha256Init();
      for (let at = 0; at < size; at += 1024 * 1024) {
        const part = await file.slice(at, Math.min(size, at + 1024 * 1024)).arrayBuffer();
        sha256Update(st, new Uint8Array(part));
        await new Promise((r) => setTimeout(r, 0)); // let the chat UI paint between slices
      }
      return { sha256: sha256Hex(st), size };
    },
    terminate() {},
  };
}
async function openImportSink({ file, keep, handle, total, flushedAt }) {
  const start = Math.max(0, Math.floor(Number(flushedAt) || 0));
  const info = importWorkerInfo();
  if (info) {
    let worker = null;
    try {
      worker = new Worker(info.url);
      const sink = workerImportSink(worker, info.dir, file, keep, total).open(start);
      return await sink;
    } catch (err) {
      try { if (worker) worker.terminate(); } catch { /* already gone */ }
      // fall through to the main-thread writer
    }
  }
  const sink = mainImportSink(handle, keep);
  await sink.open();
  sink.safe = start;
  return sink;
}

function cleanImportSha(raw) {
  const s = String(raw || "").trim().toLowerCase();
  return /^[0-9a-f]{64}$/.test(s) ? s : "";
}
// Check recorded chunks forwards from `from` (a chunk boundary) by reading each
// one back from the stored file and comparing its CRC32. Stops at the first
// chunk that cannot be read, has a gap before it, or no longer matches.
// Returns { at: end of the verified prefix, bad: stopped on a damaged chunk }.
// Yields every few reads so a large check does not freeze the chat UI.
async function verifyRecordedChunks(file, chunks, from, to) {
  let at = from;
  let reads = 0;
  for (const c of chunks) {
    const off = c[0], len = c[1], crc = c[2] >>> 0;
    if (off + len <= at) continue; // already covered by the verified prefix
    if (off !== at || off + len > to) return { at, bad: false }; // gap or overlap: cannot vouch further
    let got = -1;
    try { got = importCrc32(new Uint8Array(await file.slice(off, off + len).arrayBuffer())); } catch { got = -1; }
    if (got !== crc) return { at, bad: true };
    at = off + len;
    reads += 1;
    if (reads % 8 === 0) await new Promise((r) => setTimeout(r, 0));
  }
  return { at, bad: false };
}
function readPendingImport() {
  try {
    const rec = JSON.parse(localStorage.getItem(IMPORT_PENDING_KEY) || "null");
    if (!rec || rec.v !== 2 || !rec.key || !rec.file || !(Number(rec.total) > 0)) return null;
    if (!Array.isArray(rec.chunks)) rec.chunks = [];
    return rec;
  } catch { return null; }
}
function writePendingImport(rec) {
  try { localStorage.setItem(IMPORT_PENDING_KEY, JSON.stringify(rec)); } catch { /* storage full */ }
}
function clearPendingImport(file) {
  try {
    const cur = readPendingImport();
    if (!file || !cur || cur.file === file) {
      localStorage.removeItem(IMPORT_PENDING_KEY);
      localStorage.removeItem(IMPORT_PENDING_KEY_V1);
    }
  } catch { /* ignore */ }
}

function setupStudioImport() {
  let requested = false;
  try {
    const params = new URLSearchParams(location.search);
    requested = params.get("import") === "studio";
    if (requested) {
      params.delete("import");
      const qs = params.toString();
      history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
    }
  } catch { return; }
  if (!requested) return;
  // Only one import receives chunks at a time; `active` is that transfer.
  let active = null;
  let lastOrigin = "*";
  // Tell the Train tab how the copy is going, so it can show the same
  // "Transferring your new model…" percentage while both tabs are open.
  const notifyTrain = (msg) => {
    try { if (window.opener) window.opener.postMessage(msg, lastOrigin); } catch { /* opener closed */ }
  };
  const replyTrain = (msg, origin) => {
    try { if (window.opener) window.opener.postMessage(msg, origin || "*"); } catch { /* opener closed */ }
  };
  const stopSink = async (sink, how) => {
    if (!sink) return;
    try { if (how === "abort") await sink.abort(); else if (how === "close") await sink.close(); } catch { /* already closed */ }
    try { sink.terminate(); } catch { /* already gone */ }
  };
  // Keep the screen awake while a model is being saved: Safari auto-locks an
  // idle iPad/iPhone and suspends the tab mid-copy. Released whenever the save
  // finishes, fails, or is cancelled (endUi runs on every one of those paths).
  let wake = null, wakeWanted = false;
  const onWakeVisible = () => {
    if (wakeWanted && !wake && typeof document !== "undefined" && document.visibilityState === "visible") keepAwake();
  };
  const keepAwake = async () => {
    if (wakeWanted) return;
    wakeWanted = true;
    try { if (typeof document !== "undefined") document.addEventListener("visibilitychange", onWakeVisible); } catch { /* ignore */ }
    try {
      if (typeof navigator !== "undefined" && navigator.wakeLock && typeof navigator.wakeLock.request === "function") {
        const w = await navigator.wakeLock.request("screen");
        if (!wakeWanted) { try { w.release(); } catch { /* gone */ } return; }
        wake = w;
        w.addEventListener?.("release", () => { if (wake === w) wake = null; });
      }
    } catch { wake = null; }
  };
  const releaseAwake = () => {
    wakeWanted = false;
    const w = wake;
    wake = null;
    try { if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onWakeVisible); } catch { /* ignore */ }
    try { if (w) w.release().catch(() => {}); } catch { /* already gone */ }
  };
  const beginUi = (label, total, session) => {
    keepAwake();
    state.busy = "loading";
    state.load = {
      id: null, name: label, fromCache: false, local: false, mode: "save", controller: new AbortController(), samples: [],
      onSaveProgress: (loaded, all) => notifyTrain({ type: "KILN_IMPORT_PROGRESS", loaded, total: all || total, name: label, session }),
    };
    state.progress.delete("__save__");
    renderAll();
  };
  const endUi = () => {
    releaseAwake();
    state.busy = null;
    state.load = null;
    state.progress.delete("__save__");
    renderAll();
  };
  const refuse = (error, origin, label, session) => {
    replyTrain({ type: "KILN_IMPORT_DONE", ok: false, error, name: label || "My model", offset: 0, session: session || "" }, origin);
  };
  const detachAbort = (cur) => {
    try { if (cur && cur.controller && cur.onAbort) cur.controller.signal.removeEventListener("abort", cur.onAbort); } catch { /* ignore */ }
  };
  const pushProgress = (cur, force) => {
    noteSaveProgress(cur.offset, cur.total);
    const now = performance.now();
    if (!force && now - cur.lastNotify < 250) return;
    cur.lastNotify = now;
    notifyTrain({ type: "KILN_IMPORT_PROGRESS", loaded: cur.offset, total: cur.total, name: cur.label, session: cur.session });
  };

  // If the Train tab goes quiet (closed, asleep, or the export changed under
  // it), pause the import after IMPORT_IDLE_MS so the tab lock is freed and the
  // partial is kept for a resume. Every chunk re-arms this timer.
  const armImportIdle = (cur) => {
    try { clearTimeout(cur.idleTimer); } catch { /* ignore */ }
    cur.idleTimer = setTimeout(() => {
      if (active === cur) failImport(cur, new Error("the Train page stopped sending (no chunks for 5 minutes)."), false).catch(() => {});
    }, IMPORT_IDLE_MS);
  };

  // When the tab is hidden or about to go away (phone lock, app switch, reload),
  // ask the writer to flush what it has and record that honest offset, so a
  // sudden kill loses as little as possible. Correctness never depends on this:
  // bytes past the recorded safe offset are re-checked against their chunk
  // CRCs on the next resume anyway.
  const flushActive = () => {
    const cur = active;
    if (!cur || !cur.sink || typeof cur.sink.flush !== "function") return;
    let p = null;
    try { p = cur.sink.flush(); } catch { return; }
    Promise.resolve(p).then((safe) => {
      const s = Math.max(0, Math.min(cur.offset, Number(safe) || 0));
      if (active !== cur || !(s > cur.safe)) return;
      cur.safe = s;
      cur.rec.safe = s;
      cur.rec.at = Date.now();
      writePendingImport(cur.rec);
    }).catch(() => {});
  };
  try {
    if (typeof document !== "undefined" && document.addEventListener) {
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushActive(); });
    }
    if (typeof window.addEventListener === "function") {
      window.addEventListener("pagehide", flushActive);
      window.addEventListener("beforeunload", flushActive);
    }
  } catch { /* ignore */ }

  // Stop an import without losing the bytes already in OPFS. The partial file
  // and its receipt stay so the next BEGIN can resume from the same boundary.
  async function failImport(cur, rawError, dropPartial) {
    if (cur) detachAbort(cur);
    if (cur && active === cur) active = null;
    try { clearTimeout(cur?.idleTimer); } catch { /* ignore */ }
    try { cur?.lock?.release(); } catch { /* ignore */ }
    const why = friendlyError(rawError);
    if (cur) {
      const sink = cur.sink;
      cur.sink = null;
      if (sink) {
        // abort() flushes what it can and reports the honest on-disk offset, so
        // a paused transfer resumes from the flushed prefix and only re-checks
        // the few unflushed chunks that follow it.
        try {
          const safe = await sink.abort();
          if (Number(safe) > cur.safe) cur.safe = Math.min(cur.offset, Number(safe));
        } catch { /* already gone */ }
      }
      if (dropPartial) {
        try { await dropSaveTarget(cur.target); } catch { /* already gone */ }
        clearPendingImport(cur.target.file);
      } else {
        cur.rec.loaded = cur.offset;
        cur.rec.safe = Math.max(0, Math.min(cur.safe || 0, cur.offset));
        cur.rec.chunks = cur.chunks;
        cur.rec.at = Date.now();
        writePendingImport(cur.rec);
      }
    }
    endUi();
    if (cur) {
      setNotice(`Transfer paused at ${formatSize(cur.offset)} of ${formatSize(cur.total)}: ${why} The bytes received so far are kept — press Open in Kiln on the Train tab to continue where it stopped.`, "warn");
    }
    notifyTrain({ type: "KILN_IMPORT_DONE", ok: false, error: why, name: cur ? cur.label : "My model", offset: dropPartial || !cur ? 0 : cur.offset, total: cur ? cur.total : 0, session: cur ? cur.session : "" });
  }

  // The assembled file is damaged (checksum or size). Instead of throwing the
  // whole copy away, pin the damage to a chunk: re-read the recorded chunks in
  // order and stop at the first one that cannot be read or fails its CRC32.
  // Every verified byte before it is kept and recorded as the new resume point,
  // so the next Open in Kiln re-sends only the tail. Returns the kept offset,
  // or 0 when the damage cannot be pinned (the caller then removes the copy).
  async function rollBackDamaged(cur) {
    let rollback = 0;
    let localized = false;
    try {
      const file = await cur.handle.getFile();
      const fsize = file.size || 0;
      const claimed = Math.max(0, Math.min(Number(cur.rec.loaded) || 0, cur.total));
      const limit = Math.min(claimed, fsize, cur.total);
      const recChunks = (cur.chunks || []).filter((c) => Array.isArray(c) && c.length === 3 && c[1] > 0 && c[0] >= 0 && c[0] + c[1] <= limit);
      if (recChunks.length) {
        const v = await verifyRecordedChunks(file, recChunks, recChunks[0][0], limit);
        rollback = Math.max(0, Math.min(limit, v.at));
        // A bad chunk, a short file, or a receipt that does not reach the
        // claimed end all say where the trustworthy bytes stop.
        localized = v.bad || limit < claimed || rollback < limit;
      }
    } catch { localized = false; }
    if (!localized || !(rollback > 0)) return 0;
    const kept = (cur.chunks || []).filter((c) => Array.isArray(c) && c.length === 3 && c[0] + c[1] <= rollback);
    cur.rec.loaded = rollback;
    cur.rec.safe = Math.max(0, Math.min(rollback, typeof cur.rec.safe === "number" ? cur.rec.safe : 0));
    cur.rec.chunks = kept;
    cur.rec.at = Date.now();
    writePendingImport(cur.rec);
    return rollback;
  }

  async function completeImport(cur, origin) {
    if (active !== cur) return;
    detachAbort(cur);
    active = null;
    try { clearTimeout(cur.idleTimer); } catch { /* ignore */ }
    try { cur.lock?.release(); } catch { /* ignore */ }
    const sink = cur.sink;
    cur.sink = null;
    // 1. Finish the file and check its size.
    try {
      if (sink) await sink.close();
      const file = await cur.handle.getFile();
      if ((file.size || 0) !== cur.total) throw new Error(`the stored file is ${formatSize(file.size || 0)} instead of ${formatSize(cur.total)}.`);
    } catch (err) {
      // A size mismatch means the partial file cannot be trusted; start clean next time.
      if (sink) { try { sink.terminate(); } catch { /* gone */ } }
      await failImport({ ...cur, sink: null }, err, true);
      return;
    }
    // 2. Whole-file checksum against the one the training session sent (if it
    //    sent one). Only a hash that was actually computed and differs deletes
    //    the file (quarantine). A hash that could not be computed is not
    //    corruption: the finished copy is kept and saved with a warning after
    //    checking its size and GGUF header, so a browser quirk can never wipe a
    //    completed model. The hash streams the file in 1 MB slices (worker or
    //    main thread), never holding the whole model in memory.
    let checksumState = "";
    let checksumNote = "";
    if (cur.sha256) {
      let hashErr = "";
      const tryHash = async (hasher) => {
        if (!hasher) return "";
        try {
          const r = await hasher.hash();
          const h = String((r && r.sha256) || "").toLowerCase();
          if (/^[0-9a-f]{64}$/.test(h)) return h;
          hashErr = "the hasher returned no checksum";
        } catch (err) { hashErr = String((err && err.message) || err); }
        return "";
      };
      let actual = "";
      if (sink) {
        actual = await tryHash(sink);
        try { sink.terminate(); } catch { /* gone */ }
      }
      if (!actual) {
        // Second chance: hash the closed file on the main thread straight from OPFS.
        if (typeof diagLog === "function") diagLog("import.hash.retry", { error: hashErr.slice(0, 120) });
        actual = await tryHash(mainImportSink(cur.handle, false));
      }
      if (actual && actual !== cur.sha256) {
        if (typeof diagLog === "function") diagLog("import.hash.mismatch", { got: actual.slice(0, 12), want: cur.sha256.slice(0, 12) });
        // Try to keep the verified prefix: the receipt rolls back to the first
        // damaged chunk and the next Open in Kiln re-sends only the tail.
        let rollback = 0;
        try { rollback = await rollBackDamaged(cur); } catch { rollback = 0; }
        if (rollback > 0) {
          endUi();
          const why = `its checksum did not match the one the training session sent. The copy was kept and rolled back to ${formatSize(rollback)} \u2014 the first damaged part \u2014 so the next Open in Kiln repairs only the rest instead of starting over.`;
          setNotice(`${cur.label}.gguf did not pass its checksum check: ${why}`, "warn");
          notifyTrain({ type: "KILN_IMPORT_DONE", ok: false, error: "Checksum mismatch: " + why, name: cur.label, offset: rollback, total: cur.total, session: cur.session, checksum: "mismatch" });
          return;
        }
        // The damage cannot be pinned to a chunk: remove the copy so the next
        // attempt starts clean.
        try { await dropSaveTarget(cur.target); } catch { /* already gone */ }
        clearPendingImport(cur.target.file);
        endUi();
        const why = "its checksum did not match the one the training session sent, so the damaged copy was removed.";
        setNotice(`${cur.label}.gguf did not pass its checksum check: ${why} Press Open in Kiln on the Train tab to send it again, or use Download .gguf there.`, "warn");
        notifyTrain({ type: "KILN_IMPORT_DONE", ok: false, error: "Checksum mismatch: " + why, name: cur.label, offset: 0, total: cur.total, session: cur.session, checksum: "mismatch" });
        return;
      }
      if (actual) {
        checksumState = "verified";
      } else {
        checksumState = "unchecked";
        if (typeof diagLog === "function") diagLog("import.hash.unavailable", { error: hashErr.slice(0, 120) });
        let magicOk = false;
        try {
          const head = new Uint8Array(await (await cur.handle.getFile()).slice(0, 4).arrayBuffer());
          magicOk = head.length === 4 && head[0] === 0x47 && head[1] === 0x47 && head[2] === 0x55 && head[3] === 0x46;
        } catch { magicOk = false; }
        checksumNote = magicOk
          ? "Kiln could not recompute this model's checksum in this browser, so it was saved unchecked — the file has the right size and starts with the GGUF header."
          : "Kiln could not recompute this model's checksum in this browser, so it was saved unchecked — the file has the right size, but its header did not look like a GGUF. Ask it one test question before keeping it.";
      }
    } else if (sink) {
      try { sink.terminate(); } catch { /* gone */ }
    }
    // 3. Register the checked file under Your models.
    let saved = null;
    try {
      saved = await finishSaveTarget(cur.target, cur.total);
      clearPendingImport(cur.target.file);
      await refreshMyModels();
      // refreshMyModels reloads the manifest from storage; keep the fresh row
      // so the trained system prompt is attached to the entry the UI holds.
      saved = state.myModels[0] || saved;
    } catch (err) {
      await failImport({ ...cur, sink: null }, err, false);
      return;
    }
    endUi();
    notifyTrain({ type: "KILN_IMPORT_DONE", ok: true, bytes: saved.bytes || cur.total, name: saved.name, session: cur.session, checksum: checksumState });
    rememberTrainedPrompt(saved, cur.sys);
    openSheet();
    toast(`${saved.name}.gguf saved from Kiln Studio!`);
    const savedNote = `${saved.name} is saved in Kiln (${formatSize(saved.bytes)}) and listed under Your models — it works without Colab, even offline.`;
    if (checksumNote) setNotice(savedNote + " " + checksumNote, "warn", sysAction(saved));
    else setNotice(savedNote, "ok", sysAction(saved));
  }

  // Same-origin tab coordination: only one Kiln Chat tab writes an import at a
  // time. Web Locks stays inside this origin (never used across the Colab
  // tunnel) and is skipped quietly when the browser does not support it.
  function takeImportLock() {
    return new Promise((resolve) => {
      let settled = false, releaseFn = null, timer = 0;
      const finish = (v) => { if (settled) return; settled = true; clearTimeout(timer); resolve(v); };
      try {
        if (typeof navigator === "undefined" || !navigator.locks || typeof navigator.locks.request !== "function") {
          finish({ ok: true, release() {} });
          return;
        }
        const held = new Promise((r) => { releaseFn = r; });
        // Never let a missing callback stall the import: after 1.5 s go ahead
        // unlocked (the receipt + checksum checks still protect the file).
        timer = setTimeout(() => finish({ ok: true, release() { try { releaseFn?.(); } catch { /* ignore */ } } }), 1500);
        navigator.locks.request("kiln-import", { ifAvailable: true }, (lock) => {
          if (!lock) { finish({ ok: false, release() {} }); return null; }
          finish({ ok: true, release() { try { releaseFn?.(); } catch { /* ignore */ } } });
          return held;
        }).catch(() => finish({ ok: true, release() { try { releaseFn?.(); } catch { /* ignore */ } } }));
      } catch {
        finish({ ok: true, release() {} });
      }
    });
  }

  async function beginImport(data, origin) {
    const label = cleanModelName(data.name, "My model");
    const sys = cleanTrainedSys(data.sys);
    const session = String(data.session || "");
    const key = String(data.key || "").slice(0, 240) || label;
    const total = Math.floor(Number(data.size) || 0);
    const wantedSha = cleanImportSha(data.sha256);
    // A resumed copy is reused only when it is the SAME model: same key, same
    // size, and (when both sides know it) the same fingerprint. A re-run that
    // produced a different kiln_model.gguf never splices old bytes into a new one.
    const recMatches = (r) => !!r && r.key === key && Number(r.total) === total
      && !(wantedSha && cleanImportSha(r.sha256) && cleanImportSha(r.sha256) !== wantedSha);
    if (!(total > 0)) { refuse("The Train page did not say how large the model is.", origin, label, session); return; }
    if (!device.canSave) {
      refuse("This browser can't keep saved models between visits (private windows often block it).", origin, label, session);
      setNotice("This browser can't keep saved models between visits (private windows often block it). On the Train page, press “Download .gguf” next to kiln_model.gguf instead, then open it under Models → Advanced.", "warn");
      return;
    }
    if (state.busy && !active) {
      refuse("Kiln Chat was busy with another model. Press Open in Kiln again in a moment.", origin, label, session);
      setNotice("Kiln is busy with another model right now, so the model sent from the Train page was not saved. Wait for this to finish, then press Open in Kiln there again.", "warn");
      return;
    }
    // A new BEGIN replaces whatever was in flight; its bytes were already
    // recorded after the last acknowledged chunk.
    if (active) {
      const prevSink = active.sink;
      active.sink = null;
      if (prevSink) {
        try {
          const safe = await prevSink.abort();
          if (Number(safe) > active.safe) active.safe = Math.min(active.offset, Number(safe));
        } catch { /* already gone */ }
      }
      active.rec.loaded = active.offset;
      active.rec.safe = Math.max(0, Math.min(active.safe || 0, active.offset));
      active.rec.chunks = active.chunks;
      writePendingImport(active.rec);
      try { clearTimeout(active.idleTimer); } catch { /* ignore */ }
      try { active.lock?.release(); } catch { /* ignore */ }
      active = null;
    }
    let rec = readPendingImport();
    if (rec && !recMatches(rec)) {
      // A partial file for a different model is no longer useful.
      try { const dir = await myModelsDir(false); await dir.removeEntry(rec.file); } catch { /* already gone */ }
      clearPendingImport();
      rec = null;
    }
    // Ask the browser to keep Kiln's storage instead of treating it as evictable
    // cache (may be granted silently; a refusal or missing API is harmless).
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch { /* not supported */ }
    // Check free space early: filling the disk part-way wastes the whole transfer.
    // Only refuse when the browser reports a quota and there is clearly not enough
    // room for the bytes still to come (a resumed import only needs the remainder).
    try {
      let need = total;
      if (recMatches(rec)) need = Math.max(0, total - Math.min(Number(rec.loaded) || 0, total));
      const est = navigator.storage?.estimate ? await navigator.storage.estimate() : null;
      if (est && typeof est.quota === "number" && est.quota > 0) {
        const free = Math.max(0, est.quota - (Number(est.usage) || 0));
        if (typeof diagLog === "function") diagLog("import.space", { freeMb: Math.round(free / 1e6), needMb: Math.round(need / 1e6) });
        if (need > 0 && free < need) {
          refuse(`Not enough storage for this model: this browser reports about ${formatSize(free)} free, but ${formatSize(need)} more is needed. Remove a model you no longer use from Your models, then press Open in Kiln again.`, origin, label, session);
          setNotice(`Couldn't save ${label}.gguf from the Train page: this browser reports about ${formatSize(free)} free for Kiln, but the model needs ${formatSize(need)} more. Remove a model you no longer use from Your models, then press Open in Kiln again on the Train tab.`, "warn");
          return;
        }
      }
    } catch { /* storage estimate unavailable: just try */ }
    const lock = await takeImportLock();
    if (!lock.ok) {
      refuse("Another Kiln tab is already saving a model.", origin, label, session);
      setNotice("Another Kiln tab is already saving a model to Kiln. Wait for that transfer to finish (or close that tab), then press Open in Kiln on the Train tab again.", "warn");
      return;
    }
    let target = null, sink = null, offset = 0, resumed = false, chunks = [], rolledBack = false;
    if (recMatches(rec)) {
      try {
        const dir = await myModelsDir(false);
        const handle = await dir.getFileHandle(rec.file);
        const file = await handle.getFile();
        const fsize = file.size || 0;
        let headOk = false;
        if (fsize >= 4) {
          try {
            const h4 = new Uint8Array(await file.slice(0, 4).arrayBuffer());
            headOk = h4.length === 4 && h4[0] === 0x47 && h4[1] === 0x47 && h4[2] === 0x55 && h4[3] === 0x46;
          } catch { headOk = false; }
        }
        if (fsize > 0 && !headOk) {
          // Resume-safe prefix check: a partial that no longer starts with the
          // GGUF header is quarantined, and the copy starts again from byte 0.
          try { await dir.removeEntry(rec.file); } catch { /* already gone */ }
          clearPendingImport();
          rec = null;
        } else if (fsize > 0 && fsize <= total) {
          // Resume from the last byte that is both recorded AND on disk. The
          // receipt's `safe` field is the flushed prefix, honest even after a
          // sudden reload: bytes after it may have been lost, so each recorded
          // chunk past it is re-read and checked against its CRC32, and the
          // offset rolls back to the first damaged chunk. Receipts from older
          // builds have no `safe` field, so nothing in them is trusted unchecked.
          const claimed = Math.max(0, Math.min(Number(rec.loaded) || 0, total));
          const limit = Math.min(claimed, fsize);
          const safe = typeof rec.safe === "number" && isFinite(rec.safe) && rec.safe >= 0
            ? Math.min(Math.floor(rec.safe), limit) : 0;
          const all = (rec.chunks || []).filter((c) => Array.isArray(c) && c.length === 3 && c[0] >= 0 && c[1] > 0 && c[0] + c[1] <= limit);
          offset = safe;
          if (limit > safe) {
            const tail = all.filter((c) => c[0] + c[1] > safe);
            if (tail.length) {
              const v = await verifyRecordedChunks(file, tail, safe, limit);
              offset = Math.max(safe, Math.min(limit, v.at));
            }
          }
          chunks = all.filter((c) => c[0] + c[1] <= offset);
          rolledBack = offset < claimed;
          target = { id: rec.id, file: rec.file, dir, handle, rawName: label };
          resumed = offset > 0 || rolledBack;
          // The worker starts its safe prefix at `offset`: everything before it
          // is either flushed or just verified, everything after it is resent.
          if (offset < total) sink = await openImportSink({ file: rec.file, keep: true, handle, total, flushedAt: offset });
        }
      } catch { target = null; sink = null; offset = 0; resumed = false; chunks = []; rolledBack = false; }
    }
    if (!target) {
      clearPendingImport();
      try {
        target = await beginSaveTarget(label);
        sink = await openImportSink({ file: target.file, keep: false, handle: target.handle, total, flushedAt: 0 });
      } catch (err) {
        if (sink) await stopSink(sink, "abort");
        try { lock.release(); } catch { /* ignore */ }
        refuse(friendlyError(err), origin, label, session);
        setNotice(`Couldn't start saving the model from the Train page: ${friendlyError(err)}`, "warn");
        return;
      }
      offset = 0;
      resumed = false;
      chunks = [];
    }
    // `safe` is the byte offset up to which the file is flushed to disk. It
    // starts at the verified resume point and only moves ahead when the writer
    // reports a flush; the receipt stores both `loaded` and `safe`.
    const cur = {
      key, session, label, sys, total, target, lock, handle: target.handle, sink, offset, safe: offset, resumed, lastNotify: 0, chunks,
      sha256: wantedSha || (rec && rec.key === key ? cleanImportSha(rec.sha256) : ""),
      rec: { v: 2, key, id: target.id, file: target.file, loaded: offset, safe: offset, total, name: label, sys, sha256: wantedSha || (rec && rec.key === key ? cleanImportSha(rec.sha256) : ""), chunks, at: Date.now() },
    };
    active = cur;
    writePendingImport(cur.rec);
    armImportIdle(cur);
    beginUi(label, total, session);
    // The loader's Cancel button aborts this controller: pause the import,
    // keep the bytes already in OPFS, and tell the Train tab to stop sending.
    cur.controller = state.load.controller;
    cur.onAbort = () => { if (active === cur) failImport(cur, new Error("saving was cancelled in Kiln Chat."), false).catch(() => {}); };
    cur.controller.signal.addEventListener("abort", cur.onAbort, { once: true });
    pushProgress(cur, true);
    if (offset >= total) {
      // Every byte was already written before the link dropped: finish now.
      await completeImport(cur, origin);
      return;
    }
    replyTrain({ type: "KILN_IMPORT_READY", session, offset, total, resumed, rolledBack, chunks: chunks.length, sha256: cur.sha256 ? "checked" : "", name: label }, origin);
  }

  // Write one chunk at its byte offset, record its receipt, then acknowledge
  // how many bytes are safely stored. The Train page keeps at most one chunk
  // ahead (prefetched, not yet sent), so only a couple of chunks are ever in memory.
  async function takeImportChunk(data, origin) {
    const cur = active;
    const session = String(data.session || "");
    if (!cur || (session && session !== cur.session)) return; // stale chunk from an older tab
    const buf = data.data;
    const isBuffer = buf instanceof ArrayBuffer || (buf && ArrayBuffer.isView(buf));
    if (!isBuffer) {
      await failImport(cur, new Error("the model chunk could not be read."), false);
      return;
    }
    const len = buf.byteLength;
    const want = Number(data.offset) || 0;
    if (want !== cur.offset) {
      // A retry from a stale offset: tell the sender exactly where to continue.
      replyTrain({ type: "KILN_IMPORT_ACK", session: cur.session, offset: cur.offset, total: cur.total, resync: true }, origin);
      return;
    }
    if (len <= 0 || len > IMPORT_MAX_CHUNK || cur.offset + len > cur.total) {
      await failImport(cur, new Error("the Train page sent an invalid chunk."), false);
      return;
    }
    // Byte 0 of a fresh transfer must be the GGUF header: a wrong artifact is
    // refused before hundreds of MB move through the tunnel (a resumed copy
    // already passed this check when its first chunk landed).
    if (cur.offset === 0 && len >= 4) {
      const head = buf instanceof ArrayBuffer ? new Uint8Array(buf, 0, 4) : new Uint8Array(buf.buffer, buf.byteOffset, 4);
      if (head[0] !== 0x47 || head[1] !== 0x47 || head[2] !== 0x55 || head[3] !== 0x46) {
        await failImport(cur, new Error("the file the Train page sent is not a GGUF model (its header is missing)."), true);
        return;
      }
    }
    // The receipt checksum is taken before the buffer is transferred to the writer.
    let crc = 0;
    try { crc = importCrc32(buf instanceof ArrayBuffer ? new Uint8Array(buf) : new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength)); } catch { crc = 0; }
    let wroteSafe = 0;
    try {
      const wrote = await cur.sink.write(cur.offset, buf);
      wroteSafe = Math.max(0, Math.min(cur.offset + len, Number(wrote && wrote.safe) || 0));
    } catch (err) {
      await failImport(cur, err, false);
      return;
    }
    cur.chunks.push([cur.offset, len, crc]);
    if (cur.chunks.length > IMPORT_RECEIPT_MAX) cur.chunks.shift();
    cur.offset += len;
    // Only bytes the writer says are flushed count as safe in the receipt; the
    // rest is re-checked against its chunk CRC on the next resume.
    if (wroteSafe > cur.safe) cur.safe = wroteSafe;
    cur.rec.loaded = cur.offset;
    cur.rec.safe = Math.max(0, Math.min(cur.safe, cur.offset));
    cur.rec.chunks = cur.chunks;
    cur.rec.at = Date.now();
    writePendingImport(cur.rec);
    armImportIdle(cur);
    replyTrain({ type: "KILN_IMPORT_ACK", session: cur.session, offset: cur.offset, total: cur.total }, origin);
    if (cur.offset >= cur.total) {
      await completeImport(cur, origin);
      return;
    }
    pushProgress(cur, false);
  }

  window.addEventListener("message", async (event) => {
    const data = event.data;
    if (!data || typeof data !== "object") return;
    if (window.opener && event.source !== window.opener) return;
    const origin = event.origin && event.origin !== "null" ? event.origin : "*";
    if (event.origin && event.origin !== "null") lastOrigin = event.origin;
    if (data.type === "KILN_IMPORT_BEGIN") { await beginImport(data, origin); return; }
    if (data.type === "KILN_IMPORT_CHUNK") { await takeImportChunk(data, origin); return; }
    // Heartbeat / liveness check from the Train page: answer at once with the
    // current stored offset so the sender can tell "still writing" from "gone".
    if (data.type === "KILN_IMPORT_PING") {
      const session = String(data.session || "");
      if (active && (!session || session === active.session)) {
        replyTrain({ type: "KILN_IMPORT_ACK", session: active.session, offset: active.offset, total: active.total, ping: true }, origin);
      } else {
        // Keep the pending receipt: the next BEGIN resumes from it (a reloaded
        // Chat tab must not throw away a partial that is still resumable).
        replyTrain({ type: "KILN_IMPORT_DONE", ok: false, error: "Kiln Chat is no longer receiving this model. Press Open in Kiln again on the Train tab to resume.", name: "", offset: 0, session, ping: true }, origin);
      }
      return;
    }
    if (data.type !== "KILN_IMPORT_GGUF") return;
    // Older Train tabs: one whole Blob. Still streamed to OPFS in 4 MB slices.
    const blob = data.blob;
    const label = cleanModelName(data.name, "My model");
    const sys = cleanTrainedSys(data.sys);
    if (!(blob instanceof Blob) || !blob.size) {
      notifyTrain({ type: "KILN_IMPORT_DONE", ok: false, error: "The Train page sent an empty model file.", name: label });
      setNotice("The Train page sent an empty model file. Press Open in Kiln there again, or press Download next to kiln_model.gguf.", "warn");
      return;
    }
    if (!device.canSave) {
      notifyTrain({ type: "KILN_IMPORT_DONE", ok: false, error: "This browser can't keep saved models between visits.", name: label });
      setNotice("This browser can't keep saved models between visits (private windows often block it). On the Train page, press “Download .gguf” next to kiln_model.gguf instead, then open it under Models → Advanced.", "warn");
      return;
    }
    if (state.busy) {
      notifyTrain({ type: "KILN_IMPORT_DONE", ok: false, error: "Kiln Chat was busy with another model. Press Open in Kiln again in a moment.", name: label });
      setNotice("Kiln is busy with another model right now, so the model sent from the Train page was not saved. Wait for this to finish, then press Open in Kiln there again.", "warn");
      return;
    }
    const total = blob.size || 0;
    beginUi(label, total, "");
    let saved = null;
    try {
      if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
      await saveStreamToApp(blob, total, label);
      await refreshMyModels();
      saved = state.myModels[0] || null;
      if (saved) notifyTrain({ type: "KILN_IMPORT_DONE", ok: true, bytes: saved.bytes, name: saved.name });
      else notifyTrain({ type: "KILN_IMPORT_DONE", ok: false, error: "The model could not be stored.", name: label });
    } catch (err) {
      console.error(err);
      notifyTrain({ type: "KILN_IMPORT_DONE", ok: false, error: friendlyError(err), name: label });
      setNotice(`Couldn't save the model sent by the Train page: ${friendlyError(err)}`, "warn");
    } finally {
      endUi();
    }
    if (saved) {
      rememberTrainedPrompt(saved, sys);
      openSheet();
      toast(`${saved.name}.gguf saved from Kiln Studio!`);
      setNotice(`${saved.name} is saved in Kiln (${formatSize(saved.bytes)}) and listed under Your models — it works without Colab, even offline.`, "ok", sysAction(saved));
    }
  });
  try { if (window.opener) window.opener.postMessage({ type: "KILN_READY" }, "*"); } catch { /* opener already gone */ }
}

async function openMyModel(entry) {
  if (state.busy) return;
  if (!confirmHeavy({ plain: `${entry.name}.gguf`, bytes: entry.bytes || 0 })) return;
  closeSheet();
  await disposeEngine();
  state.busy = "loading";
  state.load = { id: null, name: entry.name, fromCache: false, local: true, myId: entry.id, controller: null };
  renderAll();
  const engine = engineInstance();
  try {
    const dir = await myModelsDir(false);
    const handle = await dir.getFileHandle(entry.file);
    const file = await handle.getFile();
    const lim = limitFor(file.size || entry.bytes);
    await openWithMemoryOptions((opts) => engine.wllama.loadModel([file], opts), lim);
    engine.local = { name: `${entry.name}.gguf`, bytes: file.size || entry.bytes, myId: entry.id };
    engine.limits = lim;
    engine.modelId = null;
    state.trainedSys = entry.sys && entry.useSys ? entry.sys : "";
    setNotice("");
    toast(`${entry.name} is open. It is saved in Kiln, so it works without Colab.`);
    if (entry.sys) {
      if (entry.useSys) {
        setNotice("Using the trained system prompt this model was fine-tuned with. Start a new chat or ask again for fresh answers.", "ok");
      } else {
        setNotice(`${entry.name} was trained with a custom system prompt. Kiln Chat normally uses its own, so answers may differ.`, "ok", sysAction(entry));
      }
    }
  } catch (err) {
    console.error(err);
    await disposeEngine();
    if (err && err.name === "NotFoundError") {
      state.myModels = state.myModels.filter((m) => m.id !== entry.id);
      saveMyModels();
      setNotice(`${entry.name} is no longer in this browser's storage. Save it again from the Train page, or pick a model from the list.`, "warn");
    } else {
      setNotice(`Couldn't open ${entry.name}: ${friendlyError(err)}`, "warn");
    }
  } finally {
    state.busy = null;
    state.load = null;
    renderAll();
  }
}

async function removeMyModel(entry) {
  if (state.busy) return;
  if (!confirm(`Remove “${entry.name}” from Kiln? It stays in this browser only, so you would need to save it again to chat with it later.`)) return;
  try {
    const dir = await myModelsDir(false);
    await dir.removeEntry(entry.file);
  } catch { /* already gone */ }
  if (state.engine?.local?.myId === entry.id) await disposeEngine();
  state.myModels = state.myModels.filter((m) => m.id !== entry.id);
  saveMyModels();
  toast(`Removed ${entry.name} from this device.`);
  renderAll();
  if (!sheet.hidden) renderModels();
}

// Arrives from the Train page's fallback link after a finished run:
// index.html?keep=<model file url>&name=<run title>. The link is stripped
// from the address bar straight away so a reload doesn't download again.
async function saveFromTrainLink() {
  let url = "", name = "", sys = "";
  try {
    const params = new URLSearchParams(location.search);
    url = params.get("keep") || "";
    name = params.get("name") || "";
    sys = params.get("sys") || "";
    if (url) history.replaceState(null, "", location.pathname + location.hash);
  } catch { return; }
  if (!url) return;
  if (!/^https?:\/\//i.test(url)) {
    setNotice("That save link isn't valid. Open the Train page, finish a run, and press Open in Kiln again.", "warn");
    return;
  }
  if (!device.canSave) {
    setNotice("This browser can't keep saved models between visits (private windows often block it). On the Train page, press Download next to kiln_model.gguf instead, then open it under Models → Advanced.", "warn");
    return;
  }
  if (state.busy) return;
  const label = cleanModelName(name, "My model");
  state.busy = "loading";
  state.load = { id: null, name: label, fromCache: false, local: false, mode: "save", controller: new AbortController(), samples: [] };
  state.progress.delete("__save__");
  renderAll();
  let saved = null;
  try {
    if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
    await downloadToApp(url, label, { signal: state.load.controller.signal });
    await refreshMyModels();
    saved = state.myModels[0] || null;
  } catch (err) {
    const aborted = state.load?.controller?.signal.aborted || err?.name === "AbortError";
    console.error(err);
    if (aborted) setNotice("Saving cancelled. Nothing was kept.", "ok");
    else if (/fetch|network|load failed/i.test(String(err?.message || err))) {
      setNotice("Couldn't reach the training session. Is the Colab tab still running? Start the notebook again, wait for the finished run, and press Open in Kiln while it is open.", "warn");
    } else setNotice(`Couldn't save the model: ${friendlyError(err)}`, "warn");
  } finally {
    state.busy = null;
    state.load = null;
    state.progress.delete("__save__");
    renderAll();
  }
  if (saved) {
    rememberTrainedPrompt(saved, sys);
    openSheet();
    setNotice(`${saved.name} is saved in Kiln (${formatSize(saved.bytes)}) and listed under Your models — it works without Colab, even offline.`, "ok", sysAction(saved));
  }
}

/* ---------- Chat ---------- */
function newChat() {
  if (state.busy === "generating") return;
  state.currentId = null;
  saveCurrent();
  closeSidebar();
  renderAll();
  focusInput();
}

function selectChat(id) {
  if (state.busy === "generating") return;
  state.currentId = id;
  saveCurrent();
  closeSidebar();
  renderAll();
  scrollBottom(true);
}

function deleteChat(id) {
  if (state.busy === "generating") return;
  state.chats = state.chats.filter((c) => c.id !== id);
  if (state.currentId === id) { state.currentId = null; saveCurrent(); }
  saveChats();
  renderAll();
}

function ensureChat() {
  let chat = currentChat();
  if (!chat) {
    chat = {
      id: `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
      title: "New chat",
      messages: [],
      updatedAt: Date.now(),
    };
    state.chats.unshift(chat);
    state.currentId = chat.id;
    saveCurrent();
  }
  return chat;
}

function autoGrow() {
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 168)}px`;
}

function focusInput({ silent = false } = {}) {
  if (window.matchMedia("(max-width: 960px)").matches && !silent) return;
  input.focus({ preventScroll: true });
}

function prefill(text) {
  input.value = text;
  autoGrow();
  focusInput({ silent: true });
}

function scrollBottom(force = false) {
  if (!force) return;
  requestAnimationFrame(() => { stage.scrollTop = stage.scrollHeight; });
}
function followStream() {
  const near = stage.scrollHeight - stage.scrollTop - stage.clientHeight < 140;
  if (near) stage.scrollTop = stage.scrollHeight;
}

async function send(rawText) {
  const text = rawText.trim();
  if (!text || state.busy === "generating") return;
  if (!isModelReady()) {
    input.value = "";
    autoGrow();
    openSheet();
    prefill(text);
    setNotice("Pick a model first. Downloading a small one takes a minute, then this message is ready to send.", "ok");
    return;
  }
  const chat = ensureChat();
  if (!chat.messages.length) {
    const flat = text.replace(/\s+/g, " ");
    chat.title = flat.length > 46 ? `${flat.slice(0, 46).trimEnd()}…` : flat;
  }
  chat.messages.push({ role: "user", content: text });
  chat.messages.push({ role: "assistant", content: "", pending: true });
  chat.updatedAt = Date.now();
  input.value = "";
  autoGrow();
  setNotice("");
  saveChats();
  renderAll();
  scrollBottom(true);
  await generate(chat);
}

// Engines and versions differ slightly in what a streamed piece looks like:
// an OpenAI-style delta, a finished message, a plain string or just text.
// Read the text out of whichever shape arrives instead of assuming one.
function chunkText(chunk) {
  if (chunk == null) return "";
  if (typeof chunk === "string") return chunk;
  if (Array.isArray(chunk)) return chunk.map(chunkText).join("");
  const choice = chunk.choices?.[0];
  const candidates = [
    choice?.delta?.content,
    choice?.message?.content,
    choice?.text,
    chunk.delta?.content,
    chunk.message?.content,
    chunk.content,
    chunk.text,
    chunk.token,
    chunk.response,
  ];
  for (const value of candidates) if (typeof value === "string" && value) return value;
  return "";
}

function chunkError(chunk) {
  if (!chunk || typeof chunk !== "object") return null;
  const err = chunk.error;
  if (!err) return null;
  if (typeof err === "string") return err;
  return err.message || "The model returned an error.";
}

function modelBytes(engine) {
  return engine?.local?.bytes || modelById(engine?.modelId)?.bytes || 0;
}
function replyLimits(engine) {
  if (engine?.limits) return engine.limits;
  return limitFor(modelBytes(engine));
}
// Generation settings. Tiny models drift easily, so they sample less freely;
// small models up to about 1.7 GB get a steadier preset than larger ones.
// repeat_last_n: 64 and penalty_freq: 0.1 widen the anti-loop penalty: a small
// fine-tune that learned lots of Markdown can otherwise repeat "**" forever.
function samplingFor(bytes) {
  if (bytes < 200e6) {
    return { system: TINY_SYSTEM_PROMPT, temperature: 0.4, top_p: 0.9, top_k: 30, repeat_penalty: 1.15, repeat_last_n: 64, penalty_freq: 0.1 };
  }
  if (bytes <= 1.2e9) {
    return { system: SYSTEM_PROMPT, temperature: 0.35, top_p: 0.9, top_k: 30, repeat_penalty: 1.15, repeat_last_n: 64, penalty_freq: 0.1 };
  }
  return { system: SYSTEM_PROMPT, temperature: 0.7, top_p: 0.9, top_k: 40, repeat_penalty: 1.08, repeat_last_n: 64, penalty_freq: 0.1 };
}

/* ---------- Reference notes: small text files the model may quote ---------- */
// Notes stay in this browser (localStorage, never uploaded). For each question
// the few most relevant ~300-character pieces are put into the system prompt.
// Matching is plain keyword scoring (no embeddings), so it is instant and
// private; it works best when the question uses words that appear in the note.
function loadNotes() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS_NOTES) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((n) => n && typeof n.name === "string" && typeof n.text === "string" && n.text.trim())
      .slice(0, NOTES_MAX_FILES)
      .map((n, i) => ({ id: typeof n.id === "string" ? n.id : `n${i}${Date.now().toString(36)}`, name: n.name.slice(0, 60), text: n.text.slice(0, NOTES_MAX_EACH) }));
  } catch {
    return [];
  }
}
function saveNotes() {
  try {
    localStorage.setItem(LS_NOTES, JSON.stringify(state.notes.map(({ id, name, text }) => ({ id, name, text }))));
  } catch {
    /* storage full: the notes stay for this visit */
  }
}
function loadDeepCheck() {
  try { return localStorage.getItem(LS_DEEP) === "1"; } catch { return false; }
}
function renderDeepCheck() {
  if (!deepCheckBtn) return;
  deepCheckBtn.setAttribute("aria-pressed", state.deepCheck ? "true" : "false");
  deepCheckBtn.classList.toggle("is-on", !!state.deepCheck);
  deepCheckBtn.title = state.deepCheck
    ? "Deep Check is on: after each reply, the model reviews and rewrites its answer (about twice as long). Press to turn off."
    : "Deep Check is off. Press to have the model review and rewrite every reply (slower, usually a little better).";
}
function noteWords(text) {
  return String(text || "").toLowerCase().match(/[a-z0-9]{2,}|[\u00c0-\u024f]{2,}|[\u4e00-\u9fff]/g) || [];
}
function splitLongText(text, size = 320) {
  const out = [];
  let rest = String(text || "").trim();
  while (rest.length > size) {
    const window = rest.slice(0, size);
    let cut = 0;
    const sentence = window.match(/^[\s\S]*[.!?。！？](?=\s|$)/);
    if (sentence && sentence[0].length >= size * 0.4) cut = sentence[0].length;
    else {
      cut = window.lastIndexOf(" ");
      if (cut < size * 0.4) cut = size;
    }
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out;
}
function chunksOf(text) {
  const clean = String(text || "").replace(/\r\n?/g, "\n").replace(/[ \t]+/g, " ").trim();
  if (!clean) return [];
  const chunks = [];
  let cur = "";
  for (const para of clean.split(/\n{2,}/)) {
    for (const piece of splitLongText(para.replace(/\n/g, " "))) {
      if (!piece) continue;
      if (cur && cur.length + piece.length + 1 > 420) { chunks.push(cur); cur = ""; }
      cur = cur ? `${cur}\n${piece}` : piece;
    }
  }
  if (cur) chunks.push(cur);
  return chunks;
}
function noteChunks(note) {
  if (!note._chunks) note._chunks = chunksOf(note.text).map((text) => ({ name: note.name, text, words: noteWords(text) }));
  return note._chunks;
}
// Rank note pieces against the question with a small IDF-weighted keyword score
// and return at most `limit` pieces that fit in `budget` characters.
function bestNotes(question, budget, limit = 3) {
  const pieces = [];
  for (const note of state.notes) for (const piece of noteChunks(note)) pieces.push(piece);
  if (!pieces.length) return [];
  const asked = [...new Set(noteWords(question))];
  if (!asked.length) return [];
  const seen = pieces.map((p) => new Set(p.words));
  const df = new Map();
  for (const word of asked) {
    let n = 0;
    for (const s of seen) if (s.has(word)) n += 1;
    df.set(word, n);
  }
  const N = pieces.length;
  const scored = [];
  for (const piece of pieces) {
    let score = 0;
    for (const word of asked) {
      const tf = piece.words.filter((w) => w === word).length;
      if (!tf) continue;
      const d = df.get(word) || 0;
      score += Math.log(1 + (N - d + 0.5) / (d + 0.5)) * (tf / (tf + 0.8));
    }
    if (score > 0) scored.push({ name: piece.name, text: piece.text, score });
  }
  scored.sort((a, b) => b.score - a.score);
  const picked = [];
  let used = 0;
  for (const piece of scored) {
    if (picked.length >= limit) break;
    if (picked.length && used + piece.text.length > budget) break;
    picked.push({ name: piece.name, text: piece.text });
    used += piece.text.length;
  }
  return picked;
}
function renderNotes() {
  if (!notesBar) return;
  notesBar.replaceChildren();
  notesBar.hidden = !state.notes.length;
  if (!state.notes.length) return;
  const label = make("span", "notes-label");
  label.textContent = state.notes.length === 1 ? "Note for the model" : "Notes for the model";
  notesBar.append(label);
  for (const note of state.notes) {
    const chipEl = make("span", "note-chip");
    chipEl.title = `${note.name} · ${note.text.length.toLocaleString()} characters — kept in this browser`;
    const name = make("span", "note-name");
    name.textContent = note.name;
    const remove = make("button", "note-remove");
    remove.type = "button";
    remove.setAttribute("aria-label", `Remove note ${note.name}`);
    remove.textContent = "×";
    remove.addEventListener("click", () => {
      state.notes = state.notes.filter((n) => n.id !== note.id);
      saveNotes();
      renderNotes();
      toast(`${note.name} removed.`);
    });
    chipEl.append(name, remove);
    notesBar.append(chipEl);
  }
}
async function addNoteFiles(files) {
  const list = [...(files || [])];
  if (!list.length) return;
  let added = 0;
  let skipped = 0;
  let total = state.notes.reduce((n, note) => n + note.text.length, 0);
  for (const file of list) {
    const name = String(file.name || "note");
    const looksText = /\.(txt|md|markdown|csv|tsv|json|log)$/i.test(name) || /^text\//.test(file.type || "") || file.type === "application/json";
    if (state.notes.length + added >= NOTES_MAX_FILES || !looksText) { skipped += 1; continue; }
    let text = "";
    try { text = await file.text(); } catch { skipped += 1; continue; }
    text = String(text || "").replace(/^\uFEFF/, "").replace(/\0/g, "").replace(/\r\n?/g, "\n").trim();
    const room = Math.min(NOTES_MAX_EACH, NOTES_MAX_CHARS - total);
    if (!text || room < 40) { skipped += 1; continue; }
    if (text.length > room) text = `${text.slice(0, room).trimEnd()}…`;
    state.notes.push({ id: `n${Date.now().toString(36)}${added}${Math.random().toString(36).slice(2, 6)}`, name: name.slice(0, 60), text });
    total += text.length;
    added += 1;
  }
  if (added) { saveNotes(); renderNotes(); }
  if (added && skipped) toast(`${added} note${added === 1 ? "" : "s"} added; ${skipped} skipped (not a text file, too many notes, or no room left).`);
  else if (added) toast(`${added === 1 ? "Note" : `${added} notes`} added — Kiln will quote ${added === 1 ? "it" : "them"} when a question matches.`);
  else if (skipped) setNotice(`That file can't be a note. Use a plain text file (.txt, .md, .csv or .json), up to ${NOTES_MAX_FILES} notes and ${NOTES_MAX_CHARS.toLocaleString()} characters in all.`, "warn");
}

/* ---------- Deep Check: a second pass that reviews and rewrites a reply ---------- */
const DEEP_CHECK_PROMPT =
  "You are a careful editor. You check another assistant's draft answer and rewrite it so it is correct, clear and complete. " +
  "Fix mistakes, remove anything made up, and keep it about as long as the draft. " +
  "Reply with the improved answer only, with no preamble and no notes about what you changed.";
// It gets only the question and the draft (not the whole thread), trimmed to
// fit the context window, and falls back to the draft if anything goes wrong.
async function deepCheckAnswer(engine, draft, question, limits, signal) {
  const maxDraft = Math.max(300, Math.min(1200, limits.ctx <= 1024 ? 700 : 1200));
  const clip = (text, size) => (text.length > size ? `${text.slice(0, size)}…` : text);
  const params = {
    messages: [
      { role: "system", content: DEEP_CHECK_PROMPT },
      { role: "user", content: `Question: ${clip(question, 400)}\n\nDraft answer:\n${clip(draft, maxDraft)}\n\nRewrite the draft answer.` },
    ],
    max_tokens: limits.maxTokens,
    temperature: 0.2,
    top_p: 0.9,
    top_k: 20,
    repeat_penalty: 1.1,
    repeat_last_n: 64,
    penalty_repeat: 1.1,
    penalty_last_n: 64,
    penalty_freq: 0.1,
    abortSignal: signal,
    stream: false,
  };
  const catalogModel = engine?.modelId ? modelById(engine.modelId) : null;
  if (catalogModel?.chatArgs) params.chat_template_kwargs = { ...catalogModel.chatArgs };
  const res = await engine.wllama.createChatCompletion(params);
  const problem = chunkError(res);
  if (problem) throw new Error(problem);
  return chunkText(res);
}

async function generate(chat) {
  const engine = state.engine;
  const controller = new AbortController();
  state.gen = controller;
  state.busy = "generating";
  // Telemetry for this reply: when it started, when the first word arrived,
  // and how many characters were written (tokens are estimated at 4 per token).
  const startedAt = performance.now();
  let firstAt = 0;
  let genChars = 0;
  let wroteAt = 0; // when the first pass finished writing (Deep Check time is not counted)
  const reply = chat.messages[chat.messages.length - 1];
  const deepCheckOn = !!state.deepCheck;
  // The question this reply answers: the latest user message in the thread.
  let asked = "";
  for (let i = chat.messages.length - 2; i >= 0; i -= 1) {
    if (chat.messages[i].role === "user" && chat.messages[i].content) { asked = String(chat.messages[i].content); break; }
  }
  state.streamEl = threadEl.querySelector(".msg.is-pending .bubble");
  markGenerating(chat.id);
  renderComposer();
  renderChip();
  renderDock();

  // Send only the most recent turns that fit in the model's history budget
  // (see limitFor). The model has to read every character, so older context
  // costs time and memory for very little gain in a thread this long. Failed
  // replies are left out so the model doesn't imitate them.
  const limits = replyLimits(engine);
  const history = [];
  // Reference notes: the few pieces of the attached notes that best match this
  // question go into the system prompt; the history budget shrinks by the same
  // amount so the whole prompt still fits the context window.
  const noteBudget = Math.max(400, Math.min(900, Math.round(limits.history * 0.3)));
  const noteHits = state.notes.length && asked ? bestNotes(asked, noteBudget) : [];
  const notesText = noteHits.length
    ? "\n\nReference notes from the user (use them when the question is about them; quote or paraphrase them, and say when they do not contain the answer):\n"
      + noteHits.map((h) => `[${h.name}]\n${h.text}`).join("\n\n")
    : "";
  if (noteHits.length) reply.notes = [...new Set(noteHits.map((h) => h.name))];
  // Budget in rough tokens (about 4 characters each) and a hard cap on past
  // messages (smaller on phones, where limits.history and limits.ctx are smaller).
  const budget = Math.round(Math.max(800, limits.history - notesText.length) / 4);
  const maxMessages = limits.ctx <= 1024 ? 8 : 12;
  let used = 0;
  const past = chat.messages.slice(0, -1);
  // Templates such as Gemma's require user/assistant turns to alternate.
  // Skipping a failed reply can leave two turns with the same role in a row,
  // so fold them into one message instead of sending an invalid chat.
  const pushTurn = (role, text) => {
    if (history.length && history[0].role === role) {
      history[0] = { role, content: `${text}\n\n${history[0].content}` };
    } else {
      history.unshift({ role, content: text });
    }
  };
  const firstUserIdx = past.findIndex((m) => m.role === "user" && m.content && !m.error);
  let firstKept = false;
  for (let i = past.length - 1; i >= 0; i -= 1) {
    const m = past[i];
    if (!m.content || m.error) continue;
    const text = String(m.content);
    const cost = Math.ceil(text.length / 4);
    const isFirst = i === firstUserIdx;
    if (!isFirst && history.length && (used + cost > budget || history.length >= maxMessages)) break;
    if (isFirst) firstKept = true;
    pushTurn(m.role, text);
    used += cost;
  }
  // Keep the thread's opening question even when the chat is longer than the
  // budget, so the model still knows what the conversation is about.
  if (firstUserIdx >= 0 && !firstKept) {
    const opening = past[firstUserIdx];
    const text = String(opening.content);
    if (!history.length) {
      pushTurn(opening.role, text);
    } else if (history[0].role === opening.role) {
      history[0] = { role: opening.role, content: `${text}\n\n${history[0].content}` };
    } else {
      history.unshift({ role: opening.role, content: text });
    }
  }
  const sampling = samplingFor(modelBytes(engine));
  // A fine-tune can carry the system prompt it was trained with; once applied it
  // replaces the default prompt (the notes text is still appended below).
  const sysText = state.trainedSys || sampling.system;
  const messages = [{ role: "system", content: sysText + notesText }, ...history];
  const params = {
    messages,
    max_tokens: limits.maxTokens,
    temperature: sampling.temperature,
    top_p: sampling.top_p,
    top_k: sampling.top_k,
    repeat_penalty: sampling.repeat_penalty,
    repeat_last_n: sampling.repeat_last_n,
    abortSignal: controller.signal,
  };
  // wllama hands these keys to llama.cpp's sampler. The chat (OpenAI-style) names are
  // repeat_penalty / repeat_last_n; the sampler's own names are penalty_repeat /
  // penalty_last_n / penalty_freq. Send the sampler names too, with the same values,
  // so the penalty applies whichever set a given wllama build reads. If the engine
  // refuses the extra keys, the first request throws and the retry below drops them.
  const aliasParams = {
    penalty_repeat: sampling.repeat_penalty,
    penalty_last_n: sampling.repeat_last_n,
    penalty_freq: sampling.penalty_freq,
  };
  let useAliases = true;
  // Model-specific chat-template switches (e.g. Qwen3's enable_thinking).
  // Only local catalog models carry them; an uploaded GGUF uses its defaults.
  const catalogModel = engine?.modelId ? modelById(engine.modelId) : null;
  if (catalogModel?.chatArgs) params.chat_template_kwargs = { ...catalogModel.chatArgs };

  // A redraw can replace the pending bubble while the model is thinking, so
  // look the bubble up again whenever the reference we kept is off the page.
  const pendingBubble = () => {
    if (!state.streamEl || !state.streamEl.isConnected) {
      state.streamEl = threadEl.querySelector(".msg.is-pending .bubble");
    }
    return state.streamEl;
  };

  let frame = 0;
  const paint = () => {
    if (frame) return;
    const bubble = pendingBubble();
    if (!bubble) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const target = pendingBubble();
      if (target) target.replaceChildren(...renderReply(reply.content, true), makeCaret());
      followStream();
    });
  };

  // On a slow CPU (or a phone) the first word can take a while, and a wedged
  // model never writes one. After a wait, say so in the bubble and the dock
  // rather than leaving "Thinking" up forever with no explanation.
  let slowTimer = setTimeout(() => {
    if (reply.content) return;
    const bubble = pendingBubble();
    if (bubble) {
      const note = make("span", "slow-note");
      note.textContent = " Still working — this model is slow to start on this device. You can press the stop button and try a smaller one.";
      const label = make("span", "thinking");
      label.textContent = "Still working…";
      bubble.replaceChildren(label, note, caretEl());
    }
    if (state.busy === "generating") dockMeta.textContent = "Still waiting for the first word — slow models can take a while on a CPU…";
  }, 30000);
  const ready = () => {
    if (slowTimer) { clearTimeout(slowTimer); slowTimer = 0; }
  };

  try {
    // 1. Stream the reply. This is the normal path: text shows up as it is written.
    let stream;
    try {
      stream = await engine.wllama.createChatCompletion({ ...params, ...(useAliases ? aliasParams : {}), stream: true });
    } catch (startErr) {
      if (!useAliases || controller.signal.aborted) throw startErr;
      // The engine did not accept the sampler-style penalty names: keep chatting
      // with the OpenAI-style ones only.
      useAliases = false;
      diagLog("sampling.aliasRetry", { error: String(startErr && startErr.message || startErr).slice(0, 120) });
      stream = await engine.wllama.createChatCompletion({ ...params, stream: true });
    }
    for await (const chunk of stream) {
      const problem = chunkError(chunk);
      if (problem) throw new Error(problem);
      const delta = chunkText(chunk);
      if (delta) {
        ready();
        if (!firstAt) firstAt = performance.now();
        genChars += delta.length;
        reply.content += delta;
        paint();
      }
    }

    // 2. The stream ended without a single character (no error, not stopped).
    // Some engine builds only hand back the finished message, so ask once
    // more without streaming rather than leaving the bubble empty.
    if (!reply.content.trim() && !controller.signal.aborted) {
      const bubble = pendingBubble();
      if (bubble) bubble.replaceChildren(...renderRich("Writing the answer…"), makeCaret());
      // Same question, slightly freer sampling: a small model that wrote nothing
      // usually locked up on the low temperature, so retry warmer (0.75) with a
      // stronger repeat penalty (1.18) before giving up.
      const retry = { ...params, temperature: 0.75, repeat_penalty: 1.18 };
      const retryAliases = { ...aliasParams, penalty_repeat: 1.18 };
      let res;
      try {
        res = await engine.wllama.createChatCompletion({ ...retry, ...(useAliases ? retryAliases : {}), stream: false });
      } catch (retryErr) {
        if (controller.signal.aborted) throw retryErr;
        useAliases = false;
        diagLog("emptyReply.retry", { error: String(retryErr && retryErr.message || retryErr).slice(0, 120) });
        res = await engine.wllama.createChatCompletion({ ...retry, stream: false });
      }
      const problem = chunkError(res);
      if (problem) throw new Error(problem);
      const full = chunkText(res);
      if (full.trim()) {
        if (!firstAt) firstAt = performance.now();
        genChars = full.length;
        reply.content = full;
        paint();
      }
    }

    if (!reply.content.trim()) {
      if (controller.signal.aborted) {
        reply.stopped = true;
        reply.content = "Stopped before the model replied.";
      } else {
        reply.content = "The model finished without writing anything. Press “Try again”, or rephrase your message.";
        reply.error = true;
      }
    }
    wroteAt = performance.now();

    // 3. Deep Check (optional): the same model reviews its own draft and rewrites
    // it. Off by default; it roughly doubles the wait, so it is for answers that
    // matter. Any problem keeps the first draft untouched.
    if (reply.content.trim() && deepCheckOn && !reply.error && !reply.stopped && !controller.signal.aborted) {
      const draft = reply.content;
      const bubble = pendingBubble();
      if (bubble) {
        const label = make("span", "thinking");
        label.textContent = "Deep Check";
        bubble.replaceChildren(label, caretEl());
      }
      if (state.busy === "generating") dockMeta.textContent = "Deep Check is reviewing and rewriting the answer…";
      let improved = "";
      try {
        improved = await deepCheckAnswer(engine, draft, asked, limits, controller.signal);
      } catch (err) {
        if (!controller.signal.aborted) console.warn("Kiln: Deep Check failed, keeping the first answer", err);
      }
      if (controller.signal.aborted) {
        reply.content = draft;
      } else if (improved.trim()) {
        reply.content = improved.trim();
        reply.checked = true;
      } else {
        reply.content = draft;
        reply.checked = "failed";
      }
      paint();
    }
  } catch (err) {
    const aborted = controller.signal.aborted || err?.name === "AbortError" || /abort/i.test(String(err?.message || ""));
    if (aborted) {
      reply.stopped = true;
      if (!reply.content.trim()) reply.content = "Stopped before the model replied.";
    } else {
      console.error(err);
      reply.error = true;
      reply.content = reply.content.trim()
        ? `${reply.content}\n\n(Stopped early: ${friendlyError(err)})`
        : `Couldn't finish the reply: ${friendlyError(err)}`;
    }
  } finally {
    ready();
    if (frame) cancelAnimationFrame(frame);
    // Speed numbers for the message footer: first word, writing time and an
    // estimated tokens-per-second. Skipped for errors, empty replies and very
    // short ones where the estimate would be noise.
    const endedAt = performance.now();
    const genMs = (wroteAt || endedAt) - (firstAt || startedAt);
    const estTokens = Math.max(1, Math.round(genChars / 4));
    if (reply.content.trim() && !reply.error && genMs >= 400 && estTokens >= 4) {
      reply.stats = {
        ttft: firstAt ? Math.max(0, Math.round(firstAt - startedAt)) : 0,
        ms: Math.round(genMs),
        tps: Math.round((estTokens / (genMs / 1000)) * 10) / 10,
      };
    } else {
      delete reply.stats;
    }
    diagLog("generate.done", {
      ms: Math.round(endedAt - startedAt), firstMs: firstAt ? Math.round(firstAt - startedAt) : -1,
      chars: genChars, stopped: !!reply.stopped, error: !!reply.error,
    });
    reply.pending = false;
    state.streamEl = null;
    state.gen = null;
    state.busy = null;
    markGenerating(null);
    chat.updatedAt = Date.now();
    saveChats();
    // Even if redrawing fails for some reason, the reply is saved and the
    // buttons must not stay stuck on "generating".
    try {
      renderAll();
    } catch (err) {
      console.error("Kiln: couldn't redraw the chat after a reply", err);
      renderComposer();
      renderDock();
    }
    scrollBottom(false);
    followStream();
    focusInput({ silent: true });
  }
}

// Send the last message again after a failed or interrupted reply.
function retryReply(chatId) {
  if (state.busy) return;
  const chat = state.chats.find((c) => c.id === chatId);
  if (!chat || !chat.messages.length) return;
  while (chat.messages.length && chat.messages[chat.messages.length - 1].role === "assistant") chat.messages.pop();
  if (!chat.messages.length) { renderAll(); return; }
  chat.messages.push({ role: "assistant", content: "", pending: true });
  chat.updatedAt = Date.now();
  state.currentId = chat.id;
  saveCurrent();
  saveChats();
  renderAll();
  scrollBottom(true);
  generate(chat);
}

function stopGenerating() {
  if (state.gen) state.gen.abort();
}

/* ---------- Rendering: sidebar ---------- */
function renderSidebar() {
  chatList.replaceChildren();
  const chats = state.chats.slice().sort((a, b) => b.updatedAt - a.updatedAt);
  for (const chat of chats) {
    const item = make("li", `chat-item${chat.id === state.currentId ? " is-active" : ""}`);
    const open = make("button", "chat-open");
    open.type = "button";
    open.textContent = chat.title || "New chat";
    open.title = chat.title || "New chat";
    open.addEventListener("click", () => selectChat(chat.id));
    const remove = make("button", "chat-remove");
    remove.type = "button";
    remove.setAttribute("aria-label", `Delete chat: ${chat.title || "New chat"}`);
    remove.innerHTML = ICON_TRASH;
    remove.addEventListener("click", (event) => { event.stopPropagation(); deleteChat(chat.id); });
    item.append(open, remove);
    chatList.append(item);
  }
  chatListEmpty.hidden = chats.length > 0;
  clearChatsBtn.hidden = chats.length === 0;
  if (exportChatsBtn) exportChatsBtn.hidden = chats.length === 0;
  const installedCount = state.installed.size;
  modelsCount.textContent = installedCount ? `${installedCount} saved` : `${MODELS.length} models`;
}

/* ---------- Rendering: chat area ---------- */
function caretEl() {
  const caret = make("span", "caret");
  caret.setAttribute("aria-hidden", "true");
  return caret;
}
function makeCaret() { return caretEl(); }

function inlineNodes(text, strong) {
  const nodes = [];
  const parts = text.split(/(`[^`\n]+`)/g);
  for (const part of parts) {
    if (!part) continue;
    if (part.length > 2 && part.startsWith("`") && part.endsWith("`")) {
      const code = make("code");
      code.textContent = part.slice(1, -1);
      nodes.push(code);
    } else if (strong) {
      const s = make("strong");
      s.textContent = part;
      nodes.push(s);
    } else {
      nodes.push(document.createTextNode(part));
    }
  }
  return nodes;
}

// Returns a plain array of nodes (not a DocumentFragment) so callers can
// spread it straight into append()/replaceChildren(). A fragment is not
// iterable and spreading it throws.
function renderRich(text) {
  const nodes = [];
  const chunks = String(text || "").split("```");
  chunks.forEach((chunk, index) => {
    if (index % 2 === 1) {
      // Fenced code block: label it with the language (when the model gave
      // one) and give it its own Copy button. The body is set with
      // textContent, so HTML inside a model's reply is shown as text, never run.
      const info = chunk.match(/^([\w.+-]*)[ \t]*\r?\n/);
      const lang = info && info[1] ? info[1].slice(0, 20).toLowerCase() : "";
      const body = chunk.replace(/^[\w.+-]*[ \t]*\r?\n/, "").replace(/\n$/, "");
      const wrap = make("div", "code-block");
      const head = make("div", "code-head");
      const label = make("span", "code-lang");
      label.textContent = lang || "code";
      const copy = make("button", "code-copy");
      copy.type = "button";
      copy.setAttribute("aria-label", "Copy code block");
      copy.textContent = "Copy";
      copy.addEventListener("click", async () => {
        const ok = await copyText(body);
        copy.textContent = ok ? "Copied" : "Select to copy";
        setTimeout(() => { copy.textContent = "Copy"; }, 1800);
      });
      head.append(label, copy);
      const pre = make("pre");
      pre.tabIndex = 0; // keyboard users can scroll a wide block
      const code = make("code");
      code.textContent = body;
      pre.append(code);
      wrap.append(head, pre);
      nodes.push(wrap);
      return;
    }
    if (!chunk) return;
    for (const block of chunk.split(/\n{2,}/)) {
      if (!block.trim()) continue;
      const p = make("p");
      block.split("\n").forEach((line, lineIndex) => {
        if (lineIndex) p.append(make("br"));
        const boldParts = line.split(/(\*\*[^*\n]+\*\*)/g);
        for (const bp of boldParts) {
          if (!bp) continue;
          if (bp.length > 4 && bp.startsWith("**") && bp.endsWith("**")) p.append(...inlineNodes(bp.slice(2, -2), true));
          else p.append(...inlineNodes(bp, false));
        }
      });
      nodes.push(p);
    }
  });
  return nodes;
}

// Splits a reply into its reasoning and its answer. Handles:
//   <think>reasoning</think> then the answer        (fine-tunes trained with think blocks)
//   <think>reasoning ...                            (unclosed: still streaming, or cut off)
//   reasoning</think> then the answer               (templates that open the block themselves)
// No tags at all: the whole text is the answer.
function splitThink(text) {
  const raw = String(text || "");
  const m = raw.match(/<think>([\s\S]*?)(?:<\/think>|$)/i);
  if (m) {
    return {
      think: m[1].trim(),
      answer: (raw.slice(0, m.index) + raw.slice(m.index + m[0].length)).trim(),
      open: !/<\/think>/i.test(m[0]),
    };
  }
  const close = raw.search(/<\/think>/i);
  if (close >= 0) return { think: raw.slice(0, close).trim(), answer: raw.slice(close + 8).trim(), open: false };
  return { think: "", answer: raw, open: false };
}

// Renders an assistant reply as nodes: the <think> part becomes a muted, collapsible
// box (plain text inside, set with textContent, so it stays safe), and the answer
// below goes through renderRich. While the model is still inside its thinking block
// the box starts open; once the answer starts it collapses.
function renderReply(text, streaming = false) {
  const { think, answer, open } = splitThink(text);
  if (!think) return renderRich(answer);
  const nodes = [];
  const box = make("details", "think-box");
  if (streaming && open) box.open = true;
  const summary = make("summary");
  summary.textContent = streaming && open ? "💭 Thinking…" : "💭 Thinking";
  const body = make("div", "think-body");
  body.textContent = think;
  box.append(summary, body);
  nodes.push(box);
  if (answer) nodes.push(...renderRich(answer));
  else if (!streaming) {
    const note = make("p", "think-empty");
    note.textContent = "The model wrote its thinking but no final answer. Press “Try again”, or rephrase your message.";
    nodes.push(note);
  }
  return nodes;
}

const PROMPT_ICONS = {
  bulb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2h5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3Z"/></svg>',
  pen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/></svg>',
  bowl: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16a8 8 0 0 1-16 0Z"/><path d="M9 8c0-1.5 1.5-2 1.5-3.5M14 8c0-1.5 1.5-2 1.5-3.5"/></svg>',
  chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4.5 3.5V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/></svg>',
};

function renderPrompts() {
  promptsEl.replaceChildren();
  for (const item of SUGGESTIONS) {
    const text = typeof item === "string" ? item : item.text;
    const btn = make("button", "prompt");
    btn.type = "button";
    btn.dataset.tone = (typeof item === "object" && item.tone) || "violet";
    if (item.icon && PROMPT_ICONS[item.icon]) {
      const ico = make("span", "prompt-ico");
      ico.setAttribute("aria-hidden", "true");
      ico.innerHTML = PROMPT_ICONS[item.icon];
      const label = make("span", "prompt-text");
      label.textContent = text;
      btn.append(ico, label);
    } else {
      btn.textContent = text;
    }
    btn.addEventListener("click", () => {
      if (!isModelReady()) {
        openSheet();
        prefill(text);
        setNotice("Pick a model first. This prompt is waiting in the message box.", "ok");
        return;
      }
      if (state.busy) return;
      send(text);
    });
    promptsEl.append(btn);
  }
}

function renderEmpty() {
  const ready = isModelReady();
  const installed = state.installed.size > 0;
  const rec = recommendedModel();
  if (!device.wasm) {
    emptySub.textContent = "This browser can't run chat models — it is missing a feature called WebAssembly. Update this browser, or open Kiln in the latest Chrome, Edge, Firefox or Safari.";
    emptyCta.hidden = true;
    return;
  }
  emptySub.textContent = ready
    ? "Ask anything. Your conversation stays in this browser."
    : state.myModels.length && !installed
      ? `You have ${state.myModels.length === 1 ? "a model" : state.myModels.length + " models"} saved in Kiln. Open ${state.myModels.length === 1 ? "it" : "one"} from “Your models” to chat — no Colab and no internet needed.`
      : installed
        ? "Your model is saved in this browser. Open it to start chatting — no download needed."
        : rec
          ? `Start with one small model: “${rec.plain}” (${formatSize(rec.bytes)}) is a safe pick for this device. It downloads once, then everything runs on this device — nothing is sent to a server.`
          : "Choose a small model to begin. It downloads once, then everything runs on this device — nothing is sent to a server.";
  emptyCta.hidden = ready;
  emptyCta.textContent = installed ? "Open my model" : rec ? `Choose “${rec.plain}”` : "Choose a model";
}

function renderThread() {
  threadEl.replaceChildren();
  state.streamEl = null;
  const chat = currentChat();
  if (!chat) return;
  chat.messages.forEach((msg) => {
    if (msg.role === "user") {
      const row = make("div", "msg msg-user");
      const bubble = make("div", "bubble");
      bubble.textContent = msg.content;
      row.append(bubble);
      threadEl.append(row);
      return;
    }
    const row = make("div", `msg msg-bot${msg.error ? " is-error" : ""}${msg.pending ? " is-pending" : ""}`);
    const avatar = make("span", "avatar");
    avatar.innerHTML = FLAME;
    const col = make("div", "msg-col");
    col.style.minWidth = "0";
    col.style.flex = "1";
    const bubble = make("div", "bubble");
    if (msg.pending && !msg.content) {
      // Show that work is happening before the first word arrives.
      const think = make("span", "thinking");
      think.textContent = "Thinking";
      bubble.append(think, caretEl());
    } else {
      bubble.append(...renderReply(msg.content, !!msg.pending));
      if (msg.pending) bubble.append(caretEl());
    }
    col.append(bubble);
    if (msg.pending) {
      state.streamEl = bubble;
    } else if (msg.content && !msg.error) {
      const foot = make("div", "msg-foot");
      const copy = make("button", "copy-msg");
      copy.type = "button";
      copy.innerHTML = `${ICON_COPY}<span>Copy</span>`;
      copy.addEventListener("click", async () => {
        const ok = await copyText(msg.content);
        copy.querySelector("span").textContent = ok ? "Copied" : "Select to copy";
        setTimeout(() => { copy.querySelector("span").textContent = "Copy"; }, 1800);
      });
      foot.append(copy);
      if (msg.stats && Number(msg.stats.tps) > 0) {
        const stats = make("span", "msg-stats");
        const parts = [`${Number(msg.stats.tps).toFixed(1)} tokens/s`];
        if (Number(msg.stats.ttft) > 0) parts.push(`first word ${statsTime(msg.stats.ttft)}`);
        stats.textContent = parts.join(" · ");
        stats.title = "Measured on this device for this reply. Token count is estimated at about 4 characters per token.";
        foot.append(stats);
      }
      if (msg.stopped) {
        const stopped = make("span", "msg-stopped");
        stopped.textContent = "Stopped";
        foot.append(stopped);
      }
      if (msg.checked) {
        const badge = make("span", "msg-checked");
        badge.textContent = msg.checked === "failed" ? "Deep Check didn't finish" : "Deep Checked";
        foot.append(badge);
      }
      if (Array.isArray(msg.notes) && msg.notes.length) {
        const used = make("span", "msg-notes");
        used.textContent = `Notes: ${msg.notes.join(", ")}`;
        used.title = "These attached notes matched the question and were given to the model";
        foot.append(used);
      }
      col.append(foot);
    } else if (msg.error) {
      const foot = make("div", "msg-foot");
      const retry = make("button", "copy-msg");
      retry.type = "button";
      retry.textContent = "Try again";
      retry.addEventListener("click", () => retryReply(chat.id));
      foot.append(retry);
      col.append(foot);
    }
    row.append(avatar, col);
    threadEl.append(row);
  });
}

// Download speed and time left, from the samples taken while the file arrives
// (see loadCatalogModel). Returns "" for the first couple of seconds, when the
// rate guess would be wild.
function speedText(samples, loaded, total) {
  if (!samples || samples.length < 2) return "";
  const first = samples[0];
  const dt = (performance.now() - first.t) / 1000;
  const db = loaded - first.loaded;
  if (dt < 2 || db <= 0) return "";
  const rate = db / dt; // bytes per second
  const parts = [`${formatSize(rate)}/s`];
  const left = Math.max(0, total - loaded);
  if (left > 0) parts.push(`about ${etaText(left / rate)} left`);
  return parts.join(" · ");
}
function etaText(sec) {
  const s = Math.max(1, Math.round(Number(sec) || 0));
  if (s < 60) return `${s} s`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${m % 60} min`;
}

const SAVE_TITLE = "Transferring your new model…";
const SAVE_TEXT = "Copying the model from your Colab session into Kiln. Keep both tabs open until this finishes — after that it opens without Colab and works offline.";

function renderLoader() {
  const load = state.load;
  if (!load) return;
  const saving = load.mode === "save";
  loaderEl.classList.toggle("is-save", saving);
  // The same big-percentage card as the transfer, for a model file being downloaded
  // and prepared (its size is known, so the percentage is too).
  const dl = !saving && !load.local && !load.fromCache ? state.progress.get(load.id) : null;
  const showPct = saving || (!!dl && dl.total > 0);
  loaderEl.classList.toggle("is-prep", showPct);
  loaderPct.hidden = !showPct;
  if (saving) {
    loaderTitle.textContent = SAVE_TITLE;
    loaderText.textContent = SAVE_TEXT;
    loaderCancel.hidden = false;
    const progress = state.progress.get("__save__");
    if (progress && progress.loaded > 0) paintSaveLoader(progress.loaded, progress.total);
    else {
      loaderPct.textContent = "0%";
      loaderBar.classList.add("is-indeterminate");
      loaderFill.style.width = "";
      loaderDetail.textContent = "Waiting for the first bytes…";
      loaderBar.removeAttribute("aria-valuenow");
    }
    return;
  }
  if (load.local) {
    loaderTitle.textContent = `Opening ${load.name}`;
    loaderText.textContent = "Reading the model file from this device. If it is large this can take a few seconds.";
    loaderBar.classList.add("is-indeterminate");
    loaderFill.style.width = "";
    loaderDetail.textContent = "";
    loaderCancel.hidden = true;
    return;
  }
  loaderTitle.textContent = load.fromCache ? `Opening ${load.name}` : `Preparing ${load.name}`;
  loaderText.textContent = load.fromCache
    ? "Loading from this browser's storage. No internet needed."
    : "One-time download. The model is kept in this browser, so next time it opens instantly and works offline.";
  loaderCancel.hidden = false;
  const progress = state.progress.get(load.id);
  if (!load.fromCache && progress && progress.total > 0) {
    const pct = Math.max(0, Math.min(100, (progress.loaded / progress.total) * 100));
    const shown = Math.min(100, Math.round(pct));
    loaderBar.classList.remove("is-indeterminate");
    loaderFill.style.width = `${Math.max(1, pct)}%`;
    loaderPct.textContent = `${shown}%`;
    const speed = speedText(load.samples, progress.loaded, progress.total);
    loaderDetail.textContent = `${formatSize(progress.loaded)} of ${formatSize(progress.total)} · ${shown}%${speed ? " · " + speed : ""}`;
    loaderBar.setAttribute("aria-valuenow", String(shown));
  } else {
    loaderBar.classList.add("is-indeterminate");
    loaderFill.style.width = "";
    loaderDetail.textContent = "";
    loaderPct.textContent = "0%";
    loaderBar.removeAttribute("aria-valuenow");
  }
}

function paintLoader(loaded, total) {
  if (state.busy !== "loading" || !state.load || state.load.local) return;
  const pct = Math.max(0, Math.min(100, (loaded / total) * 100));
  const shown = Math.min(100, Math.round(pct));
  loaderTitle.textContent = `Preparing ${state.load.name}`;
  loaderText.textContent = "One-time download. The model is kept in this browser, so next time it opens instantly and works offline.";
  loaderBar.classList.remove("is-indeterminate");
  loaderFill.style.width = `${Math.max(1, pct)}%`;
  loaderPct.textContent = `${shown}%`;
  const speed = speedText(state.load.samples, loaded, total);
  loaderDetail.textContent = `${formatSize(loaded)} of ${formatSize(total)} · ${shown}%${speed ? " · " + speed : ""}`;
  loaderBar.setAttribute("aria-valuenow", String(shown));
}

function paintSaveLoader(loaded, total) {
  if (state.busy !== "loading" || state.load?.mode !== "save") return;
  loaderTitle.textContent = SAVE_TITLE;
  loaderText.textContent = SAVE_TEXT;
  loaderBar.classList.remove("is-indeterminate");
  if (total > 0) {
    const pct = Math.max(0, Math.min(100, (loaded / total) * 100));
    const shown = Math.min(100, Math.round(pct));
    loaderPct.textContent = `${shown}%`;
    loaderFill.style.width = `${Math.max(1, pct)}%`;
    const speed = speedText(state.load.samples, loaded, total);
    loaderDetail.textContent = `${formatSize(loaded)} of ${formatSize(total)}${speed ? " · " + speed : ""}`;
    loaderBar.setAttribute("aria-valuenow", String(shown));
  } else {
    loaderPct.textContent = formatSize(loaded);
    loaderFill.style.width = "100%";
    loaderDetail.textContent = `${formatSize(loaded)} received…`;
    loaderBar.removeAttribute("aria-valuenow");
  }
}

function renderChatArea() {
  const messages = currentChat()?.messages || [];
  const loading = state.busy === "loading";
  emptyEl.hidden = loading || messages.length > 0;
  loaderEl.hidden = !loading;
  threadEl.hidden = loading || messages.length === 0;
  if (loading) renderLoader();
  else if (messages.length) renderThread();
  else { renderEmpty(); state.streamEl = null; }
}

/* ---------- Rendering: top bar + composer ---------- */
function renderChip() {
  const ready = isModelReady();
  chip.dataset.state = state.busy === "loading" ? "loading" : ready ? "ready" : "idle";
  chipName.textContent = state.busy === "loading" && state.load ? state.load.name : modelLabel();
  chip.title = ready ? "Change model" : "Choose a model";
  if (state.busy === "loading") {
    netPill.hidden = false;
    netPill.dataset.tone = "muted";
    netPill.textContent = state.load?.fromCache ? "Waking model" : "Loading model";
  } else if (!navigator.onLine) {
    netPill.hidden = false;
    netPill.dataset.tone = ready ? "ok" : "offline";
    netPill.textContent = ready ? "Offline · chat still works" : "Offline";
  } else if (ready) {
    netPill.hidden = false;
    netPill.dataset.tone = "ok";
    netPill.textContent = state.engine.local ? "On-device file" : "Offline ready";
  } else {
    netPill.hidden = true;
  }
}

function renderComposer() {
  const ready = isModelReady();
  const generating = state.busy === "generating";
  const loading = state.busy === "loading";
  composer.classList.toggle("is-busy", generating);
  composer.classList.toggle("is-locked", !ready && !loading);
  input.placeholder = loading
    ? `Getting ${state.load?.name || "the model"} ready…`
    : ready
      ? "Message Kiln…"
      : "Choose a model to start chatting";
  sendBtn.setAttribute("aria-label", generating ? "Stop generating" : "Send message");
  if (generating) hint.textContent = "Generating on this device — press the square button to stop";
  else if (!ready) hint.textContent = "Enter to send · Shift + Enter for a new line";
  else hint.textContent = "Enter to send · Shift + Enter for a new line";
}

function renderDock() {
  if (state.busy === "loading" && state.load) {
    const verb = state.load.mode === "save" ? "Saving" : state.load.local || state.load.fromCache ? "Opening" : "Downloading";
    dockMeta.textContent = `${verb} ${state.load.name}…`;
  } else if (state.busy === "generating") {
    dockMeta.textContent = "Writing a reply on this device — keep this tab open…";
  } else if (isModelReady()) {
    dockMeta.textContent = state.engine.local
      ? `Running ${modelLabel()} from this device`
      : `Running ${modelLabel()} on this device`;
  } else {
    dockMeta.textContent = "No model loaded";
  }
}

function renderAll() {
  renderSidebar();
  renderChatArea();
  renderChip();
  renderComposer();
  renderNotes();
  renderDeepCheck();
  renderDock();
  renderMyModels();
  if (!sheet.hidden) renderModels();
}

/* ---------- Rendering: model sheet ---------- */
function actionButton(label, cls, handler) {
  const btn = make("button", `btn btn-small ${cls}`);
  btn.type = "button";
  btn.textContent = label;
  btn.addEventListener("click", handler);
  return btn;
}

// Make a model row behave like a carousel: native swipe on touch screens, drag
// with a mouse, and the two arrow buttons. Arrows disable themselves at either
// end and a soft fade hints that there are more cards to the side.
function wireCarousel(c) {
  const { list, wrap, prev, next } = c;
  const step = () => {
    const card = list.querySelector(".model");
    const w = card ? card.getBoundingClientRect().width : 280;
    return Math.max(200, w + 10);
  };
  prev.addEventListener("click", () => list.scrollBy({ left: -step(), behavior: "smooth" }));
  next.addEventListener("click", () => list.scrollBy({ left: step(), behavior: "smooth" }));
  const update = () => {
    const max = Math.max(0, list.scrollWidth - list.clientWidth);
    const left = list.scrollLeft;
    const atStart = left <= 4;
    const atEnd = left >= max - 4;
    prev.disabled = atStart;
    next.disabled = atEnd;
    wrap.classList.toggle("is-start", atStart);
    wrap.classList.toggle("is-end", atEnd);
  };
  list.addEventListener("scroll", update, { passive: true });
  // Mouse drag-to-scroll (touch and pen keep the browser's native swipe).
  let drag = null;
  let dragged = false;
  list.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    drag = { x: e.clientX, left: list.scrollLeft, id: e.pointerId };
    dragged = false;
  });
  list.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!dragged && Math.abs(dx) < 6) return;
    dragged = true;
    list.classList.add("is-dragging");
    list.scrollLeft = drag.left - dx;
  });
  const endDrag = () => {
    if (!drag) return;
    drag = null;
    list.classList.remove("is-dragging");
    update();
  };
  list.addEventListener("pointerup", endDrag);
  list.addEventListener("pointercancel", endDrag);
  list.addEventListener("pointerleave", endDrag);
  // A drag that ends on a button inside a card must not also press it.
  list.addEventListener("click", (e) => {
    if (!dragged) return;
    dragged = false;
    e.preventDefault();
    e.stopPropagation();
  }, true);
  if (typeof ResizeObserver === "function") {
    try { new ResizeObserver(update).observe(list); } catch { /* ignore */ }
  }
  update();
  requestAnimationFrame(update);
}

function renderModels() {
  renderMyModels();
  modelGroups.replaceChildren();
  const loadedId = state.engine?.modelId || null;
  const busy = !!state.busy || !device.wasm;
  const rec = recommendedModel();
  let anyInstalled = false;

  // One section per group, in the order defined in models.js. Any model not
  // listed in MODEL_GROUPS still shows up, in a final section of its own. Each
  // section is a horizontal carousel: swipe on touch, drag with a mouse, or use
  // the arrows, so a longer model list never becomes a wall of stacked cards.
  const byId = new Map(MODELS.map((m) => [m.id, m]));
  const placed = new Set();
  const plan = [];
  const carousels = [];
  const addCarousel = (label, hint, items) => {
    const section = make("section", "model-group");
    const head = make("header", "group-head");
    const text = make("div", "group-head-text");
    if (label) {
      const title = make("h3");
      title.textContent = label;
      text.append(title);
    }
    if (hint) {
      const hintEl = make("p");
      hintEl.textContent = hint;
      text.append(hintEl);
    }
    const nav = make("div", "carousel-nav");
    const prev = make("button", "carousel-btn");
    prev.type = "button";
    prev.textContent = "‹";
    prev.setAttribute("aria-label", `Show earlier models${label ? " in " + label : ""}`);
    const next = make("button", "carousel-btn");
    next.type = "button";
    next.textContent = "›";
    next.setAttribute("aria-label", `Show more models${label ? " in " + label : ""}`);
    nav.append(prev, next);
    head.append(text, nav);
    const wrap = make("div", "carousel");
    const list = make("ul", "model-list");
    wrap.append(list);
    section.append(head, wrap);
    modelGroups.append(section);
    carousels.push({ list, wrap, prev, next });
    for (const model of items) plan.push({ model, list });
  };
  for (const group of MODEL_GROUPS) {
    const items = group.ids.map((id) => byId.get(id)).filter(Boolean);
    if (!items.length) continue;
    items.forEach((m) => placed.add(m.id));
    addCarousel(group.label, group.hint, items);
  }
  const rest = MODELS.filter((m) => !placed.has(m.id));
  if (rest.length) addCarousel("More models", "Swipe sideways for more", rest);

  for (const { model, list } of plan) {
    const li = make("li", `model${loadedId === model.id ? " is-inuse" : ""}`);
    li.dataset.id = model.id;

    const top = make("div", "model-top");
    const titleWrap = make("div");
    const h3 = make("h3");
    h3.append(document.createTextNode(model.plain || model.name));
    if (rec && rec.id === model.id) {
      const dev = make("span", "model-tag is-device");
      dev.textContent = "Best for this device";
      h3.append(dev);
    }
    const tag = make("span", `model-tag${model.tag === "Best all-round" ? " is-rec" : ""}`);
    tag.textContent = model.tag;
    h3.append(tag);
    // Under 650 MB is the size that stays comfortable for Safari's per-tab memory
    // limit on iPads and phones, even with the runtime and KV cache on top.
    if (Number(model.bytes) > 0 && Number(model.bytes) <= 650e6) {
      const safe = make("span", "model-tag is-safe");
      safe.textContent = "iPad & Phone Safe";
      safe.title = "Under 650 MB: leaves room for the WebAssembly runtime and KV cache on an iPad or phone";
      h3.append(safe);
    }
    const meta = make("p", "model-meta");
    meta.textContent = `${formatSize(model.bytes)} download · ${model.ramNote || "needs " + model.needs}`;
    const real = make("p", "model-real");
    real.textContent = `Model: ${model.name} · ${model.params} parameters`;
    titleWrap.append(h3, meta, real);
    top.append(titleWrap);
    li.append(top);

    const blurb = make("p", "model-blurb");
    blurb.textContent = model.blurb;
    li.append(blurb);

    const foot = make("div", "model-foot");
    const progress = state.progress.get(model.id);
    const isDownloading = state.busy === "loading" && state.load?.id === model.id;
    const installed = state.installed.get(model.id);

    if (isDownloading) {
      li.classList.add("is-downloading");
      const wrap = make("div", "model-progress");
      wrap.style.flex = "1";
      const bar = make("div", "bar");
      const fill = make("i");
      const loaded = progress?.loaded || 0;
      const total = progress?.total || model.bytes;
      const pct = Math.max(1, Math.min(100, (loaded / total) * 100));
      if (loaded > 0) fill.style.width = `${pct}%`;
      else bar.classList.add("is-indeterminate");
      bar.append(fill);
      const small = make("small");
      const label = make("span");
      const pctText = make("span");
      label.textContent = loaded > 0
        ? `${formatSize(loaded)} of ${formatSize(total)}`
        : state.load.fromCache ? "Checking the saved copy…" : "Starting download…";
      pctText.textContent = loaded > 0 ? `${Math.round(pct)}%` : "";
      small.append(label, pctText);
      wrap.append(bar, small);
      foot.append(wrap, actionButton("Cancel", "btn-quiet", () => state.load?.controller?.abort()));
    } else if (loadedId === model.id) {
      const stateEl = make("span", "model-state");
      stateEl.textContent = "In use now";
      foot.append(stateEl);
    } else if (installed) {
      anyInstalled = true;
      const stateEl = make("span", "model-state");
      stateEl.textContent = "Saved in this browser";
      foot.append(stateEl);
      const use = actionButton(loadedId ? "Switch to this model" : "Open model", "btn-ember", () => loadCatalogModel(model));
      const remove = make("button", "link-btn");
      remove.type = "button";
      remove.textContent = "Remove";
      remove.addEventListener("click", () => removeInstalled(model));
      if (busy) { use.disabled = true; remove.disabled = true; }
      foot.append(use, remove);
    } else {
      const dl = actionButton("Download", "btn-ember", () => loadCatalogModel(model));
      dl.disabled = busy;
      foot.append(dl);
    }
    li.append(foot);
    list.append(li);
  }
  for (const c of carousels) wireCarousel(c);

  // Storage + foot
  let storedBytes = 0;
  for (const entry of state.installed.values()) storedBytes += entry.size;
  let myBytes = 0;
  for (const m of state.myModels) myBytes += Number(m.bytes) || 0;
  const parts = [];
  if (state.installed.size) parts.push(`${state.installed.size} model${state.installed.size === 1 ? "" : "s"} downloaded (${formatSize(storedBytes)})`);
  if (state.myModels.length) parts.push(`Your models: ${formatSize(myBytes)}`);
  storageInfo.textContent = parts.join(" · ") || "No models saved yet";
  const loadedInUse = !!state.engine?.modelId;
  const removable = [...state.installed.keys()].filter((id) => id !== loadedId).length;
  removeAllBtn.hidden = removable === 0;
  removeAllBtn.disabled = !!state.busy;
  removeAllBtn.textContent = "Remove downloaded models";

  if (!device.wasm) {
    sheetNote.innerHTML = "<strong>This browser can't run chat models.</strong> It is missing a feature called WebAssembly. Update the browser, or try the latest Chrome, Edge, Firefox or Safari on this device.";
  } else if (state.modelSupport) {
    sheetNote.innerHTML = `${lowMemoryDevice() ? "<strong>This device looks low on memory.</strong> Start with the model marked “Best for this device” or one tagged “Older devices”; larger ones may close the tab when they open. " : ""}Models run entirely in this tab and stay on this device. Small models give short, simple answers — that is normal. <a href="docs.html#models">Help me choose</a>`;
  } else {
    sheetNote.innerHTML = "This browser can't keep downloaded models between visits (private windows often block it). You can still open a model file from Advanced below, but it won't be kept after you close the tab.";
  }
  if (loadedInUse && removable === 0 && state.installed.size === 1) removeAllBtn.hidden = true;
}

// "Your models": files saved inside Kiln (from the Train page's Open in Kiln
// link). Shown at the top of the model sheet whenever there are any.
function renderMyModels() {
  const box = $("#my-models");
  if (!box) return;
  box.replaceChildren();
  const items = state.myModels;
  box.hidden = items.length === 0;
  if (!items.length) return;
  const section = make("section", "model-group");
  const head = make("header", "group-head");
  const title = make("h3");
  title.textContent = "Your models";
  const hint = make("p");
  hint.textContent = "Kept in Kiln on this device — open them without Colab or an internet connection";
  head.append(title, hint);
  const list = make("ul", "model-list");
  const busy = !!state.busy;
  for (const m of items) {
    const li = make("li", "model my-model");
    li.dataset.id = m.id;
    const inUse = state.engine?.local?.myId === m.id;
    if (inUse) li.classList.add("is-inuse");
    const top = make("div", "model-top");
    const wrap = make("div");
    const h3 = make("h3");
    h3.append(document.createTextNode(m.name));
    const tag = make("span", "model-tag is-device");
    tag.textContent = "Saved in Kiln";
    h3.append(tag);
    const meta = make("p", "model-meta");
    meta.textContent = `${formatSize(m.bytes) || "model file"} · works offline, no Colab needed`;
    wrap.append(h3, meta);
    top.append(wrap);
    li.append(top);
    const blurb = make("p", "model-blurb");
    blurb.textContent = "A model you trained or saved for this app. It stays on this device until you remove it or clear this site's data.";
    li.append(blurb);
    const foot = make("div", "model-foot");
    if (inUse) {
      const stateEl = make("span", "model-state");
      stateEl.textContent = "In use now";
      foot.append(stateEl);
    } else {
      const open = actionButton(isModelReady() ? "Switch to this model" : "Open model", "btn-ember", () => openMyModel(m));
      open.disabled = busy || !device.wasm;
      const remove = make("button", "link-btn");
      remove.type = "button";
      remove.textContent = "Remove";
      remove.disabled = busy;
      remove.addEventListener("click", () => removeMyModel(m));
      foot.append(open, remove);
    }
    li.append(foot);
    list.append(li);
  }
  section.append(head, list);
  box.append(section);
}

/* ---------- Sheet + sidebar open/close ---------- */
let lastFocus = null;
function openSheet() {
  if (!sheet.hidden) return;
  lastFocus = document.activeElement;
  renderModels();
  renderCompat();
  refreshStorageNote();
  sheet.hidden = false;
  sheetScrim.hidden = false;
  $("#sheet-close").focus({ preventScroll: true });
}
function closeSheet() {
  if (sheet.hidden) return;
  sheet.hidden = true;
  sheetScrim.hidden = true;
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  lastFocus = null;
}
function openSidebar() {
  app.classList.add("side-open");
  scrim.hidden = false;
  $("#menu-toggle").setAttribute("aria-expanded", "true");
}
function closeSidebar() {
  app.classList.remove("side-open");
  scrim.hidden = true;
  $("#menu-toggle").setAttribute("aria-expanded", "false");
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = make("textarea");
    area.value = text;
    area.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
    document.body.append(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch { ok = false; }
    area.remove();
    return ok;
  }
}

/* ---------- Events ---------- */
$("#new-chat").addEventListener("click", newChat);
$("#open-models").addEventListener("click", () => { closeSidebar(); openSheet(); });
chip.addEventListener("click", openSheet);
$("#sheet-close").addEventListener("click", closeSheet);
sheetScrim.addEventListener("click", closeSheet);
scrim.addEventListener("click", closeSidebar);
$("#menu-toggle").addEventListener("click", () => {
  if (app.classList.contains("side-open")) closeSidebar(); else openSidebar();
});
clearChatsBtn.addEventListener("click", () => {
  if (state.busy === "generating") return;
  if (!state.chats.length) return;
  if (!confirm("Delete all chats saved in this browser? This can't be undone.")) return;
  state.chats = [];
  state.currentId = null;
  saveChats();
  renderAll();
});
exportChatsBtn?.addEventListener("click", exportChats);
importChatsBtn?.addEventListener("click", () => importFileInput?.click());
importFileInput?.addEventListener("change", () => {
  const file = importFileInput.files?.[0];
  importFileInput.value = "";
  if (file) importChatsFile(file);
});
$("#copy-diag")?.addEventListener("click", copyDiagnostics);
emptyCta.addEventListener("click", openSheet);
loaderCancel.addEventListener("click", () => state.load?.controller?.abort());
$("#notice-close").addEventListener("click", () => setNotice(""));
removeAllBtn.addEventListener("click", removeAllInstalled);
$("#local-file-btn").addEventListener("click", () => localFileInput.click());
localFileInput.addEventListener("change", () => {
  const file = localFileInput.files?.[0];
  localFileInput.value = "";
  if (file) loadLocalFile(file);
});
notesBtn.addEventListener("click", () => notesInput.click());
notesInput.addEventListener("change", () => {
  const files = [...notesInput.files];
  notesInput.value = "";
  if (files.length) addNoteFiles(files);
});
deepCheckBtn.addEventListener("click", () => {
  state.deepCheck = !state.deepCheck;
  try { localStorage.setItem(LS_DEEP, state.deepCheck ? "1" : "0"); } catch { /* private mode */ }
  renderDeepCheck();
  toast(state.deepCheck ? "Deep Check is on: each reply gets a review pass, so it takes about twice as long." : "Deep Check is off.");
});

composer.addEventListener("submit", (event) => {
  event.preventDefault();
  if (state.busy === "generating") { stopGenerating(); return; }
  if (state.busy === "loading") return;
  send(input.value);
});

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    if (state.busy === "generating") return;
    if (state.busy === "loading") return;
    send(input.value);
  }
});
input.addEventListener("input", autoGrow);

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (!sheet.hidden) { closeSheet(); return; }
  if (app.classList.contains("side-open")) closeSidebar();
});

window.addEventListener("online", () => { renderChip(); renderComposer(); });
window.addEventListener("offline", () => { renderChip(); renderComposer(); });
window.addEventListener("beforeunload", (event) => {
  if (state.busy === "loading" || state.busy === "generating") {
    event.preventDefault();
    event.returnValue = "";
  }
});

/* ---------- Boot ---------- */
async function boot() {
  window.__kilnBooted = true;
  const bootWarn = document.getElementById("boot-warn");
  if (bootWarn) bootWarn.hidden = true;
  state.notes = loadNotes();
  state.deepCheck = loadDeepCheck();
  diagLog("boot", { tag: APP_TAG, wasm: device.wasm, tier: device.tier, profile: device.multi ? "multi-thread" : "single-thread", ctxCap: device.ctxCap, opfs: device.canSave });
  renderPrompts();
  renderAll();
  if (repoReady) $("#colab-meta").textContent = "Colab GPU";
  else $("#colab-meta").textContent = "Free GPU";

  await refreshInstalled();
  await refreshMyModels();
  renderAll();
  refreshStorageNote();
  if (!device.wasm) {
    setNotice("This browser can't run chat models — it is missing a feature called WebAssembly. Update it, or open Kiln in the latest Chrome, Edge, Firefox or Safari.", "warn");
  }

  // Kiln never opens a model on its own at startup. A model saved by the
  // browser is only listed as "saved"; it loads when the person presses Open.
  // Auto-opening a model that is too big for the device would crash the tab
  // on every single visit, with no chance to pick a smaller one instead.

  // If the last visit was cut short while a reply was being written, reopen
  // that chat and say what happened. Without this, a tab that closes
  // mid-reply lands back on the start screen and the message seems to vanish.
  const cutReply = takeInterruptedReply();
  if (cutReply) {
    diagLog("recover.interruptedReply", { chars: String(cutReply).length });
    const chat = state.chats.find((c) => c.id === cutReply);
    if (chat) {
      const last = chat.messages[chat.messages.length - 1];
      if (last && last.role === "assistant" && !last.content) {
        last.error = true;
        last.content = "The tab closed before this reply finished — this browser probably ran out of memory. Press “Try again”, or send a shorter message. A smaller model is less likely to hit this.";
      }
      state.currentId = chat.id;
      saveCurrent();
      saveChats();
      renderAll();
      scrollBottom(true);
    }
  } else {
    const lastOpen = rememberedCurrent();
    if (lastOpen && state.chats.some((c) => c.id === lastOpen)) {
      state.currentId = lastOpen;
      renderAll();
      scrollBottom(true);
    }
  }

  // If the last visit was cut short while a model was opening, say so once.
  const interrupted = takeInterruptedLoad();
  if (interrupted) {
    diagLog("recover.interruptedLoad", { id: String(interrupted).replace(/:open$/, "").slice(0, 40) });
    const id = String(interrupted).replace(/:open$/, "");
    const name = modelById(id)?.name || "The model";
    setNotice(
      `${name} didn't finish opening last time — this browser probably ran out of memory. Close other tabs, then open a smaller model from the list. ${name} is still saved, and you can remove it or try it again whenever you like.`,
      "warn"
    );
  }

  // Arrives from the Train page's "Open in Kiln" button: listen for the
  // postMessage hand-off of the finished model (and say KILN_READY back).
  setupStudioImport();

  // Arrives from the Train page's fallback link: copy the finished model
  // into Kiln's own storage so chat keeps working after Colab is gone.
  await saveFromTrainLink();

  // index.html?open=gguf comes from the notebook ("Open my model in Chat").
  // Land the person on the model-file card (under Advanced) so they can pick
  // the kiln_model.gguf their notebook exported. The file picker itself needs
  // a real click, so only the card is revealed and highlighted here.
  if (openGgufRequested() && !state.busy && !state.myModels.length) {
    openSheet();
    if (sheetAdv) sheetAdv.open = true;
    const picker = $("#local-file-btn");
    if (picker) {
      picker.classList.add("is-highlight");
      requestAnimationFrame(() => picker.scrollIntoView({ block: "center" }));
      picker.focus({ preventScroll: true });
    }
    setNotice("Under Advanced, press “Open a GGUF file (.gguf)” and choose the kiln_model.gguf your notebook exported. It runs in this tab and nothing is uploaded. To keep it for later, press Open in Kiln on the Train page while the notebook is still running.", "ok");
  }
}

function openGgufRequested() {
  try {
    return new URLSearchParams(location.search).get("open") === "gguf" || location.hash === "#gguf";
  } catch {
    return false;
  }
}

/* ---------- Offline shell (service worker) ---------- */
// Caches the app shell so Kiln installs to the Home Screen and opens with no
// signal. Model weights stay in OPFS and are never cached here. Only https or
// localhost allows a service worker, and failure is always silent.
function registerKilnShell() {
  if (!("serviceWorker" in navigator)) return;
  const local = location.hostname === "localhost" || location.hostname === "127.0.0.1";
  if (location.protocol !== "https:" && !local) return;
  try { navigator.serviceWorker.register("sw.js").catch(() => {}); } catch { /* older browser */ }
}
registerKilnShell();

boot().catch((err) => {
  window.__kilnBooted = true;
  console.error("Kiln failed to start", err);
  setNotice(`Kiln couldn't start in this browser: ${friendlyError(err)}`, "warn");
});
