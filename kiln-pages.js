/*! Kiln Train + Help scripts - single-file bundle for cloud.html and docs.html.
 *  Sections: site.config.js, page.js, studio.js, settings.js. */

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


/* ============================================================
   studio.js
   ============================================================ */
// Kiln Fine-tuning Studio — a playback dashboard for a training run.
//
// Two sources of data:
//   * a deterministic, clearly labelled SAMPLE run generated below, so the
//     dashboard can be explored without training anything, and
//   * a real kiln_training_log.json written by kiln_finetune.ipynb
//     (format "kiln.training-log.v1").
// The log is read in this tab only; it is never uploaded anywhere.

const LOG_FORMAT = "kiln.training-log.v1";
const MAX_LOG_LINES = 120;
const CHART_COLORS = {
  violet: "#8b5cf6",
  bright: "#ded2ff",
  mint: "#5fe3b4",
  amber: "#ffb35c",
  rose: "#ff7aa8",
  grid: "rgba(255,255,255,.07)",
  axis: "rgba(255,255,255,.16)",
  text: "rgba(255,255,255,.46)",
};

const root = document.getElementById("st-app");
if (root) initStudio(root);

function initStudio(root) {
  const el = {};
  for (const id of [
    "st-run", "st-run-label", "st-restart", "st-load", "st-file", "st-speed", "st-status", "st-msg", "st-chat-cta",
    "st-runname", "st-runmeta", "st-epoch", "st-progress", "st-progress-fill", "st-steptext",
    "st-elapsed", "st-eta", "st-tps",
    "st-loss", "st-loss-sub", "st-lr", "st-lr-sub", "st-gnorm", "st-gnorm-sub", "st-evalloss", "st-evalloss-sub",
    "st-table", "st-log", "st-logpill",
    "st-gpu-name", "st-gpu-util", "st-gpu-util-fill", "st-gpu-mem", "st-gpu-mem-fill",
    "st-gpu-temp", "st-gpu-temp-fill", "st-gpu-power", "st-gpu-power-fill", "st-gpu-note",
    "st-config", "st-data", "chart-loss", "chart-grad", "chart-lr", "chart-eval",
  ]) el[id] = document.getElementById(id);

  const state = {
    run: buildSampleRun(),
    cursor: 0,
    playing: false,
    finished: false,
    speed: 1,
    timer: 0,
    stride: 1,
    logged: 0, // steps already written to the console
    loggedEvals: 0,
    finishLogged: false,
    logLines: [],
  };

  /* ---------- loading a run ---------- */
  function loadRun(run, { announce = true } = {}) {
    stopTimer();
    state.run = run;
    state.cursor = 0;
    state.playing = false;
    state.finished = false;
    state.stride = Math.max(1, Math.ceil(run.steps.length / 90));
    // The "chat with your tuned model" banner belongs to real runs only.
    if (el["st-chat-cta"]) el["st-chat-cta"].hidden = !!run.sample;
    resetLog();
    fillStatic();
    renderFrame();
    syncControls();
    if (announce) {
      if (run.sample) setMessage("Playing the sample run. These numbers are simulated to show what a healthy fine-tune looks like — not results from any real model.", "warn");
      else setMessage(`Loaded ${run.fileName || "your training log"}${run.created ? ` from ${formatCreated(run.created)}` : ""}. Replaying your real run — press play.`, "ok");
    }
  }

  function resetLog() {
    const run = state.run;
    state.logged = 0;
    state.loggedEvals = 0;
    state.finishLogged = false;
    state.logLines = [makeLogLine(`run loaded · ${run.config.base_model || "model"} · ${run.steps.length} steps · ${run.train_examples ?? "?"} train / ${run.eval_examples ?? "?"} eval · ${run.config.epochs ?? "?"} epochs${run.sample ? " · SIMULATED SAMPLE" : " · from kiln_training_log.json"}`)];
    paintLog();
  }

  /* ---------- message + controls ---------- */
  function setMessage(text, tone = "warn") {
    if (!el["st-msg"]) return;
    if (!text) { el["st-msg"].hidden = true; return; }
    el["st-msg"].textContent = text;
    el["st-msg"].dataset.tone = tone;
    el["st-msg"].hidden = false;
  }

  function syncControls() {
    const { run, playing, finished, cursor } = state;
    const label = playing ? "Pause" : finished ? "Play again" : cursor > 0 ? "Resume" : run.sample ? "Play sample run" : "Replay my run";
    el["st-run-label"].textContent = label;
    el["st-restart"].hidden = cursor === 0 && !playing;

    let tone = "idle";
    let text = "Ready to replay";
    if (playing) {
      tone = "run";
      text = run.sample ? "Simulated run · playing" : "Replaying your log";
    } else if (finished) {
      if (run.sample) { tone = "warn"; text = "Sample run finished · simulated"; }
      else { tone = "ok"; text = "Run complete · your log"; }
    } else if (cursor > 0) {
      tone = run.sample ? "warn" : "idle";
      text = run.sample ? "Sample paused · simulated" : "Paused";
    } else if (run.sample) {
      tone = "warn";
      text = "Sample data · simulated";
    }
    el["st-status"].dataset.tone = tone;
    el["st-status"].lastChild.textContent = text;
    el["st-speed"].textContent = `${state.speed}×`;
    root.classList.toggle("is-playing", playing);
    if (el["st-logpill"]) {
      el["st-logpill"].dataset.tone = playing ? "run" : finished ? "ok" : "idle";
      el["st-logpill"].lastChild.textContent = playing ? "live" : finished ? "done" : "ready";
    }
  }

  /* ---------- playback ---------- */
  const intervalMs = () => Math.round(300 / state.speed);

  function stopTimer() {
    if (state.timer) clearInterval(state.timer);
    state.timer = 0;
  }

  function play() {
    const total = state.run.steps.length;
    if (!total) return;
    if (state.finished || state.cursor >= total) {
      state.cursor = 0;
      state.finished = false;
      state.stride = Math.max(1, Math.ceil(total / 90));
      resetLog();
    }
    state.playing = true;
    stopTimer();
    state.timer = setInterval(tick, intervalMs());
    syncControls();
    renderFrame();
  }

  function pause() {
    state.playing = false;
    stopTimer();
    syncControls();
  }

  function restart() {
    stopTimer();
    state.cursor = 0;
    state.finished = false;
    resetLog();
    play();
  }

  function tick() {
    if (!state.playing) return;
    const total = state.run.steps.length;
    const next = Math.min(total, state.cursor + state.stride);
    if (next === state.cursor) { pause(); return; }
    state.cursor = next;
    if (state.cursor >= total) {
      state.finished = true;
      state.playing = false;
      stopTimer();
    }
    renderFrame();
    if (state.finished) syncControls();
  }

  /* ---------- static panels ---------- */
  function fillStatic() {
    const run = state.run;
    const c = run.config || {};
    const shortModel = shortModelName(c.base_model);
    if (run.sample) {
      el["st-runname"].textContent = "Sample run (simulated)";
      el["st-runmeta"].textContent = `${shortModel} · ${run.train_examples} train / ${run.eval_examples} eval · ${run.steps.length} steps · LoRA r=${c.lora_r ?? "–"}`;
    } else {
      el["st-runname"].textContent = `${shortModel} · my run`;
      el["st-runmeta"].textContent = `${run.created ? formatCreated(run.created) : "imported log"} · ${run.train_examples ?? "?"} train / ${run.eval_examples ?? "?"} eval · ${run.steps.length} steps`;
    }

    fillList(el["st-config"], [
      ["Base model", c.base_model || "–"],
      ["Method", `LoRA · r=${c.lora_r ?? "–"}${c.lora_alpha ? ` · alpha ${c.lora_alpha}` : ""}`],
      ["Epochs", c.epochs ?? "–"],
      ["Learning rate", Number.isFinite(c.learning_rate) ? fmtSci(c.learning_rate) : "–"],
      ["Max length", c.max_len ? `${c.max_len} tokens` : "–"],
      ["Batch × accum", `${c.batch_size ?? "–"} × ${c.grad_accum ?? "–"}`],
      ["Seed", c.seed ?? "–"],
    ]);
    fillList(el["st-data"], [
      ["Train examples", fmtInt(run.train_examples)],
      ["Eval examples", fmtInt(run.eval_examples)],
      ["Steps per epoch", fmtInt(run.steps_per_epoch)],
      ["Total steps", fmtInt(run.total_steps)],
      ["Tokens seen", run.tokens_total ? fmtInt(run.tokens_total) : "–"],
      ["Duration", run.duration_seconds ? fmtClock(run.duration_seconds) : "–"],
    ]);

    if (run.sample) {
      el["st-gpu-name"].lastChild.textContent = "Tesla T4 · 15 GB";
      el["st-gpu-note"].textContent = "Filled for the simulated sample run. Your notebook log does not record GPU telemetry, so these meters stay empty for a real run.";
    } else {
      el["st-gpu-name"].lastChild.textContent = "Not in log";
      el["st-gpu-note"].textContent = "The notebook log records loss, learning rate, gradient norm, tokens and timing — not GPU telemetry. These meters are filled for the simulated sample run only.";
    }
  }

  function fillList(dl, rows) {
    if (!dl) return;
    dl.replaceChildren();
    for (const [label, value] of rows) {
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.textContent = String(value);
      dl.append(dt, dd);
    }
  }

  /* ---------- per-frame rendering ---------- */
  function renderFrame() {
    const run = state.run;
    const steps = run.steps.slice(0, state.cursor);
    const last = steps[steps.length - 1] || null;
    const total = run.total_steps || run.steps.length;
    const epochs = run.config.epochs || (run.evals?.length || 1);
    const clip = run.clip_limit || 1.0;
    const warmup = run.warmup_steps || Math.max(1, Math.round(total * 0.1));

    // progress
    const pct = total ? (state.cursor / run.steps.length) * 100 : 0;
    el["st-progress-fill"].style.width = `${Math.max(0, Math.min(100, pct))}%`;
    el["st-progress"].setAttribute("aria-valuenow", String(Math.round(pct)));
    el["st-steptext"].textContent = `Step ${last ? last.step : 0} / ${total}`;
    el["st-epoch"].lastChild.textContent = `Epoch ${last ? Math.min(last.epoch, epochs) : 0} / ${epochs}`;

    const elapsedNow = last ? last.elapsed : 0;
    el["st-elapsed"].textContent = `${fmtClock(elapsedNow)} elapsed`;
    if (!last) el["st-eta"].textContent = "– ETA";
    else if (state.cursor >= run.steps.length) el["st-eta"].textContent = "done";
    else {
      const avg = elapsedNow / Math.max(1, steps.length);
      el["st-eta"].textContent = `${fmtClock(avg * (run.steps.length - state.cursor))} ETA`;
    }
    el["st-tps"].textContent = last ? `${Math.round(tokPerSec(run.steps, state.cursor - 1))} tok/s` : "– tok/s";

    // metric tiles
    const losses = steps.map((s) => s.loss);
    const bestLoss = losses.length ? Math.min(...losses) : null;
    el["st-loss"].textContent = last ? last.loss.toFixed(4) : "–";
    el["st-loss-sub"].textContent = last ? `step ${last.step} · best ${bestLoss.toFixed(4)}` : "cross-entropy, lower is better";

    el["st-lr"].textContent = last ? fmtSci(last.lr) : "–";
    el["st-lr-sub"].textContent = last ? (last.step <= warmup ? "warmup phase" : "decay, after warmup") : "warmup, then decay";

    el["st-gnorm"].textContent = last ? last.grad_norm.toFixed(2) : "–";
    el["st-gnorm-sub"].textContent = last ? (last.grad_norm > clip ? `above clip limit ${clip} · clipped` : `under the clip limit ${clip}`) : "clipped at the limit";

    const shownEvals = visibleEvals();
    const lastEval = shownEvals[shownEvals.length - 1];
    el["st-evalloss"].textContent = lastEval ? lastEval.loss.toFixed(4) : "–";
    el["st-evalloss-sub"].textContent = lastEval ? `after epoch ${lastEval.epoch}` : "measured each epoch";

    // side: GPU meters
    if (run.sample && last && last.gpu) {
      const g = last.gpu;
      el["st-gpu-util"].textContent = `${Math.round(g.util)}%`;
      el["st-gpu-util-fill"].style.width = `${Math.max(0, Math.min(100, g.util))}%`;
      el["st-gpu-mem"].textContent = `${g.mem.toFixed(1)} / 15 GB`;
      el["st-gpu-mem-fill"].style.width = `${Math.max(0, Math.min(100, (g.mem / 15) * 100))}%`;
      el["st-gpu-temp"].textContent = `${Math.round(g.temp)} °C`;
      el["st-gpu-temp-fill"].style.width = `${Math.max(0, Math.min(100, ((g.temp - 25) / 60) * 100))}%`;
      el["st-gpu-power"].textContent = `${Math.round(g.power)} W`;
      el["st-gpu-power-fill"].style.width = `${Math.max(0, Math.min(100, (g.power / 70) * 100))}%`;
    } else {
      el["st-gpu-util"].textContent = "–";
      el["st-gpu-mem"].textContent = "–";
      el["st-gpu-temp"].textContent = "–";
      el["st-gpu-power"].textContent = "–";
      for (const key of ["st-gpu-util-fill", "st-gpu-mem-fill", "st-gpu-temp-fill", "st-gpu-power-fill"]) el[key].style.width = "0%";
    }

    renderTable(steps);
    syncLog(steps, shownEvals);
    drawCharts(steps, shownEvals, total, clip, warmup);
  }

  function visibleEvals() {
    const run = state.run;
    if (!run.evals || !run.evals.length) return [];
    const upto = state.cursor >= run.steps.length ? Infinity : (run.steps[state.cursor - 1]?.step ?? 0);
    return run.evals.filter((e) => e.step <= upto);
  }

  /* ---------- table ---------- */
  function renderTable(steps) {
    const body = el["st-table"];
    if (!body) return;
    body.replaceChildren();
    if (!steps.length) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 7;
      td.className = "st-empty";
      td.textContent = state.run.sample ? "No steps yet. Press “Play sample run” to start." : "No steps yet. Press “Replay my run” to start.";
      tr.append(td);
      body.append(tr);
      return;
    }
    const startIndex = Math.max(0, state.cursor - 6);
    for (let i = state.cursor - 1; i >= startIndex; i -= 1) {
      const s = state.run.steps[i];
      const tr = document.createElement("tr");
      if (i === state.cursor - 1) tr.className = "is-latest";
      const cells = [
        String(s.step),
        String(s.epoch),
        s.loss.toFixed(4),
        fmtSci(s.lr),
        s.grad_norm ? s.grad_norm.toFixed(2) : "–",
        String(Math.round(tokPerSec(state.run.steps, i))),
        fmtClock(s.elapsed),
      ];
      for (const value of cells) {
        const td = document.createElement("td");
        td.textContent = value;
        tr.append(td);
      }
      body.append(tr);
    }
  }

  /* ---------- console ---------- */
  function makeLogLine(text) {
    return `[00:00] ${text}`;
  }

  function syncLog(steps, evals) {
    const run = state.run;
    const clip = run.clip_limit || 1.0;
    let changed = false;
    for (let i = state.logged; i < steps.length; i += 1) {
      const s = steps[i];
      const clipped = s.grad_norm > clip ? " (clipped)" : "";
      state.logLines.push(`[${fmtClock(s.elapsed)}] step ${String(s.step).padStart(String(run.total_steps).length, " ")}/${run.total_steps} · loss ${s.loss.toFixed(4)} · lr ${fmtSci(s.lr)} · |g| ${s.grad_norm.toFixed(2)}${clipped}`);
      changed = true;
    }
    state.logged = steps.length;
    for (let i = state.loggedEvals; i < evals.length; i += 1) {
      const e = evals[i];
      const after = run.steps.find((s) => s.step >= e.step);
      state.logLines.push(`[${fmtClock(after ? after.elapsed : 0)}] eval after epoch ${e.epoch} · loss ${e.loss.toFixed(4)}`);
      changed = true;
    }
    state.loggedEvals = evals.length;
    if (state.finished && !state.finishLogged && steps.length) {
      const last = steps[steps.length - 1];
      const bestEval = evals.length ? Math.min(...evals.map((e) => e.loss)) : null;
      state.logLines.push(`[${fmtClock(last.elapsed)}] finished · final train loss ${last.loss.toFixed(4)}${bestEval !== null ? ` · best eval ${bestEval.toFixed(4)}` : ""} · ${fmtClock(last.elapsed)} total · ${run.sample ? "sample data (simulated)" : "your run"}`);
      state.finishLogged = true;
      changed = true;
    }
    if (state.logLines.length > MAX_LOG_LINES) state.logLines.splice(0, state.logLines.length - MAX_LOG_LINES);
    if (changed) paintLog();
  }

  function paintLog() {
    if (!el["st-log"]) return;
    el["st-log"].textContent = state.logLines.join("\n");
    el["st-log"].scrollTop = el["st-log"].scrollHeight;
  }

  /* ---------- charts ---------- */
  function drawCharts(steps, evals, total, clip, warmup) {
    const xMax = Math.max(1, total);
    drawStepLoss(steps, evals, xMax);
    drawGrad(steps, xMax, clip);
    drawLr(steps, xMax, warmup);
    drawEval(evals, xMax);
  }

  function drawStepLoss(steps, evals, xMax) {
    const sampled = downsample(steps, 420);
    const raw = sampled.map((s) => ({ x: s.step, y: s.loss }));
    const ema = emaSeries(sampled).map((s, i) => ({ x: sampled[i].step, y: s }));
    const pts = evals.map((e) => ({ x: e.step, y: e.loss, color: CHART_COLORS.amber }));
    drawChart(el["chart-loss"], {
      xMax,
      series: [
        { points: raw, color: CHART_COLORS.violet, width: 1.4, alpha: 0.55, dot: false },
        { points: ema, color: CHART_COLORS.bright, width: 2.2, dot: true },
      ],
      markers: pts,
      empty: "Press play to plot the training loss.",
      yFormat: (v) => v.toFixed(2),
    });
  }

  function drawGrad(steps, xMax, clip) {
    const sampled = downsample(steps, 420);
    const pts = sampled.map((s) => ({ x: s.step, y: s.grad_norm }));
    const ys = pts.map((p) => p.y).concat(clip * 1.1);
    drawChart(el["chart-grad"], {
      xMax,
      yRange: niceRange(ys, { zero: true }),
      series: [{ points: pts, color: CHART_COLORS.mint, width: 2, fill: true, dot: true }],
      guides: [{ y: clip, label: `clip ${clip}` }],
      empty: "Press play to plot the gradient norm.",
      yFormat: (v) => (v >= 10 ? v.toFixed(0) : v.toFixed(2)),
    });
  }

  function drawLr(steps, xMax, warmup) {
    const sampled = downsample(steps, 420);
    const pts = sampled.map((s) => ({ x: s.step, y: s.lr }));
    drawChart(el["chart-lr"], {
      xMax,
      yRange: niceRange(pts.map((p) => p.y), { zero: true }),
      series: [{ points: pts, color: CHART_COLORS.amber, width: 2.2, fill: true, dot: true }],
      markers: steps.length && warmup < xMax ? [{ x: warmup, y: null, color: CHART_COLORS.amber, vertical: true }] : [],
      empty: "Press play to plot the learning rate.",
      yFormat: (v) => fmtSci(v),
    });
  }

  function drawEval(evals, xMax) {
    const pts = evals.map((e) => ({ x: e.step, y: e.loss }));
    drawChart(el["chart-eval"], {
      xMax,
      series: [{ points: pts, color: CHART_COLORS.rose, width: 2, dot: true, fill: false }],
      empty: state.run.evals && state.run.evals.length
        ? "Eval loss is measured at the end of each epoch."
        : "This run didn't record an eval split.",
      emptyWhenNoPoints: true,
      yFormat: (v) => v.toFixed(2),
    });
  }

  // Generic line chart on a <canvas>, drawn in CSS pixels with DPR scaling.
  function drawChart(canvas, opts) {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 8 || rect.height < 8) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const padL = 46, padR = 12, padT = 12, padB = 24;
    const plotW = Math.max(10, w - padL - padR);
    const plotH = Math.max(10, h - padT - padB);

    const allPoints = [];
    const seriesList = (opts.series || []).filter((s) => s.points && s.points.length);
    for (const s of seriesList) for (const p of s.points) allPoints.push(p);
    for (const m of opts.markers || []) if (m && m.y !== null && m.y !== undefined) allPoints.push(m);

    let yRange = opts.yRange;
    if (!yRange) yRange = niceRange(allPoints.map((p) => p.y), { zero: false, minSpan: 0.5 });
    const [yLo, yHi] = yRange;
    const xMax = Math.max(1, opts.xMax || 1);
    const X = (x) => padL + (Math.max(0, Math.min(xMax, x)) / xMax) * plotW;
    const Y = (y) => padT + plotH - ((Math.max(yLo, Math.min(yHi, y)) - yLo) / (yHi - yLo || 1)) * plotH;

    // grid + y labels
    ctx.font = "10px 'JetBrains Mono', ui-monospace, monospace";
    ctx.textBaseline = "middle";
    ctx.textAlign = "right";
    ctx.lineWidth = 1;
    const ticks = 4;
    for (let i = 0; i <= ticks; i += 1) {
      const v = yLo + ((yHi - yLo) * i) / ticks;
      const y = Math.round(Y(v)) + 0.5;
      ctx.strokeStyle = CHART_COLORS.grid;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + plotW, y); ctx.stroke();
      ctx.fillStyle = CHART_COLORS.text;
      ctx.fillText(opts.yFormat ? opts.yFormat(v) : String(v), padL - 7, y);
    }

    // x labels
    ctx.textBaseline = "top";
    ctx.textAlign = "center";
    const xTicks = w < 300 ? 3 : 5;
    for (let i = 0; i <= xTicks; i += 1) {
      const stepNum = Math.round((xMax * i) / xTicks);
      const x = X(stepNum);
      ctx.fillStyle = CHART_COLORS.text;
      ctx.fillText(String(stepNum), Math.max(padL + 8, Math.min(padL + plotW - 8, x)), padT + plotH + 7);
    }

    // empty state
    if (!seriesList.length && !(opts.markers || []).length) {
      ctx.fillStyle = CHART_COLORS.text;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "11.5px 'Manrope', system-ui, sans-serif";
      ctx.fillText(opts.empty || "No data yet.", padL + plotW / 2, padT + plotH / 2);
      return;
    }

    // guides (horizontal reference lines)
    for (const g of opts.guides || []) {
      const y = Math.round(Y(g.y)) + 0.5;
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = "rgba(255,255,255,.34)";
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + plotW, y); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = "rgba(255,255,255,.5)";
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText(g.label, padL + 6, y - 3);
    }

    // series
    for (const s of seriesList) {
      const pts = s.points;
      ctx.save();
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = s.alpha ?? 1;
      ctx.lineWidth = s.width || 2;
      ctx.beginPath();
      pts.forEach((p, i) => { const x = X(p.x), y = Y(p.y); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
      ctx.stroke();

      if (s.fill && pts.length > 1) {
        const baseY = Y(yLo);
        const grad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
        grad.addColorStop(0, hexToRgba(s.color, 0.24));
        grad.addColorStop(1, hexToRgba(s.color, 0.0));
        ctx.globalAlpha = 1;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(X(pts[0].x), baseY);
        pts.forEach((p) => ctx.lineTo(X(p.x), Y(p.y)));
        ctx.lineTo(X(pts[pts.length - 1].x), baseY);
        ctx.closePath();
        ctx.fill();
      }
      if (s.dot && pts.length) {
        const lastP = pts[pts.length - 1];
        ctx.globalAlpha = 1;
        ctx.fillStyle = s.color;
        ctx.beginPath(); ctx.arc(X(lastP.x), Y(lastP.y), 3.4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(8,10,22,.9)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    // markers and eval points
    for (const m of opts.markers || []) {
      if (!m) continue;
      if (m.vertical) {
        const x = Math.round(X(m.x)) + 0.5;
        ctx.save();
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = hexToRgba(m.color || "#ffffff", 0.55);
        ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + plotH); ctx.stroke();
        ctx.restore();
        continue;
      }
      if (m.y === null || m.y === undefined) continue;
      ctx.fillStyle = m.color || "#ffffff";
      ctx.beginPath(); ctx.arc(X(m.x), Y(m.y), 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(8,10,22,.9)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  /* ---------- file loading ---------- */
  el["st-load"].addEventListener("click", () => el["st-file"].click());
  el["st-file"].addEventListener("change", () => {
    const file = el["st-file"].files?.[0];
    el["st-file"].value = "";
    if (file) readLogFile(file);
  });

  let dragDepth = 0;
  root.addEventListener("dragenter", (event) => {
    if (!event.dataTransfer || ![...event.dataTransfer.types].includes("Files")) return;
    event.preventDefault();
    dragDepth += 1;
    root.classList.add("is-drop");
  });
  root.addEventListener("dragover", (event) => {
    if (event.dataTransfer && [...event.dataTransfer.types].includes("Files")) event.preventDefault();
  });
  root.addEventListener("dragleave", () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (!dragDepth) root.classList.remove("is-drop");
  });
  root.addEventListener("drop", (event) => {
    if (!event.dataTransfer || !event.dataTransfer.files?.length) return;
    event.preventDefault();
    dragDepth = 0;
    root.classList.remove("is-drop");
    readLogFile(event.dataTransfer.files[0]);
  });

  async function readLogFile(file) {
    if (file.size > 8 * 1024 * 1024) {
      setMessage(`${file.name} is ${(file.size / 1048576).toFixed(1)} MB — that is too large for a training log (they are normally a few kilobytes).`, "warn");
      return;
    }
    let text = "";
    try {
      text = await file.text();
    } catch {
      setMessage(`Couldn't read ${file.name}. Try choosing the file again.`, "warn");
      return;
    }
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      setMessage(`${file.name} isn't valid JSON. Choose kiln_training_log.json from the unzipped kiln_adapter.zip.`, "warn");
      return;
    }
    const result = normalizeLog(data);
    if (result.error) {
      setMessage(`${file.name}: ${result.error}`, "warn");
      return;
    }
    result.run.fileName = file.name;
    loadRun(result.run);
  }

  /* ---------- events ---------- */
  el["st-run"].addEventListener("click", () => { if (state.playing) pause(); else play(); });
  el["st-restart"].addEventListener("click", restart);
  el["st-speed"].addEventListener("click", () => {
    state.speed = state.speed === 1 ? 2 : state.speed === 2 ? 4 : 1;
    if (state.playing) {
      stopTimer();
      state.timer = setInterval(tick, intervalMs());
    }
    syncControls();
  });

  let resizeFrame = 0;
  const redraw = () => {
    if (resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      const steps = state.run.steps.slice(0, state.cursor);
      const total = state.run.total_steps || state.run.steps.length;
      drawCharts(steps, visibleEvals(), total, state.run.clip_limit || 1.0, state.run.warmup_steps || Math.max(1, Math.round(total * 0.1)));
    });
  };
  if ("ResizeObserver" in window) new ResizeObserver(redraw).observe(root);
  else window.addEventListener("resize", redraw);

  loadRun(state.run, { announce: false });
}

/* ====================== sample run (simulated) ====================== */

function buildSampleRun() {
  const rand = mulberry32(20261227);
  const noise = (amp) => (rand() * 2 - 1) * amp;
  const config = {
    base_model: "Qwen/Qwen2.5-0.5B-Instruct",
    epochs: 3,
    lora_r: 16,
    lora_alpha: 32,
    learning_rate: 2e-4,
    max_len: 512,
    seed: 42,
    batch_size: 1,
    grad_accum: 4,
  };
  const stepsPerEpoch = 12;
  const totalSteps = stepsPerEpoch * config.epochs;
  const warmup = Math.max(1, Math.round(totalSteps * 0.1));
  const steps = [];
  const evals = [];
  let elapsed = 0;
  let tokensTotal = 0;

  for (let s = 1; s <= totalSteps; s += 1) {
    const x = (s - 1) / (totalSteps - 1);
    const epoch = Math.ceil(s / stepsPerEpoch);
    const lr = s <= warmup
      ? config.learning_rate * (s / warmup)
      : config.learning_rate * (0.1 + 0.9 * 0.5 * (1 + Math.cos(Math.PI * ((s - warmup) / Math.max(1, totalSteps - warmup)))));
    const epochStartBump = (s - 1) % stepsPerEpoch === 0 ? 0.045 : 0;
    const loss = Math.max(0.35, 1.1 + 2.3 * Math.exp(-3.3 * x) + noise(0.05) + epochStartBump);
    // clip_grad_norm_ returns the norm *before* clipping, so early steps sit above the limit.
    const gradNorm = Math.max(0.12, 0.62 + 4.6 * Math.exp(-5.2 * x) + noise(0.16));
    const tokens = Math.round(360 + rand() * 150);
    tokensTotal += tokens;
    elapsed += 3.1 + rand() * 1.1 + (s === 1 ? 0.9 : 0);
    steps.push({
      step: s,
      epoch,
      loss: round(loss, 5),
      lr: Number(lr.toPrecision(4)),
      grad_norm: round(gradNorm, 4),
      tokens,
      tokens_per_step: round(tokensTotal / s, 1),
      elapsed: round(elapsed, 2),
      gpu: {
        util: 86 + rand() * 13,
        mem: 4.5 + x * 0.7 + rand() * 0.15,
        temp: 57 + x * 9 + rand() * 2.5,
        power: 53 + rand() * 12,
      },
    });
    if (s % stepsPerEpoch === 0) {
      const evalX = (s - 1) / (totalSteps - 1);
      evals.push({ step: s, epoch, loss: round(Math.max(0.3, 1.02 + 2.15 * Math.exp(-2.9 * evalX) + noise(0.025) + epoch * 0.015), 5) });
    }
  }

  return {
    sample: true,
    format: LOG_FORMAT,
    created: null,
    config,
    total_steps: totalSteps,
    steps_per_epoch: stepsPerEpoch,
    train_examples: 48,
    eval_examples: 8,
    duration_seconds: round(elapsed, 1),
    final_train_loss: steps[steps.length - 1].loss,
    tokens_total: tokensTotal,
    clip_limit: 1.0,
    warmup_steps: warmup,
    steps,
    evals,
  };
}

/* ====================== validation for imported logs ====================== */

function normalizeLog(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { error: "that file doesn't look like a Kiln training log." };
  }
  if (data.format !== LOG_FORMAT) {
    const found = data.format ? `"${String(data.format).slice(0, 40)}"` : "none";
    return { error: `expected "format": "${LOG_FORMAT}" but found ${found}. Use kiln_training_log.json from the notebook.` };
  }
  if (!Array.isArray(data.steps) || !data.steps.length) {
    return { error: "the log has no steps. Did the training cell finish?" };
  }
  const steps = [];
  for (let i = 0; i < data.steps.length; i += 1) {
    const s = data.steps[i];
    if (!s || typeof s !== "object") continue;
    const loss = Number(s.loss);
    if (!Number.isFinite(loss)) continue;
    steps.push({
      step: integer(s.step, i + 1),
      epoch: integer(s.epoch, 1),
      loss,
      lr: number(s.lr, 0),
      grad_norm: number(s.grad_norm, 0),
      tokens: number(s.tokens, 0),
      tokens_per_step: number(s.tokens_per_step, 0),
      elapsed: number(s.elapsed, 0),
    });
  }
  if (!steps.length) return { error: "none of the steps in that log has a numeric loss." };
  steps.sort((a, b) => a.step - b.step);

  const evals = Array.isArray(data.evals)
    ? data.evals
        .filter((e) => e && Number.isFinite(Number(e.loss)))
        .map((e) => ({ step: integer(e.step, steps[steps.length - 1].step), epoch: integer(e.epoch, 1), loss: Number(e.loss) }))
        .sort((a, b) => a.step - b.step)
    : [];

  const cfg = data.config && typeof data.config === "object" ? data.config : {};
  const lastStep = steps[steps.length - 1];
  const epochs = integer(cfg.epochs, lastStep.epoch || 1);
  const totalSteps = Math.max(integer(data.total_steps, lastStep.step), lastStep.step);
  const tokensTotal = steps.reduce((sum, s) => sum + (s.tokens || 0), 0);

  return {
    run: {
      sample: false,
      format: LOG_FORMAT,
      created: typeof data.created === "string" ? data.created : null,
      config: {
        base_model: typeof cfg.base_model === "string" ? cfg.base_model : "",
        epochs,
        lora_r: cfg.lora_r,
        lora_alpha: cfg.lora_alpha,
        learning_rate: number(cfg.learning_rate, 0),
        max_len: cfg.max_len,
        seed: cfg.seed,
        batch_size: cfg.batch_size,
        grad_accum: cfg.grad_accum,
      },
      total_steps: totalSteps,
      steps_per_epoch: integer(data.steps_per_epoch, Math.max(1, Math.round(steps.length / Math.max(1, epochs)))),
      train_examples: integer(data.train_examples, null),
      eval_examples: integer(data.eval_examples, null),
      duration_seconds: number(data.duration_seconds, lastStep.elapsed),
      final_train_loss: number(data.final_train_loss, lastStep.loss),
      tokens_total: tokensTotal,
      clip_limit: number(data.clip_limit, 1.0),
      warmup_steps: integer(data.warmup_steps, Math.max(1, Math.round(totalSteps * 0.1))),
      steps,
      evals,
    },
  };
}

/* ====================== small helpers ====================== */

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function round(value, digits) {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}

function number(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function integer(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n) : fallback;
}

function fmtClock(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function fmtSci(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n === 0) return "0";
  if (Math.abs(n) >= 0.01) return n.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
  const [mantissa, exponent] = n.toExponential(2).split("e");
  return `${mantissa}e${Number(exponent)}`;
}

function fmtInt(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "–";
  return Math.round(n).toLocaleString("en-US");
}

function formatCreated(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso).slice(0, 10);
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function shortModelName(name) {
  const text = String(name || "").trim();
  if (!text) return "Model";
  return text.split("/").pop();
}

function tokPerSec(steps, index) {
  const s = steps[index];
  if (!s) return 0;
  const prev = index > 0 ? steps[index - 1] : null;
  const dt = prev ? s.elapsed - prev.elapsed : s.elapsed;
  const tokens = prev ? s.tokens : s.tokens || s.tokens_per_step;
  if (dt > 0 && tokens > 0) return tokens / dt;
  return s.tokens_per_step || 0;
}

function downsample(steps, maxPoints) {
  if (steps.length <= maxPoints) return steps;
  const out = [];
  const stride = Math.ceil(steps.length / maxPoints);
  for (let i = 0; i < steps.length; i += stride) out.push(steps[i]);
  if (out[out.length - 1] !== steps[steps.length - 1]) out.push(steps[steps.length - 1]);
  return out;
}

function emaSeries(sampled, alpha = 0.28) {
  const out = [];
  let current = null;
  for (const s of sampled) {
    current = current === null ? s.loss : current + alpha * (s.loss - current);
    out.push(current);
  }
  return out;
}

function niceRange(values, { zero = false, minSpan = 0.5 } = {}) {
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of values) {
    if (!Number.isFinite(v)) continue;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0, 1];
  if (zero) lo = Math.min(0, lo);
  if (hi - lo < minSpan) {
    const mid = (hi + lo) / 2;
    lo = mid - minSpan / 2;
    hi = mid + minSpan / 2;
    if (zero) lo = Math.max(0, lo);
  }
  const pad = (hi - lo) * 0.12;
  return [zero ? Math.max(0, lo - pad * 0.2) : lo - pad, hi + pad];
}

function hexToRgba(hex, alpha) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ""));
  if (!m) return `rgba(255,255,255,${alpha})`;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

/* ============================================================
   settings.js — Training settings panel (cloud.html only)
   ============================================================ */
// Lets you set up a run on the Train page and download it as kiln_config.json.
// kiln_finetune.ipynb (cell 1) reads that file when it sits in its working
// directory (/content in Colab, /kaggle/working in Kaggle) and lets its values
// win over the notebook's own form. Nothing is uploaded from this page: the
// file only leaves as a download, and the choices are remembered in this
// browser's localStorage (kiln.setup.v1) so they survive a reload.

const SETUP_KEY = "kiln.setup.v1";
const SETUP_DEFAULTS = {
  base_model: "Qwen/Qwen2.5-0.5B-Instruct",
  data_source: "bundled",
  test_prompt: "What is Kiln?",
  epochs: 2,
  max_len: 512,
  lora_r: 16,
  learning_rate: 0.0002,
  quant_type: "Q4_K_M",
  export_gguf: true,
};
const SETUP_NAMES = {
  "Qwen/Qwen2.5-0.5B-Instruct": "Qwen2.5 0.5B",
  "Qwen/Qwen2.5-1.5B-Instruct": "Qwen2.5 1.5B",
  "HuggingFaceTB/SmolLM2-360M-Instruct": "SmolLM2 360M",
};
// Roughly what kiln_model.gguf weighs for each base model, in GB (about the
// same as the base model's own GGUF file on Hugging Face).
const SETUP_SIZES = {
  "Qwen/Qwen2.5-0.5B-Instruct": { Q4_K_M: 0.49, Q8_0: 0.53, f16: 0.99 },
  "Qwen/Qwen2.5-1.5B-Instruct": { Q4_K_M: 1.12, Q8_0: 1.61, f16: 3.09 },
  "HuggingFaceTB/SmolLM2-360M-Instruct": { Q4_K_M: 0.27, Q8_0: 0.39, f16: 0.72 },
};

const setupRoot = document.getElementById("setup");
if (setupRoot) initSetup(setupRoot);

function initSetup(form) {
  const byId = (id) => document.getElementById(id);
  const els = {
    prompt: byId("setup-prompt"), promptCount: byId("setup-prompt-count"), dataNote: byId("setup-data-note"),
    epochs: byId("setup-epochs"), epochsOut: byId("setup-epochs-out"),
    maxlen: byId("setup-maxlen"), maxlenOut: byId("setup-maxlen-out"), rankOut: byId("setup-rank-out"),
    lr: byId("setup-lr"), quant: byId("setup-quant"), exportBox: byId("setup-export"),
    summary: byId("setup-summary"), reset: byId("setup-reset"), msg: byId("setup-msg"),
  };

  const clampNumber = (value, lo, hi, fallback) => {
    const n = Number(value);
    return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fallback;
  };

  /* ---------- read / write the form ---------- */
  function read() {
    const picked = (name) => form.querySelector(`input[name="${name}"]:checked`);
    const base = picked("base_model");
    const rank = picked("lora_r");
    const prompt = String(els.prompt.value || "").replace(/\s+/g, " ").trim().slice(0, 200);
    return {
      base_model: base && SETUP_NAMES[base.value] ? base.value : SETUP_DEFAULTS.base_model,
      data_source: picked("data_source")?.value === "upload" ? "upload" : "bundled",
      test_prompt: prompt || SETUP_DEFAULTS.test_prompt,
      epochs: Math.round(clampNumber(els.epochs.value, 1, 4, SETUP_DEFAULTS.epochs)),
      max_len: Math.round(clampNumber(els.maxlen.value, 128, 1024, SETUP_DEFAULTS.max_len) / 128) * 128,
      lora_r: rank && [8, 16, 32].includes(Number(rank.value)) ? Number(rank.value) : SETUP_DEFAULTS.lora_r,
      learning_rate: [0.0001, 0.0002, 0.0005].includes(Number(els.lr.value)) ? Number(els.lr.value) : SETUP_DEFAULTS.learning_rate,
      quant_type: ["Q4_K_M", "Q8_0", "f16"].includes(els.quant.value) ? els.quant.value : SETUP_DEFAULTS.quant_type,
      export_gguf: !!els.exportBox.checked,
    };
  }

  function apply(cfg) {
    const c = { ...SETUP_DEFAULTS, ...(cfg && typeof cfg === "object" ? cfg : {}) };
    const setRadio = (name, value) => {
      const inputs = [...form.querySelectorAll(`input[name="${name}"]`)];
      if (!inputs.length) return;
      let matched = false;
      for (const input of inputs) {
        input.checked = input.value === String(value);
        if (input.checked) matched = true;
      }
      if (!matched) inputs[0].checked = true;
    };
    setRadio("base_model", SETUP_NAMES[c.base_model] ? c.base_model : SETUP_DEFAULTS.base_model);
    setRadio("data_source", c.data_source === "upload" ? "upload" : "bundled");
    setRadio("lora_r", [8, 16, 32].includes(Number(c.lora_r)) ? Number(c.lora_r) : SETUP_DEFAULTS.lora_r);
    els.prompt.value = String(c.test_prompt || SETUP_DEFAULTS.test_prompt).slice(0, 200);
    els.epochs.value = String(Math.round(clampNumber(c.epochs, 1, 4, SETUP_DEFAULTS.epochs)));
    els.maxlen.value = String(Math.round(clampNumber(c.max_len, 128, 1024, SETUP_DEFAULTS.max_len) / 128) * 128);
    els.lr.value = [0.0001, 0.0002, 0.0005].includes(Number(c.learning_rate))
      ? String(Number(c.learning_rate)) : String(SETUP_DEFAULTS.learning_rate);
    els.quant.value = ["Q4_K_M", "Q8_0", "f16"].includes(c.quant_type) ? c.quant_type : SETUP_DEFAULTS.quant_type;
    els.exportBox.checked = c.export_gguf !== false;
  }

  /* ---------- remembered on this device only ---------- */
  function loadStored() {
    try {
      const raw = localStorage.getItem(SETUP_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }
  function saveStored(cfg) {
    try { localStorage.setItem(SETUP_KEY, JSON.stringify(cfg)); } catch { /* private window: simply not remembered */ }
  }

  /* ---------- labels and summary ---------- */
  const fmtSize = (gb) => (!Number.isFinite(gb) ? "" : gb < 1 ? `${Math.round(gb * 1000)} MB` : `${gb.toFixed(1)} GB`);
  const setFill = (input) => {
    const min = Number(input.min), max = Number(input.max), value = Number(input.value);
    const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
    input.style.setProperty("--fill", `${pct}%`);
  };

  function say(text, tone) {
    els.msg.hidden = !text;
    els.msg.textContent = text || "";
    els.msg.dataset.tone = tone || "";
  }

  function refresh({ persist = true } = {}) {
    const cfg = read();
    els.epochsOut.textContent = String(cfg.epochs);
    els.maxlenOut.textContent = String(cfg.max_len);
    els.rankOut.textContent = String(cfg.lora_r);
    setFill(els.epochs);
    setFill(els.maxlen);
    els.promptCount.textContent = `${els.prompt.value.length} / 200`;
    els.dataNote.textContent = cfg.data_source === "upload"
      ? "The notebook shows an upload button in cell 3. Pick a CSV or JSON file there; nothing is chosen or sent from this page."
      : "Six sample rows, enough for a first test run. No file needed.";
    els.quant.disabled = !cfg.export_gguf;
    const parts = [SETUP_NAMES[cfg.base_model], `${cfg.epochs} epoch${cfg.epochs === 1 ? "" : "s"}`, `rank ${cfg.lora_r}`];
    if (cfg.export_gguf) parts.push(cfg.quant_type, `GGUF about ${fmtSize(SETUP_SIZES[cfg.base_model]?.[cfg.quant_type])}`);
    else parts.push("no GGUF export");
    els.summary.textContent = parts.join(" \u00b7 ");
    if (persist) saveStored(cfg);
    return cfg;
  }

  /* ---------- download kiln_config.json ---------- */
  function download(cfg) {
    const payload = {
      format: "kiln.training-config.v1",
      created: new Date().toISOString(),
      base_model: cfg.base_model,
      data_source: cfg.data_source,
      test_prompt: cfg.test_prompt,
      epochs: cfg.epochs,
      lora_r: cfg.lora_r,
      learning_rate: cfg.learning_rate,
      max_len: cfg.max_len,
      export_gguf: cfg.export_gguf,
      quant_type: cfg.quant_type,
    };
    const text = JSON.stringify(payload, null, 2) + "\n";
    const link = document.createElement("a");
    link.download = "kiln_config.json";
    link.rel = "noopener";
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    link.href = url;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const cfg = refresh({ persist: false });
    try {
      download(cfg);
      saveStored(cfg);
      say(
        `Saved kiln_config.json for ${SETUP_NAMES[cfg.base_model]} (${cfg.epochs} epoch${cfg.epochs === 1 ? "" : "s"}). ` +
        "Upload it to the notebook's Files panel first, then choose Run all.",
        "ok"
      );
    } catch (error) {
      say("This browser could not save the file. Try the Download settings button in Safari or Chrome.", "warn");
    }
  });

  els.reset.addEventListener("click", () => {
    apply(SETUP_DEFAULTS);
    refresh();
    say("Reset to the recommended defaults.", "ok");
  });

  const onEdit = () => { say(""); refresh(); };
  form.addEventListener("input", onEdit);
  form.addEventListener("change", onEdit);

  apply(loadStored() || SETUP_DEFAULTS);
  refresh({ persist: false });
}
