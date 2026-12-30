import fs from 'node:fs';
import path from 'node:path';
import { runProcess, lastLines } from './proc.js';
import {
  docxToPrintHtml,
  textToPrintHtml,
  markdownToPrintHtml,
  imageToPrintHtml,
  readTextFileSmart,
  printHtmlToPdf
} from './render.js';

export const MIME_BY_EXT = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg'
};

export const mimeForExt = (ext) => MIME_BY_EXT[String(ext).toLowerCase()] || 'application/octet-stream';

const IMAGE_MIME_BY_EXT = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp'
};

/** Make a safe, human-friendly base filename from an uploaded/original filename. */
export function safeBaseName(originalName, fallback = 'converted') {
  let name = String(originalName || '').replaceAll('\\', '/');
  name = name.slice(name.lastIndexOf('/') + 1);
  const dot = name.lastIndexOf('.');
  if (dot > 0) name = name.slice(0, dot);
  name = name
    .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/g, '');
  if (!name) name = fallback;
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(name)) name = `${name}_file`;
  return name.slice(0, 90).trim() || fallback;
}

export function outputNameFor(tool, originalName) {
  return `${safeBaseName(originalName)}${tool.outExt}`;
}

function mediaToolError(message) {
  return new Error(message);
}

export async function probeMedia(filePath) {
  let result;
  try {
    result = await runProcess(
      process.env.FFPROBE_PATH || 'ffprobe',
      [
        '-v', 'error',
        '-show_entries', 'format=duration:stream=codec_type,codec_name,width,height,duration',
        '-of', 'json',
        filePath
      ],
      { timeoutMs: 25_000 }
    );
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw mediaToolError(
        'FFprobe (part of FFmpeg) is not installed or not on PATH. Install FFmpeg or set FFPROBE_PATH.'
      );
    }
    throw error;
  }

  if (result.timedOut) throw mediaToolError('Reading the media file took too long.');
  if (result.code !== 0) {
    throw mediaToolError('That file could not be read as valid media. It may be corrupted or mislabeled.');
  }

  let data;
  try {
    data = JSON.parse(result.stdout);
  } catch {
    throw mediaToolError('That file could not be read as valid media.');
  }

  const streams = Array.isArray(data.streams) ? data.streams : [];
  const videoStream = streams.find((stream) => stream.codec_type === 'video');
  const audioStream = streams.find((stream) => stream.codec_type === 'audio');
  const durations = [
    Number.parseFloat(data.format?.duration),
    ...streams.map((stream) => Number.parseFloat(stream.duration))
  ].filter((value) => Number.isFinite(value) && value > 0);

  return {
    duration: durations.length ? Math.max(...durations) : 0,
    width: Number(videoStream?.width) || 0,
    height: Number(videoStream?.height) || 0,
    hasVideo: Boolean(videoStream),
    hasAudio: Boolean(audioStream),
    videoCodec: videoStream?.codec_name || null,
    audioCodec: audioStream?.codec_name || null
  };
}

function ffmpegFailure(result) {
  if (result.timedOut) {
    return new Error('Conversion took too long and was stopped. Try a shorter or smaller file.');
  }
  const tail = lastLines(result.stderr, 3);
  if (/Invalid data found when processing input/i.test(tail)) {
    return new Error('That file does not look like valid media, or it is corrupted.');
  }
  if (/does not contain any stream|Output file .* does not contain any stream/i.test(tail)) {
    return new Error('No usable audio or video stream was found in that file.');
  }
  if (/Unknown encoder|Encoder .* not found/i.test(tail)) {
    return new Error('This FFmpeg build is missing a required codec (libx264, libmp3lame, or aac).');
  }
  return new Error(`FFmpeg could not finish this conversion${tail ? `: ${tail}` : '.'}`);
}

function parseFfmpegClock(value) {
  const match = /^(\d+):(\d+):(\d+(?:\.\d+)?)$/.exec(value);
  if (!match) return null;
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
}

async function runFfmpegPass(args, { durationSec = 0, timeoutMs = 10 * 60 * 1000, onFraction } = {}) {
  const fullArgs = [
    '-hide_banner',
    '-nostdin',
    '-y',
    '-progress', 'pipe:1',
    '-nostats',
    '-loglevel', 'error',
    ...args
  ];

  let buffer = '';
  let lastFraction = 0;

  let result;
  try {
    result = await runProcess(process.env.FFMPEG_PATH || 'ffmpeg', fullArgs, {
      timeoutMs,
      onStdout: (text) => {
        buffer += text;
        let newline;
        while ((newline = buffer.indexOf('\n')) !== -1) {
          const line = buffer.slice(0, newline).trim();
          buffer = buffer.slice(newline + 1);
          if (!durationSec || !onFraction) continue;

          let seconds = null;
          const micros = /^out_time_(?:us|ms)=(\d+)$/.exec(line);
          if (micros) seconds = Number(micros[1]) / 1_000_000;
          const clock = /^out_time=([\d:.]+)$/.exec(line);
          if (clock) seconds = parseFfmpegClock(clock[1]);

          if (seconds !== null && Number.isFinite(seconds)) {
            const fraction = Math.max(0, Math.min(1, seconds / durationSec));
            if (fraction >= lastFraction) {
              lastFraction = fraction;
              onFraction(fraction);
            }
          }
        }
      }
    });
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw mediaToolError(
        'FFmpeg is not installed or not on PATH. Install FFmpeg, or set FFMPEG_PATH to ffmpeg.exe.'
      );
    }
    throw error;
  }

  if (result.code !== 0 || result.timedOut) throw ffmpegFailure(result);
  onFraction?.(1);
}

function timeoutFor(durationSec, { factor = 35, minMs = 4 * 60 * 1000, maxMs = 45 * 60 * 1000 } = {}) {
  const estimated = durationSec > 0 ? durationSec * 1000 * factor : 10 * 60 * 1000;
  return Math.max(minMs, Math.min(maxMs, estimated));
}

const clampProgress = (value) => Math.max(0, Math.min(100, value));

async function convertVideo(toolId, inputPath, outputPath, ctx) {
  const { onProgress, onStage } = ctx;
  const info = await probeMedia(inputPath);
  if (!info.hasVideo) throw new Error('No video track was found in that file.');

  if (toolId === 'mp4-gif') {
    const palettePath = path.join(ctx.workDir, 'palette.png');
    const durationSec = info.duration;
    const timeoutMs = timeoutFor(durationSec, { factor: 45, minMs: 5 * 60 * 1000 });
    onStage?.('Mixing GIF colors…');
    await runFfmpegPass(
      [
        '-i', inputPath,
        '-vf', 'fps=12,scale=480:-2:flags=lanczos,palettegen=stats_mode=diff',
        palettePath
      ],
      {
        durationSec,
        timeoutMs,
        onFraction: (fraction) => onProgress?.(clampProgress(4 + fraction * 14))
      }
    );

    onStage?.('Baking the GIF…');
    await runFfmpegPass(
      [
        '-i', inputPath,
        '-i', palettePath,
        '-lavfi', 'fps=12,scale=480:-2:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=5',
        '-loop', '0',
        outputPath
      ],
      {
        durationSec,
        timeoutMs,
        onFraction: (fraction) => onProgress?.(clampProgress(18 + fraction * 81))
      }
    );
    return;
  }

  onStage?.('Re-encoding video frames…');
  const args = [
    '-i', inputPath,
    '-map', '0:v:0',
    '-map', '0:a:0?',
    '-sn',
    '-dn',
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-crf', '23',
    '-pix_fmt', 'yuv420p',
    '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-ac', '2',
    '-movflags', '+faststart',
    '-max_muxing_queue_size', '1024',
    outputPath
  ];
  await runFfmpegPass(args, {
    durationSec: info.duration,
    timeoutMs: timeoutFor(info.duration, { factor: 30 }),
    onFraction: (fraction) => onProgress?.(clampProgress(2 + fraction * 97))
  });
}

async function convertAudio(toolId, inputPath, outputPath, ctx) {
  const info = await probeMedia(inputPath);
  if (!info.hasAudio) throw new Error('No audio track was found in that file.');

  const args = ['-i', inputPath, '-vn', '-map', '0:a:0', '-sn', '-dn'];
  if (toolId === 'mp3-wav') {
    args.push('-c:a', 'pcm_s16le');
    ctx.onStage?.('Unpacking audio to WAV…');
  } else {
    args.push('-c:a', 'libmp3lame', '-q:a', '2');
    ctx.onStage?.('Compressing audio to MP3…');
  }
  args.push(outputPath);

  await runFfmpegPass(args, {
    durationSec: info.duration,
    timeoutMs: timeoutFor(info.duration, { factor: 20, minMs: 2 * 60 * 1000 }),
    onFraction: (fraction) => ctx.onProgress?.(clampProgress(2 + fraction * 97))
  });
}

async function convertImageTool(toolId, inputPath, outputPath, ctx) {
  const { onProgress, onStage } = ctx;

  if (toolId === 'image-pdf') {
    const ext = path.extname(inputPath).toLowerCase();
    const mime = IMAGE_MIME_BY_EXT[ext] || 'image/png';
    const buffer = fs.readFileSync(inputPath);
    if (!buffer.length) throw new Error('That image file is empty.');
    let info = { width: 0, height: 0 };
    try {
      info = await probeMedia(inputPath);
    } catch {
      throw new Error('That image could not be read. Make sure it is a valid JPG, PNG, or WebP file.');
    }
    if (!info.hasVideo) throw new Error('That image could not be read. Make sure it is a valid JPG, PNG, or WebP file.');
    onProgress?.(25);
    onStage?.('Fitting the image to a page…');
    const html = imageToPrintHtml(`data:${mime};base64,${buffer.toString('base64')}`, info.width, info.height);
    onProgress?.(55);
    onStage?.('Printing the PDF…');
    await printHtmlToPdf(html, outputPath, ctx.workDir);
    return;
  }

  const info = await probeMedia(inputPath);
  if (!info.hasVideo) throw new Error('That image could not be read. Make sure it is valid and not corrupted.');
  onProgress?.(10);
  onStage?.(toolId === 'png-jpg' ? 'Flattening onto white…' : 'Writing lossless PNG…');

  let args;
  if (toolId === 'png-jpg') {
    if (!info.width || !info.height) throw new Error('Could not read the image dimensions.');
    args = [
      '-i', inputPath,
      '-filter_complex',
      `color=c=white:s=${info.width}x${info.height}[bg];[bg][0:v]overlay=shortest=1,format=yuvj420p[out]`,
      '-map', '[out]',
      '-frames:v', '1',
      '-q:v', '2',
      outputPath
    ];
  } else {
    args = ['-i', inputPath, '-frames:v', '1', '-pix_fmt', 'rgba', outputPath];
  }

  await runFfmpegPass(args, {
    timeoutMs: 2 * 60 * 1000,
    onFraction: (fraction) => onProgress?.(clampProgress(15 + fraction * 80))
  });
}

async function convertDocumentTool(toolId, inputPath, outputPath, ctx) {
  const { onProgress, onStage } = ctx;

  if (toolId === 'docx-pdf') {
    onStage?.('Reading the Word document…');
    onProgress?.(12);
    let html;
    try {
      html = await docxToPrintHtml(inputPath);
    } catch {
      throw new Error('That .docx file could not be read. Make sure it is a real, uncorrupted Word document.');
    }
    onProgress?.(42);
    onStage?.('Laying out pages and printing…');
    await printHtmlToPdf(html, outputPath, ctx.workDir);
    return;
  }

  if (toolId === 'txt-pdf') {
    onStage?.('Reading your text…');
    onProgress?.(15);
    const text = readTextFileSmart(inputPath);
    if (!text.trim()) throw new Error('That text file is empty — there is nothing to print.');
    const html = textToPrintHtml(text);
    onProgress?.(45);
    onStage?.('Laying out pages and printing…');
    await printHtmlToPdf(html, outputPath, ctx.workDir);
    return;
  }

  if (toolId === 'md-pdf') {
    onStage?.('Typesetting Markdown…');
    onProgress?.(15);
    const source = readTextFileSmart(inputPath);
    if (!source.trim()) throw new Error('That Markdown file is empty — there is nothing to print.');
    let html;
    try {
      html = markdownToPrintHtml(source);
    } catch {
      throw new Error('That Markdown file could not be parsed.');
    }
    onProgress?.(45);
    onStage?.('Laying out pages and printing…');
    await printHtmlToPdf(html, outputPath, ctx.workDir);
    return;
  }

  throw new Error('Unsupported document conversion.');
}

/**
 * Convert one local file tool into outputPath.
 * ctx: { tool, inputPath, outputPath, workDir, onProgress(pct), onStage(text) }
 */
export async function convertLocalFile(ctx) {
  const { tool, inputPath, outputPath } = ctx;
  const ext = path.extname(inputPath).toLowerCase();

  if (!ctx.originalName || !tool.accept?.includes(ext)) {
    throw new Error('That file type is not supported for this conversion.');
  }

  if (['docx-pdf', 'txt-pdf', 'md-pdf'].includes(tool.id)) {
    await convertDocumentTool(tool.id, inputPath, outputPath, ctx);
  } else if (['image-pdf', 'png-jpg', 'jpg-png', 'webp-png'].includes(tool.id)) {
    await convertImageTool(tool.id, inputPath, outputPath, ctx);
  } else if (['mov-mp4', 'mkv-mp4', 'webm-mp4', 'avi-mp4', 'mp4-gif'].includes(tool.id)) {
    await convertVideo(tool.id, inputPath, outputPath, ctx);
  } else if (['mp3-wav', 'wav-mp3', 'm4a-mp3', 'ogg-mp3', 'mp4-mp3'].includes(tool.id)) {
    await convertAudio(tool.id, inputPath, outputPath, ctx);
  } else {
    throw new Error('Unsupported conversion tool.');
  }
}
