#!/usr/bin/env node
// End-to-end backend check: generates small fixtures, boots the real server,
// converts every local tool over HTTP, and validates the downloaded files.
// Run with `npm test` (offline) or `npm test -- --online` (also YouTube + TikTok).

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { validateSocialUrl } from '../src/social.js';
import { TOOLS } from '../shared/catalog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ONLINE = process.argv.includes('--online');

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'convert-hq-test-'));
const fixtures = path.join(tmpRoot, 'fixtures');
const storage = path.join(tmpRoot, 'storage');
fs.mkdirSync(fixtures, { recursive: true });

let passed = 0;
let failed = 0;
const failures = [];

function check(condition, label, detail = '') {
  if (condition) {
    passed += 1;
  } else {
    failed += 1;
    failures.push(`${label}${detail ? ` — ${detail}` : ''}`);
    console.error(`  ✗ ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

function tool(cmd, args) {
  const result = spawnSync(cmd, args, { encoding: 'utf8', windowsHide: true });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${cmd} failed (${result.status}): ${(result.stderr || '').slice(-500)}`);
  }
  return result.stdout;
}

function ffmpeg(args) {
  tool(process.env.FFMPEG_PATH || 'ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args]);
}

function ffprobe(filePath) {
  const out = tool(process.env.FFPROBE_PATH || 'ffprobe', [
    '-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height:format=format_name,duration',
    '-of', 'json', filePath
  ]);
  return JSON.parse(out);
}

function makeFixtures() {
  const f = (name) => path.join(fixtures, name);

  fs.copyFileSync(path.join(ROOT, 'scripts', 'fixtures', 'sample.docx'), f('sample.docx'));
  fs.writeFileSync(f('sample.txt'), 'Convert HQ test notes\nLine two with <angle brackets> & ampersands.\n');
  fs.writeFileSync(f('notes.md'), '# Convert HQ Notes\n\nHello **bold world** and `inline code`.\n\n- one\n- two\n\n<script>alert("nope")</script>\n');

  ffmpeg(['-f', 'lavfi', '-i', 'testsrc=size=320x240:rate=24', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=44100',
    '-t', '2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-shortest', f('sample.mp4')]);
  ffmpeg(['-f', 'lavfi', '-i', 'testsrc=size=320x240:rate=24', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=44100',
    '-t', '1.5', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-shortest', f('sample.mov')]);
  ffmpeg(['-f', 'lavfi', '-i', 'testsrc2=size=320x240:rate=24', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=44100',
    '-t', '1.5', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-shortest', f('sample.mkv')]);
  ffmpeg(['-f', 'lavfi', '-i', 'testsrc=size=160x120:rate=15', '-f', 'lavfi', '-i', 'sine=frequency=330:sample_rate=48000',
    '-t', '1', '-c:v', 'libvpx', '-b:v', '150k', '-c:a', 'libopus', '-b:a', '64k', '-shortest', f('sample.webm')]);
  ffmpeg(['-f', 'lavfi', '-i', 'testsrc=size=160x120:rate=15', '-f', 'lavfi', '-i', 'sine=frequency=330:sample_rate=44100',
    '-t', '1', '-c:v', 'mpeg4', '-q:v', '6', '-c:a', 'libmp3lame', '-b:a', '96k', '-shortest', f('sample.avi')]);

  ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=440:duration=1.2:sample_rate=44100', '-c:a', 'pcm_s16le', f('sample.wav')]);
  ffmpeg(['-i', f('sample.wav'), '-c:a', 'libmp3lame', '-q:a', '4', f('sample.mp3')]);
  ffmpeg(['-i', f('sample.wav'), '-c:a', 'aac', '-b:a', '96k', f('sample.m4a')]);
  ffmpeg(['-i', f('sample.wav'), '-c:a', 'libvorbis', '-q:a', '4', f('sample.ogg')]);

  ffmpeg(['-f', 'lavfi', '-i', 'color=c=red@0.5:s=200x120,format=rgba', '-frames:v', '1', f('sample.png')]);
  ffmpeg(['-f', 'lavfi', '-i', 'testsrc=size=200x120', '-frames:v', '1', f('sample.jpg')]);
  ffmpeg(['-f', 'lavfi', '-i', 'testsrc=size=200x120', '-frames:v', '1', '-c:v', 'libwebp', f('sample.webp')]);
}

const LOCAL_CASES = [
  { id: 'docx-pdf', file: 'sample.docx', kind: 'pdf' },
  { id: 'txt-pdf', file: 'sample.txt', kind: 'pdf' },
  { id: 'md-pdf', file: 'notes.md', kind: 'pdf' },
  { id: 'image-pdf', file: 'sample.jpg', kind: 'pdf' },
  { id: 'png-jpg', file: 'sample.png', kind: 'image', codec: 'mjpeg' },
  { id: 'jpg-png', file: 'sample.jpg', kind: 'image', codec: 'png' },
  { id: 'webp-png', file: 'sample.webp', kind: 'image', codec: 'png' },

  { id: 'mov-mp4', file: 'sample.mov', kind: 'video' },
  { id: 'mkv-mp4', file: 'sample.mkv', kind: 'video' },
  { id: 'webm-mp4', file: 'sample.webm', kind: 'video' },
  { id: 'avi-mp4', file: 'sample.avi', kind: 'video' },
  { id: 'mp4-gif', file: 'sample.mp4', kind: 'gif' },

  { id: 'mp3-wav', file: 'sample.mp3', kind: 'audio', codec: 'pcm_s16le' },
  { id: 'wav-mp3', file: 'sample.wav', kind: 'audio', codec: 'mp3' },
  { id: 'm4a-mp3', file: 'sample.m4a', kind: 'audio', codec: 'mp3' },
  { id: 'ogg-mp3', file: 'sample.ogg', kind: 'audio', codec: 'mp3' },
  { id: 'mp4-mp3', file: 'sample.mp4', kind: 'audio', codec: 'mp3' }
];

async function waitForServer(base, child) {
  for (let i = 0; i < 80; i += 1) {
    if (child.exitCode !== null) throw new Error(`Server exited early with code ${child.exitCode}`);
    try {
      const res = await fetch(`${base}/api/health`);
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('Server did not become healthy in time');
}

async function pollJob(base, id, timeoutMs) {
  const started = Date.now();
  const progressSeen = [];
  while (Date.now() - started < timeoutMs) {
    const res = await fetch(`${base}/api/jobs/${id}`);
    if (!res.ok) throw new Error(`Polling failed with HTTP ${res.status}`);
    const { job } = await res.json();
    if (progressSeen.at(-1) !== job.progress) progressSeen.push(job.progress);
    if (job.status === 'done' || job.status === 'error') return { job, progressSeen };
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error(`Job ${id} timed out after ${timeoutMs} ms`);
}

async function submitLocal(base, toolId, filePath, displayName = path.basename(filePath)) {
  const form = new FormData();
  form.append('tool', toolId);
  form.append('file', new Blob([fs.readFileSync(filePath)]), displayName);
  const res = await fetch(`${base}/api/jobs`, { method: 'POST', body: form });
  return { status: res.status, body: await res.json() };
}

async function submitRemote(base, toolId, url, options = {}) {
  const res = await fetch(`${base}/api/jobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tool: toolId, url, options })
  });
  return { status: res.status, body: await res.json() };
}

function checkMagic(kind, bytes, label) {
  if (kind === 'pdf') {
    check(bytes.subarray(0, 5).toString('ascii') === '%PDF-', `${label}: PDF magic header`);
    check(bytes.length > 4000, `${label}: PDF is not suspiciously tiny (${bytes.length} bytes)`);
  } else if (kind === 'image') {
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      check(true, `${label}: JPEG magic header`);
    } else if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
      check(true, `${label}: PNG magic header`);
    } else {
      check(false, `${label}: image magic header`, bytes.subarray(0, 8).toString('hex'));
    }
  } else if (kind === 'video') {
    check(bytes.subarray(4, 8).toString('ascii') === 'ftyp', `${label}: MP4 ftyp box`);
  } else if (kind === 'gif') {
    check(bytes.subarray(0, 4).toString('ascii') === 'GIF8', `${label}: GIF magic header`);
  } else if (kind === 'audio') {
    const isWav = bytes.subarray(0, 4).toString('ascii') === 'RIFF' && bytes.subarray(8, 12).toString('ascii') === 'WAVE';
    const isMp3 = bytes.subarray(0, 3).toString('ascii') === 'ID3' || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
    check(isWav || isMp3, `${label}: WAV or MP3 header`);
  }
}

async function main() {
  console.log('Generating fixtures with FFmpeg…');
  makeFixtures();

  const port = 4300 + Math.floor(Math.random() * 400);
  const base = `http://127.0.0.1:${port}`;
  const serverLog = [];
  const child = spawn(process.execPath, ['server.js'], {
    cwd: ROOT,
    env: {
      ...process.env,
      PORT: String(port),
      HOST: '127.0.0.1',
      CONVERT_HQ_STORAGE: storage,
      CONVERT_HQ_TTL_MS: '60000'
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true
  });
  child.stdout.on('data', (d) => serverLog.push(d.toString()));
  child.stderr.on('data', (d) => serverLog.push(d.toString()));

  try {
    await waitForServer(base, child);
    console.log(`Server healthy on ${base}`);

    // ── Every local tool over the real HTTP API ──────────────────────────
    for (const testCase of LOCAL_CASES) {
      const definition = TOOLS.find((t) => t.id === testCase.id);
      const inputPath = path.join(fixtures, testCase.file);
      const submitted = await submitLocal(base, testCase.id, inputPath);
      if (submitted.status !== 202) {
        check(false, `${testCase.id}: accepted upload`, `HTTP ${submitted.status} ${JSON.stringify(submitted.body)}`);
        continue;
      }
      const { job } = await pollJob(base, submitted.body.job.id, 90_000);
      if (job.status !== 'done') {
        check(false, `${testCase.id}: job completes`, job.error || 'unknown error');
        continue;
      }

      const expectedName = `${path.parse(testCase.file).name}${definition.outExt}`;
      check(job.outputName === expectedName, `${testCase.id}: output name`, `${job.outputName} ≠ ${expectedName}`);
      check(job.progress === 100, `${testCase.id}: progress reaches 100`);

      const downloadRes = await fetch(`${base}/api/jobs/${job.id}/download`);
      check(downloadRes.ok, `${testCase.id}: download responds 200`);
      check((downloadRes.headers.get('content-disposition') || '').startsWith('attachment'), `${testCase.id}: attachment header`);
      const bytes = Buffer.from(await downloadRes.arrayBuffer());
      check(bytes.length === job.outputSize, `${testCase.id}: size matches job record`);
      checkMagic(testCase.kind, bytes, testCase.id);

      if (testCase.kind === 'video') {
        const probe = ffprobe(path.join(storage, 'outputs', `${job.id}.mp4`));
        const video = probe.streams.find((s) => s.codec_type === 'video');
        check(video?.codec_name === 'h264', `${testCase.id}: video is H.264`, video?.codec_name);
        check(Boolean(probe.streams.find((s) => s.codec_type === 'audio')), `${testCase.id}: audio track kept`);
      } else if (testCase.kind === 'audio') {
        const probe = ffprobe(path.join(storage, 'outputs', `${job.id}${definition.outExt}`));
        const audio = probe.streams.find((s) => s.codec_type === 'audio');
        check(audio?.codec_name === testCase.codec, `${testCase.id}: codec is ${testCase.codec}`, audio?.codec_name);
      } else if (testCase.kind === 'gif' || testCase.kind === 'image') {
        const probe = ffprobe(path.join(storage, 'outputs', `${job.id}${definition.outExt}`));
        const video = probe.streams.find((s) => s.codec_type === 'video');
        check(video?.codec_name === (testCase.id === 'mp4-gif' ? 'gif' : testCase.codec), `${testCase.id}: output codec matches`, video?.codec_name);
      }

      if (testCase.id === 'docx-pdf') {
        const preview = await fetch(`${base}/api/jobs/${job.id}/download?inline=1`);
        check((preview.headers.get('content-disposition') || '').startsWith('inline'), 'docx-pdf: inline preview header');
        check((preview.headers.get('content-type') || '').includes('application/pdf'), 'docx-pdf: inline content type is PDF');
        await preview.arrayBuffer();
      }

      check(true, `${testCase.id}: converted + downloaded`);
      console.log(`  ✓ ${testCase.id.padEnd(10)} → ${job.outputName.padEnd(16)} ${(bytes.length / 1024).toFixed(1)} KB`);
    }

    // ── Validation / security boundaries ────────────────────────────────
    {
      const badTool = await submitLocal(base, 'not-a-tool', path.join(fixtures, 'sample.txt'));
      check(badTool.status === 400, 'validation: unknown tool rejected (400)', String(badTool.status));
    }
    {
      const wrongExt = await submitLocal(base, 'mov-mp4', path.join(fixtures, 'sample.txt'));
      check(wrongExt.status === 400, 'validation: wrong extension rejected (400)', String(wrongExt.status));
      check(Boolean(wrongExt.body.error), 'validation: wrong extension has an error message');
    }
    {
      const emptyPath = path.join(fixtures, 'empty.txt');
      fs.writeFileSync(emptyPath, '');
      const empty = await submitLocal(base, 'txt-pdf', emptyPath);
      check(empty.status === 400, 'validation: empty file rejected (400)', String(empty.status));
    }
    {
      const localWithJson = await fetch(`${base}/api/jobs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tool: 'mov-mp4' })
      });
      check(localWithJson.status === 400, 'validation: local tool via JSON rejected (400)', String(localWithJson.status));
    }
    {
      const badHost = await submitRemote(base, 'youtube-mp4', 'https://www.youtube.com.evil.example/watch?v=abc');
      check(badHost.status === 400, 'validation: lookalike YouTube host rejected (400)', String(badHost.status));
      const badScheme = await submitRemote(base, 'youtube-mp4', 'file:///etc/passwd');
      check(badScheme.status === 400, 'validation: file:// URL rejected (400)', String(badScheme.status));
      const profileLink = await submitRemote(base, 'tiktok-mp4', 'https://www.tiktok.com/@tiktok');
      check(profileLink.status === 400, 'validation: TikTok profile link (not a video) rejected (400)', String(profileLink.status));
      const wrongService = await submitRemote(base, 'tiktok-mp4', 'https://www.youtube.com/watch?v=jNQXAC9IVRw');
      check(wrongService.status === 400, 'validation: YouTube link in TikTok tool rejected (400)', String(wrongService.status));
    }
    {
      const missing = await fetch(`${base}/api/jobs/does-not-exist`);
      check(missing.status === 404, 'validation: unknown job is 404', String(missing.status));
    }
    {
      const allowed = [
        ['youtube', 'https://www.youtube.com/watch?v=jNQXAC9IVRw'],
        ['youtube', 'https://youtu.be/jNQXAC9IVRw'],
        ['youtube', 'https://www.youtube.com/shorts/abc123'],
        ['youtube', 'https://m.youtube.com/watch?v=abc'],
        ['tiktok', 'https://www.tiktok.com/@tiktok/video/7368892343312862494'],
        ['tiktok', 'https://vm.tiktok.com/ZMabc123/']
      ];
      for (const [service, url] of allowed) {
        let ok = true;
        try { validateSocialUrl(service, url); } catch { ok = false; }
        check(ok, `url allowlist accepts ${service} ${url}`);
      }
      const blocked = [
        ['youtube', 'javascript:alert(1)'],
        ['youtube', 'https://youtube.com@evil.example/watch?v=abc'],
        ['youtube', 'https://www.youtube.com/playlist?list=PL123'],
        ['youtube', 'https://127.0.0.1/watch?v=abc'],
        ['tiktok', 'http://localhost:8080/@a/video/123'],
        ['tiktok', 'https://www.tiktok.com/@someone'],
        ['tiktok', 'https://www.tiktok.com.evil.example/@a/video/123']
      ];
      for (const [service, url] of blocked) {
        let rejected = false;
        try { validateSocialUrl(service, url); } catch { rejected = true; }
        check(rejected, `url allowlist blocks ${url}`);
      }
    }

    // ── Optional live download checks ───────────────────────────────────
    if (ONLINE) {
      console.log('Online checks (YouTube + TikTok)…');
      const yt = await submitRemote(base, 'youtube-mp4', 'https://www.youtube.com/watch?v=jNQXAC9IVRw', { quality: '480' });
      check(yt.status === 202, 'youtube-mp4: job accepted', String(yt.status));
      if (yt.status === 202) {
        const { job } = await pollJob(base, yt.body.job.id, 180_000);
        if (job.status !== 'done') {
          check(false, 'youtube-mp4: job completes', job.error || 'unknown error');
        } else {
          check(job.outputName.endsWith('.mp4'), 'youtube-mp4: output name ends with .mp4', job.outputName);
          const res = await fetch(`${base}/api/jobs/${job.id}/download`);
          const bytes = Buffer.from(await res.arrayBuffer());
          checkMagic('video', bytes, 'youtube-mp4');
          const probe = ffprobe(path.join(storage, 'outputs', `${job.id}.mp4`));
          check(probe.streams.some((s) => s.codec_type === 'video' && s.codec_name === 'h264'), 'youtube-mp4: H.264 video');
          check(probe.streams.some((s) => s.codec_type === 'audio'), 'youtube-mp4: audio present');
          check(bytes.length > 100_000, 'youtube-mp4: real video bytes', `${bytes.length} bytes`);
          console.log(`  ✓ youtube-mp4 → ${job.outputName} (${(bytes.length / 1024 / 1024).toFixed(2)} MB)`);
        }
      }

      const tt = await submitRemote(base, 'tiktok-mp4', 'https://www.tiktok.com/@tiktok/video/7368892343312862494');
      check(tt.status === 202, 'tiktok-mp4: job accepted', String(tt.status));
      if (tt.status === 202) {
        const { job } = await pollJob(base, tt.body.job.id, 180_000);
        if (job.status !== 'done') {
          check(false, 'tiktok-mp4: job completes', job.error || 'unknown error');
        } else {
          check(job.outputName.includes('(no watermark)'), 'tiktok-mp4: output name marks no watermark', job.outputName);
          const res = await fetch(`${base}/api/jobs/${job.id}/download`);
          const bytes = Buffer.from(await res.arrayBuffer());
          checkMagic('video', bytes, 'tiktok-mp4');
          const probe = ffprobe(path.join(storage, 'outputs', `${job.id}.mp4`));
          check(probe.streams.some((s) => s.codec_type === 'video' && s.codec_name === 'h264'), 'tiktok-mp4: H.264 (non-HDR) stream');
          check(probe.streams.some((s) => s.codec_type === 'audio'), 'tiktok-mp4: audio present');
          check(bytes.length > 100_000, 'tiktok-mp4: real video bytes', `${bytes.length} bytes`);
          console.log(`  ✓ tiktok-mp4  → ${job.outputName} (${(bytes.length / 1024 / 1024).toFixed(2)} MB)`);
        }
      }
    }
  } finally {
    child.kill();
    await new Promise((resolve) => setTimeout(resolve, 300));
    try {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    } catch {
      // Windows may briefly lock a Chrome profile; temp cleanup is best-effort.
    }
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) {
    console.error('\nFailures:');
    for (const failure of failures) console.error(` - ${failure}`);
    console.error('\nServer log tail:\n' + serverLog.join('').slice(-1500));
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error('Test runner crashed:', error);
  try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch { /* ignore */ }
  process.exitCode = 1;
});
