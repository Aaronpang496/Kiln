/*! Kiln page helpers - single-file bundle for cloud.html and docs.html.
 *  Sections: site.config.js, page.js (shared header menu, year, Colab link). */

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
   page.js
   ============================================================ */
// Small shared behaviours for docs.html and cloud.html.

for (const el of document.querySelectorAll("[data-year]")) el.textContent = String(new Date().getFullYear());

/* Header: fit the nav or switch to the compact menu. */
const header = document.getElementById("header");
const nav = document.getElementById("nav");
const toggle = header?.querySelector(".menu-btn");
if (header && nav && toggle) {
  const setOpen = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    header.toggleAttribute("data-open", open);
    document.documentElement.classList.toggle("menu-open", open);
  };
  toggle.addEventListener("click", () => setOpen(!header.hasAttribute("data-open")));
  nav.addEventListener("click", (event) => { if (event.target.closest("a")) setOpen(false); });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && header.hasAttribute("data-open")) { setOpen(false); toggle.focus(); }
  });
  const fit = () => {
    header.removeAttribute("data-compact");
    const compact = nav.scrollWidth > nav.clientWidth + 1 || window.innerWidth < 780;
    header.toggleAttribute("data-compact", compact);
    if (!compact) setOpen(false);
  };
  new ResizeObserver(fit).observe(header);
  fit();
  const onScroll = () => header.toggleAttribute("data-scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

/* "Open in Colab": one click once the site knows its public GitHub repository.
   Colab reads the notebook straight from GitHub, so before the site is hosted
   there (preview, local copy, private repo) the button can only open Colab's
   home page. In that case "Download notebook" becomes the first action and the
   note spells out the upload route instead of promising a deep link. */
const colabLinks = [...document.querySelectorAll('[data-cloud-link="colab"]')];
const colabNote = document.querySelector("[data-cloud-note]");
const colabDownload = document.querySelector(".hero-actions a[download]");

/* Put the reliable action first: Colab + one click when the repo is known,
   otherwise Download + upload by hand. The HTML ships in the "download first"
   state so it is also right before this script runs and without JavaScript. */
function arrangeHeroActions(ready) {
  const link = colabLinks[0];
  if (!colabDownload || !link || colabDownload.parentElement !== link.parentElement) return;
  const primary = ready ? link : colabDownload;
  const quiet = ready ? colabDownload : link;
  // "btn" is the base style and stays on both; only the ember modifier moves.
  primary.classList.add("btn", "btn-ember");
  quiet.classList.add("btn");
  quiet.classList.remove("btn-ember");
  primary.after(quiet);
}

if (colabLinks.length) {
  arrangeHeroActions(repoReady);
}

if (colabLinks.length && repoReady) {
  const setColab = (path) => {
    for (const link of colabLinks) {
      link.href = colabUrlFor(path);
      link.target = "_blank";
      link.rel = "noopener";
    }
  };
  setColab(notebookPaths[0]);
  if (colabNote) colabNote.textContent = "This opens the notebook straight in Google Colab. Sign in with a Google account, pick a copy, and it is ready to run. Using Kaggle? Download the notebook and import it there.";

  // GitHub Pages can be fed from the repo root (the normal setup) or from a
  // public/ folder (the bundled workflow). Ask GitHub which one holds the
  // notebook; if that fails (offline, rate limit) keep the default path.
  (async () => {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 5000);
    try {
      for (const path of notebookPaths) {
        const res = await fetch(
          `https://api.github.com/repos/${cloud.repo}/contents/${path}?ref=${encodeURIComponent(cloud.branch)}`,
          { signal: ctl.signal, headers: { Accept: "application/vnd.github+json" } }
        );
        if (res.ok) { setColab(path); break; }
      }
    } catch { /* offline or rate-limited: keep the default path */ }
    finally { clearTimeout(timer); }
  })();
} else if (colabLinks.length && colabNote) {
  colabNote.textContent = "The one-click Colab button switches on once this site is on GitHub Pages with a public repository. Until then: press Download notebook, open colab.research.google.com, choose File → Upload notebook and pick the file you just downloaded. On Kaggle, import it at kaggle.com/code/new.";
}


/* ---------- Offline shell (service worker) + manual update / purge ---------- */
// Same registration as the chat page so docs and the Train page also work offline
// once visited. Buttons marked data-pwa="update" ask a waiting worker to take over
// and reload; data-pwa="purge" deletes the cached shell. navigator.onLine is never
// trusted here; the worker itself is network-first for pages.
(function () {
  if (!("serviceWorker" in navigator)) return;
  const local = location.hostname === "localhost" || location.hostname === "127.0.0.1";
  if (location.protocol !== "https:" && !local) return;
  try { navigator.serviceWorker.register("sw.js").catch(() => {}); } catch { /* older browser */ }
  const buttons = document.querySelectorAll("[data-pwa]");
  for (const btn of buttons) {
    btn.addEventListener("click", async () => {
      const what = btn.getAttribute("data-pwa");
      const note = document.querySelector("[data-pwa-note]");
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        if (what === "purge") {
          const worker = reg && (reg.active || reg.waiting);
          if (worker) worker.postMessage({ type: "PURGE_SHELL" });
          const keys = "caches" in window ? await caches.keys() : [];
          await Promise.all(keys.filter((k) => k.startsWith("kiln-shell-")).map((k) => caches.delete(k)));
          if (note) note.textContent = "Offline shell cache cleared. Reload the page to fetch fresh files.";
        } else {
          if (reg && reg.waiting) reg.waiting.postMessage({ type: "SKIP_WAITING" });
          else if (reg) await reg.update().catch(() => {});
          if (note) note.textContent = "Checking for a newer Kiln shell\u2026";
          location.reload();
        }
      } catch {
        if (note) note.textContent = "This browser did not allow cache control here.";
      }
    });
  }
})();
