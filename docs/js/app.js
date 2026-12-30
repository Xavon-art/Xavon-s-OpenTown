// Open Town — client controller.
// Boots the pixel town, avatar customizer, building interiors, converter
// work orders, public chat and the Supabase Realtime lobby.

import { DEPARTMENTS, TOOLS, toolsForDept, getDept } from '../shared/catalog.js';
import { BUILDINGS } from './world.js';
import { createTown } from './town.js';
import { createRealtime } from './realtime.js';
import { createConverter } from './converter.js';
import {
  PRESETS, STYLES, SKINS, HAIRS, SHIRTS, PANTS,
  normalizeLook, drawPerson, drawAvatarPreview, drawTag
} from './sprites.js';

const $ = (id) => document.getElementById(id);
const PROFILE_KEY = 'opentown.profile.v1';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function cleanName(value) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, 16) || 'Visitor';
}

function loadStoredProfile() {
  try {
    const raw = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null');
    if (raw && raw.look) return { name: cleanName(raw.name), look: normalizeLook(raw.look) };
  } catch { /* private mode / bad json */ }
  return null;
}

function saveStoredProfile(p) {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify({ v: 1, name: p.name, look: p.look }));
  } catch { /* ignore */ }
}

const stored = loadStoredProfile();
let firstVisit = !stored;
let profile = stored || { name: 'Visitor', look: normalizeLook(PRESETS[0].look) };

/* ── Elements ──────────────────────────────────────────────── */

const el = {
  canvas: $('town-canvas'),
  netChip: $('net-chip'), netStatus: $('net-status'),
  onlineChip: $('online-chip'), onlineCount: $('online-count'),
  editAvatar: $('edit-avatar'), meAvatar: $('me-avatar'), meName: $('me-name'),
  chatToggle: $('chat-toggle'), chatBadge: $('chat-badge'),
  demoStrip: $('demo-strip'), serviceBar: $('service-bar'),
  interactPrompt: $('interact-prompt'), interactName: $('interact-name'),
  toast: $('toast'), mobileControls: $('mobile-controls'), btnAct: $('btn-act'),
  chatPanel: $('chat-panel'), chatOnline: $('chat-online'), chatClose: $('chat-close'),
  chatRoster: $('chat-roster'), chatLog: $('chat-log'), chatForm: $('chat-form'), chatInput: $('chat-input'),
  avatarModal: $('avatar-modal'), avatarKicker: $('avatar-kicker'), avatarTitle: $('avatar-title'),
  avatarName: $('avatar-name'), playerPreview: $('player-preview'), previewName: $('preview-name'),
  avatarPresets: $('avatar-presets'), styleRow: $('style-row'), skinRow: $('skin-row'),
  hairRow: $('hair-row'), shirtRow: $('shirt-row'), pantsRow: $('pants-row'),
  avatarCancel: $('avatar-cancel'), avatarSave: $('avatar-save'),
  interior: $('interior'), roomCanvas: $('room-canvas'), roomKicker: $('room-kicker'), roomName: $('room-name'),
  interiorClose: $('interior-close'), roomDialogue: $('room-dialogue'),
  hqPanel: $('hq-panel'), hqDepts: $('hq-depts'), converterRoot: $('converter')
};

/* ── Small state ───────────────────────────────────────────── */

const state = {
  avatarOpen: false,
  avatarMode: 'edit',
  interiorOpen: false,
  interiorBuilding: null,
  unread: 0,
  toastTimer: 0,
  dlgTimer: 0,
  netStatus: 'connecting',
  rosterOthers: new Map(),
  knownOthers: new Set(),
  rosterPrimed: false,
  posTimer: 0,
  rosterTimer: 0
};

let myUid = '';
let draftLook = normalizeLook(profile.look);
let draftName = '';

/* ── Helpers ───────────────────────────────────────────────── */

function showToast(text, ms = 2200) {
  if (!el.toast) return;
  el.toast.textContent = text;
  el.toast.hidden = false;
  clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => { el.toast.hidden = true; }, ms);
}

function setDialogue(speaker, text) {
  if (!el.roomDialogue) return;
  clearInterval(state.dlgTimer);
  const name = document.createElement('span');
  name.className = 'dlg-name';
  name.textContent = speaker || 'Open Town';
  const txt = document.createElement('span');
  txt.className = 'dlg-text';
  el.roomDialogue.replaceChildren(name, txt);
  const full = String(text || '');
  let i = 0;
  txt.textContent = '';
  state.dlgTimer = window.setInterval(() => {
    i = Math.min(full.length, i + 2);
    txt.textContent = full.slice(0, i);
    if (i >= full.length) clearInterval(state.dlgTimer);
  }, 15);
}

function drawMe() {
  drawAvatarPreview(el.meAvatar, profile.look, 4);
  el.meName.textContent = profile.name;
}

/* ── Service bar + HQ cards ────────────────────────────────── */

const ICONS = { hq: '🏛️', files: '🗂️', video: '🎬', audio: '🎧', download: '📥' };

function buildServiceBar() {
  el.serviceBar.replaceChildren();
  for (const b of BUILDINGS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'service-btn';
    btn.dataset.building = b.id;
    btn.style.setProperty('--svc', b.roof);
    const count = b.kind === 'dept' ? `${toolsForDept(b.dept).length} tools` : 'City Hall';
    btn.innerHTML = `<span class="service-ico" aria-hidden="true">${ICONS[b.id] || '🏠'}</span>` +
      `<span class="service-text"><strong>${esc(b.name)}</strong><small>${esc(count)}</small></span>`;
    btn.addEventListener('click', () => walkToBuilding(b.id));
    el.serviceBar.appendChild(btn);
  }
}

function buildHqDepts() {
  el.hqDepts.replaceChildren();
  for (const d of DEPARTMENTS) {
    const tools = toolsForDept(d.id);
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'hq-dept';
    card.dataset.dept = d.id;
    card.style.setProperty('--dept', d.color);
    card.style.setProperty('--dept-deep', d.deep);
    card.style.setProperty('--dept-soft', d.soft);
    card.innerHTML =
      `<span class="hq-dept-top"><span class="hq-dept-ico" aria-hidden="true">${ICONS[d.id] || '🏛️'}</span>` +
      `<span class="hq-dept-code">DEPT ${esc(d.code)}</span></span>` +
      `<strong>${esc(d.name)}</strong>` +
      `<small>${esc(d.tagline)}</small>` +
      `<span class="hq-dept-go">${tools.length} tools · Visit ${esc(d.short)} Hall →</span>`;
    card.addEventListener('click', () => {
      closeInterior(true);
      walkToBuilding(d.id);
    });
    el.hqDepts.appendChild(card);
  }
}

/* ── Avatar customizer ─────────────────────────────────────── */

function buildAvatarControls() {
  el.avatarPresets.replaceChildren();
  PRESETS.forEach((p, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-btn';
    btn.dataset.preset = String(i);
    btn.title = p.label;
    const c = document.createElement('canvas');
    c.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.textContent = p.label;
    btn.append(c, label);
    btn.addEventListener('click', () => {
      draftLook = normalizeLook(p.look);
      syncAvatarControls();
    });
    el.avatarPresets.appendChild(btn);
    drawAvatarPreview(c, p.look, 2);
  });

  const styleWrap = el.styleRow;
  styleWrap.replaceChildren();
  for (const s of STYLES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'swatch swatch-style';
    btn.dataset.style = s.id;
    btn.title = s.label;
    btn.textContent = s.label;
    btn.addEventListener('click', () => {
      draftLook = normalizeLook({ ...draftLook, style: s.id });
      syncAvatarControls();
    });
    styleWrap.appendChild(btn);
  }

  const colorRow = (wrap, colors, key) => {
    wrap.replaceChildren();
    for (const color of colors) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch swatch-color';
      btn.dataset.color = color;
      btn.style.setProperty('--sw', color);
      btn.title = color;
      btn.setAttribute('aria-label', `${key} ${color}`);
      btn.addEventListener('click', () => {
        draftLook = normalizeLook({ ...draftLook, [key]: color });
        syncAvatarControls();
      });
      wrap.appendChild(btn);
    }
  };
  colorRow(el.skinRow, SKINS, 'skin');
  colorRow(el.hairRow, HAIRS, 'hair');
  colorRow(el.shirtRow, SHIRTS, 'shirt');
  colorRow(el.pantsRow, PANTS, 'pants');
}

function refreshAvatarPreview() {
  drawAvatarPreview(el.playerPreview, draftLook, 4);
  el.previewName.textContent = cleanName(draftName);
}

function syncAvatarControls() {
  refreshAvatarPreview();
  el.avatarPresets.querySelectorAll('.preset-btn').forEach((btn, i) => {
    const p = PRESETS[i]?.look;
    const on = !!p && ['skin', 'hair', 'shirt', 'pants', 'style'].every((k) => p[k] === draftLook[k]);
    btn.classList.toggle('is-active', on);
  });
  el.styleRow.querySelectorAll('.swatch').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.style === draftLook.style);
  });
  const mark = (wrap, key) => wrap.querySelectorAll('.swatch').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.color === draftLook[key]);
  });
  mark(el.skinRow, 'skin'); mark(el.hairRow, 'hair'); mark(el.shirtRow, 'shirt'); mark(el.pantsRow, 'pants');
}

function openAvatarModal() {
  if (state.interiorOpen) return;
  state.avatarOpen = true;
  state.avatarMode = firstVisit ? 'first' : 'edit';
  draftLook = normalizeLook(profile.look);
  draftName = firstVisit ? '' : profile.name;
  el.avatarName.value = draftName;
  el.avatarKicker.textContent = firstVisit ? 'Welcome to Open Town' : 'Avatar workshop';
  el.avatarTitle.textContent = firstVisit ? 'Pick your avatar' : 'Customize your look';
  el.avatarCancel.hidden = firstVisit;
  el.avatarSave.textContent = firstVisit ? 'Enter Open Town' : 'Save avatar';
  syncAvatarControls();
  el.avatarModal.hidden = false;
  syncPause();
  if (!firstVisit && window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    window.setTimeout(() => el.avatarName.focus(), 50);
  }
}

function closeAvatarModal() {
  state.avatarOpen = false;
  el.avatarModal.hidden = true;
  syncPause();
}

function applyProfile() {
  town.setLook(profile.look);
  town.setName(profile.name);
  rt.setProfile({ name: profile.name, look: profile.look });
  drawMe();
  updateRosterUI();
}

function saveAvatar() {
  const name = cleanName(el.avatarName.value || draftName);
  profile = { name, look: normalizeLook(draftLook) };
  saveStoredProfile(profile);
  const wasFirst = firstVisit;
  firstVisit = false;
  closeAvatarModal();
  applyProfile();
  if (wasFirst) {
    showToast(`Welcome to Open Town, ${profile.name}!`, 3200);
    town.say('self', `Hi! I'm ${profile.name}!`);
    pushSystem(`Welcome to Open Town, ${profile.name}! Say hi to everyone.`);
  } else {
    showToast('Avatar saved!');
  }
}

/* ── Converter + interior room ─────────────────────────────── */

const DEPT_SPEAKER = { files: 'Mira', video: 'Nico', audio: 'Kai', download: 'Riku' };
const DEPT_GREET = {
  files: "Welcome to Files Hall! I'm Mira. What are we turning into paper today — a Word doc, a pile of images, maybe a PDF? Pick a service and the crew will handle it.",
  video: "Hey hey, Video Hall! I'm Nico. Drop a clip on the desk and we'll flip it to MP4, MP3 or a GIF. Nobody panic — mostly.",
  audio: "Welcome to Audio Hall! I'm Kai. Got a track that needs a new format? Choose a service and the crew will work their magic.",
  download: "Psst, over here at Download Dock! I'm Riku. Paste a YouTube or TikTok link and we'll fetch it clean — no watermark, promise."
};
const HQ_LINE = "Welcome to Xavon HQ, traveler! I'm Mayor Xavon. Tap a department below — or walk to any building in town — and my crew will take care of your files.";

const room = {
  mode: 'hq', dept: null, busy: false, work: null, t: 0, lastT: 0,
  raf: 0, running: false, celebrateUntil: 0, failUntil: 0, enterAt: 0
};
const roomCtx = el.roomCanvas ? el.roomCanvas.getContext('2d') : null;

let suppressLine = false;

const converter = createConverter(el.converterRoot, {
  onLine(text) {
    if (suppressLine || !state.interiorOpen) return;
    if (state.interiorBuilding?.kind === 'hq') return;
    setDialogue(currentSpeaker(), text);
  },
  onBusyChange(busy) {
    room.busy = !!busy;
    el.interior.dataset.busy = busy ? '1' : '0';
  },
  onWork(tool, dept) {
    room.busy = true;
    room.work = { toolId: tool.id, dept: dept.id, startedAt: performance.now() };
    room.celebrateUntil = 0;
    room.failUntil = 0;
  },
  onDone() {
    room.busy = false;
    room.work = null;
    room.celebrateUntil = performance.now() + 3800;
  },
  onFail() {
    room.busy = false;
    room.work = null;
    room.failUntil = performance.now() + 3200;
  }
});

function currentSpeaker() {
  if (room.mode === 'hq') return 'Mayor Xavon';
  return DEPT_SPEAKER[room.dept] || getDept(room.dept)?.crew?.[0] || 'Crew';
}

function enterBuilding(b) {
  if (!b || state.avatarOpen || state.interiorOpen) return;
  if (el.chatInput === document.activeElement) el.chatInput.blur();
  state.interiorOpen = true;
  state.interiorBuilding = b;
  room.t = 0; room.lastT = 0; room.celebrateUntil = 0; room.failUntil = 0; room.enterAt = performance.now();
  el.interior.hidden = false;
  el.interior.classList.remove('shake');
  el.interior.dataset.busy = '0';
  el.roomKicker.textContent = (b.role || 'Open Town').toUpperCase();
  el.roomName.textContent = b.name;
  el.interactPrompt.hidden = true;

  if (b.kind === 'hq') {
    room.mode = 'hq'; room.dept = null; room.busy = false; room.work = null;
    el.hqPanel.hidden = false;
    el.converterRoot.hidden = true;
    setDialogue('Mayor Xavon', HQ_LINE);
  } else {
    room.mode = 'dept'; room.dept = b.dept || 'files'; room.busy = false; room.work = null;
    el.hqPanel.hidden = true;
    el.converterRoot.hidden = false;
    suppressLine = true;
    converter.openDept(room.dept);
    suppressLine = false;
    setDialogue(DEPT_SPEAKER[room.dept] || 'Crew', DEPT_GREET[room.dept] || 'Welcome! What can we make for you today?');
  }
  syncPause();
  startRoomLoop();
}

function closeInterior(force = false) {
  if (!state.interiorOpen) return;
  if (converter.isBusy() && !force) {
    showToast('The crew is still working — hang tight!');
    el.interior.classList.remove('shake');
    void el.interior.offsetWidth;
    el.interior.classList.add('shake');
    return;
  }
  state.interiorOpen = false;
  state.interiorBuilding = null;
  el.interior.hidden = true;
  el.interior.classList.remove('shake');
  clearInterval(state.dlgTimer);
  stopRoomLoop();
  syncPause();
  updateHintPrompt(town.getHint());
}

function startRoomLoop() {
  if (room.running) return;
  room.running = true;
  room.lastT = performance.now();
  room.raf = requestAnimationFrame(roomFrame);
}

function stopRoomLoop() {
  room.running = false;
  cancelAnimationFrame(room.raf);
}

function roomFrame(now) {
  if (!state.interiorOpen || !roomCtx) { room.running = false; return; }
  const dt = Math.min(0.05, Math.max(0, (now - (room.lastT || now)) / 1000));
  room.lastT = now;
  room.t += dt;
  drawRoom(now);
  room.raf = requestAnimationFrame(roomFrame);
}

const CREW_LOOKS = [
  { skin: SKINS[0], hair: HAIRS[0], shirt: SHIRTS[0], pants: PANTS[0], style: 'short' },
  { skin: SKINS[1], hair: HAIRS[2], shirt: SHIRTS[2], pants: PANTS[1], style: 'long' },
  { skin: SKINS[2], hair: HAIRS[0], shirt: SHIRTS[4], pants: PANTS[2], style: 'cap' },
  { skin: SKINS[4], hair: HAIRS[5], shirt: SHIRTS[1], pants: PANTS[3], style: 'bun' },
  { skin: SKINS[5], hair: HAIRS[7], shirt: SHIRTS[5], pants: PANTS[4], style: 'short' }
].map(normalizeLook);

const DESK_LOOKS = {
  hq: normalizeLook({ skin: '#e8b48c', hair: '#2b1d14', shirt: '#b83a2e', pants: '#2c2f38', style: 'cap' }),
  files: normalizeLook({ skin: SKINS[1], hair: HAIRS[1], shirt: '#e4572e', pants: PANTS[0], style: 'bun' }),
  video: normalizeLook({ skin: SKINS[0], hair: HAIRS[5], shirt: '#7357e8', pants: PANTS[1], style: 'cap' }),
  audio: normalizeLook({ skin: SKINS[3], hair: HAIRS[0], shirt: '#0f8f82', pants: PANTS[3], style: 'short' }),
  download: normalizeLook({ skin: SKINS[2], hair: HAIRS[6], shirt: '#2563eb', pants: PANTS[0], style: 'long' })
};

function drawWindow(ctx, x, y) {
  ctx.fillStyle = '#7a5029';
  ctx.fillRect(x - 3, y - 3, 64, 52);
  ctx.fillStyle = '#9fe0f6';
  ctx.fillRect(x, y, 58, 46);
  ctx.fillStyle = '#d6f4ff';
  ctx.fillRect(x + 7, y + 9, 18, 5);
  ctx.fillRect(x + 12, y + 5, 10, 4);
  ctx.fillStyle = '#7a5029';
  ctx.fillRect(x + 27, y, 4, 46);
  ctx.fillRect(x, y + 21, 58, 4);
  ctx.fillStyle = '#5f3d1e';
  ctx.fillRect(x - 5, y + 47, 68, 4);
}

function drawPlant(ctx, x, baseY) {
  ctx.fillStyle = '#6f3a1f';
  ctx.fillRect(x - 8, baseY - 12, 16, 4);
  ctx.fillStyle = '#8a4b2a';
  ctx.fillRect(x - 7, baseY - 10, 14, 10);
  ctx.fillStyle = '#256c30';
  ctx.fillRect(x - 3, baseY - 28, 6, 18);
  ctx.fillRect(x - 11, baseY - 27, 9, 10);
  ctx.fillRect(x + 2, baseY - 25, 10, 8);
  ctx.fillStyle = '#3fa34d';
  ctx.fillRect(x - 8, baseY - 32, 12, 8);
  ctx.fillRect(x - 13, baseY - 24, 7, 6);
  ctx.fillRect(x + 4, baseY - 29, 7, 6);
}

function drawRoom(now) {
  if (!roomCtx) return;
  const ctx = roomCtx;
  const W = 480, H = 160;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.imageSmoothingEnabled = false;

  const hq = room.mode === 'hq';
  const dept = hq ? null : (getDept(room.dept) || DEPARTMENTS[0]);
  const accent = hq ? '#b83a2e' : dept.color;
  const accentDeep = hq ? '#7e2219' : dept.deep;
  const accentSoft = hq ? '#ffe9c9' : dept.soft;
  const t = room.t;
  const celebrating = room.celebrateUntil > now;
  const failing = room.failUntil > now;
  const busy = room.busy;

  // Wall + floor
  ctx.fillStyle = '#f4e8d2';
  ctx.fillRect(0, 0, W, 86);
  ctx.fillStyle = accentSoft;
  ctx.fillRect(0, 0, W, 12);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 12, W, 3);
  ctx.fillStyle = '#e6d3b3';
  ctx.fillRect(0, 70, W, 16);
  ctx.fillStyle = '#d6c09b';
  for (let x = 0; x < W; x += 24) ctx.fillRect(x, 70, 2, 16);
  ctx.fillStyle = '#b89d74';
  ctx.fillRect(0, 70, W, 2);
  ctx.fillRect(0, 85, W, 2);

  ctx.fillStyle = '#c58f55';
  ctx.fillRect(0, 86, W, H - 86);
  ctx.fillStyle = '#b27c45';
  for (let y = 100; y < H; y += 14) ctx.fillRect(0, y, W, 1);
  ctx.fillStyle = '#d09d63';
  for (let y = 100; y < H; y += 14) {
    for (let x = (((y / 14) | 0) % 2) * 28; x < W; x += 56) ctx.fillRect(x, y - 13, 1, 13);
  }

  // Rug
  ctx.fillStyle = accentDeep;
  ctx.fillRect(146, 116, 188, 38);
  ctx.fillStyle = accentSoft;
  ctx.fillRect(150, 120, 180, 30);
  ctx.fillStyle = accent;
  ctx.fillRect(154, 124, 172, 22);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(158, 128, 164, 2);

  // Windows, banner, clock
  drawWindow(ctx, 34, 26);
  drawWindow(ctx, 388, 26);
  ctx.fillStyle = accentDeep;
  ctx.fillRect(146, 14, 188, 38);
  ctx.fillStyle = accent;
  ctx.fillRect(149, 17, 182, 32);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff8e7';
  ctx.font = '5px Silkscreen, monospace';
  ctx.fillText('OPEN TOWN', 240, 24);
  ctx.font = '9px Silkscreen, monospace';
  ctx.fillStyle = '#241a14';
  ctx.fillText((hq ? 'XAVON HQ' : dept.name.toUpperCase()).slice(0, 17), 241, 36);
  ctx.fillStyle = '#fff8e7';
  ctx.fillText((hq ? 'XAVON HQ' : dept.name.toUpperCase()).slice(0, 17), 240, 35);

  // Clock
  ctx.fillStyle = '#7a5029';
  ctx.fillRect(350, 22, 22, 22);
  ctx.fillStyle = '#fff8e7';
  ctx.fillRect(352, 24, 18, 18);
  ctx.fillStyle = '#241a14';
  ctx.fillRect(360, 26, 2, 7);
  ctx.save();
  ctx.translate(361, 33);
  ctx.rotate((Math.floor(t / 6) % 12) * (Math.PI / 6));
  ctx.fillRect(-1, -6, 2, 6);
  ctx.restore();
  ctx.fillRect(360, 32, 3, 3);

  // Plants in the corners
  drawPlant(ctx, 20, 156);
  drawPlant(ctx, 460, 156);

  // Crew slots
  const crew = hq
    ? [{ name: 'Clerk', look: CREW_LOOKS[1] }, { name: 'Clerk', look: CREW_LOOKS[4] }]
    : (dept.crew || []).slice(0, 4).map((name, i) => ({ name, look: CREW_LOOKS[i % CREW_LOOKS.length] }));
  const slotList = crew.length <= 2
    ? [{ x: 92, y: 132 }, { x: 388, y: 132 }]
    : [{ x: 66, y: 132 }, { x: 112, y: 132 }, { x: 368, y: 132 }, { x: 414, y: 132 }];

  crew.forEach((member, i) => {
    const slot = slotList[i] || slotList[0];
    const px = slot.x;
    const bob = busy ? Math.abs(Math.sin(t * 9 + i * 1.7)) * 1.6 : 0;
    const hop = celebrating ? Math.abs(Math.sin(t * 10 + i * 1.2)) * 4 : 0;
    const py = slot.y - Math.round(hop);
    const sway = busy ? Math.sin(t * 6 + i) * 0.7 : 0;
    drawPerson(ctx, Math.round(px + sway), py - Math.round(bob), member.look, 'down', 0);

    // Tiny work desk + laptop
    ctx.fillStyle = '#9a6a3c';
    ctx.fillRect(px - 16, py - 8, 32, 5);
    ctx.fillStyle = '#7a5029';
    ctx.fillRect(px - 15, py - 3, 30, 5);
    ctx.fillStyle = '#2c2f38';
    ctx.fillRect(px + 4, py - 14, 9, 7);
    ctx.fillStyle = busy ? ((Math.floor(t * 8 + i) % 2) ? '#9be8ff' : '#6fd0f0') : '#4b5568';
    ctx.fillRect(px + 5, py - 13, 7, 4);

    // Speech bubble
    let text;
    if (failing) text = i % 2 ? 'OH NO!' : 'SOS!';
    else if (celebrating) text = 'YAY!';
    else if (busy) {
      const list = ['TYPE!', 'CLICK', 'SOS', 'HUSTLE', 'TYPE!', '...'];
      text = list[(Math.floor(t * 2.2) + i) % list.length];
    } else {
      const idle = hq ? ['WELCOME', 'PHONE', 'CHAT', 'BRB'] : ['zzz', 'PHONE', 'SNACK', 'CHAT'];
      text = idle[(i + Math.floor(t / 3)) % idle.length];
    }
    drawTag(ctx, px, py - 30 - Math.round(bob), text, { size: 5, bubble: true });

    // Sweat drop when stressed
    if (busy && i % 2 === 0) {
      const dy = (t * 18 + i * 9) % 10;
      ctx.fillStyle = '#7fd7ff';
      ctx.fillRect(px + 9, py - 25 + dy, 2, 3);
    }
  });

  // Desk NPC (speaker / Mayor)
  const deskLook = hq ? DESK_LOOKS.hq : (DESK_LOOKS[room.dept] || CREW_LOOKS[0]);
  const deskBob = busy ? Math.sin(t * 8) * 0.8 : 0;
  drawPerson(ctx, 240, 128 + Math.round(deskBob), deskLook, 'down', 0, hq ? { mayor: true } : undefined);

  // Central desk
  ctx.fillStyle = '#b07a45';
  ctx.fillRect(192, 114, 96, 12);
  ctx.fillStyle = '#8a5a30';
  ctx.fillRect(194, 126, 92, 16);
  ctx.fillStyle = '#6f4522';
  ctx.fillRect(194, 138, 92, 4);
  ctx.fillStyle = accent;
  ctx.fillRect(196, 126, 88, 2);
  ctx.fillStyle = '#f4e8d2';
  ctx.fillRect(219, 129, 42, 9);
  ctx.fillStyle = '#241a14';
  ctx.font = '5px Silkscreen, monospace';
  ctx.fillText(hq ? 'MAYOR' : String(dept.short).toUpperCase(), 240, 134);
  // desk clutter: paper + tiny plant
  ctx.fillStyle = '#fff8e7';
  ctx.fillRect(204, 118, 12, 7);
  ctx.fillStyle = '#d6c09b';
  ctx.fillRect(206, 120, 8, 1);
  ctx.fillRect(206, 122, 6, 1);
  ctx.fillStyle = '#3fa34d';
  ctx.fillRect(272, 112, 6, 8);
  ctx.fillStyle = '#8a4b2a';
  ctx.fillRect(271, 120, 8, 6);

  // Desk NPC status bubble
  let deskBubble;
  if (failing) deskBubble = 'OOPS!';
  else if (celebrating) deskBubble = 'DELIVERED!';
  else if (busy) deskBubble = (Math.floor(t * 2) % 2) ? 'TYPE TYPE' : 'CLICK CLICK';
  else deskBubble = hq ? 'ASK ME!' : 'HELLO!';
  drawTag(ctx, 240, 128 - (busy ? 30 : 32), deskBubble, { size: 5, bubble: true });

  // Player in the room
  drawPerson(ctx, 152, 148, profile.look, 'right', 0);
  drawTag(ctx, 152, 148 - 30, profile.name, { size: 5 });

  // Confetti when a job is done
  if (celebrating) {
    const colors = ['#e4572e', '#f2c14e', '#7357e8', '#3fa34d', '#0f8f82', '#e05a8a'];
    const age = 1 - Math.max(0, (room.celebrateUntil - now) / 3800);
    for (let i = 0; i < 46; i += 1) {
      const x = (i * 41 + Math.sin(t * 3 + i) * 14) % 468 + 6;
      const y = 74 + ((i * 29 + age * (118 + (i % 5) * 22)) % 80);
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(Math.round(x), Math.round(y), 3, 2);
    }
  }
}

/* ── Town + Hint + pause ───────────────────────────────────── */

const town = createTown(el.canvas, {
  look: profile.look,
  name: profile.name,
  onEnter: (b) => enterBuilding(b),
  onHint: (b) => updateHintPrompt(b)
});

function updateHintPrompt(b) {
  if (!b || state.avatarOpen || state.interiorOpen) {
    el.interactPrompt.hidden = true;
    return;
  }
  el.interactName.textContent = b.name;
  el.interactPrompt.hidden = false;
}

function syncPause() {
  const chatFocused = document.activeElement === el.chatInput;
  const paused = state.avatarOpen || state.interiorOpen || chatFocused;
  town.setPaused(paused);
  if (paused) el.interactPrompt.hidden = true;
  else updateHintPrompt(town.getHint());
}

function walkToBuilding(id) {
  if (state.avatarOpen || state.interiorOpen) return;
  if (document.activeElement === el.chatInput) el.chatInput.blur();
  syncPause();
  if (document.activeElement === el.chatInput) return;
  const b = BUILDINGS.find((x) => x.id === id);
  if (!b) return;
  const ok = town.walkToBuilding(id);
  if (!ok) {
    showToast("Hmm, I can't find a path there right now.");
    return;
  }
  el.interactPrompt.hidden = true;
  showToast(`Walking to ${b.name}…`, 1300);
}

/* ── Realtime lobby ────────────────────────────────────────── */

const startPos = town.getPos();
const rt = createRealtime({
  me: { name: profile.name, look: profile.look, x: startPos.x, y: startPos.y, dir: startPos.dir },
  onRoster: (list, uid) => handleRoster(list, uid),
  onChat: (msg) => handleIncomingChat(msg),
  onPos: (p) => handleRemotePos(p),
  onStatus: (s) => setNetStatus(s)
});
myUid = rt.uid;

const NET_LABEL = { online: 'Lobby live', local: 'Local mode', connecting: 'Connecting…' };

function setNetStatus(status) {
  state.netStatus = status;
  el.netChip.dataset.status = status;
  el.netStatus.textContent = NET_LABEL[status] || status;
  el.netChip.title = status === 'online'
    ? 'Connected to the Open Town lobby (Supabase Realtime)'
    : status === 'local'
      ? 'Lobby unreachable — playing in local single-player mode'
      : 'Connecting to the Open Town lobby…';
  if (status !== 'online') {
    state.rosterOthers.clear();
    state.knownOthers.clear();
    state.rosterPrimed = false;
    town.remotes.clear();
    updateRosterUI();
  }
}

function handleRoster(list, uid) {
  if (uid) myUid = uid;
  const others = (Array.isArray(list) ? list : []).filter((u) => u && u.id && u.id !== myUid);
  const nextIds = new Set(others.map((u) => u.id));

  if (state.rosterPrimed) {
    for (const u of others) {
      if (!state.knownOthers.has(u.id)) pushSystem(`${u.name} walked into town.`);
    }
    for (const id of state.knownOthers) {
      if (!nextIds.has(id)) {
        const old = state.rosterOthers.get(id);
        pushSystem(`${old?.name || 'Someone'} left town.`);
      }
    }
  }
  state.rosterPrimed = true;
  state.knownOthers = nextIds;

  const nextMap = new Map();
  for (const u of others) {
    const prev = state.rosterOthers.get(u.id) || {};
    nextMap.set(u.id, { ...prev, ...u });
  }
  for (const id of [...state.rosterOthers.keys()]) {
    if (!nextMap.has(id)) town.remotes.remove(id);
  }
  state.rosterOthers = nextMap;
  for (const [id, u] of state.rosterOthers) town.remotes.set(id, u);
  updateRosterUI();
}

function handleRemotePos(p) {
  if (!p || !p.id || p.id === myUid) return;
  const prev = state.rosterOthers.get(p.id) || {};
  const next = { ...prev, ...p };
  state.rosterOthers.set(p.id, next);
  town.remotes.set(p.id, next);
}

function rosterAll() {
  const all = [{ id: myUid || 'self', name: profile.name, look: profile.look, self: true }];
  for (const u of state.rosterOthers.values()) all.push(u);
  return all;
}

function updateRosterUI() {
  const all = rosterAll();
  el.onlineCount.textContent = String(all.length);
  el.chatOnline.textContent = `${all.length} online`;
  el.chatRoster.replaceChildren();
  for (const u of all) {
    const chip = document.createElement('span');
    chip.className = 'roster-chip' + (u.self ? ' is-me' : '');
    const dot = document.createElement('span');
    dot.className = 'roster-dot';
    dot.style.background = normalizeLook(u.look).shirt;
    const nm = document.createElement('span');
    nm.textContent = u.self ? `${u.name} (you)` : u.name;
    chip.append(dot, nm);
    el.chatRoster.appendChild(chip);
  }
}

/* ── Chat ──────────────────────────────────────────────────── */

function scrollChat() {
  el.chatLog.scrollTop = el.chatLog.scrollHeight;
}

function updateBadge() {
  const show = state.unread > 0 && el.chatPanel.hidden;
  el.chatBadge.hidden = !show;
  el.chatBadge.textContent = state.unread > 9 ? '9+' : String(state.unread);
}

function appendChat(msg) {
  const row = document.createElement('div');
  if (msg.system) {
    row.className = 'chat-msg system';
    row.textContent = msg.text;
  } else {
    row.className = 'chat-msg' + (msg.mine ? ' is-mine' : '');
    const av = document.createElement('span');
    av.className = 'chat-av';
    av.style.background = normalizeLook(msg.look).shirt;
    av.setAttribute('aria-hidden', 'true');
    av.textContent = String(msg.name || '?').slice(0, 1).toUpperCase();
    const body = document.createElement('div');
    body.className = 'chat-body';
    const head = document.createElement('div');
    head.className = 'chat-meta';
    const who = document.createElement('strong');
    who.textContent = msg.mine ? `${msg.name} (you)` : msg.name;
    const time = document.createElement('span');
    time.textContent = new Date(msg.ts || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    head.append(who, time);
    const text = document.createElement('p');
    text.textContent = msg.text;
    body.append(head, text);
    row.append(av, body);
  }
  el.chatLog.appendChild(row);
  while (el.chatLog.children.length > 120) el.chatLog.removeChild(el.chatLog.firstChild);
  if (!el.chatPanel.hidden) scrollChat();
}

function pushSystem(text) {
  appendChat({ system: true, text });
}

function handleIncomingChat(msg) {
  appendChat(msg);
  town.say(msg.id, msg.text);
  if (el.chatPanel.hidden) {
    state.unread += 1;
    updateBadge();
  }
}

function openChat() {
  el.chatPanel.hidden = false;
  el.chatToggle.setAttribute('aria-expanded', 'true');
  state.unread = 0;
  updateBadge();
  scrollChat();
  el.chatInput.focus({ preventScroll: true });
  syncPause();
}

function closeChat() {
  el.chatPanel.hidden = true;
  el.chatToggle.setAttribute('aria-expanded', 'false');
  if (document.activeElement === el.chatInput) el.chatInput.blur();
  syncPause();
}

/* ── Event wiring ──────────────────────────────────────────── */

function bindEvents() {
  // Avatar modal
  el.editAvatar.addEventListener('click', () => openAvatarModal());
  el.avatarCancel.addEventListener('click', () => { if (!firstVisit) closeAvatarModal(); });
  el.avatarSave.addEventListener('click', saveAvatar);
  el.avatarName.addEventListener('input', () => {
    draftName = el.avatarName.value;
    el.previewName.textContent = cleanName(draftName);
  });
  el.avatarName.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); saveAvatar(); }
  });

  // HUD
  el.chatToggle.addEventListener('click', () => { if (el.chatPanel.hidden) openChat(); else closeChat(); });
  el.chatClose.addEventListener('click', closeChat);
  el.chatInput.addEventListener('focus', syncPause);
  el.chatInput.addEventListener('blur', syncPause);
  el.chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = el.chatInput.value.trim();
    if (!text) return;
    const msg = rt.sendChat(text);
    if (!msg) return;
    el.chatInput.value = '';
    appendChat(msg);
    town.say('self', msg.text);
    el.chatInput.focus({ preventScroll: true });
    scrollChat();
  });

  // Interaction prompt + interior close
  el.interactPrompt.addEventListener('click', () => town.interact());
  el.interiorClose.addEventListener('click', () => closeInterior());

  // Mobile controls
  document.querySelectorAll('.dpad-btn').forEach((btn) => {
    const dir = btn.dataset.dir;
    const down = (e) => {
      e.preventDefault();
      try { btn.setPointerCapture?.(e.pointerId); } catch { /* ignore */ }
      btn.classList.add('is-down');
      town.setKey(dir, true);
    };
    const up = () => {
      btn.classList.remove('is-down');
      town.setKey(dir, false);
    };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('lostpointercapture', up);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  });
  el.btnAct.addEventListener('click', (e) => { e.preventDefault(); town.interact(); });

  // Escape closes the top-most layer
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (state.avatarOpen) {
      if (!firstVisit) closeAvatarModal();
      return;
    }
    if (state.interiorOpen) { closeInterior(); return; }
    if (!el.chatPanel.hidden) closeChat();
  });

  window.addEventListener('beforeunload', () => {
    clearInterval(state.posTimer);
    clearInterval(state.rosterTimer);
    rt.destroy();
  });
}

/* ── Boot ──────────────────────────────────────────────────── */

buildServiceBar();
buildHqDepts();
buildAvatarControls();
bindEvents();

drawMe();
updateRosterUI();
pushSystem('Welcome to Open Town! Be kind, share files, and say hi to the townsfolk.');
if (document.documentElement.dataset.mode === 'demo') el.demoStrip.hidden = false;
setNetStatus(rt.getStatus());
if (rt.getStatus() === 'online') setNetStatus('online');
updateHintPrompt(town.getHint());

if (firstVisit) {
  town.setPaused(true);
  openAvatarModal();
}

// Broadcast our position (throttled inside realtime) and keep idle players alive.
state.posTimer = window.setInterval(() => {
  const pos = town.getPos();
  rt.updatePos({
    x: pos.x,
    y: pos.y,
    dir: pos.dir,
    b: state.interiorOpen && state.interiorBuilding ? state.interiorBuilding.id : ''
  });
  rt.flushPos();
}, 120);

state.rosterTimer = window.setInterval(() => {
  if (!state.rosterOthers.size) return;
  for (const [id, u] of state.rosterOthers) town.remotes.set(id, u);
}, 3000);

if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => {
    if (state.interiorOpen) drawRoom(performance.now());
  }).catch(() => {});
}
