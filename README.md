# AskLibz Studio — Local AI Creator Command Center

A local-first, multi-agent social media & video production studio built for **YouTube, Instagram, and TikTok** — running at **$0 extra API cost** via local **Claude Pro** (`claude` CLI) and **ChatGPT Plus** (`codex` CLI) subscriptions (or optional API keys).

## Features
- **Morning Dashboard & J.A.R.V.I.S. Command Core:** Live Instagram & TikTok analytics, Videos Made, Brand Deals, prioritized *What Should Be Done Today* checklist, and all 6 live agents (**Director**, **Scout**, **Script**, **Cutter**, **Outreach**, **Publisher**).
- **Project-Isolated Studio:** Each video has its own chat thread, **Video** rough-cut player with inline `v1 → v2` revisions + **Reveal in Finder (for Premiere Pro)**, editable **Confirmed Script** tab, **Saved Research**, and **Publish** pack.
- **Autonomous Video Editor (`Cutter`):** Attach clips, Mac folders, or reference video links directly in chat — Cutter edits autonomously with Claude Opus + HyperFrames + Whisper + SFX following `data/brain/visual-style.md`.
- **Visual + Audio + Transcript Video Inspector (`Viral Lab` & Chat):** Paste any YouTube, Instagram, or TikTok URL and agents extract compact visual storyboard frames (`0–6s` hook + story beats), cut pacing & audio telemetry, and exact local Whisper transcripts.
- **Proactive Brand Deal Watcher:** Monitors Gmail via IMAP/SMTP, drafts 3 tailored replies using `data/brain/sponsorships.md`, and pings macOS notifications + Telegram.
- **Editable Brand Brain & Skills:** Customize `data/brain/*.md` (`memory.md`, `voice.md`, `audience.md`, `sponsorships.md`, `visual-style.md`) and `data/skills/*.md` directly inside **Brain & Skills**.

---

## Quick Setup (macOS)

### 1. Prerequisites
Install Node.js (`v20+`), Python 3, FFmpeg, and `yt-dlp`:
```bash
brew install node ffmpeg yt-dlp whisper-cpp
```
*(Optional — for $0 local subscription routing instead of API keys:)*
- **Claude Pro:** `curl -fsSL https://claude.ai/install.sh | bash` then run `claude` to sign in.
- **ChatGPT Plus:** `npm install -g @openai/codex` then run `codex` to sign in.

### 2. Install & Run
```bash
npm install
npm run dev
```
Open **http://localhost:3000** in your browser.

> **Security Note:** Your local database (`data/db.json` — containing Gmail App Passwords, Instagram/TikTok tokens, Telegram keys, and chat history) and rendered videos (`data/media/`) are excluded via `.gitignore` and **never** pushed to GitHub. Each person connects their own accounts locally under **Plugins** and **Models**.

### 3. Optional: Build Native macOS `.app`
You can compile `scripts/AskLibzApp.swift` into a standalone macOS Dock app (update `appRoot` to your local clone path):
```bash
swiftc -O -framework Cocoa -framework WebKit scripts/AskLibzApp.swift -o AskLibz
```
