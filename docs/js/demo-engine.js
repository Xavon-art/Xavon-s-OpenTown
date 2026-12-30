// Convert HQ — browser-side converters for the static GitHub Pages demo.
// Documents, images and audio are converted locally in the browser.
// Video and YouTube/TikTok downloads need the real Node engine (ffmpeg / yt-dlp / Chrome).

import { marked } from './vendor/marked.esm.js';

const SUPPORTED = new Set([
  'docx-pdf', 'txt-pdf', 'md-pdf', 'image-pdf',
  'png-jpg', 'jpg-png', 'webp-png',
  'mp3-wav', 'wav-mp3', 'm4a-mp3', 'ogg-mp3', 'mp4-mp3'
]);

const STAGE_W = 794;

function outputName(fileName, ext) {
  const base = String(fileName || 'converted').replace(/\.[^.]+$/, '').trim() || 'converted';
  return base + ext;
}

function getJsPDF() {
  const lib = window.jspdf;
  if (!lib || !lib.jsPDF) throw new Error('The PDF generator did not load. Refresh the page and try again.');
  return lib;
}

/* ─────────────────────────── Images ─────────────────────────── */

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, release: () => URL.revokeObjectURL(url) });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('That image could not be decoded by your browser.'));
    };
    img.src = url;
  });
}

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Your browser could not encode that image.'));
    }, type, quality);
  });
}

async function convertImage(tool, file, onProgress) {
  const { img, release } = await loadImage(file);
  try {
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    if (!w || !h) throw new Error('That image has no pixels to convert.');
    onProgress?.(0.35);

    if (tool.id === 'image-pdf') {
      const { jsPDF } = getJsPDF();
      const landscape = w > h * 1.15;
      const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: landscape ? 'landscape' : 'portrait' });
      const pw = doc.internal.pageSize.getWidth();
      const ph = doc.internal.pageSize.getHeight();
      const margin = 24;
      const scale = Math.min((pw - margin * 2) / w, (ph - margin * 2) / h);
      const dw = w * scale;
      const dh = h * scale;
      const cap = Math.min(1, 2600 / Math.max(w, h));
      const cw = Math.max(1, Math.round(w * cap));
      const ch = Math.max(1, Math.round(h * cap));
      const canvas = makeCanvas(cw, ch);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, cw, ch);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, cw, ch);
      doc.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', (pw - dw) / 2, (ph - dh) / 2, dw, dh);
      onProgress?.(0.9);
      return { blob: doc.output('blob'), name: outputName(file.name, '.pdf') };
    }

    const jpeg = tool.id === 'png-jpg';
    const cap = Math.min(1, 8000 / Math.max(w, h));
    const canvas = makeCanvas(w * cap, h * cap);
    const ctx = canvas.getContext('2d');
    if (jpeg) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    onProgress?.(0.75);
    const blob = await canvasToBlob(canvas, jpeg ? 'image/jpeg' : 'image/png', jpeg ? 0.92 : undefined);
    return { blob, name: outputName(file.name, tool.outExt) };
  } finally {
    release();
  }
}

/* ─────────────────────────── Audio ─────────────────────────── */

async function decodeAudio(arrayBuffer) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) throw new Error('This browser has no Web Audio support.');
  const ctx = new Ctx();
  try {
    return await ctx.decodeAudioData(arrayBuffer.slice(0));
  } catch {
    throw new Error('Your browser could not decode that audio file. Try the local engine for exotic codecs.');
  } finally {
    try { await ctx.close(); } catch { /* ignore */ }
  }
}

function encodeWav(audio) {
  const channels = Math.min(2, audio.numberOfChannels || 1);
  const frames = audio.length;
  const rate = audio.sampleRate;
  const blockAlign = channels * 2;
  const dataSize = frames * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i += 1) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const data = [];
  for (let c = 0; c < channels; c += 1) data.push(audio.getChannelData(c));
  let offset = 44;
  for (let i = 0; i < frames; i += 1) {
    for (let c = 0; c < channels; c += 1) {
      let s = data[c][i];
      s = Math.max(-1, Math.min(1, s));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

async function encodeMp3(audio, onProgress) {
  const lame = window.lamejs;
  if (!lame || !lame.Mp3Encoder) throw new Error('The MP3 encoder did not load. Refresh the page and try again.');
  const channels = Math.min(2, audio.numberOfChannels || 1);
  const encoder = new lame.Mp3Encoder(channels, audio.sampleRate, 128);
  const left = audio.getChannelData(0);
  const right = channels > 1 ? audio.getChannelData(1) : left;
  const frames = audio.length;
  const chunk = 1152;
  const parts = [];
  const l16 = new Int16Array(chunk);
  const r16 = channels > 1 ? new Int16Array(chunk) : null;
  const fill = (src, from, count, out) => {
    for (let i = 0; i < count; i += 1) {
      let s = src[from + i];
      s = Math.max(-1, Math.min(1, s));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
  };
  let lastYield = 0;
  for (let i = 0; i < frames; i += chunk) {
    const n = Math.min(chunk, frames - i);
    const l = l16.subarray(0, n);
    fill(left, i, n, l);
    let out;
    if (r16) {
      const r = r16.subarray(0, n);
      fill(right, i, n, r);
      out = encoder.encodeBuffer(l, r);
    } else {
      out = encoder.encodeBuffer(l);
    }
    if (out.length > 0) parts.push(new Uint8Array(out));
    if (i - lastYield > chunk * 600) {
      lastYield = i;
      onProgress?.(0.5 + 0.45 * (i / frames));
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }
  const tail = encoder.flush();
  if (tail.length > 0) parts.push(new Uint8Array(tail));
  return new Blob(parts, { type: 'audio/mpeg' });
}

async function convertAudio(tool, file, onProgress) {
  onProgress?.(0.1);
  const buffer = await file.arrayBuffer();
  const audio = await decodeAudio(buffer);
  if (!audio.length) throw new Error('That audio file is empty.');
  onProgress?.(0.45);
  if (tool.id === 'mp3-wav') {
    onProgress?.(0.85);
    return { blob: encodeWav(audio), name: outputName(file.name, '.wav') };
  }
  const blob = await encodeMp3(audio, onProgress);
  if (!blob.size) throw new Error('The MP3 encoder produced an empty file.');
  return { blob, name: outputName(file.name, '.mp3') };
}

/* ─────────────────────────── Documents ─────────────────────────── */

function escapeHtml(text) {
  return String(text ?? '').replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));
}

function sanitizeHtml(html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  tpl.content.querySelectorAll('script,style,iframe,object,embed,link,meta,form,base').forEach((node) => node.remove());
  tpl.content.querySelectorAll('*').forEach((el) => {
    [...el.attributes].forEach((attr) => {
      const name = attr.name.toLowerCase();
      const value = String(attr.value || '').trim().toLowerCase();
      if (name.startsWith('on')) el.removeAttribute(attr.name);
      else if ((name === 'href' || name === 'src' || name === 'xlink:href')
        && /^(javascript|vbscript|data:text\/html)/i.test(value)) {
        el.removeAttribute(attr.name);
      }
    });
  });
  return tpl.innerHTML;
}

async function htmlToPdfBlob(innerHtml, mode, onProgress) {
  const { jsPDF } = getJsPDF();
  const h2c = window.html2canvas;
  if (typeof h2c !== 'function') throw new Error('The PDF renderer did not load. Refresh the page and try again.');

  const stage = document.createElement('div');
  stage.className = `chq-print-stage mode-${mode}`;
  stage.innerHTML = innerHtml;
  document.body.appendChild(stage);
  try {
    try { await document.fonts.ready; } catch { /* ignore */ }
    await Promise.all([...stage.querySelectorAll('img')].map((img) => (
      img.complete ? Promise.resolve() : new Promise((resolve) => { img.onload = img.onerror = resolve; })
    )));
    onProgress?.(0.25);

    const scale = 1.8;
    const canvas = await h2c(stage, {
      scale,
      backgroundColor: '#ffffff',
      logging: false,
      useCORS: true,
      windowWidth: 1000,
      scrollX: 0,
      scrollY: 0
    });
    onProgress?.(0.72);

    const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'portrait' });
    const pw = doc.internal.pageSize.getWidth();
    const ph = doc.internal.pageSize.getHeight();
    const pageHeight = Math.max(1, Math.round(STAGE_W * (ph / pw) * scale));
    const pages = Math.max(1, Math.ceil(canvas.height / pageHeight));

    for (let p = 0; p < pages; p += 1) {
      if (p > 0) doc.addPage();
      const slice = document.createElement('canvas');
      slice.width = canvas.width;
      slice.height = pageHeight;
      const ctx = slice.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, slice.width, slice.height);
      const sy = p * pageHeight;
      const sh = Math.max(0, Math.min(canvas.height - sy, pageHeight));
      if (sh > 0) ctx.drawImage(canvas, 0, sy, canvas.width, sh, 0, 0, canvas.width, sh);
      doc.addImage(slice.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, pw, ph);
    }
    onProgress?.(0.96);
    return doc.output('blob');
  } finally {
    stage.remove();
  }
}

async function convertDocxToPdf(file, onProgress) {
  const mammoth = window.mammoth;
  if (!mammoth || typeof mammoth.convertToHtml !== 'function') {
    throw new Error('The Word document reader did not load. Refresh the page and try again.');
  }
  const arrayBuffer = await file.arrayBuffer();
  let result;
  try {
    result = await mammoth.convertToHtml({ arrayBuffer });
  } catch {
    throw new Error('That .docx could not be read. Is it a valid Word document?');
  }
  const html = sanitizeHtml(result && result.value ? result.value : '');
  if (!html.trim()) throw new Error('That Word document is empty.');
  onProgress?.(0.15);
  return { blob: await htmlToPdfBlob(html, 'docx', onProgress), name: outputName(file.name, '.pdf') };
}

async function convertMarkdownToPdf(file, onProgress) {
  const text = await file.text();
  if (!text.trim()) throw new Error('That Markdown file is empty.');
  let html;
  try {
    html = sanitizeHtml(marked.parse(text));
  } catch {
    throw new Error('That Markdown file could not be parsed.');
  }
  onProgress?.(0.15);
  return { blob: await htmlToPdfBlob(html, 'md', onProgress), name: outputName(file.name, '.pdf') };
}

async function convertTextToPdf(file, onProgress) {
  const text = await file.text();
  if (!text.trim()) throw new Error('That text file is empty.');
  const html = `<pre class="doc-pre">${escapeHtml(text)}</pre>`;
  onProgress?.(0.15);
  return { blob: await htmlToPdfBlob(html, 'txt', onProgress), name: outputName(file.name, '.pdf') };
}

/* ─────────────────────────── Entry point ─────────────────────────── */

async function convert(tool, file, options, onProgress) {
  if (!SUPPORTED.has(tool.id)) throw new Error('This tool needs the local Convert HQ engine.');
  if (!file) throw new Error('Choose a file first.');
  onProgress?.(0.05);
  if (tool.id === 'docx-pdf') return convertDocxToPdf(file, onProgress);
  if (tool.id === 'md-pdf') return convertMarkdownToPdf(file, onProgress);
  if (tool.id === 'txt-pdf') return convertTextToPdf(file, onProgress);
  if (tool.id === 'mp3-wav' || tool.id === 'wav-mp3' || tool.id === 'm4a-mp3' || tool.id === 'ogg-mp3' || tool.id === 'mp4-mp3') {
    return convertAudio(tool, file, onProgress);
  }
  return convertImage(tool, file, onProgress);
}

window.ConvertHQDemo = {
  supported: [...SUPPORTED],
  canConvert: (id) => SUPPORTED.has(id),
  convert
};
