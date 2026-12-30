import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import multer from 'multer';
import { TOOLS, DEPARTMENTS, getTool } from './shared/catalog.js';
import {
  convertLocalFile,
  mimeForExt,
  outputNameFor
} from './src/converters.js';
import { validateSocialUrl, downloadSocialVideo } from './src/social.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const SHARED_DIR = path.join(__dirname, 'shared');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';
const MAX_UPLOAD_BYTES = 500 * 1024 * 1024;
const MAX_ACTIVE_JOBS = Math.max(1, Number(process.env.CONVERT_HQ_CONCURRENCY) || 2);
const JOB_TTL_MS = Math.max(60_000, Number(process.env.CONVERT_HQ_TTL_MS) || 60 * 60 * 1000);

const STORAGE_ROOT = path.resolve(process.env.CONVERT_HQ_STORAGE || path.join(__dirname, 'storage'));
const UPLOAD_DIR = path.join(STORAGE_ROOT, 'uploads');
const WORK_ROOT = path.join(STORAGE_ROOT, 'work');
const OUTPUT_DIR = path.join(STORAGE_ROOT, 'outputs');

for (const dir of [UPLOAD_DIR, WORK_ROOT, OUTPUT_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

/** Completed files from another server run are useless — purge stale ones. */
function cleanStaleStorageOnBoot() {
  try {
    for (const entry of fs.readdirSync(UPLOAD_DIR)) {
      fs.rmSync(path.join(UPLOAD_DIR, entry), { recursive: true, force: true });
    }
    for (const entry of fs.readdirSync(WORK_ROOT)) {
      fs.rmSync(path.join(WORK_ROOT, entry), { recursive: true, force: true });
    }
    const now = Date.now();
    for (const entry of fs.readdirSync(OUTPUT_DIR)) {
      const filePath = path.join(OUTPUT_DIR, entry);
      try {
        if (now - fs.statSync(filePath).mtimeMs > JOB_TTL_MS) fs.rmSync(filePath, { force: true });
      } catch {
        // ignore races
      }
    }
  } catch (error) {
    console.warn('[storage] startup cleanup skipped:', error.message);
  }
}
cleanStaleStorageOnBoot();

const jobs = new Map();
const queue = [];
let activeJobs = 0;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function publicJob(job) {
  return {
    id: job.id,
    tool: job.toolId,
    dept: job.dept,
    kind: job.kind,
    status: job.status,
    progress: Math.round(clamp(job.progress || 0, 0, 100)),
    stage: job.stage || '',
    error: job.error || null,
    inputName: job.originalName || null,
    outputName: job.outputName || null,
    outputExt: job.outputExt || null,
    outputSize: job.outputSize || 0,
    mime: job.mime || null,
    createdAt: job.createdAt
  };
}

function setProgress(job, value, stage) {
  if (job.status !== 'running') return;
  const next = clamp(value, 0, 99);
  if (Number.isFinite(next)) job.progress = Math.max(job.progress || 0, next);
  if (stage) job.stage = stage;
}

function removeJobOutputs(jobId) {
  try {
    for (const entry of fs.readdirSync(OUTPUT_DIR)) {
      if (entry.startsWith(`${jobId}.`)) {
        fs.rmSync(path.join(OUTPUT_DIR, entry), { force: true });
      }
    }
  } catch {
    // best effort
  }
}

function createJob(fields) {
  const id = fields.id || crypto.randomUUID();
  const job = {
    id,
    toolId: fields.tool.id,
    toolDef: fields.tool,
    dept: fields.tool.dept,
    kind: fields.tool.kind,
    originalName: fields.originalName || null,
    inputPath: fields.inputPath || null,
    url: fields.url || null,
    options: fields.options || {},
    status: 'queued',
    progress: 0,
    stage: 'Waiting for a free desk…',
    error: null,
    outputPath: null,
    outputName: null,
    outputExt: fields.tool.outExt || null,
    outputSize: 0,
    mime: null,
    createdAt: Date.now(),
    startedAt: null,
    finishedAt: null
  };
  jobs.set(id, job);
  queue.push(job);
  setImmediate(pumpQueue);
  return job;
}

function pumpQueue() {
  while (activeJobs < MAX_ACTIVE_JOBS && queue.length > 0) {
    const job = queue.shift();
    activeJobs += 1;
    runJob(job)
      .catch((error) => console.error(`[job ${job.id}] unexpected failure:`, error))
      .finally(() => {
        activeJobs -= 1;
        pumpQueue();
      });
  }
}

function cleanErrorMessage(error) {
  let message = String(error?.message || '').replaceAll(STORAGE_ROOT, '[storage]').trim();
  if (!message || /^(ENOENT|EACCES|EPERM|EISDIR|ENOSPC|TypeError|ReferenceError|SyntaxError)/.test(message)) {
    return 'The office hit an unexpected snag. Please try again.';
  }
  return message.slice(0, 400);
}

async function runJob(job) {
  job.status = 'running';
  job.startedAt = Date.now();
  job.stage = 'Clocking in…';
  job.progress = 2;

  const workDir = path.join(WORK_ROOT, job.id);

  try {
    fs.mkdirSync(workDir, { recursive: true });

    if (job.kind === 'local') {
      const ext = job.toolDef.outExt;
      const outputPath = path.join(OUTPUT_DIR, `${job.id}${ext}`);

      await convertLocalFile({
        tool: job.toolDef,
        inputPath: job.inputPath,
        outputPath,
        workDir,
        originalName: job.originalName,
        onProgress: (pct) => setProgress(job, pct),
        onStage: (stage) => setProgress(job, job.progress, stage)
      });

      if (!fs.existsSync(outputPath)) {
        throw new Error('The conversion finished without producing a file.');
      }
      const stat = fs.statSync(outputPath);
      if (!stat.isFile() || stat.size === 0) {
        throw new Error('The conversion produced an empty file. The input may be corrupted.');
      }

      job.outputPath = outputPath;
      job.outputSize = stat.size;
      job.outputExt = ext;
      job.mime = mimeForExt(ext);
      job.outputName = outputNameFor(job.toolDef, job.originalName);
    } else {
      const result = await downloadSocialVideo({
        service: job.toolDef.service,
        url: job.url,
        quality: job.options.quality,
        jobId: job.id,
        outputDir: OUTPUT_DIR,
        onProgress: (pct) => setProgress(job, pct),
        onStage: (stage) => setProgress(job, job.progress, stage)
      });

      const stat = fs.existsSync(result.outputPath) ? fs.statSync(result.outputPath) : null;
      if (!stat || !stat.isFile() || stat.size === 0) {
        throw new Error('The download finished without producing a usable file.');
      }

      job.outputPath = result.outputPath;
      job.outputSize = stat.size;
      job.outputExt = result.outputExt || '.mp4';
      job.mime = result.mime || 'video/mp4';
      job.outputName = result.outputName || `${result.meta?.title || job.toolDef.service}.mp4`;
    }

    job.progress = 100;
    job.stage = 'Done!';
    job.status = 'done';
    job.finishedAt = Date.now();
  } catch (error) {
    console.error(`[job ${job.id}] (${job.toolId}) failed: ${error?.message || error}`);
    job.status = 'error';
    job.error = cleanErrorMessage(error);
    job.stage = 'Oops!';
    job.finishedAt = Date.now();
    removeJobOutputs(job.id);
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
    job.inputPath = null;
  }
}

function cleanupExpired() {
  const now = Date.now();
  for (const [id, job] of jobs) {
    if (job.finishedAt && now - job.finishedAt > JOB_TTL_MS) {
      removeJobOutputs(id);
      jobs.delete(id);
    }
  }
  // Also sweep orphaned outputs from older runs.
  try {
    for (const entry of fs.readdirSync(OUTPUT_DIR)) {
      const filePath = path.join(OUTPUT_DIR, entry);
      try {
        if (now - fs.statSync(filePath).mtimeMs > JOB_TTL_MS) fs.rmSync(filePath, { force: true });
      } catch {
        // ignore races
      }
    }
  } catch {
    // ignore
  }
}

setInterval(cleanupExpired, Math.min(5 * 60 * 1000, Math.max(1000, Math.floor(JOB_TTL_MS / 2)))).unref();

// ── HTTP server ─────────────────────────────────────────────────────────────

const app = express();
app.disable('x-powered-by');

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (!req.path.startsWith('/api/') || req.path === '/api/health') {
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self'; connect-src 'self' https://igzzstngfdfxxyqfomgz.supabase.co wss://igzzstngfdfxxyqfomgz.supabase.co; frame-src 'self' blob: data:; object-src 'none'; base-uri 'self'; frame-ancestors 'self'"
    );
  }
  next();
});

app.use(express.json({ limit: '32kb' }));

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => cb(null, `${crypto.randomUUID()}.upload`)
  }),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
    fields: 12,
    fieldSize: 64 * 1024
  }
});

/** Browsers send UTF-8 filenames; busboy may hand them to us as latin1. */
function decodeUploadName(name) {
  let value = String(name || '');
  if (/[\u0080-\u00ff]/.test(value)) {
    const decoded = Buffer.from(value, 'latin1').toString('utf8');
    if (!decoded.includes('\uFFFD')) value = decoded;
  }
  return value.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 220);
}

function safeUnlink(filePath) {
  if (!filePath) return;
  try {
    fs.rmSync(filePath, { force: true });
  } catch {
    // ignore
  }
}

app.get('/api/health', (req, res) => {
  res.json({ ok: true, name: "Xavon's Open Town", lead: 'Xavon-art', activeJobs });
});

app.get('/api/catalog', (req, res) => {
  res.json({ departments: DEPARTMENTS, tools: TOOLS });
});

app.post('/api/jobs', upload.single('file'), async (req, res, next) => {
  const uploadedPath = req.file?.path || null;
  const isMultipart = Boolean(req.is('multipart/form-data'));
  const fail = (status, message) => {
    safeUnlink(uploadedPath);
    return res.status(status).json({ error: message });
  };

  try {
    const tool = getTool(req.body?.tool);
    if (!tool) return fail(400, 'Pick a valid conversion job first.');
    if (!tool.accept && tool.kind !== 'remote') return fail(400, 'That conversion tool is not available.');

    if (isMultipart) {
      if (tool.kind !== 'local') {
        return fail(400, `${tool.name} needs a link, not a file upload.`);
      }
      if (!req.file) return fail(400, 'Choose a file to convert first.');

      const originalName = decodeUploadName(req.file.originalname);
      const ext = path.extname(originalName).toLowerCase();
      if (!tool.accept.includes(ext)) {
        return fail(400, `That file type isn't supported for ${tool.name}. Expected: ${tool.accept.join(', ')}.`);
      }
      if (req.file.size === 0) return fail(400, 'That file is empty. Pick a file with something in it.');
      if (req.file.size > tool.maxMB * 1024 * 1024) {
        return fail(413, `That file is over the ${tool.maxMB} MB limit for ${tool.name}.`);
      }

      const jobId = crypto.randomUUID();
      const workDir = path.join(WORK_ROOT, jobId);
      fs.mkdirSync(workDir, { recursive: true });
      const inputPath = path.join(workDir, `input${ext}`);
      try {
        fs.renameSync(uploadedPath, inputPath);
      } catch {
        // Cross-device fallback (e.g. storage on another drive)
        fs.copyFileSync(uploadedPath, inputPath);
        fs.rmSync(uploadedPath, { force: true });
      }

      const job = createJob({
        id: jobId,
        tool,
        originalName,
        inputPath
      });
      return res.status(202).json({ job: publicJob(job) });
    }

    // JSON body → remote download tools
    if (tool.kind !== 'remote') {
      return fail(400, `${tool.name} needs a file upload.`);
    }

    let url;
    try {
      url = validateSocialUrl(tool.service, req.body?.url);
    } catch (error) {
      return fail(400, error.message);
    }

    const options = {};
    for (const option of tool.options || []) {
      if (option.type === 'segmented') {
        const allowed = option.choices.map((choice) => choice.value);
        const incoming = req.body?.options?.[option.id];
        options[option.id] = allowed.includes(String(incoming)) ? String(incoming) : option.default;
      }
    }

    const job = createJob({ tool, url, options });
    return res.status(202).json({ job: publicJob(job) });
  } catch (error) {
    safeUnlink(uploadedPath);
    return next(error);
  }
});

app.get('/api/jobs/:id', (req, res) => {
  const job = jobs.get(req.params.id);
  if (!job) return res.status(404).json({ error: 'That job does not exist or has expired.' });
  return res.json({ job: publicJob(job) });
});

app.get('/api/jobs/:id/download', (req, res, next) => {
  const job = jobs.get(req.params.id);
  if (!job) return res.status(404).json({ error: 'That job does not exist or has expired.' });
  if (job.status !== 'done' || !job.outputPath) {
    return res.status(409).json({ error: 'This file is not ready yet.' });
  }
  if (!fs.existsSync(job.outputPath)) {
    return res.status(410).json({ error: 'That converted file has expired. Please convert it again.' });
  }

  const inline = req.query.inline === '1' || req.query.inline === 'true';
  if (inline) {
    const asciiName = String(job.outputName)
      .replace(/[^\x20-\x7e]/g, '_')
      .replace(/["\\]/g, '_');
    res.setHeader('Content-Type', job.mime || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(job.outputName)}`
    );
    return res.sendFile(job.outputPath, (error) => {
      if (error && !res.headersSent) next(error);
    });
  }

  return res.download(job.outputPath, job.outputName, (error) => {
    if (error && !res.headersSent) next(error);
  });
});

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

app.use('/shared', express.static(SHARED_DIR, { maxAge: 0 }));
app.use(express.static(PUBLIC_DIR, { maxAge: 0 }));

// Multer / body-parser / unexpected errors
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'That file is over the 500 MB upload limit.' });
    }
    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({ error: 'Only one file can be uploaded at a time.' });
    }
    return res.status(400).json({ error: error.message });
  }
  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'That request body is not valid JSON.' });
  }
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'That request is too large.' });
  }

  console.error('[server] unhandled error:', error);
  return res.status(500).json({ error: 'The office hit an unexpected snag. Please try again.' });
});

app.listen(PORT, HOST, () => {
  console.log(`Xavon's Open Town is open at http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
});
