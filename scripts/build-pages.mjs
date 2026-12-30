// Builds the static GitHub Pages demo into docs/.
// The live app (npm start) stays untouched; docs/ is the same UI with a
// browser-side engine for docs, images and audio plus a friendly note for
// video / downloads, which need the real Node + ffmpeg + yt-dlp backend.

import { cp, mkdir, readFile, writeFile, copyFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = path.join(root, 'public');
const docs = path.join(root, 'docs');
const modules = path.join(root, 'node_modules');

const VENDOR = [
  ['mammoth/mammoth.browser.min.js', 'mammoth.browser.min.js'],
  ['marked/lib/marked.esm.js', 'marked.esm.js'],
  ['jspdf/dist/jspdf.umd.min.js', 'jspdf.umd.min.js'],
  ['html2canvas/dist/html2canvas.min.js', 'html2canvas.min.js'],
  ['@breezystack/lamejs/dist/lamejs.iife.js', 'lamejs.iife.js']
];

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "font-src 'self'",
  "connect-src 'self' blob: data: https://igzzstngfdfxxyqfomgz.supabase.co wss://igzzstngfdfxxyqfomgz.supabase.co",
  "frame-src 'self' blob: data:",
  "object-src 'none'",
  "base-uri 'self'"
].join('; ');

for (const sub of ['js', 'css', 'fonts', 'shared']) {
  await rm(path.join(docs, sub), { recursive: true, force: true });
}
await mkdir(path.join(docs, 'js', 'vendor'), { recursive: true });
await mkdir(path.join(docs, 'shared'), { recursive: true });

await cp(path.join(pub, 'css'), path.join(docs, 'css'), { recursive: true });
await cp(path.join(pub, 'fonts'), path.join(docs, 'fonts'), { recursive: true });
await cp(path.join(pub, 'js'), path.join(docs, 'js'), { recursive: true });
await cp(path.join(root, 'shared', 'catalog.js'), path.join(docs, 'shared', 'catalog.js'));
await writeFile(path.join(docs, '.nojekyll'), '');

for (const [from, to] of VENDOR) {
  await copyFile(path.join(modules, from), path.join(docs, 'js', 'vendor', to));
}

let html = await readFile(path.join(pub, 'index.html'), 'utf8');
html = html.replace('<html lang="en">', '<html lang="en" data-mode="demo">');
html = html.replace(
  '  <meta name="theme-color" content="#f4ecdc">',
  `  <meta name="theme-color" content="#f4ecdc">\n  <meta http-equiv="Content-Security-Policy" content="${CSP}">`
);
const scripts = [
  '  <script src="./js/vendor/mammoth.browser.min.js"></script>',
  '  <script src="./js/vendor/jspdf.umd.min.js"></script>',
  '  <script src="./js/vendor/html2canvas.min.js"></script>',
  '  <script src="./js/vendor/lamejs.iife.js"></script>',
  '  <script type="module" src="./js/demo-engine.js"></script>',
  '  <script type="module" src="./js/app.js"></script>'
].join('\n');
const marker = '  <script type="module" src="./js/app.js"></script>';
if (!html.includes(marker)) throw new Error('Could not find the app script tag in public/index.html');
html = html.replace(marker, scripts);
await writeFile(path.join(docs, 'index.html'), html);

console.log('Built static GitHub Pages site into docs/');
