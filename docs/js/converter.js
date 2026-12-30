// Open Town — converter work order panel (lives inside a building interior).
// Handles tool picking, upload/link input, job polling or browser-side demo engine.

import { TOOLS, getTool, getDept, toolsForDept } from '../shared/catalog.js';

const ICONS = {
  files: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  video: '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="M15 10l6-3v10l-6-3z"/>',
  audio: '<path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4"/>',
  download: '<path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14"/>',
  doc: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
  text: '<path d="M5 6h14M5 10h14M5 14h9M5 18h6"/>',
  markdown: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M6 15V9l3 3 3-3v6M16 9v6m0 0l-2.5-2.5M16 15l2.5-2.5"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M4 18l5-5 4 4 3-3 4 4"/>',
  gif: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M9 12h2v2.5H9a2.5 2.5 0 0 1 0-5h2M14 9.5v5M17 14.5v-5h3"/>',
  music: '<path d="M9 18V6l10-2v11"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="15" r="2.5"/>',
  youtube: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.5l5 2.5-5 2.5z" fill="currentColor" stroke="none"/>',
  tiktok: '<path d="M14 4v10.5a4 4 0 1 1-3-3.87"/><path d="M14 4c.6 2.6 2.3 4.2 5 4.6"/>'
};
const icon = (name, size = 24) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.doc}</svg>`;

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const pick = (list) => list[Math.floor(Math.random() * list.length)];

function formatSize(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}

const QUOTES = {
  files: ["Clerk: 'If the PDF is late, it's the printer's fault.'", "Mayor Xavon: 'Paperwork builds character!'", "'Who put a cat on the scanner again?'"],
  video: ["Nico: 'Rendering is 90% waiting, 10% panic.'", "Bea: 'Can we add more lens flare?'", "Cleo: 'The timeline is held together by hope.'"],
  audio: ["Kai: 'The town cat says the mix needs more bass.'", "Sofi: 'I only closed my eyes for the waveform.'", "Milo: 'Who unplugged the speakers again?'"],
  download: ["Riku: 'It's buffering. That's a technical term.'", "Tala: 'The town wifi runs on snacks.'", "Ace: 'No watermark? No problem.'"]
};
const STAGES = {
  files: [
    [0, 'Feeding pages into the town press…', 'The File Hall clerks are pretending to read the instructions.'],
    [25, 'Stamping, sorting, stapling…', 'Mira woke up. She is not happy about it.'],
    [58, 'Squishing everything into pixels…', 'Tito put his phone down. Progress!'],
    [84, 'Checking every page twice…', 'Jun is stress-eating crackers at the front desk.']
  ],
  video: [
    [0, 'Waking up the render farm…', 'Nico says the timeline is "basically fine".'],
    [22, 'Re-encoding frames at full speed…', 'Cleo is headbanging for morale.'],
    [56, 'Merging video and audio tracks…', 'Ravi is eating chips directly over the keyboard.'],
    [84, 'Polishing the final MP4…', 'Bea is manifesting a fast export.']
  ],
  audio: [
    [0, 'Warming up the speakers…', 'Kai is negotiating with the cat for desk space.'],
    [25, 'Stretching waveforms to the right shape…', 'Sofi woke up for this. Legend.'],
    [58, 'Balancing loudness and vibes…', 'Milo turned it up to eleven.'],
    [84, 'Exporting crisp audio…', 'Nica is translating the static.']
  ],
  download: [
    [0, 'Dialing into the internet…', 'Riku cracked his knuckles dramatically.'],
    [18, 'Fetching the video stream…', 'Tala is bribing the router with snacks.'],
    [52, 'Muxing streams into a clean MP4…', 'Toto set an alarm. He might wake up.'],
    [82, 'Checking the final file…', 'Ace is refreshing the progress bar for luck.']
  ]
};

export function createConverter(root, hooks = {}) {
  const $ = (id) => root.querySelector(`#${id}`);
  const isDemo = () => document.documentElement.dataset.mode === 'demo';

  const el = {
    deptIcon: $('dept-icon'), deptName: $('dept-name'), deptTagline: $('dept-tagline'),
    toolList: $('tool-list'), jobForm: $('job-form'), panelStamp: $('panel-stamp'),
    jobArrow: $('job-arrow'), jobName: $('job-name'), jobDesc: $('job-desc'), jobMeta: $('job-meta'),
    dropzone: $('dropzone'), fileInput: $('file-input'), dropTitle: $('drop-title'), dropHint: $('drop-hint'), dropClear: $('drop-clear'),
    urlBox: $('url-box'), urlLabel: $('url-label'), urlIcon: $('url-icon'), urlInput: $('url-input'),
    optionsEl: $('job-options'), formError: $('form-error'), convertBtn: $('convert-btn'), convertLabel: $('convert-btn-label'), formNote: $('form-note'),
    progressCard: $('progress-card'), progressStage: $('progress-stage'), progressSub: $('progress-sub'),
    progressPct: $('progress-pct'), progressBar: $('progress-bar'), stressLabel: $('stress-label'), stressFill: $('stress-fill'), progressQuote: $('progress-quote'),
    resultCard: $('result-card'), resultKicker: $('result-kicker'), resultName: $('result-name'), resultMeta: $('result-meta'),
    resultPreview: $('result-preview'), resultDownload: $('result-download'), resultAgain: $('result-again'),
    errorCard: $('error-card'), errorText: $('error-text'), errorRetry: $('error-retry')
  };

  const state = {
    dept: 'files', toolId: 'docx-pdf', file: null, url: '', options: {}, busy: false,
    jobId: null, pollTimer: 0, result: null, target: 0, shown: 0, btnLabel: 'Convert it',
    quoteIdx: 0, lastError: null, runId: 0
  };
  let meterRaf = 0;
  let quoteAt = 0;
  let meterLast = 0;
  let demoBlobUrl = null;
  let demoTimer = 0;

  const line = (text) => { if (text) hooks.onLine?.(text); };

  /* ── Rendering ─────────────────────────────────────────────── */

  function initOptions(tool) {
    state.options = {};
    for (const opt of tool.options || []) if (opt.type === 'segmented') state.options[opt.id] = opt.default;
  }

  function resetToolInput() {
    state.file = null;
    if (el.fileInput) el.fileInput.value = '';
  }

  function updateDropzone(tool) {
    const has = Boolean(state.file);
    el.dropzone.classList.toggle('has-file', has);
    el.dropClear.hidden = !has;
    if (has) {
      el.dropTitle.textContent = state.file.name;
      el.dropHint.textContent = `${formatSize(state.file.size)} · click to swap file`;
    } else {
      el.dropTitle.textContent = 'Drop your file here';
      el.dropHint.textContent = `or click to browse · ${tool.accept.join(', ')} · up to ${tool.maxMB} MB`;
    }
  }

  function renderOptions(tool) {
    el.optionsEl.innerHTML = (tool.options || []).map((opt) => {
      if (opt.type !== 'segmented') return '';
      const buttons = opt.choices.map((c) => (
        `<button type="button" role="radio" data-opt="${opt.id}" data-value="${esc(c.value)}" aria-checked="${state.options[opt.id] === c.value}">${esc(c.label)}</button>`
      )).join('');
      return `<div class="option-group" role="radiogroup" aria-label="${esc(opt.label)}"><span class="option-label">${esc(opt.label)}</span><div class="segmented">${buttons}</div></div>`;
    }).join('');
    el.optionsEl.querySelectorAll('button').forEach((b) => { b.disabled = state.busy; });
  }

  function renderTools(dept) {
    const tools = toolsForDept(dept.id);
    el.toolList.innerHTML = tools.map((t) => {
      const on = t.id === state.toolId;
      const badge = t.badge ? `<span class="tool-card-badge" title="${esc(t.badge)}">NO WM</span>` : '';
      return `<button class="tool-card${on ? ' is-active' : ''}" type="button" role="tab" data-tool="${t.id}" aria-selected="${on}" title="${esc(t.name)} — ${esc(t.desc)}">` +
        `<span class="tool-card-ico">${icon(t.icon, 19)}</span>` +
        `<span class="tool-card-text"><span class="tool-card-pair">${esc(t.from)} → ${esc(t.to)}</span><span class="tool-card-name">${esc(t.name)}</span></span>${badge}</button>`;
    }).join('');
    el.toolList.classList.toggle('is-locked', state.busy);
  }

  function renderHeader(dept) {
    root.dataset.dept = dept.id;
    root.style.setProperty('--dept', dept.color);
    root.style.setProperty('--dept-deep', dept.deep);
    root.style.setProperty('--dept-soft', dept.soft);
    if (el.deptIcon) el.deptIcon.innerHTML = icon(dept.icon, 22);
    if (el.deptName) el.deptName.textContent = dept.name;
    if (el.deptTagline) el.deptTagline.textContent = dept.tagline;
  }

  function renderJob(tool) {
    const dept = getDept(tool.dept);
    el.jobArrow.textContent = `${tool.from} → ${tool.to}`;
    el.jobName.textContent = tool.name;
    el.jobDesc.textContent = tool.desc;
    const meta = [
      `${tool.from} → ${tool.to}`,
      `${tool.outExt.replace('.', '').toUpperCase()} file`,
      tool.kind === 'local' ? `up to ${tool.maxMB} MB` : 'from a link',
      tool.est || (tool.kind === 'local' ? '~3 sec' : 'depends on link')
    ];
    el.jobMeta.innerHTML = meta.map((m) => `<span>${esc(m)}</span>`).join('') +
      (tool.badge ? `<span class="job-badge">✓ ${esc(tool.badge)}</span>` : '');

    const local = tool.kind === 'local';
    el.dropzone.hidden = !local;
    el.urlBox.hidden = local;
    if (local) {
      el.fileInput.accept = tool.accept.join(',');
      updateDropzone(tool);
    } else {
      const isYT = tool.service === 'youtube';
      el.urlLabel.textContent = isYT ? 'Paste a YouTube link' : 'Paste a TikTok link';
      el.urlIcon.innerHTML = icon(isYT ? 'youtube' : 'tiktok', 20);
      el.urlInput.placeholder = tool.placeholder || 'https://…';
      el.urlInput.value = state.url;
    }
    renderOptions(tool);
    state.btnLabel = local ? `Convert to ${tool.to}` : `Download ${tool.to}`;
    el.convertLabel.textContent = state.btnLabel;
    el.formNote.textContent = local
      ? (isDemo()
        ? 'Static demo: this runs right in your browser. Nothing is uploaded anywhere.'
        : 'Files are deleted automatically after an hour. No accounts, no drama.')
      : 'Downloads run through yt-dlp on the local server. Only save videos you own or have permission to use.';
    const index = Math.max(0, toolsForDept(dept.id).findIndex((t) => t.id === tool.id));
    if (el.panelStamp) el.panelStamp.textContent = `Form ${dept.code}-${String(index + 1).padStart(2, '0')}`;
    el.formError.hidden = true;
  }

  function hideCards() {
    el.progressCard.hidden = true;
    el.resultCard.hidden = true;
    el.errorCard.hidden = true;
    el.resultPreview.innerHTML = '';
    el.resultDownload.removeAttribute('href');
  }

  function showFormError(message) {
    el.formError.textContent = message;
    el.formError.hidden = false;
  }

  function clearFormError() {
    el.formError.hidden = true;
    el.formError.textContent = '';
  }

  /* ── Selection ─────────────────────────────────────────────── */

  function selectTool(toolId) {
    if (state.busy) { line('Eyes on the crew — they are still cooking. Let them finish!'); return false; }
    const tool = getTool(toolId);
    if (!tool) return false;
    if (tool.id === state.toolId) return true;
    state.toolId = tool.id;
    state.result = null;
    initOptions(tool);
    resetToolInput();
    state.url = '';
    hideCards();
    clearFormError();
    renderTools(getDept(tool.dept));
    renderJob(tool);
    const extra = tool.id === 'tiktok-mp4' ? 'TikTok? Riku already has his gloves on. No watermark, promise.' : null;
    line(extra || `"${tool.name}"? Easy. Probably. Crew, look alive!`);
    return true;
  }

  function openDept(deptId, opts = {}) {
    const dept = getDept(deptId);
    if (!dept) return false;
    if (state.busy) return false;
    const tools = toolsForDept(deptId);
    const wanted = opts.toolId && tools.some((t) => t.id === opts.toolId) ? opts.toolId : tools[0].id;
    state.dept = deptId;
    state.toolId = wanted;
    state.result = null;
    state.url = '';
    state.url = '';
    resetToolInput();
    initOptions(getTool(wanted));
    hideCards();
    clearFormError();
    progressReset();
    renderHeader(dept);
    renderTools(dept);
    renderJob(getTool(wanted));
    return true;
  }

  /* ── Progress meter ────────────────────────────────────────── */

  function progressReset() {
    cancelAnimationFrame(meterRaf);
    clearTimeout(state.pollTimer);
    clearInterval(demoTimer);
    demoTimer = 0;
  }

  function renderMeter(ts) {
    const pct = clamp(Math.round(state.shown), 0, 100);
    el.progressPct.textContent = `${pct}%`;
    el.progressBar.style.width = `${state.shown}%`;
    const wobble = Math.sin(ts / 380) * 7 + Math.sin(ts / 127) * 3.5;
    const stress = clamp(8 + state.shown * 0.82 + (state.shown < 99 ? wobble : 0), 4, 100);
    el.stressFill.style.width = `${stress}%`;
    el.stressLabel.textContent =
      stress < 24 ? 'Chill. Suspiciously chill.' :
      stress < 46 ? 'Sweating a little' :
      stress < 68 ? 'Panicking politely' :
      stress < 86 ? 'Existential crisis' :
      stress < 97 ? 'Calling Mayor Xavon' : 'Fainted with joy';
  }

  function startMeter() {
    cancelAnimationFrame(meterRaf);
    state.target = 3;
    state.shown = 2;
    meterLast = 0;
    quoteAt = 0;
    state.quoteIdx = Math.floor(Math.random() * 3);
    const loop = (ts) => {
      if (!state.busy) return;
      const dt = meterLast ? Math.min(64, ts - meterLast) : 16;
      meterLast = ts;
      const diff = state.target - state.shown;
      if (diff > 0.05) state.shown += diff * Math.min(1, dt / 190);
      if (state.shown > state.target) state.shown = state.target;
      renderMeter(ts);
      if (ts > quoteAt) {
        const quotes = QUOTES[state.dept] || [];
        el.progressQuote.textContent = `“${quotes[state.quoteIdx % quotes.length]}”`;
        state.quoteIdx += 1;
        quoteAt = ts + 2300;
      }
      meterRaf = requestAnimationFrame(loop);
    };
    meterRaf = requestAnimationFrame(loop);
  }

  function setStage(title, sub) {
    if (title) el.progressStage.textContent = title;
    if (sub) el.progressSub.textContent = sub;
  }

  function updateStageFor(job) {
    const stages = STAGES[state.dept] || STAGES.files;
    let chosen = stages[0];
    for (const stage of stages) if (job.progress >= stage[0]) chosen = stage;
    setStage(chosen[1], chosen[2]);
  }

  /* ── Busy UI ───────────────────────────────────────────────── */

  function setBusyUI(busy) {
    state.busy = busy;
    el.convertBtn.disabled = busy;
    el.convertLabel.textContent = busy ? 'Working on it…' : state.btnLabel;
    el.fileInput.disabled = busy;
    el.dropClear.disabled = busy;
    el.urlInput.disabled = busy;
    el.dropzone.setAttribute('aria-disabled', String(busy));
    el.dropzone.style.cursor = busy ? 'progress' : '';
    el.optionsEl.querySelectorAll('button').forEach((b) => { b.disabled = busy; });
    el.toolList.classList.toggle('is-locked', busy);
    el.convertBtn.setAttribute('aria-busy', String(busy));
    hooks.onBusyChange?.(busy, getTool(state.toolId));
  }

  /* ── Job flow ──────────────────────────────────────────────── */

  function beginWork(tool) {
    const dept = getDept(tool.dept);
    state.busy = true;
    state.jobId = null;
    state.result = null;
    state.lastError = null;
    state.runId += 1;
    clearFormError();
    hideCards();
    el.progressCard.hidden = false;
    setStage('Clocking in…', `The ${dept.short} crew is pretending to look busy.`);
    el.progressQuote.textContent = `“${(QUOTES[dept.id] || [])[0] || ''}”`;
    setBusyUI(true);
    startMeter();
    line(`Go go go! ${dept.short} crew, the town needs ${tool.to}!`);
    hooks.onWork?.(tool, dept);
    requestAnimationFrame(() => {
      try { el.progressCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch { /* ignore */ }
    });
  }

  function finishJob(job) {
    const tool = getTool(job.tool) || getTool(state.toolId);
    const dept = getDept(tool.dept);
    progressReset();
    state.busy = false;
    state.jobId = job.id;
    if (job.blobUrl) {
      if (demoBlobUrl && demoBlobUrl !== job.blobUrl) URL.revokeObjectURL(demoBlobUrl);
      demoBlobUrl = job.blobUrl;
    }
    state.result = job;
    setBusyUI(false);
    el.progressCard.hidden = true;
    renderResult(tool, job);
    el.resultCard.hidden = false;
    line(pick([
      'Delivered! Mayor Xavon accepts compliments in snacks.',
      'Boom! Fresh out of the town press. Download it quick!',
      'Success! The crew can go back to slacking now.'
    ]));
    hooks.onDone?.(tool, job, dept);
    requestAnimationFrame(() => {
      try { el.resultCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch { /* ignore */ }
    });
  }

  function failJob(message) {
    const dept = getDept(state.dept);
    progressReset();
    state.busy = false;
    state.jobId = null;
    state.lastError = message;
    setBusyUI(false);
    el.progressCard.hidden = true;
    el.errorText.textContent = message;
    el.errorCard.hidden = false;
    line('Oof. The paperwork jammed. Read the message and let’s try that again.');
    hooks.onFail?.(message, dept);
    requestAnimationFrame(() => {
      try { el.errorCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch { /* ignore */ }
    });
  }

  function renderResult(tool, job) {
    const remote = tool.kind === 'remote';
    el.resultKicker.textContent = remote
      ? `DOWNLOAD COMPLETE · ${tool.from.toUpperCase()} → ${tool.to}`
      : `CONVERSION COMPLETE · ${tool.from} → ${tool.to}`;
    el.resultName.textContent = job.outputName || 'converted-file';
    const bits = [formatSize(job.outputSize), 'ready to download'];
    if (tool.badge) bits.push(tool.badge.toLowerCase());
    el.resultMeta.textContent = bits.join(' · ');

    const dl = job.blobUrl || `/api/jobs/${encodeURIComponent(job.id)}/download`;
    const inline = job.blobUrl || `${dl}?inline=1`;
    el.resultDownload.href = dl;
    el.resultDownload.setAttribute('download', job.outputName || 'download');

    const ext = String(job.outputExt || tool.outExt || '').toLowerCase();
    const safeName = esc(job.outputName || 'file');
    if (ext === '.pdf') {
      el.resultPreview.innerHTML = `<iframe title="PDF preview of ${safeName}" src="${inline}" loading="lazy"></iframe>`;
    } else if (['.png', '.jpg', '.jpeg', '.webp', '.gif'].includes(ext)) {
      el.resultPreview.innerHTML = `<img src="${inline}" alt="Preview of ${safeName}" loading="lazy">`;
    } else if (['.mp4', '.webm', '.mov', '.mkv'].includes(ext)) {
      el.resultPreview.innerHTML = `<video controls playsinline preload="metadata" src="${inline}"></video>`;
    } else if (['.mp3', '.wav', '.m4a', '.ogg'].includes(ext)) {
      el.resultPreview.innerHTML = `<audio controls preload="metadata" src="${inline}"></audio>`;
    } else {
      el.resultPreview.innerHTML = `<div class="preview-file"><span class="pv-ico">${icon(tool.icon, 18)}</span><span>${safeName}</span></div>`;
    }
  }

  function pollJob(runId) {
    const id = state.jobId;
    if (!id || !state.busy) return;
    let misses = 0;
    const tick = async () => {
      if (!state.busy || state.jobId !== id || state.runId !== runId) return;
      try {
        const res = await fetch(`/api/jobs/${encodeURIComponent(id)}`, { headers: { Accept: 'application/json' }, cache: 'no-store' });
        let data = {};
        try { data = await res.json(); } catch { data = {}; }
        if (!res.ok) {
          const fatal = new Error(data.error || 'That job is no longer available.');
          fatal.fatal = true;
          throw fatal;
        }
        misses = 0;
        const job = data.job || {};
        if (job.status === 'done') { finishJob(job); return; }
        if (job.status === 'error') { failJob(job.error || 'The conversion failed for an unknown reason.'); return; }
        state.target = clamp(30 + (Number(job.progress) || 0) * 0.68, 30, 98);
        updateStageFor(job);
        state.pollTimer = window.setTimeout(tick, 350);
      } catch (error) {
        if (state.runId !== runId) return;
        if (error && error.fatal) { failJob(error.message); return; }
        misses += 1;
        if (misses >= 5) {
          failJob('Lost contact with the Open Town server. Check that `npm start` is still running.');
          return;
        }
        state.pollTimer = window.setTimeout(tick, 650);
      }
    };
    tick();
  }

  function runDemoJob(tool) {
    const engine = window.ConvertHQDemo;
    const runId = state.runId;
    const started = performance.now();
    let fake = 6;
    state.target = 34;
    updateStageFor({ progress: fake });
    demoTimer = window.setInterval(() => {
      if (state.runId !== runId) return;
      fake = Math.min(93, fake + 5 + Math.random() * 6);
      state.target = clamp(30 + fake * 0.68, 30, 98);
      updateStageFor({ progress: fake });
    }, 240);
    const onProgress = (fraction) => {
      if (state.runId !== runId) return;
      const pct = clamp(Number(fraction) * 100, 0, 100);
      fake = Math.max(fake, pct);
      state.target = clamp(30 + fake * 0.68, 30, 98);
      updateStageFor({ progress: fake });
    };

    Promise.resolve()
      .then(() => engine.convert(tool, state.file, state.options, onProgress))
      .then(async (out) => {
        window.clearInterval(demoTimer);
        const wait = 1300 - (performance.now() - started);
        if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
        if (!state.busy || state.runId !== runId) return;
        const blob = out.blob;
        finishJob({
          id: `demo-${Date.now()}`, tool: tool.id, dept: tool.dept, kind: tool.kind, status: 'done', progress: 100,
          outputName: out.name, outputExt: tool.outExt, outputSize: blob.size, mime: blob.type,
          blobUrl: URL.createObjectURL(blob)
        });
      })
      .catch((error) => {
        window.clearInterval(demoTimer);
        if (!state.busy || state.runId !== runId) return;
        failJob((error && error.message) || 'The browser-side conversion failed. Try the local engine instead.');
      });
  }

  function submitJob() {
    if (state.busy) return;
    clearFormError();
    const tool = getTool(state.toolId);
    if (!tool) return;
    const dept = getDept(tool.dept);
    let payload;

    if (tool.kind === 'local') {
      if (!state.file) {
        showFormError(`Choose a ${tool.accept.join(' / ')} file first — the ${dept.short} crew needs something to chew on.`);
        el.dropzone.focus();
        return;
      }
      const dot = state.file.name.lastIndexOf('.');
      const ext = dot >= 0 ? state.file.name.slice(dot).toLowerCase() : '';
      if (!tool.accept.includes(ext)) {
        showFormError(`${tool.name} needs ${tool.accept.join(', ')}. That file is ${ext || 'missing an extension'}.`);
        return;
      }
      if (state.file.size === 0) {
        showFormError('That file is 0 bytes. Even the clerks cannot convert thin air.');
        return;
      }
      if (state.file.size > tool.maxMB * 1024 * 1024) {
        showFormError(`That file is ${formatSize(state.file.size)}. The limit for ${tool.name} is ${tool.maxMB} MB.`);
        return;
      }
      payload = new FormData();
      payload.append('tool', tool.id);
      payload.append('file', state.file, state.file.name);
    } else {
      const url = el.urlInput.value.trim();
      if (!url) { showFormError(`Paste a ${tool.from} link first.`); el.urlInput.focus(); return; }
      if (!/^https?:\/\/\S+\.\S+/i.test(url)) {
        showFormError('That does not look like a full link. It should start with https:// and include the video address.');
        el.urlInput.focus();
        return;
      }
      state.url = url;
      payload = JSON.stringify({ tool: tool.id, url, options: state.options });
    }

    if (isDemo()) {
      if (!window.ConvertHQDemo || !window.ConvertHQDemo.canConvert(tool.id)) {
        const engineName = tool.kind === 'remote' ? 'yt-dlp' : 'ffmpeg';
        failJob(`${tool.from} → ${tool.to} needs the full local Open Town engine (${engineName}). This static site converts docs, images and audio in your browser — clone the repo and run "npm start" for all 19 tools.`);
        return;
      }
      beginWork(tool);
      runDemoJob(tool);
      return;
    }

    beginWork(tool);
    const runId = state.runId;
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/jobs');
    xhr.responseType = 'json';
    if (tool.kind === 'remote') xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable || state.runId !== runId) return;
      const fraction = clamp(event.loaded / event.total, 0, 1);
      state.target = Math.max(state.target, 4 + fraction * 26);
      setStage('Uploading to the town hall…', `Handing the file to the ${dept.short} crew (${formatSize(event.loaded)} of ${formatSize(event.total)}).`);
    };
    xhr.upload.onload = () => {
      if (state.runId === runId) setStage('Upload complete — waking the crew…', `The ${dept.short} crew is putting down their snacks.`);
    };
    xhr.onload = () => {
      if (state.runId !== runId) return;
      let data = xhr.response;
      if (!data) { try { data = JSON.parse(xhr.responseText); } catch { data = {}; } }
      if (xhr.status >= 200 && xhr.status < 300 && data?.job?.id) {
        state.jobId = data.job.id;
        state.target = Math.max(state.target, 32);
        pollJob(runId);
        return;
      }
      failJob((data && data.error) || `The town hall rejected the job (HTTP ${xhr.status}).`);
    };
    xhr.onerror = () => { if (state.runId === runId) failJob('Could not reach the Open Town server. Check that `npm start` is still running.'); };
    xhr.ontimeout = () => { if (state.runId === runId) failJob('The upload timed out. The town wifi runs on snacks.'); };
    xhr.send(payload);
  }

  /* ── Event wiring ──────────────────────────────────────────── */

  function pickFile(file) {
    if (state.busy || !file) return;
    const tool = getTool(state.toolId);
    if (!tool || tool.kind !== 'local') return;
    const dot = file.name.lastIndexOf('.');
    const ext = dot >= 0 ? file.name.slice(dot).toLowerCase() : '';
    if (!tool.accept.includes(ext)) {
      state.file = null;
      updateDropzone(tool);
      showFormError(`${tool.name} needs ${tool.accept.join(' / ')} — "${file.name}" is not one of those.`);
      return;
    }
    if (file.size > tool.maxMB * 1024 * 1024) {
      state.file = null;
      updateDropzone(tool);
      showFormError(`"${file.name}" is ${formatSize(file.size)}. The limit for ${tool.name} is ${tool.maxMB} MB.`);
      return;
    }
    if (file.size === 0) {
      state.file = null;
      updateDropzone(tool);
      showFormError(`"${file.name}" is empty. Pick a file with something in it.`);
      return;
    }
    clearFormError();
    state.file = file;
    updateDropzone(tool);
    line(`"${file.name}"? The crew is putting down their snacks. Hit convert!`);
  }

  el.toolList.addEventListener('click', (event) => {
    const btn = event.target.closest('.tool-card');
    if (btn) selectTool(btn.dataset.tool);
  });
  el.optionsEl.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-opt]');
    if (!btn || state.busy) return;
    const { opt, value } = btn.dataset;
    state.options[opt] = value;
    el.optionsEl.querySelectorAll(`button[data-opt="${opt}"]`).forEach((b) => {
      b.setAttribute('aria-checked', String(b.dataset.value === value));
    });
  });
  el.dropzone.addEventListener('click', (event) => {
    if (event.target === el.dropClear || event.target === el.fileInput || state.busy) return;
    el.fileInput.click();
  });
  el.dropzone.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    if (!state.busy) el.fileInput.click();
  });
  el.fileInput.addEventListener('change', () => {
    pickFile(el.fileInput.files && el.fileInput.files[0]);
  });
  el.dropClear.addEventListener('click', (event) => {
    event.stopPropagation();
    if (state.busy) return;
    const tool = getTool(state.toolId);
    state.file = null;
    el.fileInput.value = '';
    updateDropzone(tool);
    clearFormError();
  });
  ['dragenter', 'dragover'].forEach((type) => {
    el.dropzone.addEventListener(type, (event) => {
      event.preventDefault();
      if (!state.busy) el.dropzone.classList.add('is-drag');
    });
  });
  ['dragleave', 'dragend'].forEach((type) => {
    el.dropzone.addEventListener(type, (event) => {
      if (type === 'dragleave' && el.dropzone.contains(event.relatedTarget)) return;
      el.dropzone.classList.remove('is-drag');
    });
  });
  el.dropzone.addEventListener('drop', (event) => {
    event.preventDefault();
    el.dropzone.classList.remove('is-drag');
    if (state.busy) return;
    const file = event.dataTransfer?.files && event.dataTransfer.files[0];
    pickFile(file);
  });
  el.urlInput.addEventListener('input', () => {
    state.url = el.urlInput.value;
    clearFormError();
  });
  el.urlInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') { event.preventDefault(); el.jobForm.requestSubmit(); }
  });
  el.jobForm.addEventListener('submit', (event) => {
    event.preventDefault();
    submitJob();
  });
  el.resultAgain.addEventListener('click', () => {
    if (state.busy) return;
    const tool = getTool(state.toolId);
    hideCards();
    state.result = null;
    if (tool.kind === 'local') {
      resetToolInput();
      updateDropzone(tool);
      el.dropzone.focus();
      line('Round two? Pick your next victim.');
    } else {
      state.url = '';
      el.urlInput.value = '';
      el.urlInput.focus();
      line('Send another link. The night shift is still awake. Mostly.');
    }
  });
  el.errorRetry.addEventListener('click', () => {
    if (state.busy) return;
    el.errorCard.hidden = true;
    submitJob();
  });

  const initialTool = getTool(state.toolId) || TOOLS[0];
  state.toolId = initialTool.id;
  state.dept = initialTool.dept;

  return {
    openDept,
    selectTool,
    isBusy: () => state.busy,
    getDept: () => state.dept,
    getTool: () => state.toolId,
    reset() {
      if (state.busy) return false;
      state.runId += 1;
      progressReset();
      hideCards();
      clearFormError();
      resetToolInput();
      state.url = '';
      return true;
    }
  };
}
