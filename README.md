# Xavon's Open Town

**▶ Visit the town: [xavon-art.github.io/Xavon-s-OpenTown](https://xavon-art.github.io/Xavon-s-OpenTown/)**

A pixel town that doubles as the open-source portfolio of **Xavon-art** (Julius Matro). Walk in with WASD or tap-to-move, pick a pixel avatar, enter City Hall (**Xavon HQ**) and the service buildings, chat with other real visitors, and let the town crew convert your files while you watch.

![Open Town](https://img.shields.io/badge/mayor-Xavon--art-e4572e) ![Node](https://img.shields.io/badge/node-%3E%3D20-221c16) ![Frontend](https://img.shields.io/badge/frontend-vanilla%20JS-f4ecdc) ![Realtime](https://img.shields.io/badge/lobby-Supabase%20Realtime-2f8f4e)

## What's in town

- **A living pixel town** — buildings, stalls, a lake, a soccer field with NPCs, builders on "coming soon" project plots, and wandering residents, all drawn on one canvas with a top-down follow camera.
- **You** — first visit asks for a name and a look: quick presets (male, female, other) or full customization (hair style, skin, hair color, shirt, pants). Change it anytime from the avatar button.
- **Controls** — `WASD` / arrow keys on desktop, or tap anywhere to auto-walk (MOBA style). On touch devices a D-pad and action button appear automatically.
- **Enterable buildings** — mansions like a Pokémon town: walk in, the desk clerk asks what you need, and you pick a tool. Wandering NPCs queue up with their own requests.
- **Town Chat** — a public chatbox with an online count. Real visitors show up, walk around the town, and appear in the roster via Supabase Realtime. On the static GitHub Pages build the town still works solo if the network is unavailable (`Local mode`).
- **City Hall — Xavon HQ** — lists every department and project in town, with shortcuts to all services.

## Services (all 19 tools)

| Department | Tools | GitHub Pages (static) |
| --- | --- | --- |
| **File Department** | Word → PDF, TXT → PDF, Markdown → PDF, Image → PDF, PNG → JPG, JPG → PNG, WEBP → PNG | Runs fully in the browser |
| **Video Department** | MOV → MP4, MKV → MP4, WEBM → MP4, AVI → MP4, MP4 → GIF | Needs the local engine (ffmpeg) |
| **Audio Department** | MP3 → WAV, WAV → MP3, M4A → MP3, OGG → MP3, MP4 → MP3 | Runs fully in the browser |
| **Downloads** | YouTube → MP4 (1080p / 720p / 480p), TikTok → MP4 (no watermark) | Needs the local engine (yt-dlp) |

On the static site, tools that need ffmpeg / yt-dlp show a clear "local engine" notice instead of a fake progress bar.

## Run it locally

Requirements for the full engine: **Node.js 20+**, **ffmpeg + ffprobe** on `PATH`, **Chrome / Edge / Chromium** (headless PDF rendering), and **Python 3 + yt-dlp** for YouTube / TikTok:

```bash
python -m pip install -U "yt-dlp[default]" curl_cffi
npm install
npm start
```

Open **http://localhost:3000**.

```bash
npm run dev          # auto-restart on server changes
npm test             # offline test suite (all 17 local tools + validation)
npm test -- --online # also downloads one live YouTube and one live TikTok video
npm run build:pages  # rebuild the static GitHub Pages site into docs/
```

Uploads and outputs live in `storage/` and are deleted automatically after one hour.

## Configuration

All optional; set them in your shell before `npm start`.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port |
| `HOST` | `127.0.0.1` | Bind address (`0.0.0.0` to expose on your LAN) |
| `CONVERT_HQ_STORAGE` | `./storage` | Where uploads and outputs live |
| `CONVERT_HQ_TTL_MS` | `3600000` | How long finished jobs/files are kept (min 60 s) |
| `CONVERT_HQ_CONCURRENCY` | `2` | Max jobs converting at once |
| `FFMPEG_PATH` / `FFPROBE_PATH` | from `PATH` | ffmpeg / ffprobe binaries |
| `CHROME_PATH` | auto-detected | Chrome / Edge / Chromium binary |
| `YTDLP_PATH` | `yt-dlp` | yt-dlp executable |

## How it works

- **Frontend** — vanilla ES modules, no build step. `public/js/town.js` runs the walking, camera and tap-to-move; `render.js` / `sprites.js` / `world.js` draw the pixel town and characters; `realtime.js` handles Supabase Realtime presence (who is online, avatar look, position) and public chat; `app.js` wires the HUD, avatar editor, building interiors, room dialogue and converter panel.
- **Lobby** — Supabase project `supabase-champagne-ball`: Realtime broadcast channel `open-town-lobby` for position updates + chat, and presence for the online count. Identity is a per-tab uid with the profile kept in `localStorage`; no accounts or personal data are stored.
- **Static GitHub Pages build** — `npm run build:pages` copies the same UI into `docs/` with `data-mode="demo"`, a strict CSP, vendor libraries (mammoth, marked, jsPDF, html2canvas, lamejs, supabase-js), and `public/js/demo-engine.js` converting DOCX / TXT / Markdown / images → PDF, PNG ↔ JPG, WEBP → PNG, and MP3 ↔ WAV / M4A / OGG / MP4 → MP3 in the browser. Realtime chat/players work on Pages too.
- **Backend** — Node ESM + Express 5 + Multer 2. `POST /api/jobs`, `GET /api/jobs/:id`, `GET /api/jobs/:id/download`, `GET /api/catalog`, `GET /api/health`. Documents are rendered to HTML and printed to PDF with headless Chrome; video/audio/image conversions use ffmpeg; YouTube/TikTok downloads use yt-dlp with host allowlists and pick a non-watermarked TikTok stream.
- **Shared catalog** — `shared/catalog.js` is the single source of truth for departments and tools, imported by server and browser.

```
server.js                 Express app, job queue, routes
shared/catalog.js         Departments + tool definitions (server & browser)
src/converters.js         Local converters (ffmpeg, PDF)
src/render.js             Headless Chrome PDF + document HTML
src/social.js             yt-dlp wrapper + URL validation
src/proc.js               Child process helper
public/index.html         Town shell + HUD, chat, avatar editor, interiors
public/css/styles.css     Pixel/Game Boy visual system
public/js/world.js        Town map, buildings, stalls, lake, plots, NPC routes
public/js/render.js       Static world renderer
public/js/sprites.js      Avatar looks, presets, pixel people
public/js/town.js         Walking, follow camera, tap-to-move, interior rooms
public/js/realtime.js     Supabase Realtime presence + chat
public/js/converter.js    Service panel (tools, options, upload, progress, result)
public/js/demo-engine.js  Browser-side converters for the static demo
public/js/app.js          HUD, avatar editor, interiors, chat, converters
scripts/test-convert.mjs  Test suite (+ scripts/fixtures)
scripts/build-pages.mjs   Builds docs/ for GitHub Pages
docs/                     Generated static GitHub Pages site
```

## Notes & limits

- Only download videos you own or have permission to save. Respect each platform's terms of service.
- YouTube / TikTok downloads depend on yt-dlp keeping up with those platforms; update it if a download fails.
- The static demo runs client-side, limited by your browser's memory and codecs; video conversion and downloads need the local engine.
- The local server binds to localhost and keeps no database, accounts, or analytics.
- Silkscreen font by Jason Kottke (SIL Open Font License).

## License

MIT © Xavon-art
