import fs from 'node:fs';
import path from 'node:path';
import { runProcess, lastLines } from './proc.js';
import { safeBaseName } from './converters.js';

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com'
]);

const TIKTOK_HOSTS = new Set([
  'tiktok.com',
  'www.tiktok.com',
  'm.tiktok.com',
  'vm.tiktok.com',
  'vt.tiktok.com'
]);

export function validateSocialUrl(service, rawValue) {
  const value = String(rawValue ?? '').trim();
  const label = service === 'youtube' ? 'YouTube' : 'TikTok';
  if (!value) throw new Error(`Paste a ${label} link first.`);
  if (value.length > 2048) throw new Error('That link is too long.');

  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`That doesn't look like a valid ${label} link.`);
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error(`Only regular http(s) ${label} links are supported.`);
  }
  if (url.username || url.password || url.port) {
    throw new Error(`That doesn't look like a regular ${label} link.`);
  }

  const host = url.hostname.toLowerCase();

  if (service === 'youtube') {
    if (!YOUTUBE_HOSTS.has(host)) {
      throw new Error('Paste a YouTube link from youtube.com or youtu.be.');
    }
    const pathName = url.pathname;
    const isShortLink = host === 'youtu.be' || host === 'www.youtu.be';
    const hasVideo =
      (isShortLink && pathName.length > 1) ||
      (pathName === '/watch' && Boolean(url.searchParams.get('v'))) ||
      pathName.startsWith('/shorts/') ||
      pathName.startsWith('/live/') ||
      pathName.startsWith('/embed/');
    if (!hasVideo) {
      throw new Error('Paste a specific YouTube video (youtube.com/watch?v=…, youtu.be/…, or a Shorts link).');
    }
    return url.toString();
  }

  if (service === 'tiktok') {
    if (!TIKTOK_HOSTS.has(host)) {
      throw new Error('Paste a TikTok link from tiktok.com.');
    }
    const pathName = url.pathname;
    const isShortHost = host === 'vm.tiktok.com' || host === 'vt.tiktok.com';
    const isVideo = /^\/@[^/]+\/video\/\d+/.test(pathName);
    const isShortPath = host === 'www.tiktok.com' || host === 'tiktok.com' || host === 'm.tiktok.com'
      ? /^\/t\/[\w-]+/.test(pathName)
      : false;
    if (!(isVideo || isShortPath || (isShortHost && pathName.length > 1))) {
      throw new Error('Paste a specific TikTok video (tiktok.com/@user/video/… or a vm.tiktok.com short link).');
    }
    return url.toString();
  }

  throw new Error('Unsupported download service.');
}

function stripAnsi(text) {
  return String(text || '').replace(/\u001b\[[0-9;]*m/g, '');
}

function cleanYtDlpError(stderr, service) {
  const text = stripAnsi(stderr);
  const errorLines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^ERROR:/i.test(line));
  const raw = (errorLines.pop() || lastLines(text, 2) || '').replace(/^ERROR:\s*/i, '').trim();
  const label = service === 'tiktok' ? 'TikTok' : 'YouTube';

  if (/Sign in to confirm|not a bot|confirm you.re not a bot/i.test(raw)) {
    return new Error(`${label} asked for a sign-in / bot check for this link. Try a different video, or update yt-dlp.`);
  }
  if (/Video unavailable|This video is unavailable|Private video|removed by the uploader|not available in your country|age-restricted/i.test(raw)) {
    return new Error(`That ${label} video is unavailable — it may be private, removed, age-restricted, or region-locked.`);
  }
  if (/Unsupported URL/i.test(raw)) {
    return new Error(`That link isn't a downloadable ${label} video.`);
  }
  if (/Requested format is not available|No video formats found/i.test(raw)) {
    return new Error(`No downloadable MP4 format was found for this ${label} link.`);
  }
  if (/Failed to resolve|Unable to extract|Unexpected response|Error code: 10216|status code 403|HTTP Error 403/i.test(raw)) {
    return new Error(
      service === 'tiktok'
        ? "TikTok didn't hand over this video. It may be private, region-locked, or yt-dlp needs an update."
        : "YouTube didn't hand over this video. It may be region-locked, or yt-dlp needs an update."
    );
  }
  if (/is not a valid URL/i.test(raw)) {
    return new Error(`That link isn't a valid ${label} video URL.`);
  }

  const short = raw.replace(/\s+/g, ' ').slice(0, 240);
  return new Error(
    short
      ? `The ${label} download failed: ${short}`
      : `The ${label} download failed before it could start.`
  );
}

function buildArgs(service, url, quality, outputTemplate) {
  const common = [
    '--no-playlist',
    '--no-warnings',
    '--progress',
    '--newline',
    '--no-simulate',
    '--merge-output-format', 'mp4',
    '--remux-video', 'mp4',
    '--print', 'before_download:CHQ_META|%(format_id)s|%(duration)s|%(title)s',
    '-o', outputTemplate
  ];

  if (process.env.FFMPEG_PATH) {
    common.push('--ffmpeg-location', path.dirname(process.env.FFMPEG_PATH));
  }

  if (service === 'youtube') {
    const q = ['1080', '720', '480'].includes(String(quality)) ? String(quality) : '1080';
    return [
      ...common,
      '--js-runtimes', 'node',
      '-f',
      `bv*[height<=${q}][vcodec^=avc1]+ba[ext=m4a]/bv*[height<=${q}][vcodec^=avc1]+ba/bv*[height<=${q}]+ba[ext=m4a]/bv*[height<=${q}]+ba/b[height<=${q}]/b`,
      '-S', `res:${q},ext:mp4:m4a`
    ];
  }

  // TikTok: the watermarked format is literally named "download". Excluding
  // format ids starting with "download" and preferring H.264 keeps the clean
  // play_addr stream, which is what yt-dlp exposes without a watermark.
  return [
    ...common,
    '-f',
    'b[format_id!^=download][format_id!^=audio][ext=mp4]/b[format_id!^=download][format_id!^=audio]/b',
    '-S', 'vcodec:h264,res,br'
  ];
}

/**
 * Download a YouTube or TikTok video into outputDir as <jobId>.mp4.
 * ctx: { service, url, quality, jobId, outputDir, onProgress(pct), onStage(text) }
 */
export async function downloadSocialVideo(ctx) {
  const { service, url, quality, jobId, outputDir } = ctx;
  const script = process.env.YTDLP_PATH || 'yt-dlp';
  const outputTemplate = path.join(outputDir, `${jobId}.%(ext)s`);
  const args = buildArgs(service, url, quality, outputTemplate);

  let buffered = '';
  let meta = null;
  let progress = 3;
  let lastDownloadPct = -1;

  const emit = (value, stage) => {
    progress = Math.max(progress, Math.min(97, value));
    ctx.onProgress?.(progress);
    if (stage) ctx.onStage?.(stage);
  };

  const consumeLine = (rawLine) => {
    const line = rawLine.trim();
    if (!line) return;

    if (line.startsWith('CHQ_META|')) {
      const parts = line.split('|');
      meta = {
        formatId: parts[1] || '',
        duration: Number(parts[2]) || 0,
        title: parts.slice(3).join('|').trim()
      };
      return;
    }

    const pctMatch = /^\[download\]\s+(\d+(?:\.\d+)?)%/.exec(line);
    if (pctMatch) {
      const pct = Number.parseFloat(pctMatch[1]);
      if (Number.isFinite(pct) && pct !== lastDownloadPct) {
        lastDownloadPct = pct;
        emit(4 + pct * 0.82, service === 'tiktok' ? 'Fetching the clean TikTok stream…' : 'Downloading video stream…');
      }
      return;
    }

    if (/^\[download\]\s+Destination:/.test(line)) {
      emit(Math.max(progress, 5), 'Connected. Starting download…');
      return;
    }

    if (/\[Merger\]|Merging formats into/i.test(line)) {
      emit(Math.max(progress, 91), 'Merging video + audio…');
      return;
    }

    if (/\[VideoRemuxer\]|\[FixupM3u8\]|Remuxing video/i.test(line)) {
      emit(Math.max(progress, 95), 'Polishing the MP4 container…');
    }
  };

  let result;
  try {
    result = await runProcess(script, [...args, '--', url], {
      timeoutMs: 15 * 60 * 1000,
      onStdout: (chunk) => {
        buffered += chunk;
        let newline;
        while ((newline = buffered.search(/\r?\n/)) !== -1) {
          const match = /\r?\n/.exec(buffered.slice(newline));
          const line = buffered.slice(0, newline);
          buffered = buffered.slice(newline + match[0].length);
          consumeLine(line);
        }
      }
    });
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new Error(
        'yt-dlp is not installed or not on PATH. Install it with "python -m pip install -U yt-dlp[default] curl_cffi", or set YTDLP_PATH.'
      );
    }
    throw error;
  }

  if (buffered) consumeLine(buffered);

  if (result.timedOut) {
    throw new Error('The download took too long and was stopped.');
  }
  if (result.code !== 0) {
    throw cleanYtDlpError(result.stderr || result.stdout, service);
  }

  if (service === 'tiktok' && meta && /^download(?:\+|$)/.test(meta.formatId)) {
    throw new Error("TikTok only offered a watermarked copy for this link, so we didn't download it.");
  }

  ctx.onStage?.('Wrapping up the file…');
  ctx.onProgress?.(98);

  const entries = fs.readdirSync(outputDir).filter((entry) => entry.startsWith(`${jobId}.`));
  const mp4 = entries.find((entry) => entry.toLowerCase().endsWith('.mp4'));
  if (!mp4) {
    throw new Error("The download finished, but yt-dlp didn't produce an MP4 file.");
  }

  // Remove leftover intermediate files (e.g. original .webm/.m4a after remux).
  for (const entry of entries) {
    if (entry !== mp4 && /\.(part|ytdl|temp|tmp|webm|mkv|m4a|mp3|mp4)$/i.test(entry)) {
      try {
        fs.rmSync(path.join(outputDir, entry), { force: true });
      } catch {
        // best effort cleanup
      }
    }
  }

  const fallbackTitle = service === 'tiktok' ? 'tiktok-video' : 'youtube-video';
  const base = safeBaseName(meta?.title || fallbackTitle, fallbackTitle);
  const outputName = `${base}${service === 'tiktok' ? ' (no watermark)' : ''}.mp4`;

  return {
    outputPath: path.join(outputDir, mp4),
    outputExt: '.mp4',
    mime: 'video/mp4',
    outputName,
    meta
  };
}
