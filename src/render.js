import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import mammoth from 'mammoth';
import { Marked, Renderer } from 'marked';
import { runProcess, lastLines, friendlySpawnError } from './proc.js';

const BASE_PRINT_CSS = `
  @page { size: A4 PORTRAIT; margin: 18mm 16mm 18mm 16mm; }
  * { box-sizing: border-box; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body {
    margin: 0;
    color: #1f2430;
    font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif;
    font-size: 11pt;
    line-height: 1.56;
    overflow-wrap: anywhere;
  }
  article > :first-child { margin-top: 0; }
  h1, h2, h3, h4, h5, h6 {
    font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif;
    color: #182033;
    line-height: 1.25;
    margin: 1.15em 0 0.45em;
    page-break-after: avoid;
  }
  h1 { font-size: 22pt; letter-spacing: -0.02em; padding-bottom: 6pt; border-bottom: 2.5px solid #e4572e; }
  h2 { font-size: 16pt; letter-spacing: -0.01em; }
  h3 { font-size: 13pt; }
  h4 { font-size: 11.5pt; }
  p { margin: 0 0 9pt; }
  ul, ol { margin: 0 0 10pt; padding-left: 22pt; }
  li { margin: 0 0 4pt; }
  li > p { margin-bottom: 4pt; }
  a { color: #1d4ed8; text-decoration: underline; }
  strong { color: #111827; }
  blockquote {
    margin: 10pt 0;
    padding: 7pt 12pt;
    border-left: 4px solid #94a3b8;
    background: #f6f8fb;
    color: #334155;
  }
  blockquote > :last-child { margin-bottom: 0; }
  code {
    font-family: Consolas, "Cascadia Mono", "Courier New", monospace;
    font-size: 9.5pt;
    background: #f1f4f8;
    border-radius: 3px;
    padding: 1.5pt 4pt;
  }
  pre {
    background: #111827;
    color: #f8fafc;
    border-radius: 6px;
    padding: 10pt 12pt;
    font-size: 9pt;
    line-height: 1.45;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    margin: 10pt 0;
    page-break-inside: avoid;
  }
  pre code { background: transparent; color: inherit; padding: 0; font-size: inherit; }
  table { width: 100%; border-collapse: collapse; margin: 10pt 0; font-size: 9.8pt; page-break-inside: auto; }
  tr { page-break-inside: avoid; }
  th, td { border: 1px solid #cbd5e1; padding: 6pt 8pt; text-align: left; vertical-align: top; }
  th { background: #eef2f7; font-weight: 700; color: #182033; }
  img { max-width: 100%; height: auto; border-radius: 3px; }
  hr { border: 0; border-top: 1px solid #cbd5e1; margin: 16pt 0; }
  .plain-text {
    margin: 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif;
    font-size: 11pt;
    line-height: 1.56;
  }
  .markdown table { font-size: 9.5pt; }
`;

const CSP =
  "default-src 'none'; img-src data: https: http:; style-src 'unsafe-inline'; font-src data:";

export function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function wrapPrintHtml(body, { landscape = false, extraCss = '' } = {}) {
  const css = BASE_PRINT_CSS.replace('PORTRAIT', landscape ? 'landscape' : 'portrait') + extraCss;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<title>Convert HQ export</title>
<style>${css}</style>
</head>
<body>${body}</body>
</html>`;
}

export function readTextFileSmart(filePath) {
  const buffer = fs.readFileSync(filePath);
  if (buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xfe) {
    return buffer.subarray(2).toString('utf16le');
  }
  if (buffer.length >= 2 && buffer[0] === 0xfe && buffer[1] === 0xff) {
    const swapped = Buffer.from(buffer.subarray(2));
    for (let i = 0; i + 1 < swapped.length; i += 2) {
      const tmp = swapped[i];
      swapped[i] = swapped[i + 1];
      swapped[i + 1] = tmp;
    }
    return swapped.toString('utf16le');
  }
  const text = buffer.toString('utf8');
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

export async function docxToPrintHtml(inputPath) {
  const result = await mammoth.convertToHtml(
    { path: inputPath },
    {
      styleMap: [
        "p[style-name='Title'] => h1.doc-title:fresh",
        "p[style-name='Subtitle'] => p.doc-subtitle:fresh"
      ],
      includeEmbeddedStyleMap: false,
      ignoreEmptyParagraphs: false
    }
  );
  const extraCss = `
    .doc-title { font-size: 25pt; }
    .doc-subtitle { font-size: 13pt; color: #64748b; margin-top: -4pt; margin-bottom: 16pt; }
  `;
  return wrapPrintHtml(`<article class="doc">${result.value}</article>`, { extraCss });
}

export function textToPrintHtml(text) {
  return wrapPrintHtml(`<pre class="plain-text">${escapeHtml(text)}</pre>`);
}

export function markdownToPrintHtml(markdown) {
  // Raw HTML in Markdown is escaped instead of passed through; the CSP above
  // is a second layer that blocks any script execution in the renderer.
  const renderer = new Renderer();
  renderer.html = ({ text }) => escapeHtml(text);
  const parser = new Marked({ gfm: true, breaks: false, renderer });
  const html = parser.parse(markdown);
  return wrapPrintHtml(`<article class="markdown">${html}</article>`);
}

export function imageToPrintHtml(dataUrl, width, height) {
  const ratio = width && height ? width / height : 1;
  const landscape = ratio > 1.08;
  const css = `
    @page { size: A4 ${landscape ? 'landscape' : 'portrait'}; margin: 10mm; }
    html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: #ffffff; }
    .page {
      width: 100%;
      height: calc(100vh - 1px);
      display: flex;
      align-items: center;
      justify-content: center;
      page-break-inside: avoid;
      page-break-after: avoid;
    }
    img { display: block; max-width: 100%; max-height: 100%; width: auto; height: auto; object-fit: contain; }
  `;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
<style>${css}</style></head>
<body><div class="page"><img src="${dataUrl}" alt="Converted image"></div></body></html>`;
}

function chromeCandidates() {
  const candidates = [];
  if (process.env.CHROME_PATH) candidates.push(process.env.CHROME_PATH);

  if (process.platform === 'win32') {
    const roots = [
      process.env.PROGRAMFILES,
      process.env['PROGRAMFILES(X86)'],
      process.env.LOCALAPPDATA
    ].filter(Boolean);
    for (const root of roots) {
      candidates.push(path.join(root, 'Google', 'Chrome', 'Application', 'chrome.exe'));
      candidates.push(path.join(root, 'Microsoft', 'Edge', 'Application', 'msedge.exe'));
    }
    candidates.push('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe');
    candidates.push('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe');
  } else if (process.platform === 'darwin') {
    candidates.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
    candidates.push('/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge');
    candidates.push('/Applications/Chromium.app/Contents/MacOS/Chromium');
  } else {
    candidates.push(
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/snap/bin/chromium',
      '/usr/bin/microsoft-edge'
    );
  }

  const existing = candidates.filter((candidate) => candidate && fs.existsSync(candidate));
  const commands = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'msedge'];
  return [...new Set([...existing, ...commands])];
}

/**
 * Print a self-contained HTML file to PDF with headless Chrome / Edge / Chromium.
 */
export async function printHtmlToPdf(html, pdfPath, workDir) {
  const htmlPath = path.join(workDir, 'render.html');
  fs.writeFileSync(htmlPath, html, 'utf8');
  const profileDir = path.join(workDir, 'chrome-profile');
  fs.mkdirSync(profileDir, { recursive: true });

  const fileUrl = pathToFileURL(htmlPath).href;
  const candidates = chromeCandidates();
  let lastError = null;

  for (const chrome of candidates) {
    const args = [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--disable-extensions',
      '--disable-background-networking',
      '--disable-sync',
      '--no-first-run',
      '--no-default-browser-check',
      '--mute-audio',
      '--hide-scrollbars',
      '--no-pdf-header-footer',
      '--run-all-compositor-stages-before-draw',
      '--virtual-time-budget=1500',
      `--user-data-dir=${profileDir}`,
      `--print-to-pdf=${pdfPath}`,
      fileUrl
    ];

    let result;
    try {
      result = await runProcess(chrome, args, { timeoutMs: 60_000 });
    } catch (error) {
      if (error.code === 'ENOENT') {
        lastError = error;
        continue;
      }
      throw friendlySpawnError(error);
    }

    if (result.timedOut) {
      throw new Error('The PDF renderer took too long and was stopped. Try a smaller document.');
    }
    if (result.code !== 0 || !fs.existsSync(pdfPath) || fs.statSync(pdfPath).size < 500) {
      lastError = new Error(
        `The PDF renderer failed${result.stderr ? `: ${lastLines(result.stderr, 2)}` : '.'}`
      );
      continue;
    }

    const head = Buffer.alloc(5);
    const fd = fs.openSync(pdfPath, 'r');
    try {
      fs.readSync(fd, head, 0, 5, 0);
    } finally {
      fs.closeSync(fd);
    }
    if (head.toString('ascii') !== '%PDF-') {
      lastError = new Error('The PDF renderer produced an invalid file.');
      continue;
    }

    fs.rmSync(profileDir, { recursive: true, force: true });
    fs.rmSync(htmlPath, { force: true });
    return;
  }

  throw new Error(
    'Could not find Chrome, Edge, or Chromium to render PDFs. Install one or set CHROME_PATH to its executable.'
  );
}
