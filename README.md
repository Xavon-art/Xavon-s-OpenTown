# Convert HQ 🏢

[![Convert HQ — the office crew hard at work](assets/cover.gif)](https://xavon-art.github.io/xavon-convert-hq/)

**▶ Try the live demo: [xavon-art.github.io/xavon-convert-hq](https://xavon-art.github.io/xavon-convert-hq/)** — the static demo converts documents, images and audio right in your browser. Video conversions and YouTube / TikTok downloads need the full local engine described below.

An all-in-one file converter wrapped in a tiny, chaotic office simulator. Four departments, sixteen avatar agents who would rather slack off than work, and one boss — **Xavon-art** — who somehow keeps the whole building running.

Pick a job, the camera zooms into the responsible department, the crew snaps awake, and the file comes out the other side. Yes, it actually converts — no fake progress bars.

![Convert HQ](https://img.shields.io/badge/lead-Xavon--art-ff5c39) ![Node](https://img.shields.io/badge/node-%3E%3D20-3c2a21) ![No build step](https://img.shields.io/badge/frontend-vanilla%20JS-f2c14e)

## The floor plan

| Department | Crew | Tools |
| --- | --- | --- |
| **File Department** | Mira, Jun, Tito, Lia | Word → PDF, TXT → PDF, Markdown → PDF, Image → PDF, PNG → JPG, JPG → PNG, WEBP → PNG |
| **Video Department** | Nico, Bea, Ravi, Cleo | MOV → MP4, MKV → MP4, WEBM → MP4, AVI → MP4, MP4 → GIF |
| **Audio Department** | Kai, Sofi, Milo, Nica | MP3 → WAV, WAV → MP3, M4A → MP3, OGG → MP3, MP4 → MP3 |
| **Night Shift (Downloads)** | Riku, Tala, Toto, Ace | YouTube → MP4 (1080p / 720p / 480p), TikTok → MP4 (no watermark) |

While idle, agents sleep at their desks with `zzz`, snack, gossip, scroll their phones, vibe to music, or look after the office cat. Select a department and the camera zooms in; start a conversion and they get to work (with a stress meter); finish and confetti falls.

## Requirements

- **Node.js 20+**
- **ffmpeg + ffprobe** on your `PATH` (for video, audio, images, and muxing downloads)
- **Google Chrome, Edge, or Chromium** (used headlessly to render PDFs)
- **Python 3 + yt-dlp** for YouTube / TikTok downloads:
  ```bash
  python -m pip install -U "yt-dlp[default]" curl_cffi
  ```
  `curl_cffi` helps yt-dlp get past TikTok's bot checks.

Nothing needs to be installed globally if you prefer pointing to binaries with environment variables (see below).

## Run it

```bash
npm install
npm start
```

Open **http://localhost:3000**.

```bash
npm run dev          # auto-restart on server file changes
npm test             # offline test suite (all 17 local tools + validation)
npm test -- --online # also downloads one live YouTube and one live TikTok video
npm run build:pages  # rebuild the static GitHub Pages demo into docs/
```

The first run creates `storage/` for uploads and outputs; files older than one hour are deleted automatically.

## Configuration

All optional. Set them in your shell before `npm start`.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port |
| `HOST` | `127.0.0.1` | Bind address (set `0.0.0.0` to expose on your LAN) |
| `CONVERT_HQ_STORAGE` | `./storage` | Where uploads and outputs live |
| `CONVERT_HQ_TTL_MS` | `3600000` | How long finished jobs/files are kept (min 60 s) |
| `CONVERT_HQ_CONCURRENCY` | `2` | Max jobs converting at the same time |
| `FFMPEG_PATH` / `FFPROBE_PATH` | from `PATH` | Paths to ffmpeg / ffprobe |
| `CHROME_PATH` | auto-detected | Path to Chrome / Edge / Chromium |
| `YTDLP_PATH` | `yt-dlp` | Path to the yt-dlp executable |

On PowerShell:

```powershell
$env:PORT = "8080"
$env:CHROME_PATH = "C:\Program Files\Google\Chrome\Application\chrome.exe"
npm start
```

## How it works

- **Backend** — Node ESM + Express 5 + Multer 2. `server.js` exposes `POST /api/jobs`, `GET /api/jobs/:id`, `GET /api/jobs/:id/download`, `GET /api/catalog`, `GET /api/health`.
  - Documents (DOCX via `mammoth`, Markdown via `marked`, TXT, images) are rendered to HTML and printed to PDF with headless Chrome.
  - Video, audio, and image conversions run through `ffmpeg` / `ffprobe` (H.264 + AAC MP4 with `faststart`).
  - YouTube / TikTok downloads run through `yt-dlp` with host allowlists; TikTok output is picked from a non-watermarked stream and named `... (no watermark).mp4`.
- **Frontend** — vanilla ES modules, no build step. The four offices are hand-built inline SVG cutaway dioramas in `public/js/office.js`; a small camera controller scales/translates the world to zoom between the lobby and each department. `public/js/app.js` drives the work order, uploads with progress, polls the job, and shows the finished file's preview.
- **Shared catalog** — `shared/catalog.js` is the single source of truth for departments and tools, imported by both server and browser.
- **Static demo (GitHub Pages)** — `npm run build:pages` copies the same UI into `docs/` with `data-mode="demo"`, a strict CSP, and browser vendor libraries (mammoth, marked, jsPDF, html2canvas, lamejs) from `devDependencies`. `public/js/demo-engine.js` converts DOCX / TXT / Markdown / images → PDF (DOM → html2canvas → jsPDF), PNG ↔ JPG, WEBP → PNG (canvas), and MP3 ↔ WAV / M4A / OGG / MP4 → MP3 (Web Audio + WAV encoder + lamejs) entirely in the browser. Video tools and YouTube / TikTok downloads show a friendly note pointing to the local engine, since they need ffmpeg / yt-dlp.

```
server.js                 Express app, job queue, routes
shared/catalog.js         Departments + tool definitions (server & browser)
src/converters.js         Local converters (ffmpeg, PDF)
src/render.js             Headless Chrome PDF + document HTML
src/social.js             yt-dlp wrapper + URL validation
src/proc.js               Child process helper
public/index.html         Page shell
public/css/styles.css     Visual system + office/agent animations
public/js/office.js       SVG offices, agents, camera controller
public/js/app.js          Work order, upload, polling, results, lead cam
public/js/demo-engine.js  Browser-side converters for the static demo
scripts/test-convert.mjs  Test suite (+ scripts/fixtures)
scripts/build-pages.mjs   Builds docs/ for GitHub Pages
docs/                     Generated static demo (served by GitHub Pages)
assets/cover.gif          README cover animation
```

## Notes & limits

- YouTube / TikTok downloads depend on yt-dlp keeping up with those platforms; if a download fails, update yt-dlp first (`python -m pip install -U "yt-dlp[default]"`).
- Only download videos you own or have permission to save. Respect each platform's terms of service.
- This app binds to localhost by default and keeps no database, accounts, or analytics.
- On the GitHub Pages demo everything runs client-side, so conversions are limited by your browser's memory and codecs (e.g. DRM-free MP4/M4A audio only, no video encoding); the demo badge links back to this section for the full engine.
- TikTok occasionally serves different streams per region/account; the server rejects any format flagged as a watermarked `download` variant.

## License

MIT © Xavon-art
