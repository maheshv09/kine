# kine. — $0-Fixed-Cost AI Motion Graphics & Explainer Video SaaS

Prompt to **60fps broadcast-grade motion graphics** with **100% browser WebCodecs MP4 rendering** (`@remotion/web-renderer`) and a resilient dual-LLM router (**Gemini + Groq** free-tier automatic failover).

## Highlights
- **6 Flagship Parameterized Remotion 4 Templates** (`system-explainer`, `kinetic-data-chart`, `story-timeline`, `viral-hook-reel`, `versus-battle`, `product-launch`) across `16:9`, `9:16`, and `1:1`.
- **4 Built-In Editorial Studio Themes**: Warm Cream, Swiss Paper, Midnight Chalk, Obsidian Studio.
- **Zero-Credit Live Quick Editor + Mini Scene Timeline Scrubber**: Edit any headline, chart value, node label, duration, or scene order instantaneously with 0 LLM tokens.
- **100% Client-Side MP4 Export (`@remotion/web-renderer`)**: ₹0 cloud GPU cost, live progress bar + ETA, `720p Preview` & `1080p HD 60fps` modes.
- **Zero-Cost Audio & Human VO Engine**: Synthesized in-memory micro-SFX + timed narration script + built-in browser `MediaRecorder` / MP3 upload.
- **12 Pre-Populated SEO Starter Templates** at `/templates` and `/templates/:slug`.
- **Jio-Effect One-Time Pricing (`₹49` India / `$3.99` Global)** with Razorpay + Dodo Payments support and `DEMO_PAYMENTS_MODE=true`.

## Local Development
```bash
cp .env.example .env
# Add your GEMINI_API_KEY and GROQ_API_KEY in .env
npm install
npm run dev
```
- Web Studio: `http://localhost:5173`
- API Server: `http://localhost:3000`

## Production Build & Run
```bash
npm run build
npm start
```

## Deploy to Render.com Free Tier ($0)
This repository includes a [`render.yaml`](./render.yaml) Blueprint and production [`Dockerfile`](./Dockerfile):
1. Push to GitHub.
2. In Render Dashboard → **New + → Blueprint** → select your repository.
3. Paste `GEMINI_API_KEY` and `GROQ_API_KEY` when prompted.

## 1-Command Deploy to GCP Cloud Run
```bash
chmod +x deploy-cloudrun.sh
./deploy-cloudrun.sh YOUR_GCP_PROJECT_ID asia-south1
```
