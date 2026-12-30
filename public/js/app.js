// Convert HQ — work order panel, job upload/polling, lead cam + office wiring.

import { DEPARTMENTS, TOOLS, getTool, getDept, toolsForDept } from '../shared/catalog.js';
import { createOffice, xavonAvatarSVG, ACT_INFO, AGENT_LOOKUP } from './office.js';

const DEMO_MODE = document.documentElement.dataset.mode === 'demo';

/* ─────────────────────────── Tiny helpers ─────────────────────────── */

const $ = (id) => document.getElementById(id);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
));

function formatSize(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}

const pick = (list) => list[Math.floor(Math.random() * list.length)];

/* ─────────────────────────── Icons ─────────────────────────── */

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

/* ─────────────────────────── Copy ─────────────────────────── */

const DEPT_LINES = {
  files: "File Department! Mira's asleep, Jun's eating, but they wake up for paperwork.",
  video: 'Video Department: lights, cameras, and questionable dance moves.',
  audio: 'Audio Department. Kai is on cat duty. The cat is the real manager here.',
  download: 'Night shift! They fetch videos from the internet and fear no watermark.'
};
const LOBBY_LINE = "Whole floor: 16 employees, and maybe three of them are working.";
const WORK_LINES = {
  files: ['Go go go! File crew, look alive!', 'Alright people, the paperwork is not going to PDF itself. It is, but still!'],
  video: ['Camera rolling! Video crew, make that MP4 sing!', 'Render farm is awake! Nobody touch the timeline!'],
  audio: ['Audio crew, plug in and pray!', 'Kai, put the cat down — the waveform needs you!'],
  download: ['Night shift, the internet is calling!', 'Fetch duty! Remember: no watermark, no excuses.']
};
const DONE_LINES = [
  'Delivered! Xavon-art accepts compliments in cash or snacks.',
  'Boom! Another file out the door. The office survives another day.',
  'Fresh out of the oven! Download it before the crew goes back to slacking.'
];
const QUOTES = {
  files: ["Jun: 'If the PDF is late, it's the printer's fault.'", "Mira: 'I was resting my eyes. For forty minutes.'", "'Who put a cat on the scanner again?'"],
  video: ["Nico: 'Rendering is 90% waiting, 10% panic.'", "Cleo: 'Can we add more lens flare?'", "Bea: 'The timeline is held together by hope.'"],
  audio: ["Kai: 'The cat says the mix needs more bass.'", "Sofi: 'I only closed my eyes for the waveform.'", "Milo: 'Who unplugged the speakers again?'"],
  download: ["Riku: 'It's buffering. That's a technical term.'", "Tala: 'The internet here runs on snacks.'", "Ace: 'No watermark? No problem.'"]
};
const STAGES = {
  files: [
    [0, 'Feeding pages into the press…', 'The File crew is pretending to read the instructions.'],
    [25, 'Stamping, sorting, stapling…', 'Mira woke up. She is not happy about it.'],
    [58, 'Squishing everything into pixels…', 'Tito put his phone down. Progress!'],
    [84, 'Checking every page twice…', 'Jun is stress-eating the office crackers.']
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

/* ─────────────────────────── DOM ─────────────────────────── */

const app = $('app');
const world = $('world');
const viewport = $('viewport');
const confettiLayer = $('confetti-layer');
const camChip = $('cam-chip');
const hudDept = $('hud-dept');
const btnFloor = $('btn-floor');
const leadAvatar = $('lead-avatar');
const leadBubble = $('lead-bubble');
const floorChips = $('floor-chips');
const tickerText = $('ticker-text');
const officeStatus = $('office-status');
const officeTime = $('office-time');

const tabsEl = $('dept-tabs');
const bannerIcon = $('dept-banner-icon');
const bannerName = $('dept-banner-name');
const bannerTag = $('dept-banner-tag');
const crewEl = $('dept-crew');
const toolListEl = $('tool-list');
const panelStamp = $('panel-stamp');
const jobForm = $('job-form');
const jobArrow = $('job-arrow');
const jobName = $('job-name');
const jobDesc = $('job-desc');
const jobMeta = $('job-meta');
const dropzone = $('dropzone');
const fileInput = $('file-input');
const dropTitle = $('drop-title');
const dropHint = $('drop-hint');
const dropClear = $('drop-clear');
const urlBox = $('url-box');
const urlLabel = $('url-label');
const urlIcon = $('url-icon');
const urlInput = $('url-input');
const optionsEl = $('job-options');
const formError = $('form-error');
const convertBtn = $('convert-btn');
const convertLabel = $('convert-btn-label');
const formNote = $('form-note');

const demoStrip = $('demo-strip');
const progressCard = $('progress-card');
const progressStage = $('progress-stage');
const progressSub = $('progress-sub');
const progressPct = $('progress-pct');
const progressBar = $('progress-bar');
const stressLabel = $('stress-label');
const stressFill = $('stress-fill');
const progressQuote = $('progress-quote');

const resultCard = $('result-card');
const resultKicker = $('result-kicker');
const resultName = $('result-name');
const resultMeta = $('result-meta');
const resultPreview = $('result-preview');
const resultDownload = $('result-download');
const resultAgain = $('result-again');

const errorCard = $('error-card');
const errorText = $('error-text');
const errorRetry = $('error-retry');

/* ─────────────────────────── State ─────────────────────────── */

const state = {
  dept: 'files',
  toolId: 'docx-pdf',
  file: null,
  url: '',
  options: {},
  busy: false,
  jobId: null,
  pollTimer: 0,
  result: null,
  target: 0,
  shown: 0,
  btnLabel: 'Convert it',
  quoteIdx: 0,
  lastError: null
};

let office = null;
let meterRaf = 0;
let quoteAt = 0;
let meterLast = 0;
let demoBlobUrl = null;

/* ─────────────────────────── Lead cam + office chrome ─────────────────────────── */

function say(text) {
  if (!text) return;
  leadBubble.textContent = text;
  leadBubble.classList.remove('pop');
  void leadBubble.offsetWidth;
  leadBubble.classList.add('pop');
}

function setOfficeStatus(text) { officeStatus.textContent = text; }

function tickOfficeClock() {
  officeTime.textContent = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function buildFloorChips() {
  floorChips.innerHTML = DEPARTMENTS.map((d) => (
    `<button class="floor-chip" type="button" data-dept="${d.id}" style="--c:${d.color}" aria-pressed="false" title="Zoom into ${esc(d.name)}">` +
    `<i aria-hidden="true"></i><span>${esc(d.short)}</span></button>`
  )).join('');
}

function updateChips() {
  const active = office?.activeDept || null;
  floorChips.querySelectorAll('.floor-chip').forEach((chip) => {
    const on = chip.dataset.dept === active;
    chip.classList.toggle('is-active', on);
    chip.setAttribute('aria-pressed', String(on));
  });
}

function updateHud() {
  const inLobby = !office || office.mode === 'lobby';
  const dept = office?.activeDept ? getDept(office.activeDept) : null;
  camChip.classList.toggle('is-focus', Boolean(dept) && !inLobby && office.mode === 'focus');
  camChip.classList.toggle('is-live', Boolean(dept) && (office.mode === 'work' || office.mode === 'done'));
  camChip.innerHTML = `<i aria-hidden="true"></i> ${
    inLobby ? 'LOBBY CAM' : office.mode === 'work' ? 'LIVE · CREW WORKING' : office.mode === 'done' ? 'LIVE · JOB DONE' : 'DEPT CAM'
  }`;
  hudDept.textContent = dept && !inLobby ? dept.name : 'Whole floor';
  btnFloor.disabled = inLobby && !state.busy;
  updateChips();
}

function gossipTicker(extra = '') {
  const idleLines = [
    'Mira (Files) is asleep at desk 2. Someone please tell her about the deadline.',
    'Kai (Audio) is brushing the office cat. The cat has a corner office.',
    'Tito (Files) has been "researching" on his phone for 45 minutes.',
    'Riku (Downloads) says the internet is slow. The router says Riku is slow.',
    'Bea (Video) and Nica (Audio) are gossiping across departments.',
    'Sofi (Audio) has "zzz" above her head. Management has decided not to ask.',
    'Tala (Downloads) is eating chips. The keyboard is now 30% chip dust.',
    'Xavon-art walked past once. Everyone suddenly started typing.'
  ];
  const text = [extra, ...idleLines].filter(Boolean).join('   ✦   ');
  tickerText.textContent = text;
  // Restart the marquee cleanly whenever the wire updates.
  tickerText.style.animation = 'none';
  void tickerText.offsetWidth;
  tickerText.style.animation = '';
}

/* ─────────────────────────── Panel rendering ─────────────────────────── */

function applyDeptVars(dept) {
  app.dataset.dept = dept.id;
  app.style.setProperty('--dept', dept.color);
  app.style.setProperty('--dept-soft', dept.soft);
  app.style.setProperty('--dept-deep', dept.deep);
}

function renderTabs() {
  tabsEl.innerHTML = DEPARTMENTS.map((d) => {
    const on = d.id === state.dept;
    return `<button class="dept-tab" type="button" role="tab" data-dept="${d.id}" aria-selected="${on}" aria-label="${esc(d.name)}" ` +
      `style="--c:${d.color};--c-soft:${d.soft};--c-deep:${d.deep}">` +
      `<span class="dept-ico">${icon(d.icon, 18)}</span><span>${esc(d.short)}</span></button>`;
  }).join('');
  tabsEl.classList.toggle('is-locked', state.busy);
}

function renderBanner(dept) {
  bannerIcon.innerHTML = icon(dept.icon, 24);
  bannerName.textContent = dept.name;
  bannerTag.textContent = dept.tagline;
  crewEl.innerHTML = dept.crew.map((name) => {
    const info = AGENT_LOOKUP[name];
    const title = info ? `${name} — ${info.act === 'cat' ? 'on cat duty' : info.act}` : name;
    return `<span class="crew-face" style="--c:${dept.soft};color:${dept.deep}" title="${esc(title)}">${esc(name[0])}</span>`;
  }).join('');
  crewEl.classList.toggle('is-working', state.busy);
}

function renderTools(dept) {
  const tools = toolsForDept(dept.id);
  toolListEl.innerHTML = tools.map((t, index) => {
    const on = t.id === state.toolId;
    const badge = t.badge ? `<span class="tool-card-badge" title="${esc(t.badge)}">NO WM</span>` : '';
    return `<button class="tool-card" type="button" role="tab" data-tool="${t.id}" aria-selected="${on}" title="${esc(t.name)} — ${esc(t.desc)}">` +
      `<span class="tool-card-ico">${icon(t.icon, 19)}</span>` +
      `<span class="tool-card-text"><span class="tool-card-pair">${esc(t.from)} → ${esc(t.to)}</span><span class="tool-card-name">${esc(t.name)}</span></span>${badge}</button>`;
  }).join('');
  toolListEl.classList.toggle('is-locked', state.busy);
  const index = Math.max(0, tools.findIndex((t) => t.id === state.toolId));
  panelStamp.textContent = `Form ${dept.code}-${String(index + 1).padStart(2, '0')}`;
}

function initOptions(tool) {
  state.options = {};
  for (const opt of tool.options || []) {
    if (opt.type === 'segmented') state.options[opt.id] = opt.default;
  }
}

function resetToolInput() {
  state.file = null;
  fileInput.value = '';
}

function updateDropzone(tool) {
  const has = Boolean(state.file);
  dropzone.classList.toggle('has-file', has);
  dropClear.hidden = !has;
  if (has) {
    dropTitle.textContent = state.file.name;
    dropHint.textContent = `${formatSize(state.file.size)} · click to swap file`;
  } else {
    dropTitle.textContent = 'Drop your file here';
    dropHint.textContent = `or click to browse · ${tool.accept.join(', ')} · up to ${tool.maxMB} MB`;
  }
}

function renderOptions(tool) {
  optionsEl.innerHTML = (tool.options || []).map((opt) => {
    if (opt.type !== 'segmented') return '';
    const buttons = opt.choices.map((c) => (
      `<button type="button" role="radio" data-opt="${opt.id}" data-value="${esc(c.value)}" aria-checked="${state.options[opt.id] === c.value}">${esc(c.label)}</button>`
    )).join('');
    return `<div class="option-group" role="radiogroup" aria-label="${esc(opt.label)}"><span class="option-label">${esc(opt.label)}</span><div class="segmented">${buttons}</div></div>`;
  }).join('');
}

function renderJob(tool) {
  const dept = getDept(tool.dept);
  jobArrow.textContent = `${tool.from} → ${tool.to}`;
  jobName.textContent = tool.name;
  jobDesc.textContent = tool.desc;

  const meta = [
    `${tool.from} → ${tool.to}`,
    `${tool.outExt.replace('.', '').toUpperCase()} file`,
    tool.kind === 'local' ? `up to ${tool.maxMB} MB` : 'from a link',
    tool.est
  ];
  jobMeta.innerHTML = meta.map((m) => `<span>${esc(m)}</span>`).join('') +
    (tool.badge ? `<span class="job-badge">✓ ${esc(tool.badge)}</span>` : '');

  const local = tool.kind === 'local';
  dropzone.hidden = !local;
  urlBox.hidden = local;

  if (local) {
    fileInput.accept = tool.accept.join(',');
    updateDropzone(tool);
  } else {
    const isYT = tool.service === 'youtube';
    urlLabel.textContent = isYT ? 'Paste a YouTube link' : 'Paste a TikTok link';
    urlIcon.innerHTML = icon(isYT ? 'youtube' : 'tiktok', 20);
    urlInput.placeholder = tool.placeholder || 'https://…';
    urlInput.value = state.url;
  }

  renderOptions(tool);
  state.btnLabel = local ? `Convert to ${tool.to}` : `Download ${tool.to}`;
  convertLabel.textContent = state.btnLabel;
  formNote.textContent = local
    ? 'Files are deleted automatically after an hour. No accounts, no drama.'
    : 'Downloads run through yt-dlp on this machine. Only save videos you own or have permission to use.';
  panelStamp.textContent = `Form ${dept.code}-${String(Math.max(0, toolsForDept(dept.id).findIndex((t) => t.id === tool.id)) + 1).padStart(2, '0')}`;
  formError.hidden = true;
}

function hideCards() {
  progressCard.hidden = true;
  resultCard.hidden = true;
  errorCard.hidden = true;
  resultPreview.innerHTML = '';
  resultDownload.removeAttribute('href');
}

function showFormError(message) {
  formError.textContent = message;
  formError.hidden = false;
}

function clearFormError() {
  formError.hidden = true;
  formError.textContent = '';
}

/* ─────────────────────────── Selection ─────────────────────────── */

function lockMessage() {
  const dept = getDept(state.dept);
  say(`Eyes on the ${dept.short} crew — they're still cooking. Let them finish!`);
}

function selectDept(deptId, { initial = false } = {}) {
  const dept = getDept(deptId);
  if (!dept) return;
  if (state.busy && !initial) { lockMessage(); return; }

  if (!initial && deptId === state.dept) {
    // Already selected: make sure the camera is on this department (and wake the crew if they were celebrating).
    if (office.state[deptId] === 'done') office.setState(deptId, 'idle');
    else if (office.mode === 'lobby') office.focus(deptId);
    updateHud();
    say(DEPT_LINES[deptId]);
    return;
  }

  state.dept = deptId;
  const tools = toolsForDept(deptId);
  if (!tools.some((t) => t.id === state.toolId)) {
    state.toolId = tools[0].id;
    initOptions(tools[0]);
    resetToolInput();
  }
  state.result = null;
  applyDeptVars(dept);
  hideCards();
  clearFormError();
  renderTabs();
  renderBanner(dept);
  renderTools(dept);
  renderJob(getTool(state.toolId));

  if (initial) {
    office.lobby();
    say('Psst. Pick a job and my people will pretend to work.');
  } else {
    office.focus(deptId);
    say(DEPT_LINES[deptId]);
  }
  updateHud();
}

function selectTool(toolId) {
  if (state.busy) { lockMessage(); return; }
  const tool = getTool(toolId);
  if (!tool) return;
  const dept = getDept(tool.dept);

  if (toolId === state.toolId) {
    if (office.state[tool.dept] === 'done') office.setState(tool.dept, 'idle');
    else if (office.mode === 'lobby') office.focus(tool.dept);
    updateHud();
    return;
  }

  if (office.state[tool.dept] === 'done') office.setState(tool.dept, 'idle');
  state.toolId = toolId;
  state.result = null;
  initOptions(tool);
  resetToolInput();
  hideCards();
  clearFormError();
  renderTools(dept);
  renderJob(tool);
  office.focus(tool.dept);
  updateHud();
  const extra = tool.id === 'tiktok-mp4' ? 'TikTok? Riku already has his gloves on. No watermark, promise.' : null;
  say(extra || `"${tool.name}"? Easy. Probably. ${dept.short} crew, look alive!`);
}

function goLobby() {
  if (state.busy) { say("Camera stays on the action until the job's done!"); return; }
  office.lobby();
  updateHud();
  say(LOBBY_LINE);
}

/* ─────────────────────────── Office callbacks ─────────────────────────── */

function handleRoomFocus(deptId) {
  selectDept(deptId);
}

function handleAgentPoke({ name, dept, act, state: deptState }) {
  const deptName = getDept(dept).name;
  if (deptState === 'working') {
    say(pick([
      `${name} is typing at 200 words per minute and sweating through the keyboard.`,
      `${name} just whispered "please don't crash" at the monitor.`,
      `${name} is stress-eating while typing. Talent.`
    ]));
  } else if (deptState === 'done') {
    say(`${name} from ${deptName} is celebrating. The confetti was not in the budget.`);
  } else {
    const line = ACT_INFO[act];
    say(line ? line(name) : `${name} is pretending to look busy.`);
  }
}

/* ─────────────────────────── Progress meter ─────────────────────────── */

function renderMeter(ts) {
  const pct = clamp(Math.round(state.shown), 0, 100);
  progressPct.textContent = `${pct}%`;
  progressBar.style.width = `${state.shown}%`;

  const wobble = Math.sin(ts / 380) * 7 + Math.sin(ts / 127) * 3.5;
  const stress = clamp(8 + state.shown * 0.82 + (state.shown < 99 ? wobble : 0), 4, 100);
  stressFill.style.width = `${stress}%`;
  stressLabel.textContent =
    stress < 24 ? 'Chill. Suspiciously chill.' :
    stress < 46 ? 'Sweating a little' :
    stress < 68 ? 'Panicking politely' :
    stress < 86 ? 'Existential crisis' :
    stress < 97 ? 'Calling Xavon-art' : 'Fainted with joy';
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
      progressQuote.textContent = `“${quotes[state.quoteIdx % quotes.length]}”`;
      state.quoteIdx += 1;
      quoteAt = ts + 2300;
    }
    meterRaf = requestAnimationFrame(loop);
  };
  meterRaf = requestAnimationFrame(loop);
}

function setStage(title, sub) {
  if (title) progressStage.textContent = title;
  if (sub) progressSub.textContent = sub;
}

function updateStageFor(job) {
  const stages = STAGES[state.dept] || STAGES.files;
  let chosen = stages[0];
  for (const stage of stages) if (job.progress >= stage[0]) chosen = stage;
  setStage(chosen[1], chosen[2]);
}

/* ─────────────────────────── Busy UI ─────────────────────────── */

function setBusyUI(busy) {
  state.busy = busy;
  convertBtn.disabled = busy;
  convertLabel.textContent = busy ? 'Working on it…' : state.btnLabel;
  fileInput.disabled = busy;
  dropClear.disabled = busy;
  urlInput.disabled = busy;
  dropzone.setAttribute('aria-disabled', String(busy));
  dropzone.style.cursor = busy ? 'progress' : '';
  optionsEl.querySelectorAll('button').forEach((b) => { b.disabled = busy; });
  tabsEl.classList.toggle('is-locked', busy);
  toolListEl.classList.toggle('is-locked', busy);
  crewEl.classList.toggle('is-working', busy);
  convertBtn.setAttribute('aria-busy', String(busy));
}

/* ─────────────────────────── Job flow ─────────────────────────── */

function beginWork(tool) {
  const dept = getDept(tool.dept);
  state.busy = true;
  state.jobId = null;
  state.result = null;
  state.lastError = null;
  clearFormError();
  hideCards();
  progressCard.hidden = false;
  setStage('Clocking in…', `The ${dept.short} crew is pretending to look busy.`);
  progressQuote.textContent = `“${(QUOTES[dept.id] || [])[0] || ''}”`;
  setBusyUI(true);
  startMeter();
  office.setState(dept.id, 'working');
  updateHud();
  setOfficeStatus(`${dept.short} crew is cooking`);
  say(pick(WORK_LINES[dept.id]));
  gossipTicker(`NOW HAPPENING: ${dept.name} is converting a file to ${tool.to}. Miraculously, everybody is awake.`);
  requestAnimationFrame(() => {
    progressCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
}

function finishJob(job) {
  const tool = getTool(job.tool) || getTool(state.toolId);
  const dept = getDept(tool.dept);
  cancelAnimationFrame(meterRaf);
  clearTimeout(state.pollTimer);
  state.busy = false;
  state.jobId = job.id;
  if (job.blobUrl) {
    if (demoBlobUrl && demoBlobUrl !== job.blobUrl) URL.revokeObjectURL(demoBlobUrl);
    demoBlobUrl = job.blobUrl;
  }
  state.result = job;
  setBusyUI(false);
  progressCard.hidden = true;

  office.setState(dept.id, 'done');
  office.celebrate(dept.id);
  updateHud();
  renderResult(tool, job);
  resultCard.hidden = false;
  setOfficeStatus('Job delivered!');
  say(pick(DONE_LINES));
  gossipTicker(`BREAKING: ${job.outputName} just left the ${dept.name} in one piece. Xavon-art approves.`);
  requestAnimationFrame(() => {
    resultCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
}

function failJob(message) {
  const dept = getDept(state.dept);
  cancelAnimationFrame(meterRaf);
  clearTimeout(state.pollTimer);
  state.busy = false;
  state.jobId = null;
  state.lastError = message;
  setBusyUI(false);
  progressCard.hidden = true;
  errorText.textContent = message;
  errorCard.hidden = false;
  if (office.state[dept.id] === 'working') office.setState(dept.id, 'idle');
  updateHud();
  setOfficeStatus('Office is open');
  say('Oof. The paperwork jammed. Read the message and let’s try that again.');
  gossipTicker(`OFFICE ACCIDENT: something jammed in the ${dept.name}. Nobody is owning up to it.`);
  requestAnimationFrame(() => {
    errorCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
}

function renderResult(tool, job) {
  const remote = tool.kind === 'remote';
  resultKicker.textContent = remote
    ? `DOWNLOAD COMPLETE · ${tool.from.toUpperCase()} → ${tool.to}`
    : `CONVERSION COMPLETE · ${tool.from} → ${tool.to}`;
  resultName.textContent = job.outputName || 'converted-file';
  const bits = [formatSize(job.outputSize), 'ready to download'];
  if (tool.badge) bits.push(tool.badge.toLowerCase());
  resultMeta.textContent = bits.join(' · ');

  const dl = job.blobUrl || `/api/jobs/${encodeURIComponent(job.id)}/download`;
  const inline = job.blobUrl || `${dl}?inline=1`;
  resultDownload.href = dl;
  resultDownload.setAttribute('download', job.outputName || 'download');

  const ext = String(job.outputExt || tool.outExt || '').toLowerCase();
  const safeName = esc(job.outputName || 'file');
  if (ext === '.pdf') {
    resultPreview.innerHTML = `<iframe title="PDF preview of ${safeName}" src="${inline}" loading="lazy"></iframe>`;
  } else if (ext === '.png' || ext === '.jpg' || ext === '.jpeg' || ext === '.webp' || ext === '.gif') {
    resultPreview.innerHTML = `<img src="${inline}" alt="Preview of ${safeName}" loading="lazy">`;
  } else if (ext === '.mp4' || ext === '.webm' || ext === '.mov' || ext === '.mkv') {
    resultPreview.innerHTML = `<video controls playsinline preload="metadata" src="${inline}"></video>`;
  } else if (ext === '.mp3' || ext === '.wav' || ext === '.m4a' || ext === '.ogg') {
    resultPreview.innerHTML = `<audio controls preload="metadata" src="${inline}"></audio>`;
  } else {
    resultPreview.innerHTML = `<div class="preview-file"><span class="pv-ico">${icon(tool.icon, 18)}</span><span>${safeName}</span></div>`;
  }
}

function pollJob() {
  const id = state.jobId;
  if (!id || !state.busy) return;
  let misses = 0;
  const tick = async () => {
    if (!state.busy || state.jobId !== id) return;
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
      if (job.status === 'done') {
        finishJob(job);
        return;
      }
      if (job.status === 'error') {
        failJob(job.error || 'The conversion failed for an unknown reason.');
        return;
      }
      state.target = clamp(30 + (Number(job.progress) || 0) * 0.68, 30, 98);
      updateStageFor(job);
      state.pollTimer = window.setTimeout(tick, 350);
    } catch (error) {
      if (error && error.fatal) { failJob(error.message); return; }
      misses += 1;
      if (misses >= 5) {
        failJob('Lost contact with the office server. Check that `npm start` is still running.');
        return;
      }
      state.pollTimer = window.setTimeout(tick, 650);
    }
  };
  tick();
}

function runDemoJob(tool) {
  const engine = window.ConvertHQDemo;
  const started = performance.now();
  let fake = 6;
  state.target = 34;
  updateStageFor({ progress: fake });
  const timer = window.setInterval(() => {
    fake = Math.min(93, fake + 5 + Math.random() * 6);
    state.target = clamp(30 + fake * 0.68, 30, 98);
    updateStageFor({ progress: fake });
  }, 240);
  const onProgress = (fraction) => {
    const pct = clamp(Number(fraction) * 100, 0, 100);
    fake = Math.max(fake, pct);
    state.target = clamp(30 + fake * 0.68, 30, 98);
    updateStageFor({ progress: fake });
  };

  Promise.resolve()
    .then(() => engine.convert(tool, state.file, state.options, onProgress))
    .then(async (out) => {
      window.clearInterval(timer);
      const wait = 1300 - (performance.now() - started);
      if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
      if (!state.busy) return;
      const blob = out.blob;
      finishJob({
        id: `demo-${Date.now()}`,
        tool: tool.id,
        dept: tool.dept,
        kind: tool.kind,
        status: 'done',
        progress: 100,
        outputName: out.name,
        outputExt: tool.outExt,
        outputSize: blob.size,
        mime: blob.type,
        blobUrl: URL.createObjectURL(blob)
      });
    })
    .catch((error) => {
      window.clearInterval(timer);
      if (!state.busy) return;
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
      dropzone.focus();
      return;
    }
    const dot = state.file.name.lastIndexOf('.');
    const ext = dot >= 0 ? state.file.name.slice(dot).toLowerCase() : '';
    if (!tool.accept.includes(ext)) {
      showFormError(`${tool.name} needs ${tool.accept.join(', ')}. That file is ${ext || 'missing an extension'}.`);
      return;
    }
    if (state.file.size === 0) {
      showFormError('That file is 0 bytes. Even the interns cannot convert thin air.');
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
    const url = urlInput.value.trim();
    if (!url) {
      showFormError(`Paste a ${tool.from} link first.`);
      urlInput.focus();
      return;
    }
    if (!/^https?:\/\/\S+\.\S+/i.test(url)) {
      showFormError('That does not look like a full link. It should start with https:// and include the video address.');
      urlInput.focus();
      return;
    }
    state.url = url;
    payload = JSON.stringify({ tool: tool.id, url, options: state.options });
  }

  if (DEMO_MODE) {
    if (!window.ConvertHQDemo || !window.ConvertHQDemo.canConvert(tool.id)) {
      const engineName = tool.kind === 'remote' ? 'yt-dlp' : 'ffmpeg';
      failJob(`${tool.from} → ${tool.to} needs the full local Convert HQ engine (${engineName}). This static demo converts docs, images and audio in your browser — clone the repo and run "npm start" for all 19 tools.`);
      return;
    }
    beginWork(tool);
    runDemoJob(tool);
    return;
  }

  beginWork(tool);

  const xhr = new XMLHttpRequest();
  xhr.open('POST', '/api/jobs');
  xhr.responseType = 'json';
  if (tool.kind === 'remote') xhr.setRequestHeader('Content-Type', 'application/json');

  xhr.upload.onprogress = (event) => {
    if (!event.lengthComputable) return;
    const fraction = clamp(event.loaded / event.total, 0, 1);
    state.target = Math.max(state.target, 4 + fraction * 26);
    setStage('Uploading to the office…', `Handing the file to the ${dept.short} crew (${formatSize(event.loaded)} of ${formatSize(event.total)}).`);
  };
  xhr.upload.onload = () => {
    setStage('Upload complete — waking the crew…', `The ${dept.short} crew is putting down their snacks.`);
  };
  xhr.onload = () => {
    let data = xhr.response;
    if (!data) { try { data = JSON.parse(xhr.responseText); } catch { data = {}; } }
    if (xhr.status >= 200 && xhr.status < 300 && data?.job?.id) {
      state.jobId = data.job.id;
      state.target = Math.max(state.target, 32);
      pollJob();
      return;
    }
    failJob((data && data.error) || `The office rejected the job (HTTP ${xhr.status}).`);
  };
  xhr.onerror = () => failJob('Could not reach the Convert HQ server. Check that `npm start` is still running.');
  xhr.ontimeout = () => failJob('The upload timed out. The internet here runs on snacks.');
  xhr.send(payload);
}

/* ─────────────────────────── Event wiring ─────────────────────────── */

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
  const dept = getDept(tool.dept);
  say(`"${file.name}"? The ${dept.short} crew is putting down their snacks. Hit convert!`);
}

function wireEvents() {
  tabsEl.addEventListener('click', (event) => {
    const btn = event.target.closest('.dept-tab');
    if (btn) selectDept(btn.dataset.dept);
  });
  toolListEl.addEventListener('click', (event) => {
    const btn = event.target.closest('.tool-card');
    if (btn) selectTool(btn.dataset.tool);
  });
  floorChips.addEventListener('click', (event) => {
    const chip = event.target.closest('.floor-chip');
    if (chip) selectDept(chip.dataset.dept);
  });
  btnFloor.addEventListener('click', goLobby);

  optionsEl.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-opt]');
    if (!btn || state.busy) return;
    const { opt, value } = btn.dataset;
    state.options[opt] = value;
    optionsEl.querySelectorAll(`button[data-opt="${opt}"]`).forEach((b) => {
      b.setAttribute('aria-checked', String(b.dataset.value === value));
    });
  });

  dropzone.addEventListener('click', (event) => {
    if (event.target === dropClear || event.target === fileInput || state.busy) return;
    fileInput.click();
  });
  dropzone.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    if (!state.busy) fileInput.click();
  });
  fileInput.addEventListener('change', () => {
    pickFile(fileInput.files && fileInput.files[0]);
  });
  dropClear.addEventListener('click', (event) => {
    event.stopPropagation();
    if (state.busy) return;
    const tool = getTool(state.toolId);
    state.file = null;
    fileInput.value = '';
    updateDropzone(tool);
    clearFormError();
  });

  ['dragenter', 'dragover'].forEach((type) => {
    dropzone.addEventListener(type, (event) => {
      event.preventDefault();
      if (!state.busy) dropzone.classList.add('is-drag');
    });
  });
  ['dragleave', 'dragend'].forEach((type) => {
    dropzone.addEventListener(type, (event) => {
      if (type === 'dragleave' && dropzone.contains(event.relatedTarget)) return;
      dropzone.classList.remove('is-drag');
    });
  });
  dropzone.addEventListener('drop', (event) => {
    event.preventDefault();
    dropzone.classList.remove('is-drag');
    if (state.busy) return;
    const file = event.dataTransfer?.files && event.dataTransfer.files[0];
    pickFile(file);
  });

  urlInput.addEventListener('input', () => {
    state.url = urlInput.value;
    clearFormError();
  });
  urlInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      jobForm.requestSubmit();
    }
  });

  jobForm.addEventListener('submit', (event) => {
    event.preventDefault();
    submitJob();
  });

  resultAgain.addEventListener('click', () => {
    if (state.busy) return;
    const tool = getTool(state.toolId);
    hideCards();
    state.result = null;
    if (office.state[tool.dept] === 'done') office.setState(tool.dept, 'idle');
    if (tool.kind === 'local') {
      resetToolInput();
      updateDropzone(tool);
      dropzone.focus();
    } else {
      state.url = '';
      urlInput.value = '';
      urlInput.focus();
    }
    updateHud();
    say(tool.kind === 'local' ? 'Round two? Pick your next victim.' : 'Send another link. The night shift is still awake. Mostly.');
  });

  errorRetry.addEventListener('click', () => {
    if (state.busy) return;
    errorCard.hidden = true;
    submitJob();
  });
}

/* ─────────────────────────── Boot ─────────────────────────── */

function boot() {
  if (DEMO_MODE && demoStrip) demoStrip.hidden = false;
  leadAvatar.innerHTML = xavonAvatarSVG();
  office = createOffice({
    world,
    viewport,
    confettiLayer,
    onRoomFocus: handleRoomFocus,
    onAgentPoke: handleAgentPoke
  });

  buildFloorChips();
  wireEvents();
  tickOfficeClock();
  window.setInterval(tickOfficeClock, 20000);

  // Make sure the initial tool exists.
  if (!getTool(state.toolId)) state.toolId = TOOLS[0].id;
  initOptions(getTool(state.toolId));

  selectDept('files', { initial: true });
  updateHud();
  gossipTicker();
}

boot();
