# 🔥 Kiln

<a href="https://lounge.ai/@aaronpang496"><img src="https://lounge.ai/api/badge/aaronpang496" alt="Aaron Pang on AI Lounge" height="28"></a>

**A 100% browser-native, zero-server AI toaster oven powered by `wllama` (`llama.cpp` in WebAssembly/WebGPU) for running safe, bite-sized-yet-genius local `.gguf` models 🛡️—paired with Kiln Train (`cloud.html`), a dark-mode launchpad that hijacks Google Colab's free GPUs to fine-tune your own 0.36B–4B digital gremlin (plus 7B–8B adapter-only) 🏋️‍♂️**—shamelessly inspired by **Unsloth** 🦥, built on an iPad in Hong Kong, and held together by iced lemon tea 🍋🧊, Secondary 1 sleep deprivation, and a **\$0.00** server budget 💸🔥.

👉 **Bake your own AI before Google Chrome devours your last 3 MB of RAM like a Victorian orphan:** [aaronpang496.github.io/Kiln/](https://aaronpang496.github.io/Kiln/cloud.html)  

🏋️ **Borrow Google's free GPU to train your custom model right now:** [Launch Kiln Studio on Google Colab](https://colab.research.google.com/github/aaronpang496/Kiln/blob/main/kiln_studio.ipynb)

🔮 **Soon fusing into the Prisma AI mothership:** [aaronpang496.github.io/Prisma/](https://aaronpang496.github.io/Prisma/)

> *(Yes, I am a Form 1 student coding an entire AI ecosystem on an iPad and iPhone because desks are overrated and AWS wants a credit card I legally cannot own yet 💳🚫. No, you do not need an RTX 5090 that costs more than a 3-room flat. Yes, we are legally borrowing Google's free electricity to train your model—and yes, this entire engine is about to merge straight into **Prisma AI** like Dragon Ball Z characters 🔮🤝🔥!)*

---

## 🔮 Incoming Crossover Event: Merging Into Prisma AI!

Kiln is officially graduating from a feral solo lab experiment and **merging directly into [Prisma AI](https://aaronpang496.github.io/Prisma/)** 🧬!

Right now, Prisma AI survives the *Free-Tier Hunger Games* by parkouring across 40+ free cloud APIs (Cloudflare, OpenRouter, Kilo, OVHcloud, Puter ☁️🤸) like a raccoon dodging laser beams. Soon, when your Wi-Fi dies inside a Tuen Mun MTR tunnel 🚇📵 or every free cloud provider on Earth decides to take a synchronized group nap at 3:00 PM 😴💀, **Prisma AI will summon (AVENGERS, ASSEMBLE!!!) Kiln's local in-browser `wllama` engine from the shadows as the ultimate offline backup**—giving you unstoppable hybrid cloud + local AI for **\$0.00** 🏆.

*(Bonus lore: Even **`PRISMA-CORE-MICRO`** is being fine-tuned next 🛸!)*

---

## 🎯 Why Kiln Exists (The Two-Part Hybrid Stack 🧠)

Most *"run AI locally!"* tutorials tell you to install 14 Python environments, compile C++ from scratch, sell a kidney for VRAM 🫘💸, and run a sketchy `.exe` file that definitely mines Dogecoin on your grandma's PC 🐕⛏️. Meanwhile, downloading a 70 GB monster model turns your laptop into a **Class-4 Volcanic Hazard** 🌋💻.

Kiln takes a pragmatic **two-part hybrid architecture** instead:

1. **`index.js` — The Browser Inference Engine (`wllama 4.1.0`, `llama.cpp` `b13358-08c00f2`):** Runs compact, vetted GGUF models directly inside your browser tab—supporting OPFS caching, sharded/split files, LoRAs, multimodal (`mmproj`), speculative decoding (draft models), TTS/ASR, realtime audio sessions, and even optional `ggml-rpc` workers *(with embeddings kept off by default on mobile to protect RAM)*.
2. **`cloud.html` — Kiln Train (The Cloud Fine-Tuning Launcher):** A self-contained dark-mode control room with a **41-model mobile-first picker** (~138px cards, 2 full + 3rd peeking on phones, swipe/drag on touch, arrows on wider screens) that offloads heavy training straight to a **Google Colab GPU**—with live progress, loss curves, and one-tap **Open in Kiln** chunked transfer straight into browser storage.

---

## 🏋️ How Kiln Trains Models (Every Way You Can Bake a Gremlin 🍞)

Why talk to a boring default chatbot with the personality of wet cardboard 📦😐 when you can train your own custom **0.36B–4B** AI (or **7B–8B adapter-only**) for **\$0.00**? Because a browser tab cannot physically survive full weight training in RAM without summoning the Hong Kong Fire Services Department 🚒, Kiln uses **Google Colab's free GPUs** to do the heavy lifting:

* **One-Click Colab Escape Hatch (`cloud.html` 🚪):** Smash **Train a model** (or launch **[Kiln Studio on Google Colab](https://colab.research.google.com/github/aaronpang496/Kiln/blob/main/kiln_studio.ipynb)**) to pick from **41 models** (including **Granite 3.2 2B/8B**, **OLMo 2 1B/7B**, and **Qwen3 4B Thinking**) and teleport straight into the notebook—mooching off Google's free GPU while your iPad sips iced tea in air-conditioned comfort 🥤❄️.
* **Research-Grade Fast Fine-Tuning ⚡:** Built around **PiSSA / DoRA / LoRA+**, **NEFTune**, **answer-only `-100` masking**, **ORPO/SimPO preference alignment**, and **`llama-imatrix` 3-bit quantization**—plus `kiln_training_log.json` and multi-turn assistant-reply training so you don't need a nuclear power plant to customize a smart model.
* **Anti-Babbling & Stop-Token Guards 🛑:** Training data is cleaned automatically before use (whitespace tidied, empty/no-alphanumeric answers dropped, unclosed ```` ``` ```` fences dropped, missing turns dropped, exact duplicates removed). Fine-tunes stop on **every** end-of-turn token the model's chat template uses (`<|im_end|>`, `<|eot_id|>`, etc.)—written into `generation_config.json` too—plus `repetition_penalty=1.15` and `no_repeat_ngram_size=4`.
* **One-Tap Chunked Transfer (`Open in Kiln`) 📥:** No Hugging Face accounts, no API tokens, no file pickers, and no surprise downloads! Tap **Open in Kiln (size)** and Colab streams `kiln_model.gguf` straight into Kiln's OPFS storage in **4 MB chunks**—keeping RAM flat on iPads/phones. If a transfer drops or you cancel, already-received bytes stay saved; tap **Open in Kiln** again to resume from the exact byte offset. A quiet **Download `.gguf`** link only appears if a transfer actually stops.
* **Multi-Format Export & Adapter Support 📦:** Bake either a **standalone quantized `.gguf` loaf** (ready to run offline forever) or a **lightweight LoRA adapter** you can slap onto an existing base GGUF inside `wllama`.

---

## 🚀 Features (Legally Distinct from Forbidden Sorcery 🪄)

### 🛡️ 1. Safe, Compact Local Inference (`wllama` Inside a Browser Cage)
You shouldn't have to turn off Windows Defender and pray to the tech gods 🙏💻 just to test a local model.
* **Zero-Install Sandbox 🔒:** Everything executes strictly inside your browser tab—no sketchy terminal commands, no cursed `pip install` dependency wars ⚔️🐍, and zero access to your personal files.
* **Full GGUF Ecosystem Compatibility 💪:** Pull directly from Hugging Face GGUF repos, handle **sharded/split GGUF files**, attach **LoRAs** or **draft models** (for speculative decoding), and load **`mmproj`** weights for multimodal tricks.
* **Way More Than Just Plain Chat 🎙️:** Under the hood, the `wllama` bundle exposes **TTS/ASR** (speech synthesis & transcription), **slot save/restore**, and **realtime audio session** hooks—all in one file.
* **OPFS Caching & Resumable 4 MB Transfers 📥:** Models cache aggressively inside the browser's Origin Private File System (OPFS) with resumable chunked transfers straight from Colab. Download once, unplug your router, board a 14-hour flight, or survive a T10 typhoon power outage 🌪️🕯️—your AI doesn't even flinch.
* **Built-In Mobile & Storage Survival Guardrails 🩹:** Startup capability probe, safe context caps (`1024` mobile / `2048` desktop), `1.3×` storage preflight, live `MB/s · ETA` telemetry, plain-language network/CORS errors, post-reply speed stats, 44px minimum touch targets, unload-before-load memory pauses, Safari/iOS OPFS sync-access fallbacks, and Firefox WebGPU polling patches.
* **Ghost-Mode BYO `.gguf` Loader 👻:** Already hoarding quantized `.gguf` files on your hard drive like a medieval dragon sleeping on gold 🐉💎? Drop any local file straight into the tab. It lives purely in RAM and evaporates the second you close the window—zero disk clutter, zero evidence.

### 🔒 2. Paranoid-Grade Privacy & Panic-Wipe Buttons 🚨
* **Zero Data Leaves Your Device 🚫:** No login wall, no backend server, no database, and zero *"your embarrassing 2 AM shower thoughts are being used to train GPT-9"* fine print 👀📜.
* **Safe Local Toolkit & Diagnostics 🧰:** Text-only fenced code blocks with copy buttons, versioned JSON chat export/import (`kiln.chats.export.v1`), and prompt-free **Copy diagnostics** so you can debug issues without leaking your chats.
* **One-Click Witness Protection Controls 💥:** Asked the AI a question so cursed it violates the Geneva Convention 😱, or downloaded seven models and made your storage beg for the sweet release of death 😭💾? Smash **Clear all** to vaporize your chat history or **Remove downloaded models** to reclaim gigabytes instantly.

---

## 🥊 Kiln vs. Unsloth & Other AI Apps (Tag: `20261231f`)

*(Full disclosure: still living on static GitHub Pages without custom `COOP`/`COEP` headers or a Service Worker—here is how Kiln actually compares on **training speed**, **intelligence**, **who it's for**, and **runtime**.)*

| Dimension | 🔥 Kiln (`20261231f`) | 🦥 Unsloth (Python / Colab / Local GPU) | Axolotl / LLaMA-Factory / TRL | Ollama / LM Studio (Desktop Local) | WebLLM / Transformers.js (Browser) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Training speed** | **Colab-bound** (uses Colab GPU speed with PiSSA/DoRA/LoRA+ & NEFTune) | **Fastest for small/mid LoRA & QLoRA** (custom Triton/PyTorch kernels & VRAM tricks) | High on multi-GPU / prod clusters, heavier config overhead | Inference-first (not a training launcher) | Inference-only in browser |
| **Intelligence ceiling** | **0.36B–4B compact tier** (+ 7B–8B adapter-only; includes Qwen3 4B Thinking, Granite 3.2, OLMo 2) | High for its VRAM tier (can push larger models/contexts on real GPUs) | Highest for serious custom runs (full SFT, DPO/GRPO, large scales) | High (can run big local GGUFs if you have RAM/VRAM) | Compact-to-mid browser models |
| **Best for (who should use it)** | **Students, iPad/phone builders, zero-budget tinkerers**, instant GGUF demos | Devs & hobbyists fine-tuning open models on Colab/NVIDIA GPUs | ML engineers, researchers, teams with datasets & GPU budgets | Daily local power users with laptops/desktops | Web apps wanting WebGPU/ONNX chat |
| **Hardware & setup** | **\$0.00**, zero install, browser + Colab, **no HF token required** | Python/Colab/GPU setup, terminal logs | Linux/GPU/YAML pipelines | Desktop app download | JS/NPM or CDN import |
| **Browser GGUF extras** | **Strong** (`wllama` shards, LoRA, draft, `mmproj`, OPFS, 4 MB resumable Colab stream) | Exports weights/GGUF; doesn't run the browser chat UI | Training-focused | Native GGUF runtime | Different formats (TVM/ONNX) |
| **Biggest weakness right now** | Single-thread WASM on GitHub Pages (no `COOP`/`COEP` headers yet) | Still needs Python/GPU environment & export steps | Steep learning curve, not mobile-friendly | Heavy desktop footprint, no built-in Colab UI | Less GGUF/adapter flexibility |

**TL;DR on the trade-offs:**
* **Training speed:** Kiln's speed is basically *Colab's GPU speed minus automation*—it won't out-kernel **Unsloth** itself, because it's a launcher/companion, not a replacement kernel library.
* **Intelligence:** A 0.36B–4B fine-tuned gremlin (with answer-only masking, EOS guards, and ORPO/SimPO) feels **razor-sharp on narrow tasks** (JSON, tone, commands, study helpers) and **hilariously mid on PhD math**.
* **Who it's actually for:** People who want to **learn, ship, and tinker from an iPad/browser** without waiting for a desktop—not teams running multi-day RLHF clusters.

---

## 🔄 The Kiln Lifecycle (How Your AI Gets Baked 🍞)

```text
  [ 1. Train (Optional) 🏋️ ] ──▶ Pick from 41 models in cloud.html / Kiln Studio
                                  (PiSSA/DoRA/LoRA+, NEFTune, ORPO/SimPO, auto-cleaned data)
                                                │
                              Export kiln_model.gguf + generation_config.json 📦
                                                ▼
  [ 2. Open in Kiln 🛡️ ]     ──▶ One-tap 4 MB chunked stream straight into OPFS
                                  (resumes on drop, zero surprise downloads!)
                                                │
                              Locked inside wllama browser sandbox 🔒
                                                ▼
  [ 3. Chat Offline 📵 ]     ──▶ Close Colab! 100% private replies in Kiln
                                  (& soon Prisma AI 🔮!)
```

---

## ⚠️ Known "Features" (What's Left & Do Not Open an Issue For These 🙅‍♂️)

* 🛫 **Unscheduled Boeing 747 Takeoff:** Even small models are still billions of math equations per second. Your laptop fans *will* spin fast enough to hover 3 inches off your desk 🌪️—pick a **Lightweight** or **Normal** card first unless you want to grill bacon on your spacebar 🥓⌨️.
* ⏳ **The *"Getting Things Ready"* Stare-Down 👀:** Downloading and shoving gigabytes of math into browser memory takes a minute (even with the new live `MB/s · ETA` telemetry!). Put down the mouse and **do not mash `F5`** like you're trying to buy Taylor Swift tickets 🎟️😱.
* 👻 **Goldfish Memory for Local `.gguf` Files 🐠:** Device `.gguf` files dropped via the manual picker are intentionally forgotten when you close the tab for maximum privacy. Close the window by accident and you'll have to pick the file again—no crying in the GitHub Issues tab 😭. *(Models streamed via **Open in Kiln** DO persist in OPFS!)*
* 🔌 **Colab Disconnect Ceiling:** Even with 4 MB resumable streaming straight into OPFS, if Google Colab completely recycles the ephemeral VM while you're transferring, `/content` vanishes into the void. Keep both tabs open until 100%—and remember a quiet **Download `.gguf`** fallback link appears only when a transfer actually stops.
* 📱 **Still Needs One Live iPad/iPhone Boss Fight:** Capability probes, `1024` mobile context caps, unload-before-load pauses, and flat-RAM 4 MB OPFS streaming are all in—but real iPhone/iPad Safari screen-lock resume and end-to-end live Colab tunnel streaming still need a final real-device check.
* 🚧 **GitHub Pages Header Ceiling:** Because plain static hosting doesn't let you set custom `COOP`/`COEP` headers, multi-threaded `SharedArrayBuffer` and `ggml-rpc` speeds are capped until the next architecture upgrade!
* 🧹 **Tiny Leftover String:** One legacy `"Save to Chat"` text line still hides in `kiln_finetune.ipynb` (instead of `"Open in Kiln"`).

---

## 🧰 Tech Stack (What's Actually Holding This Together 🏗️)

| Layer | Pure Chaos & Engineering Magic |
| :--- | :--- |
| 🎨 **Frontend** | Static HTML/JS on GitHub Pages — zero backend, zero tracking, 100% iPad audacity 📱 (41-model swipe picker + 44px touch targets) |
| 🛡️ **Inference Runtime** | **`index.js`** — bundled **`wllama 4.1.0`** (MIT, `llama.cpp` `b13358-08c00f2`) with WASM/WebGPU, OPFS caching, LoRA, `mmproj`, speculative decoding, TTS/ASR & `ggml-rpc` |
| 🦥 **Training Launcher** | **`cloud.html`** — **Kiln Train** dark-mode UI hooking into **[Kiln Studio](https://colab.research.google.com/github/aaronpang496/Kiln/blob/main/kiln_studio.ipynb)** (PiSSA/DoRA/LoRA+, NEFTune, ORPO/SimPO, `llama-imatrix` 3-bit, auto EOS & data cleaning) |
| 📡 **Transfer Bridge** | **Open in Kiln** — 4 MB chunked `postMessage` → OPFS stream with byte-offset resume & quiet stop-only fallback |
| 🔮 **Ecosystem** | Standalone AI toaster merging straight into **[Prisma AI](https://aaronpang496.github.io/Prisma/)** |
| 💾 **Local Storage** | OPFS resumable model cache + `1.3×` preflight + one-click nuclear wipe buttons + `kiln.chats.export.v1` |

---

*Built with **\$0.00** 💸, zero servers, an iPad 📱, dangerous amounts of Hong Kong iced lemon tea 🍋🧊, and the unwavering belief that anyone should be able to train and run their own AI without burning their house down.* 🔥🚀
