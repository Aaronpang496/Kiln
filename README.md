# 🔥 Kiln

<a href="https://lounge.ai/@aaronpang496"><img src="https://lounge.ai/api/badge/aaronpang496" alt="Aaron Pang on AI Lounge" height="28"></a>

**A safe, browser-native AI studio for running compact-but-smart local models and fine-tuning your own on Google Colab's free GPUs**—inspired by Unsloth, powered by WebGPU/Wasm, and held together by iced lemon tea and a **\$0.00** server budget 💸🔥💻.

👉 **Try Kiln standalone:** [aaronpang496.github.io/Kiln/](https://github.io)  
🔮 **Soon merging into Prisma AI:** [aaronpang496.github.io/Prisma/](https://github.io)

> *(Yes, this is another static GitHub Pages contraption built by a Secondary 1 student on pure audacity. No, you don't need an RTX 5090. Yes, we are shamelessly borrowing Google's free GPUs to train your AI—and yes, this entire engine is merging straight into **Prisma AI**.)*

---

## 🔮 Merging Into Prisma AI!

Kiln is graduating from a standalone lab experiment and **merging directly into [Prisma AI](https://github.io)**! 

Soon, you won't have to choose between Prisma's 40+ cloud free-tier routers (Cloudflare, OpenRouter, Kilo, OVHcloud, Puter) and Kiln's offline browser models. When the internet goes down or free API routers take a collective nap, **Prisma AI will seamlessly fall back to Kiln's local in-browser models**—giving you true hybrid cloud + offline AI on a **\$0.00** server budget.

---

## 🎯 The Two Big Ideas Behind Kiln

Most local AI tools force you to choose between sketchy `.exe` installers that look like crypto miners or giant 40 GB models that melt your laptop into modern art. Kiln fixes both:

1. **Safe, Right-Sized Local AI:** Run compact, vetted models directly inside a sandboxed browser tab—small enough to fit on a normal laptop or even a phone, smart enough to actually be useful.
2. **Unsloth-Style Free-GPU Fine-Tuning:** Inspired by **Unsloth**, Kiln connects straight to **Google Colab** so you can train a custom model on free cloud GPUs, download your freshly baked `.gguf` file, and run it offline in seconds.

---

## 🚀 Core Features

### 🏋️ 1. Kiln Studio — Free-GPU Training (Inspired by Unsloth)
Why settle for a generic chatbot when you can train your own model without paying a cent?
* **One-Click Google Colab Launchpad:** Hit **Train a model** to jump straight into **Kiln Studio** on Google Colab—borrowing Google's free T4 GPUs instead of turning your own laptop into a frying pan.
* **Fast, Lightweight Fine-Tuning:** Inspired by Unsloth's "make training fast, cheap, and accessible to normal humans" philosophy—bring your dataset, fine-tune efficiently, and export a compact model ready for the browser.
* **Train in the Cloud, Run Offline Forever:** Download your newly trained model weights from Colab and drop them right back into Kiln (or soon, Prisma AI!) to chat with zero internet required.

### 🛡️ 2. Safe, Compact Models That Don't Melt Your Device
You shouldn't have to disable your antivirus or buy a server rack just to run an AI locally.
* **Zero-Install Browser Sandbox:** Everything executes inside your browser tab—no sketchy terminal scripts, no random system drivers, and zero access to your personal files.
* **Curated "Small-But-Mighty" Model Shelf:** Hand-picked compact models quantized to stay lightweight on memory while still punching way above their weight class in actual intelligence.
* **Download Once, Offline Forever:** Models cache safely inside your browser storage. Turn off Wi-Fi, board a flight, or enter an MTR tunnel—your AI doesn't even notice.
* **Ephemeral BYO `.gguf` Mode:** Already have a safe `.gguf` file on your drive? Load it straight into the tab. It runs purely in memory and vanishes without a trace the second you close the window.

### 🔒 3. Paranoid-Grade Privacy & Zero Bloat
* **Nothing Leaves Your Device:** No login wall, no backend server, no database, and no "your chats help train our future models" fine print.
* **One-Click Storage Cleanup:** Out of disk space or regretting your chat history? Smash **Clear all** to wipe your conversations or **Remove downloaded models** to reclaim gigabytes instantly.

---

## 🔄 The Kiln Workflow

```text
  [ 1. Train (Optional) ] ──▶ Open Kiln Studio in Google Colab (Free GPU)
                                           │
                               Download custom .gguf model
                                           ▼
  [ 2. Load Safely ]      ──▶ Pick a compact built-in model OR drop your .gguf
                                           │
                               Cached safely inside browser sandbox
                                           ▼
  [ 3. Chat Offline ]     ──▶ 100% private inference in Kiln (and soon Prisma AI!)
```

---

## ⚠️ Known "Features" (Do Not Open an Issue For These)

* 🛫 **Unscheduled Spaceflight:** Even small models are still billions of math operations per second. Your laptop fans *will* spin up—start with a **small model first** unless you enjoy warm palms.
* ⏳ **The "Getting Things Ready" Stare-Down:** Downloading and initializing weights in browser memory takes a moment. Don't panic and mash `F5` ten times.
* 🧟 **Offline Cache Zombies:** Because Kiln runs offline-first, aggressive browser caching occasionally clings to older versions. If buttons play dead, hit `Ctrl + Shift + R` (or clear site data) to wake it up.
* 👻 **Goldfish Memory for Local Files:** Custom `.gguf` files opened from your device are intentionally forgotten when you close the tab for privacy and zero clutter.

---

## 🧰 Tech Stack

| Layer | What's Actually Holding It Together |
| :--- | :--- |
| 🎨 **Frontend** | Static web stack on GitHub Pages — zero backend, zero tracking |
| 🧠 **Safe Runtime** | Sandboxed in-browser LLM engine + local `.gguf` loader |
| 🏋️ **Training Pipeline** | **Kiln Studio** on Google Colab free GPUs (Unsloth-inspired workflow) |
| 🔮 **Ecosystem** | Standalone web app merging directly into **Prisma AI** |
| 💾 **Local Storage** | Browser cache for offline models + one-click wipe controls |

---

*Built with **$0.00**, zero servers, and the unwavering belief that anyone should be able to train and run their own AI safely.* 🔥🚀

