# 🔥 Kiln

<a href="https://lounge.ai"><img src="https://lounge.ai" alt="Aaron Pang on AI Lounge" height="28"></a>
![Zero Backend](https://shields.io)
![Privacy](https://shields.io)
![Fan Speed](https://shields.io)

**An offline-first, 100% browser-native AI chat studio, local `.gguf` runner, BYO-RAM space heater, and free-GPU fine-tuning launchpad**—powered by WebAssembly/WebGPU, pure audacity, and a **\$0.00** server budget 💸🔥💻.

👉 **Launch it before Chrome eats your remaining 14 MB of RAM:** [aaronpang496.github.io/Kiln/](https://github.io)

> *(Yes, this is another static GitHub Pages contraption built on iced lemon tea and Secondary 1 energy. No, I still cannot afford cloud GPUs. Yes, your laptop is about to sound like a Boeing 747 preparing for takeoff.)*

---

## ⚡ Why Does This Exist?

After building Prisma AI and watching free cloud APIs die every 14 seconds, I decided to cut out the middleman entirely. Instead of begging a server not to rate-limit you, **Kiln kidnaps an actual Large Language Model and traps it inside your browser tab.**

* 🧱 **No login wall** — Open the URL and start typing.
* ☁️ **No cloud APIs** — Disconnect your Wi-Fi, board a 14-hour flight, or hide inside an MTR tunnel; it still works.
* 💳 **No "Upgrade to Pro" jumpscares** — You own the hardware, you get unlimited tokens.
* 🕵️ **Zero tracking** — I don't want your email, I don't have a database, and I couldn't spy on your chats even if I tried.

---

## 🛠️ What's Under the Hood

### 🧠 1. In-Browser Local Inference (Bye-Bye, Wi-Fi)
Download a model once and Kiln caches it directly in your browser. After that, everything runs 100% offline.
* **One-Click Model Shelf:** Pick a lightweight chat model from the menu, let your browser download the weights once, and chat offline until the heat death of the universe.
* **BYO `.gguf` Mode (Incognito for Weights):** Already hoarding quantized `.gguf` files on your drive like a digital dragon? Drop any local file straight into the tab. It runs purely in memory and vanishes into the void the second you close the tab—zero disk clutter, zero trace.

### 🏋️ 2. Kiln Studio (Borrow Google's Electricity)
Think out-of-the-box models have the personality of damp cardboard? Click **Train a model** to launch **Kiln Studio** in Google Colab.
* **Shameless Free-GPU Mooching:** Fine-tune your own custom AI on Colab's free GPUs without melting your own motherboard into modern art.
* **Cook in the Cloud, Eat Locally:** Download your freshly baked weights from Colab and load them straight back into Kiln to run offline.

### 🧨 3. Zero-Bloat Controls & Panic Buttons
* **Keyboard-First Flow:** `Enter` to send, `Shift + Enter` for a new line, and a clean sidebar for your local chat history.
* **Instant Self-Destruct:** Asked the AI something deeply embarrassing, or downloaded five models and made your C: drive cry? Hit **Clear all** to nuke your chats or **Remove downloaded models** to reclaim gigabytes of storage in one click.

---

## 🗺️ How Data Moves (Spoiler: It Doesn't)

```text
[ Your Prompt ] ──▶ [ Your Browser Tab (Wasm / WebGPU) ] ──▶ [ AI Reply ]
                              ▲
                              │ (Downloads once, then offline forever)
                 [ Browser Cache / Local .gguf ]
                              ▲
                              │ (Optional free fine-tuning)
                 [ Kiln Studio on Google Colab ]
```

---

## ⚠️ Known "Features" (Do Not Open an Issue For These)

* 🛫 **Unscheduled Spaceflight:** Running a neural network inside a browser tab will spin your laptop fans fast enough to achieve low-Earth orbit. Pick a **small model first** unless you want to fry an egg on your keyboard.
* ⏳ **The "Getting Things Ready" Stare-Down:** Loading gigabytes of math into memory takes a minute (*"One moment…"*). Do not panic and mash `F5` like you're trying to buy concert tickets.
* 🧟 **Offline Cache Zombies:** Because Kiln is offline-first, your browser occasionally clings to an older version like an ex who won't return your hoodie. If buttons play dead, hit `Ctrl + Shift + R` (or clear site data) to exorcise it.
* 👻 **Goldfish Memory for Local `.gguf` Files:** Device `.gguf` files are intentionally forgotten when you close the tab. Close the window by accident, and you'll have to pick the file again.
* 📱 **Mobile Device Warning:** Loading a massive model on a budget phone may cause Safari or Chrome to quietly crash out of sheer self-preservation.

---

## 🧰 Tech Stack

| Layer | What's Actually Holding It Together |
| :--- | :--- |
| 🎨 **Frontend** | Vanilla HTML/CSS/JS, static hosting, and pure audacity (GitHub Pages) |
| 🧠 **Inference Engine** | In-browser local LLM runner + native `.gguf` loader |
| 🏋️ **Training Pipeline** | One-click handoff to **Kiln Studio** on Google Colab's free GPUs |
| 💾 **Persistence** | Local browser storage (offline model cache + local chat history) |
| ❄️ **Cooling System** | Your laptop's terrified little fans working overtime |

---

*Built with **$0.00**, zero servers, and the unwavering belief that a browser tab can do anything if you bully your RAM hard enough.* 🔥🚀
