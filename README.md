# 🔥 Kiln

<a href="https://lounge.ai/@aaronpang496"><img src="https://lounge.ai/api/badge/aaronpang496" alt="Aaron Pang on AI Lounge" height="28"></a>

**A 100% browser-native, zero-server AI toaster oven powered by `wllama` (`llama.cpp` in WebAssembly/WebGPU) for running safe, bite-sized-yet-genius local `.gguf` models 🛡️—paired with Kiln Train (`cloud.html`), a dark-mode launchpad that hijacks Google Colab's free GPUs to fine-tune your own 0.5B–3B digital gremlin 🏋️‍♂️**—shamelessly inspired by **Unsloth** 🦥, built on an iPad in Hong Kong, and held together by iced lemon tea 🍋🧊, Secondary 1 sleep deprivation, and a **\$0.00** server budget 💸🔥.

👉 **Bake your own AI before Google Chrome devours your last 3 MB of RAM like a Victorian orphan:** [aaronpang496.github.io/Kiln/](https://aaronpang496.github.io/Kiln/cloud.html)  

🏋️ **Borrow Google's free GPU to train your custom model right now:** [Launch Kiln Studio on Google Colab](https://colab.research.google.com/github/aaronpang496/Kiln/blob/main/kiln_studio.ipynb)

🔮 **Soon fusing into the Prisma AI mothership:** [aaronpang496.github.io/Prisma/](https://aaronpang496.github.io/Prisma/)

> *(Yes, I am a Form 1 student coding an entire AI ecosystem on an iPad and iPhone because desks are overrated and AWS wants a credit card I legally cannot own yet 💳🚫. No, you do not need an RTX 5090 that costs more than a 3-room flat. Yes, we are legally borrowing Google's free electricity to train your model—and yes, this entire engine is about to merge straight into **Prisma AI** like Dragon Ball Z characters 🔮🤝🔥!)*

---

## 🔮 Incoming Crossover Event: Merging Into Prisma AI!

Kiln is officially graduating from a feral solo lab experiment and **merging directly into [Prisma AI](https://aaronpang496.github.io/Prisma/)** 🧬!

Right now, Prisma AI survives the *Free-Tier Hunger Games* by parkouring across 40+ free cloud APIs (Cloudflare, OpenRouter, Kilo, OVHcloud, Puter ☁️🤸) like a raccoon dodging laser beams. Soon, when your Wi-Fi dies inside a Tuen Mun MTR tunnel 🚇📵 or every free cloud provider on Earth decides to take a synchronized group nap at 3:00 PM 😴💀, **Prisma AI will summon Kiln's local in-browser `wllama` engine from the shadows as the ultimate offline backup**—giving you unstoppable hybrid cloud + local AI for **\$0.00** 🏆.

*(Bonus lore: Even **`PRISMA-CORE-MICRO`** is being fine-tuned on Unsloth next 🛸!)*

---

## 🎯 Why Kiln Exists (The Two-Part Hybrid Stack 🧠)

Most *"run AI locally!"* tutorials tell you to install 14 Python environments, compile C++ from scratch, sell a kidney for VRAM 🫘💸, and run a sketchy `.exe` file that definitely mines Dogecoin on your grandma's PC 🐕⛏️. Meanwhile, downloading a 70 GB monster model turns your laptop into a **Class-4 Volcanic Hazard** 🌋💻.

Kiln takes a pragmatic **two-part hybrid architecture** instead:

1. **`index.js` — The Browser Inference Engine (`wllama`, `llama.cpp` `b13358-08c00f2`):** Runs compact, vetted GGUF models directly inside your browser tab—supporting OPFS caching, sharded/split files, LoRAs, multimodal (`mmproj`), speculative decoding (draft models), embeddings/reranking, TTS/ASR, realtime audio sessions, and even optional `ggml-rpc` workers.
2. **`cloud.html` — Kiln Train (The Cloud Fine-Tuning Launcher):** A self-contained dark-mode control room that offloads the heavy lifting (training 0.5B–3B models) straight to a **Google Colab GPU**, surfacing live training progress, loss curves, and downloadable output files without paying for a permanent backend.

---

## 🏋️ How Kiln Trains Models (Every Way You Can Bake a Gremlin 🍞)

Why talk to a boring default chatbot with the personality of wet cardboard 📦😐 when you can train your own custom **0.5B–3B** AI for **\$0.00**? Because a browser tab cannot physically survive full weight training in RAM without summoning the Hong Kong Fire Services Department 🚒, Kiln uses **Google Colab's free GPUs** to do the heavy lifting across multiple training workflows:

* **One-Click Colab Escape Hatch (`cloud.html` 🚪):** Smash **Train a model** (or launch **[Kiln Studio on Google Colab](https://colab.research.google.com/github/aaronpang496/Kiln/blob/main/kiln_studio.ipynb)**) to teleport into the notebook—mooching off Google's free GPU while your iPad sips iced tea in air-conditioned comfort 🥤❄️.
* **Unsloth-Style Fast Fine-Tuning (0.5B–3B) ⚡:** Built around lightweight **LoRA / QLoRA** style supervised fine-tuning (SFT) so you don't need a nuclear power plant to customize a model—just feed in your dataset, let Colab crunch the gradients at warp speed, and watch the loss drop.
* **Live Progress, Loss Tracking & Output Surface 📉:** Kiln Train surfaces real-time training progress, loss numbers, and final output files directly in the dark-mode UI so you can see whether your AI is actually getting smarter or just memorizing the alphabet backwards.
* **Multi-Format Export & Adapter Support 📦:** Bake either a **standalone quantized `.gguf` loaf** (ready to run offline forever) or a **lightweight LoRA adapter** that you can slap onto an existing base GGUF inside `wllama`.
* **Cook in the Cloud, Eat Offline 👨‍🍳:** Download your freshly baked `.gguf` (or LoRA) from Colab, drop it straight into Kiln's browser sandbox (or soon, **Prisma AI** 🔮!), and chat completely offline—even in airplane mode ✈️.

---

## 🚀 Features (Legally Distinct from Forbidden Sorcery 🪄)

### 🛡️ 1. Safe, Compact Local Inference (`wllama` Inside a Browser Cage)
You shouldn't have to turn off Windows Defender and pray to the tech gods 🙏💻 just to test a local model.
* **Zero-Install Sandbox 🔒:** Everything executes strictly inside your browser tab—no sketchy terminal commands, no cursed `pip install` dependency wars ⚔️🐍, and zero access to your personal files.
* **Full GGUF Ecosystem Compatibility 💪:** Pull directly from Hugging Face GGUF repos, handle **sharded/split GGUF files**, attach **LoRAs** or **draft models** (for speculative decoding), and load **`mmproj`** weights for multimodal tricks.
* **Way More Than Just Plain Chat 🎙️:** Under the hood, the `wllama` bundle exposes **embeddings**, **reranking**, **TTS/ASR** (speech synthesis & transcription), **slot save/restore**, and **realtime audio session** hooks—all in one file.
* **OPFS Caching & Resumable Downloads 📥:** Models cache aggressively inside the browser's Origin Private File System (OPFS) with parallel/resumable downloads. Download once, unplug your router, board a 14-hour flight, or survive a T10 typhoon power outage 🌪️🕯️—your AI doesn't even flinch.
* **Built-In Browser Survival Workarounds 🩹:** Includes explicit handling for **Safari/iOS quirks**, OPFS sync-access fallbacks, Firefox WebGPU polling patches, and `ggml-rpc` memory spillover.
* **Ghost-Mode BYO `.gguf` Loader 👻:** Already hoarding quantized `.gguf` files on your hard drive like a medieval dragon sleeping on gold 🐉💎? Drop any local file straight into the tab. It lives purely in RAM and evaporates the second you close the window—zero disk clutter, zero evidence.

### 🔒 2. Paranoid-Grade Privacy & Panic-Wipe Buttons 🚨
* **Zero Data Leaves Your Device 🚫:** No login wall, no backend server, no database, and zero *"your embarrassing 2 AM shower thoughts are being used to train GPT-9"* fine print 👀📜.
* **One-Click Witness Protection Controls 💥:** Asked the AI a question so cursed it violates the Geneva Convention 😱, or downloaded seven models and made your storage beg for the sweet release of death 😭💾? Smash **Clear all** to vaporize your chat history or **Remove downloaded models** to reclaim gigabytes instantly.

---

## 🥊 Kiln vs. Unsloth & Other AI Apps (Before My Next Upgrade!)

*(Full disclosure: **I haven't applied the architecture upgrades yet**—no Web Worker isolation yet, no strict `manifest.json` pipeline yet, and still living with static-host header limits. Here is how Kiln actually compares on **training speed**, **intelligence**, **who it's for**, and **runtime**.)*

| Dimension | 🔥 Kiln (Current Unupgraded Stack) | 🦥 Unsloth (Python / Colab / Local GPU) | Axolotl / LLaMA-Factory / TRL | Ollama / LM Studio (Desktop Local) | WebLLM / Transformers.js (Browser) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Training speed** | **Colab-bound** (uses Unsloth/Colab GPU speed, minus manual launcher glue) | **Fastest for small/mid LoRA & QLoRA** (custom Triton/PyTorch kernels & VRAM tricks) | High on multi-GPU / prod clusters, heavier config overhead | Inference-first (not a training launcher) | Inference-only in browser |
| **Intelligence ceiling** | **0.5B–3B compact tier** (great for formatting, assistants, narrow tasks; weaker at deep reasoning) | High for its VRAM tier (can push larger models/contexts on real GPUs) | Highest for serious custom runs (full SFT, DPO/GRPO, large scales) | High (can run big local GGUFs if you have RAM/VRAM) | Compact-to-mid browser models |
| **Best for (who should use it)** | **Students, iPad/phone builders, zero-budget tinkerers**, instant GGUF demos | Devs & hobbyists fine-tuning open models on Colab/NVIDIA GPUs | ML engineers, researchers, teams with datasets & GPU budgets | Daily local power users with laptops/desktops | Web apps wanting WebGPU/ONNX chat |
| **Hardware & setup** | **\$0.00**, zero install, browser + Colab | Python/Colab/GPU setup, terminal logs | Linux/GPU/YAML pipelines | Desktop app download | JS/NPM or CDN import |
| **Browser GGUF extras** | **Strong** (`wllama` shards, LoRA, draft, `mmproj`, TTS/ASR, OPFS) | Exports weights/GGUF; doesn't run the browser chat UI | Training-focused | Native GGUF runtime | Different formats (TVM/ONNX) |
| **Biggest weakness right now** | Colab timeouts, tab RAM limits, no `COOP`/`COEP` multi-thread boost yet | Still needs Python/GPU environment & export steps | Steep learning curve, not mobile-friendly | Heavy desktop footprint, no built-in Colab UI | Less GGUF/adapter flexibility |

**TL;DR on the trade-offs:**
* **Training speed:** Kiln's speed is basically *Colab's GPU speed minus automation*—it won't out-kernel **Unsloth** itself, because it's a launcher/companion, not a replacement kernel library.
* **Intelligence:** A 0.5B–3B fine-tuned gremlin will feel **razor-sharp on narrow tasks** (JSON, tone, commands, study helpers) and **hilariously mid on PhD math**.
* **Who it's actually for:** People who want to **learn, ship, and tinker from an iPad/browser** without waiting for a desktop—not teams running multi-day RLHF clusters.

---

## 🔄 The Kiln Lifecycle (How Your AI Gets Baked 🍞)

```text
  [ 1. Train (Optional) 🏋️ ] ──▶ Open cloud.html / Kiln Studio in Google Colab
                                  (0.5B–3B fine-tuning — Google pays the electric bill 💸)
                                                │
                              Export custom .gguf loaf or LoRA 📦
                                                ▼
  [ 2. Load Safely 🛡️ ]      ──▶ Pick a compact GGUF from HF (cached in OPFS)
                                  OR drop your local .gguf into the tab
                                                │
                              Locked inside wllama browser sandbox 🔒
                                                ▼
  [ 3. Chat Offline 📵 ]     ──▶ 100% private replies in Kiln (& soon Prisma AI 🔮!)
```

---

## ⚠️ Known "Features" (Do Not Open an Issue For These 🙅‍♂️)

* 🛫 **Unscheduled Boeing 747 Takeoff:** Even small models are still billions of math equations per second. Your laptop fans *will* spin fast enough to hover 3 inches off your desk 🌪️—pick a **small model first** unless you want to grill bacon on your spacebar 🥓⌨️.
* ⏳ **The *"Getting Things Ready"* Stare-Down 👀:** Downloading and shoving gigabytes of math into browser memory takes a minute (*"One moment…"*). Put down the mouse and **do not mash `F5`** like you're trying to buy Taylor Swift tickets 🎟️😱.
* 🧟 **Offline Cache Zombies:** Because Kiln caches aggressively in OPFS/browser storage, older versions occasionally cling on like a ghost haunting an abandoned school 👻🏫. If buttons play dead, hit `Ctrl + Shift + R` (or clear site data) to perform an exorcism.
* 👻 **Goldfish Memory for Local `.gguf` Files 🐠:** Device `.gguf` files are intentionally forgotten when you close the tab for maximum privacy. Close the window by accident and you'll have to pick the file again—no crying in the GitHub Issues tab 😭.
* 📱 **iPad & Phone Survival Instincts:** Even though I build everything on an iPad, Safari/iOS loves aggressively evicting heavy tabs. Stick to small quantized models (0.5B–1.5B) unless you enjoy watching Chrome quietly crash out of pure self-defense 🏳️.
* 🚧 **GitHub Pages Header Ceiling:** Because plain static hosting doesn't let you set custom `COOP`/`COEP` headers, multi-threaded `SharedArrayBuffer` and `ggml-rpc` speeds are capped until the next architecture upgrade!

---

## 🧰 Tech Stack (What's Actually Holding This Together 🏗️)

| Layer | Pure Chaos & Engineering Magic |
| :--- | :--- |
| 🎨 **Frontend** | Static HTML/JS on GitHub Pages — zero backend, zero tracking, 100% iPad audacity 📱 |
| 🛡️ **Inference Runtime** | **`index.js`** — bundled **`wllama`** (MIT, `llama.cpp` `b13358-08c00f2`) with WASM/WebGPU, OPFS caching, LoRA, `mmproj`, speculative decoding, TTS/ASR, embeddings & `ggml-rpc` |
| 🦥 **Training Launcher** | **`cloud.html`** — **Kiln Train** dark-mode UI hooking into **[Kiln Studio](https://colab.research.google.com/github/aaronpang496/Kiln/blob/main/kiln_studio.ipynb)** on Google Colab free GPUs (0.5B–3B Unsloth-inspired speedrun workflow) |
| 🔮 **Ecosystem** | Standalone AI toaster merging straight into **[Prisma AI](https://aaronpang496.github.io/Prisma/)** |
| 💾 **Local Storage** | OPFS resumable model cache + one-click nuclear wipe buttons |

---

*Built with **\$0.00** 💸, zero servers, an iPad 📱, dangerous amounts of Hong Kong iced lemon tea 🍋🧊, and the unwavering belief that anyone should be able to train and run their own AI without burning their house down.* 🔥🚀
