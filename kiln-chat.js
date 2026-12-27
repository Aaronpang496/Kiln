/*! Kiln chat script - single-file bundle for index.html.
 *  Sections: site.config.js, models.js, chat.js.
 *  The wllama engine is the vendored pair index.js + wllama.wasm next to this file. */
import { Wllama, LoggerWithoutDebug } from "./index.js?v=20261227g";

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
  notebookDownload: "kiln_finetune.ipynb",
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
//
// Image models are listed so people can see what exists and what it would take
// to run one. They are not downloaded or run by Kiln yet: see the `available`
// flag and the copy in the Image panel.

const MODELS = [
  {
    id: "smollm2-135m",
    name: "SmolLM2 135M",
    family: "SmolLM2-135M-Instruct",
    params: "135M",
    bytes: 105454432,
    repo: "bartowski/SmolLM2-135M-Instruct-GGUF",
    file: "SmolLM2-135M-Instruct-Q4_K_M.gguf",
    tag: "Smallest",
    needs: "about 0.5 GB free memory",
    blurb: "The tiniest download — fine for testing that chat works, but too small for real conversations: it often drifts off-topic. Pick SmolLM2 360M or Qwen2.5 0.5B for everyday chats.",
  },
  {
    id: "smollm2-360m",
    name: "SmolLM2 360M",
    family: "SmolLM2-360M-Instruct",
    params: "360M",
    bytes: 270590880,
    repo: "bartowski/SmolLM2-360M-Instruct-GGUF",
    file: "SmolLM2-360M-Instruct-Q4_K_M.gguf",
    tag: "Lightest",
    needs: "about 1 GB free memory",
    blurb: "A small download that writes mostly sensible sentences. A good pick for older laptops and phones.",
  },
  {
    id: "qwen2.5-0.5b",
    name: "Qwen2.5 0.5B",
    family: "Qwen2.5-0.5B-Instruct",
    params: "0.5B",
    bytes: 491400032,
    repo: "Qwen/Qwen2.5-0.5B-Instruct-GGUF",
    file: "qwen2.5-0.5b-instruct-q4_k_m.gguf",
    tag: "Recommended",
    needs: "about 1.5 GB free memory",
    blurb: "Fast and capable for its size. The best first model for drafts, summaries and everyday questions.",
  },
  {
    id: "gemma-3-1b",
    name: "Gemma 3 1B",
    family: "Gemma 3 1B Instruct (Google)",
    params: "1B",
    bytes: 806058496,
    repo: "bartowski/google_gemma-3-1b-it-GGUF",
    file: "google_gemma-3-1b-it-Q4_K_M.gguf",
    tag: "Google",
    needs: "about 2 GB free memory",
    blurb: "Google's compact assistant. Clear, friendly answers and good at explaining things simply.",
  },
  {
    id: "llama-3.2-1b",
    name: "Llama 3.2 1B",
    family: "Llama-3.2-1B-Instruct",
    params: "1B",
    bytes: 807694464,
    repo: "bartowski/Llama-3.2-1B-Instruct-GGUF",
    file: "Llama-3.2-1B-Instruct-Q4_K_M.gguf",
    tag: "Well rounded",
    needs: "about 2 GB free memory",
    blurb: "Friendly tone and noticeably better writing than the smallest models. A good everyday pick.",
  },
  {
    id: "qwen2.5-1.5b",
    name: "Qwen2.5 1.5B",
    family: "Qwen2.5-1.5B-Instruct",
    params: "1.5B",
    bytes: 1117320736,
    repo: "Qwen/Qwen2.5-1.5B-Instruct-GGUF",
    file: "qwen2.5-1.5b-instruct-q4_k_m.gguf",
    tag: "Best value",
    needs: "about 3 GB free memory",
    blurb: "Strong reasoning and writing for its size. The sweet spot if your computer has a little room to spare.",
  },
  {
    id: "llama-3.2-3b",
    name: "Llama 3.2 3B",
    family: "Llama-3.2-3B-Instruct",
    params: "3B",
    bytes: 2019377696,
    repo: "bartowski/Llama-3.2-3B-Instruct-GGUF",
    file: "Llama-3.2-3B-Instruct-Q4_K_M.gguf",
    tag: "Bigger",
    needs: "about 4.5 GB free memory",
    blurb: "More nuance in writing and reasoning, with slower replies and a warmer computer.",
  },
  {
    id: "qwen2.5-3b",
    name: "Qwen2.5 3B",
    family: "Qwen2.5-3B-Instruct",
    params: "3B",
    bytes: 1929903264,
    repo: "bartowski/Qwen2.5-3B-Instruct-GGUF",
    file: "Qwen2.5-3B-Instruct-Q4_K_M.gguf",
    tag: "Smartest",
    needs: "about 4 GB free memory",
    blurb: "The strongest general answers in the list, for desktops with memory to spare.",
  },
];

// How the chat list is grouped in the model sheet (smallest first).
const MODEL_GROUPS = [
  { id: "light", label: "Light & quick", hint: "Under 500 MB — kind to older laptops and slow connections", ids: ["qwen2.5-0.5b", "smollm2-360m", "smollm2-135m"] },
  { id: "everyday", label: "Everyday", hint: "Around 1 GB — the sweet spot for most desktops", ids: ["gemma-3-1b", "llama-3.2-1b", "qwen2.5-1.5b"] },
  { id: "capable", label: "More capable", hint: "About 2 GB — slower, and needs 4 GB or more free memory", ids: ["llama-3.2-3b", "qwen2.5-3b"] },
];

// Image models: a catalogue for reference. `available: false` means Kiln does
// not download or run it in the browser yet (see the Image panel copy).
const IMAGE_MODELS = [
  {
    id: "sd-turbo",
    name: "SD-Turbo",
    family: "Stable Diffusion Turbo",
    params: "0.9B",
    size: "about 2.4 GB",
    steps: "1–4 steps",
    needs: "WebGPU and a GPU with 6 GB+ memory",
    repo: "Sandy231/sd-turbo-onnx-webgpu-fp16",
    repoLabel: "ONNX conversion on Hugging Face",
    license: "Stability AI license",
    blurb: "The fastest option: a recognisable picture from a short prompt in a single pass, though faces and text come out soft.",
    available: false,
  },
  {
    id: "sdxl-turbo",
    name: "SDXL-Turbo",
    family: "Stable Diffusion XL Turbo",
    params: "3.5B",
    size: "about 7 GB",
    steps: "1–4 steps",
    needs: "WebGPU and a GPU with 10 GB+ memory",
    repo: "stabilityai/sdxl-turbo",
    repoLabel: "stabilityai/sdxl-turbo",
    license: "Stability AI license",
    blurb: "Sharper 1024 px images than SD-Turbo with the same few-step speed. Heavy for a browser tab.",
    available: false,
  },
  {
    id: "flux-schnell",
    name: "FLUX.1 schnell",
    family: "FLUX.1 [schnell]",
    params: "12B",
    size: "about 23 GB",
    steps: "1–4 steps",
    needs: "A desktop GPU; not realistic in a browser today",
    repo: "black-forest-labs/FLUX.1-schnell",
    repoLabel: "black-forest-labs/FLUX.1-schnell",
    license: "Apache 2.0",
    blurb: "Excellent prompt following and readable lettering in images. Far too large for an in-browser download.",
    available: false,
  },
  {
    id: "sd-1.5",
    name: "Stable Diffusion 1.5",
    family: "Stable Diffusion v1.5",
    params: "0.9B",
    size: "about 2 GB",
    steps: "20–30 steps",
    needs: "WebGPU; slow without one",
    repo: "stable-diffusion-v1-5/stable-diffusion-v1-5",
    repoLabel: "stable-diffusion-v1-5",
    license: "CreativeML OpenRAIL-M",
    blurb: "The classic the others were distilled from. Flexible and well documented, but much slower per image.",
    available: false,
  },
];

function modelUrl(model) {
  return `https://huggingface.co/${model.repo}/resolve/main/${model.file}`;
}

function modelById(id) {
  return MODELS.find((m) => m.id === id) || null;
}

function huggingFacePage(repo) {
  return `https://huggingface.co/${repo}`;
}

function formatSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(2)} GB`;
  return `${Math.round(bytes / 1048576)} MB`;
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
const LS_MODEL = "kiln.model.v1";
const LS_CURRENT = "kiln.current.v1"; // which chat was open, so a reload lands back in it
const LS_LOADING = "kiln.loading.v1"; // set while a model opens; survives a tab crash
const LS_GEN = "kiln.gen.v1"; // set while a reply is being written; survives a tab crash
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
  if (bytes > 1.4e9) return { ctx: 1024, batch: 32, maxTokens: 256, history: 2200 };
  if (bytes > 600e6) return { ctx: 1536, batch: 48, maxTokens: 320, history: 3000 };
  return { ctx: 2048, batch: 64, maxTokens: 384, history: 4200 };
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
  modelSupport: true,
  busy: null, // null | "loading" | "generating"
  load: null, // { name, fromCache, controller, id }
  gen: null, // AbortController
  progress: new Map(), // catalog id -> { loaded, total }
  streamEl: null,
  sheetTab: "chat", // "chat" | "image"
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
const loaderDetail = $("#loader-detail");
const loaderCancel = $("#loader-cancel");
const chip = $("#model-chip");
const chipName = $("#chip-name");
const netPill = $("#net-pill");
const chatList = $("#chat-list");
const chatListEmpty = $("#chat-list-empty");
const clearChatsBtn = $("#clear-chats");
const modelsCount = $("#models-count");
const composer = $("#composer");
const input = $("#input");
const sendBtn = $("#send");
const hint = $("#hint");
const noticeEl = $("#notice");
const noticeText = $("#notice-text");
const sheet = $("#sheet");
const sheetScrim = $("#sheet-scrim");
const sheetTitle = $("#sheet-title");
const sheetLede = $("#sheet-lede");
const sheetFoot = $("#sheet-foot");
const tabChat = $("#tab-chat");
const tabImage = $("#tab-image");
const panelChat = $("#panel-chat");
const panelImage = $("#panel-image");
const modelGroups = $("#model-groups");
const imageList = $("#image-list");
const sheetNote = $("#sheet-note");
const storageInfo = $("#storage-info");
const removeAllBtn = $("#remove-all");
const localFileInput = $("#local-file");
const dockMeta = $("#dock-meta");
const toastEl = $("#toast");

/* ---------- Small helpers ---------- */
function loadChats() {
  try {
    const data = JSON.parse(localStorage.getItem(LS_CHATS) || "[]");
    if (!Array.isArray(data)) return [];
    return data
      .filter((c) => c && typeof c.id === "string" && Array.isArray(c.messages))
      .map((c) => ({
        id: c.id,
        title: typeof c.title === "string" ? c.title : "New chat",
        updatedAt: Number(c.updatedAt) || Date.now(),
        messages: c.messages
          .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
          .map((m) => ({ role: m.role, content: m.content, error: !!m.error, stopped: !!m.stopped })),
      }));
  } catch {
    return [];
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
      messages: c.messages.slice(-80).map((m) => ({ role: m.role, content: m.content, error: !!m.error, stopped: !!m.stopped })),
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

// Rough memory guidance. navigator.deviceMemory is coarse (and missing in
// Firefox/Safari), so it only ever makes us more careful, never less.
function lowMemoryDevice() {
  const mem = Number(navigator.deviceMemory) || 0;
  return (mem > 0 && mem <= 4) || isSmallScreen();
}

function threadCount() {
  const cores = Number(navigator.hardwareConcurrency) || 2;
  return Math.max(1, Math.min(lowMemoryDevice() ? 2 : 4, cores));
}

// Ask before starting a download that a constrained device will struggle to
// open. Returns true when it is fine to continue.
function confirmHeavy(model) {
  if (!lowMemoryDevice()) return true;
  const mem = Number(navigator.deviceMemory) || 0;
  const tooBig = model.bytes > 1.4e9 || (mem > 0 && mem <= 2 && model.bytes > 350e6) || (mem > 0 && mem <= 4 && model.bytes > 900e6);
  if (!tooBig) return true;
  return confirm(
    `${model.name} is ${formatSize(model.bytes)} and needs ${model.needs}. ` +
    "This device may not have enough free memory to open it, and the tab can close itself without warning.\n\n" +
    "SmolLM2 360M or Qwen2.5 0.5B are much safer choices. Press OK to try anyway."
  );
}

let toastTimer = 0;
function toast(text) {
  toastEl.textContent = text;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.hidden = true; }, 3200);
}

function setNotice(text, tone = "warn") {
  if (!text) { noticeEl.hidden = true; return; }
  noticeText.textContent = text;
  noticeEl.dataset.tone = tone;
  noticeEl.hidden = false;
}

function friendlyError(err) {
  const raw = String(err?.message || err || "Unknown error");
  if (/memory|alloc|out of bounds|bad_alloc|aborted\(\)|array buffer|too large|unreachable/i.test(raw)) return "the browser ran out of memory opening the model. The download may still be saved — close other tabs, reload, and try a smaller model if it happens again.";
  if (/fetch|network|load failed|failed to fetch/i.test(raw)) return "the download was interrupted. Check your connection and try again.";
  if (/quota|storage|space/i.test(raw)) return "this browser is out of storage space. Remove a model you no longer use, then try again.";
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
  if (!engine) return;
  try { await engine.wllama.exit(); } catch { /* already released */ }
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
  closeSheet();
  const fromCache = state.installed.has(model.id);
  await disposeEngine();
  state.busy = "loading";
  state.load = { id: model.id, name: model.name, fromCache, controller: new AbortController() };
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
  try {
    if (!fromCache && navigator.storage?.persist) navigator.storage.persist().catch(() => {});
    const lim = limitFor(model.bytes);
    await engine.wllama.loadModelFromUrl(modelUrl(model), {
      // n_gpu_layers: 0 keeps wllama on the CPU backend — the WebGPU default
      // is what has been crashing tabs after the download completes.
      n_gpu_layers: 0,
      n_ctx: lim.ctx,
      n_batch: lim.batch,
      n_ubatch: lim.batch,
      n_threads: threadCount(),
      useCache: true,
      signal: state.load.controller.signal,
      progressCallback: ({ loaded, total }) => {
        if (!state.load) return;
        const size = total || model.bytes;
        state.progress.set(model.id, { loaded, total: size });
        state.load.fromCache = false;
        queuePaint(loaded, size);
      },
    });
    engine.modelId = model.id;
    engine.limits = lim;
    rememberModel(model.id);
    setNotice("");
    if (!auto) toast(`${model.name} is ready. Your chats stay in this browser.`);
  } catch (err) {
    const aborted = state.load?.controller.signal.aborted || err?.name === "AbortError";
    await disposeEngine();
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
  closeSheet();
  await disposeEngine();
  state.busy = "loading";
  state.load = { id: null, name: file.name.replace(/\.gguf$/i, ""), fromCache: false, local: true, controller: null };
  renderAll();
  const engine = engineInstance();
  try {
    const lim = limitFor(file.size);
    await engine.wllama.loadModel([file], {
      n_gpu_layers: 0, // CPU backend, see limitFor()
      n_ctx: lim.ctx,
      n_batch: lim.batch,
      n_ubatch: lim.batch,
      n_threads: threadCount(),
    });
    engine.local = { name: file.name, bytes: file.size };
    engine.limits = lim;
    engine.modelId = null;
    setNotice("");
    toast(`${state.load.name} is open in this tab. It won't be kept after you close it.`);
  } catch (err) {
    console.error(err);
    await disposeEngine();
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
// Generation settings. Tiny models drift easily, so they sample less freely.
function samplingFor(bytes) {
  if (bytes < 200e6) {
    return { system: TINY_SYSTEM_PROMPT, temperature: 0.4, top_p: 0.9, top_k: 30, repeat_penalty: 1.1 };
  }
  return { system: SYSTEM_PROMPT, temperature: 0.7, top_p: 0.9, top_k: 40, repeat_penalty: 1.08 };
}

async function generate(chat) {
  const engine = state.engine;
  const controller = new AbortController();
  state.gen = controller;
  state.busy = "generating";
  const reply = chat.messages[chat.messages.length - 1];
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
  let used = 0;
  const past = chat.messages.slice(0, -1);
  for (let i = past.length - 1; i >= 0; i -= 1) {
    const m = past[i];
    if (!m.content || m.error) continue;
    const text = String(m.content);
    if (used + text.length > limits.history && history.length) break;
    history.unshift({ role: m.role, content: text });
    used += text.length;
  }
  const sampling = samplingFor(modelBytes(engine));
  const messages = [{ role: "system", content: sampling.system }, ...history];
  const params = {
    messages,
    max_tokens: limits.maxTokens,
    temperature: sampling.temperature,
    top_p: sampling.top_p,
    top_k: sampling.top_k,
    repeat_penalty: sampling.repeat_penalty,
    abortSignal: controller.signal,
  };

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
      if (target) target.replaceChildren(...renderRich(reply.content), makeCaret());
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
    const stream = await engine.wllama.createChatCompletion({ ...params, stream: true });
    for await (const chunk of stream) {
      const problem = chunkError(chunk);
      if (problem) throw new Error(problem);
      const delta = chunkText(chunk);
      if (delta) {
        ready();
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
      const res = await engine.wllama.createChatCompletion({ ...params, stream: false });
      const problem = chunkError(res);
      if (problem) throw new Error(problem);
      const full = chunkText(res);
      if (full.trim()) {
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
      const pre = make("pre");
      const code = make("code");
      code.textContent = chunk.replace(/^[\w.+-]*[ \t]*\r?\n/, "");
      pre.append(code);
      nodes.push(pre);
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
        openSheet("chat");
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
  emptySub.textContent = ready
    ? "Ask anything. Your conversation stays in this browser."
    : installed
      ? "Your model is saved in this browser. Open it to start chatting — no download needed."
      : "Pick a small model first, or open a GGUF file you already have. Everything runs inside this tab — nothing is sent to a server.";
  emptyCta.hidden = ready;
  emptyCta.textContent = installed ? "Open my model" : "Choose a model";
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
      bubble.append(...renderRich(msg.content));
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
      if (msg.stopped) {
        const stopped = make("span", "msg-stopped");
        stopped.textContent = "Stopped";
        foot.append(stopped);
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

function renderLoader() {
  const load = state.load;
  if (!load) return;
  if (load.local) {
    loaderTitle.textContent = `Opening ${load.name}`;
    loaderText.textContent = "Reading the model file from this device. If it is large this can take a few seconds.";
    loaderBar.classList.add("is-indeterminate");
    loaderFill.style.width = "";
    loaderDetail.textContent = "";
    loaderCancel.hidden = true;
    return;
  }
  loaderTitle.textContent = load.fromCache ? `Opening ${load.name}` : `Downloading ${load.name}`;
  loaderText.textContent = load.fromCache
    ? "Loading from this browser's storage. No internet needed."
    : "One-time download. The model is kept in this browser, so next time it opens instantly and works offline.";
  loaderCancel.hidden = false;
  const progress = state.progress.get(load.id);
  if (!load.fromCache && progress) {
    loaderBar.classList.remove("is-indeterminate");
    loaderFill.style.width = `${Math.max(1, Math.min(100, (progress.loaded / progress.total) * 100))}%`;
    loaderDetail.textContent = `${formatSize(progress.loaded)} of ${formatSize(progress.total)} · ${Math.round((progress.loaded / progress.total) * 100)}%`;
    loaderBar.setAttribute("aria-valuenow", String(Math.round((progress.loaded / progress.total) * 100)));
  } else {
    loaderBar.classList.add("is-indeterminate");
    loaderFill.style.width = "";
    loaderDetail.textContent = "";
    loaderBar.removeAttribute("aria-valuenow");
  }
}

function paintLoader(loaded, total) {
  if (state.busy !== "loading" || !state.load || state.load.local) return;
  const pct = Math.max(0, Math.min(100, (loaded / total) * 100));
  loaderTitle.textContent = `Downloading ${state.load.name}`;
  loaderText.textContent = "One-time download. The model is kept in this browser, so next time it opens instantly and works offline.";
  loaderBar.classList.remove("is-indeterminate");
  loaderFill.style.width = `${Math.max(1, pct)}%`;
  loaderDetail.textContent = `${formatSize(loaded)} of ${formatSize(total)} · ${Math.round(pct)}%`;
  loaderBar.setAttribute("aria-valuenow", String(Math.round(pct)));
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
    const verb = state.load.local || state.load.fromCache ? "Opening" : "Downloading";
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
  renderDock();
  if (!sheet.hidden) {
    if (state.sheetTab === "image") renderImageModels();
    else renderModels();
  }
}

/* ---------- Rendering: model sheet ---------- */
function actionButton(label, cls, handler) {
  const btn = make("button", `btn btn-small ${cls}`);
  btn.type = "button";
  btn.textContent = label;
  btn.addEventListener("click", handler);
  return btn;
}

function renderModels() {
  modelGroups.replaceChildren();
  const loadedId = state.engine?.modelId || null;
  const busy = !!state.busy;
  let anyInstalled = false;

  // One section per group, in the order defined in models.js. Any model not
  // listed in MODEL_GROUPS still shows up, in a final section of its own.
  const byId = new Map(MODELS.map((m) => [m.id, m]));
  const placed = new Set();
  const plan = [];
  for (const group of MODEL_GROUPS) {
    const items = group.ids.map((id) => byId.get(id)).filter(Boolean);
    if (!items.length) continue;
    items.forEach((m) => placed.add(m.id));
    const section = make("section", "model-group");
    const head = make("header", "group-head");
    const title = make("h3");
    title.textContent = group.label;
    const hint = make("p");
    hint.textContent = group.hint;
    head.append(title, hint);
    const list = make("ul", "model-list");
    section.append(head, list);
    modelGroups.append(section);
    for (const model of items) plan.push({ model, list });
  }
  const rest = MODELS.filter((m) => !placed.has(m.id));
  if (rest.length) {
    const section = make("section", "model-group");
    const list = make("ul", "model-list");
    section.append(list);
    modelGroups.append(section);
    for (const model of rest) plan.push({ model, list });
  }

  for (const { model, list } of plan) {
    const li = make("li", `model${loadedId === model.id ? " is-inuse" : ""}`);
    li.dataset.id = model.id;

    const top = make("div", "model-top");
    const titleWrap = make("div");
    const h3 = make("h3");
    h3.append(document.createTextNode(model.name));
    const tag = make("span", `model-tag${model.tag === "Recommended" ? " is-rec" : ""}`);
    tag.textContent = model.tag;
    h3.append(tag);
    const meta = make("p", "model-meta");
    meta.textContent = `${model.family} · ${model.params} parameters · ${formatSize(model.bytes)} · ${model.needs}`;
    titleWrap.append(h3, meta);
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

  // Storage + foot
  let storedBytes = 0;
  for (const entry of state.installed.values()) storedBytes += entry.size;
  const parts = [];
  if (state.installed.size) parts.push(`${state.installed.size} model${state.installed.size === 1 ? "" : "s"} saved (${formatSize(storedBytes)})`);
  storageInfo.textContent = parts.join(" · ") || "No models saved yet";
  const loadedInUse = !!state.engine?.modelId;
  const removable = [...state.installed.keys()].filter((id) => id !== loadedId).length;
  removeAllBtn.hidden = removable === 0;
  removeAllBtn.disabled = busy;
  removeAllBtn.textContent = "Remove saved models";

  sheetNote.innerHTML = state.modelSupport
    ? `${lowMemoryDevice() ? "<strong>This device looks memory-limited.</strong> Start with a model under <em>Light &amp; quick</em>; larger ones may close the tab when they open. " : ""}Models run entirely in this tab with <a href="https://github.com/ngxson/wllama" target="_blank" rel="noopener">wllama</a> (llama.cpp in WebAssembly). Best in desktop Chrome, Edge or Firefox. Small models give short, simple answers — that is normal. <a href="docs.html#models">Help me choose</a>`
    : "This browser can't store models between visits (private windows often block it). You can still open a GGUF file from this device, but it won't be kept after you close the tab.";
  if (loadedInUse && removable === 0 && state.installed.size === 1) removeAllBtn.hidden = true;
}

function renderImageModels() {
  imageList.replaceChildren();
  for (const model of IMAGE_MODELS) {
    const li = make("li", "model image-model");
    li.dataset.id = model.id;

    const top = make("div", "model-top");
    const titleWrap = make("div");
    const h3 = make("h3");
    h3.append(document.createTextNode(model.name));
    const tag = make("span", "model-tag is-soon");
    tag.textContent = model.available ? "Available" : "Not in this build";
    h3.append(tag);
    const meta = make("p", "model-meta");
    meta.textContent = `${model.family} · ${model.params} parameters · ${model.size} download · ${model.steps} · ${model.license}`;
    titleWrap.append(h3, meta);
    top.append(titleWrap);
    li.append(top);

    const blurb = make("p", "model-blurb");
    blurb.textContent = model.blurb;
    li.append(blurb);

    const needs = make("p", "image-needs");
    const needsLabel = make("span", "image-needs-label");
    needsLabel.textContent = "Would need";
    const needsValue = make("span");
    needsValue.textContent = model.needs;
    needs.append(needsLabel, needsValue);
    li.append(needs);

    const foot = make("div", "model-foot");
    const link = make("a", "btn btn-small btn-quiet");
    link.href = huggingFacePage(model.repo);
    link.target = "_blank";
    link.rel = "noopener";
    link.title = model.repo;
    link.textContent = "View on Hugging Face";
    foot.append(link);
    li.append(foot);

    imageList.append(li);
  }
}

/* ---------- Sheet + sidebar open/close ---------- */
function setSheetTab(tab) {
  const next = tab === "image" ? "image" : "chat";
  const isImage = next === "image";
  state.sheetTab = next;
  tabChat.setAttribute("aria-selected", String(!isImage));
  tabImage.setAttribute("aria-selected", String(isImage));
  tabChat.tabIndex = isImage ? -1 : 0;
  tabImage.tabIndex = isImage ? 0 : -1;
  panelChat.hidden = isImage;
  panelImage.hidden = !isImage;
  sheetFoot.hidden = isImage;
  sheetTitle.textContent = isImage ? "Image models" : "Choose a model";
  sheetLede.textContent = isImage
    ? "Text-to-image models that run offline, and what each one would need to run here."
    : "A chat model downloads once and is kept by your browser. After that, chat works offline.";
  if (isImage) renderImageModels();
  else renderModels();
}

let lastFocus = null;
function openSheet(tab = "chat") {
  const wanted = tab === "image" ? "image" : "chat";
  if (!sheet.hidden) { setSheetTab(wanted); return; }
  lastFocus = document.activeElement;
  setSheetTab(wanted);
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
$("#open-models").addEventListener("click", () => { closeSidebar(); openSheet("chat"); });
$("#open-image").addEventListener("click", () => { closeSidebar(); openSheet("image"); });
tabChat.addEventListener("click", () => setSheetTab("chat"));
tabImage.addEventListener("click", () => setSheetTab("image"));
for (const tab of [tabChat, tabImage]) {
  tab.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next = state.sheetTab === "chat" ? "image" : "chat";
    setSheetTab(next);
    (next === "image" ? tabImage : tabChat).focus();
  });
}
chip.addEventListener("click", () => openSheet("chat"));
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
emptyCta.addEventListener("click", openSheet);
loaderCancel.addEventListener("click", () => state.load?.controller?.abort());
$("#notice-close").addEventListener("click", () => setNotice(""));
removeAllBtn.addEventListener("click", removeAllInstalled);
$("#local-file-btn").addEventListener("click", () => localFileInput.click());
$("#dock-file").addEventListener("click", () => localFileInput.click());
$("#composer-file").addEventListener("click", () => localFileInput.click());
localFileInput.addEventListener("change", () => {
  const file = localFileInput.files?.[0];
  localFileInput.value = "";
  if (file) loadLocalFile(file);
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
  renderPrompts();
  renderAll();
  const chatCount = $("#tab-chat-count");
  const imageCount = $("#tab-image-count");
  if (chatCount) chatCount.textContent = String(MODELS.length);
  if (imageCount) imageCount.textContent = String(IMAGE_MODELS.length);
  if (repoReady) $("#colab-meta").textContent = "Colab + Kaggle";
  else $("#colab-meta").textContent = "Colab";

  await refreshInstalled();
  renderAll();

  // Kiln never opens a model on its own at startup. A model saved by the
  // browser is only listed as "saved"; it loads when the person presses Open.
  // Auto-opening a model that is too big for the device would crash the tab
  // on every single visit, with no chance to pick a smaller one instead.

  // If the last visit was cut short while a reply was being written, reopen
  // that chat and say what happened. Without this, a tab that closes
  // mid-reply lands back on the start screen and the message seems to vanish.
  const cutReply = takeInterruptedReply();
  if (cutReply) {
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
    const id = String(interrupted).replace(/:open$/, "");
    const name = modelById(id)?.name || "The model";
    setNotice(
      `${name} didn't finish opening last time — this browser probably ran out of memory. Close other tabs, then open a smaller model from the list. ${name} is still saved, and you can remove it or try it again whenever you like.`,
      "warn"
    );
  }

  // index.html?open=gguf comes from the Train page ("Open my model in Chat").
  // Land the person on the local-file card so they can pick the kiln_model.gguf
  // their notebook exported. The file picker itself needs a real click.
  if (openGgufRequested() && !state.busy) {
    openSheet("chat");
    const picker = $("#local-file-btn");
    if (picker) {
      picker.classList.add("is-highlight");
      requestAnimationFrame(() => picker.scrollIntoView({ block: "center" }));
      picker.focus({ preventScroll: true });
    }
    setNotice("Press “Open a GGUF file from this device” and choose the kiln_model.gguf your notebook exported. It runs in this tab and nothing is uploaded.", "ok");
  }
}

function openGgufRequested() {
  try {
    return new URLSearchParams(location.search).get("open") === "gguf" || location.hash === "#gguf";
  } catch {
    return false;
  }
}

boot().catch((err) => {
  window.__kilnBooted = true;
  console.error("Kiln failed to start", err);
  setNotice(`Kiln couldn't start in this browser: ${friendlyError(err)}`, "warn");
});
