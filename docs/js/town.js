// Open Town — live town engine: input, pathfinding walk, NPCs, remote players, camera.

import {
  TS, WORLD_W, WORLD_H, BUILDINGS, PLAZA, SOCCER, CONSTRUCTIONS, STALLS, FOUNTAIN,
  getBuilding, findPath, nearestWalkable, tileCenter, pointBlocked, buildingAt, randomWalkableIn
} from './world.js';
import { drawPerson, drawTag, normalizeLook, PRESETS, SKINS, HAIRS, SHIRTS, PANTS } from './sprites.js';
import { buildWorldChunks } from './render.js';

const SPEED = 88;
const KEYMAP = { w: 'up', arrowup: 'up', s: 'down', arrowdown: 'down', a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right' };
const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const look = (o) => normalizeLook(o);

function makeWanderers() {
  const list = [];
  const add = (name, lk, tile, area, bubbles, speed = 28, extra = {}) => {
    const p = tileCenter(tile.x, tile.y);
    list.push({
      kind: 'npc', mode: 'wander', name, look: look(lk), x: p.x, y: p.y, dir: 'down', frame: 0, animT: 0,
      home: tile, area, bubbles, speed, path: [], wait: Math.random() * 2, bubble: '', bubbleUntil: 0,
      nextBubble: 2 + Math.random() * 4, nextThink: 0, mayor: false, ...extra
    });
  };
  add('Mayor Xavon', { skin: '#c98a5e', hair: '#2b1d14', shirt: '#b83a2e', pants: '#2b3a67', style: 'short' }, { x: 29, y: 24 }, { x: 26, y: 23, w: 9, h: 4 },
    ['WELCOME TO OPEN TOWN!', 'TRY OUR OPEN SOURCE TOOLS!', 'MABUHAY!', 'XAVON HQ IS OPEN!'], 24, { mayor: true });
  add('Maya', { ...PRESETS[1].look }, { x: 35, y: 27 }, { x: 25, y: 23, w: 15, h: 6 },
    ['PDF PLEASE!', 'ANG GANDA NG TOWN!', 'OPEN SOURCE FTW!', 'MAG-CONVERT TAYO!'], 30);
  add('Josh', { ...PRESETS[0].look, shirt: '#2563eb' }, { x: 27, y: 27 }, { x: 25, y: 23, w: 15, h: 6 },
    ['SAAN ANG FILES HALL?', 'WOW, PIXELS!', 'DITO MUNA TAYO!', 'GAMEBOY VIBES!'], 32);
  add('Lola Iska', { ...PRESETS[3].look }, { x: 38, y: 24 }, { x: 25, y: 23, w: 15, h: 5 },
    ['KUMUSTA, IHO!', 'ANG SAYA DITO!', 'MAY TINDAHAN BA?'], 20);
  add('Carlo', { ...PRESETS[4].look, style: 'cap' }, { x: 15, y: 19 }, { x: 13, y: 18, w: 10, h: 2 },
    ['FILES HALL DITO!', 'WORD TO PDF!', 'ANG BILIS!'], 30);
  add('Bea', { ...PRESETS[5].look, shirt: '#7357e8' }, { x: 46, y: 19 }, { x: 42, y: 18, w: 8, h: 2 },
    ['VIDEO HALL!', 'MOV TO MP4!', 'CUT! ACTION!'], 30);
  add('Kuya Dado', { skin: '#9c6238', hair: '#3b3f52', shirt: '#f2b134', pants: '#5b4636', style: 'bald' }, { x: 33, y: 29 }, { x: 26, y: 24, w: 13, h: 5 },
    ['SA SOCCER FIELD TAYO!', 'LARO TAYO!', 'GOAL!'], 34);
  return list;
}

function makeCrowd() {
  const list = [];
  for (const s of STALLS) {
    const p = tileCenter(s.keeper.x, s.keeper.y);
    const lk = s.sign === 'MERCH'
      ? { skin: '#c98a5e', hair: '#d9d9e0', shirt: '#8f5bd6', pants: '#5b4636', style: 'bun' }
      : { skin: '#9c6238', hair: '#2b1d14', shirt: '#f2b134', pants: '#2c2f38', style: 'cap' };
    list.push({
      kind: 'npc', mode: 'vendor', name: s.keeper.name, look: look(lk), x: p.x, y: p.y, dir: 'down', frame: 0,
      home: s.keeper, bubbles: ['BILI NA!', 'MURA LANG!', 'OPEN SOURCE!'], speed: 0, path: [], animT: Math.random() * 4,
      bubble: 'BILI NA!', bubbleUntil: 3, nextBubble: 3.5, nextThink: 0
    });
  }
  for (const site of CONSTRUCTIONS) {
    const spots = [{ x: site.buildX, y: site.buildY }, { x: site.buildX + 1, y: site.buildY + 1 }];
    spots.forEach((tile, i) => {
      const p = tileCenter(tile.x, tile.y);
      const lk = i === 0
        ? { skin: '#e8b48c', hair: '#4b2e1b', shirt: '#f2b134', pants: '#5b4636', style: 'bald' }
        : { skin: '#9c6238', hair: '#2b1d14', shirt: '#3fa34d', pants: '#2c2f38', style: 'cap' };
      list.push({
        kind: 'npc', mode: 'builder', name: i === 0 ? 'Berting' : 'Ompong', look: look(lk), x: p.x, y: p.y, dir: 'down',
        frame: 0, home: tile, speed: 0, path: [], animT: i * 1.7, hammer: 0, phase: i * 2.1,
        bubbles: ['COMING SOON!', 'OPEN SOURCE!', `${site.name.toUpperCase()} SOON!`], bubble: 'COMING SOON!',
        bubbleUntil: 3, nextBubble: 3.2 + i, nextThink: 0
      });
    });
  }
  return list;
}

function makeSoccer(field) {
  const roster = [
    ['Juan', { ...PRESETS[0].look, shirt: '#e4572e' }, { x: 38, y: 42 }],
    ['Migs', { ...PRESETS[4].look, shirt: '#2563eb' }, { x: 43, y: 41 }],
    ['Toti', { ...PRESETS[2].look, shirt: '#0f8f82' }, { x: 44, y: 44 }],
    ['Nica', { ...PRESETS[1].look, shirt: '#e05a8a', style: 'bun' }, { x: 39, y: 45 }]
  ];
  return roster.map(([name, lk, tile], i) => {
    const p = tileCenter(tile.x, tile.y);
    return {
      kind: 'npc', mode: 'soccer', name, look: look(lk), x: p.x, y: p.y, dir: 'down', frame: 0, animT: i,
      home: tile, field, speed: 36, path: [], bubble: '', bubbleUntil: 0, nextBubble: 4 + i, nextThink: 0, kickCool: 0
    };
  });
}

export function createTown(canvas, opts = {}) {
  const ctx = canvas.getContext('2d', { alpha: false });
  let chunks = buildWorldChunks();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { chunks = buildWorldChunks(); }).catch(() => {});
  }

  const player = {
    x: tileCenter(32, 25).x, y: tileCenter(32, 25).y, dir: 'down', frame: 0, animT: 0,
    look: normalizeLook(opts.look || PRESETS[0].look), name: opts.name || 'You'
  };
  const keys = new Set();
  const remotes = new Map();
  const bubbles = new Map();
  const npcs = [...makeWanderers(), ...makeCrowd(), ...makeSoccer()];
  const ball = { x: (SOCCER.x + 5) * TS, y: (SOCCER.y + 4) * TS, vx: 0, vy: 0, kickAt: -9 };
  const fieldBox = { x0: SOCCER.x * TS + 10, x1: (SOCCER.x + SOCCER.w) * TS - 10, y0: SOCCER.y * TS + 10, y1: (SOCCER.y + SOCCER.h) * TS - 8 };

  let path = [];
  let pathBuilding = null;
  let paused = false;
  let hint = null;
  let time = 0;
  let last = performance.now();
  let raf = 0;
  let destroyed = false;
  let zoom = 2.5;
  let camX = 0;
  let camY = 0;
  let camInit = false;
  const view = { w: 1, h: 1, dpr: 1 };

  function resize() {
    const w = canvas.clientWidth || window.innerWidth || 1;
    const h = canvas.clientHeight || window.innerHeight || 1;
    view.w = w;
    view.h = h;
    view.dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(w * view.dpr));
    canvas.height = Math.max(1, Math.round(h * view.dpr));
    zoom = w < 700 ? 2 : Math.min(3.2, Math.max(2, w / 520));
  }

  const tileOf = (x, y) => ({ x: Math.floor(x / TS), y: Math.floor(y / TS) });
  const canStand = (px, py) => !pointBlocked(px - 5, py - 5) && !pointBlocked(px + 5, py - 5) && !pointBlocked(px - 5, py) && !pointBlocked(px + 5, py);

  function setDirFromVec(dx, dy) {
    if (Math.abs(dx) > Math.abs(dy)) player.dir = dx < 0 ? 'left' : 'right';
    else player.dir = dy < 0 ? 'up' : 'down';
  }

  function movePlayer(dx, dy, dist) {
    const len = Math.hypot(dx, dy);
    if (len < 0.001) return false;
    const ux = dx / len;
    const uy = dy / len;
    const sx = ux * dist;
    const sy = uy * dist;
    let moved = false;
    if (sx !== 0 && canStand(player.x + sx, player.y)) { player.x += sx; moved = true; }
    if (sy !== 0 && canStand(player.x, player.y + sy)) { player.y += sy; moved = true; }
    if (moved) {
      setDirFromVec(ux, uy);
      player.animT += dist / 10;
      player.frame = Math.floor(player.animT) % 4;
      player.animT = player.animT % 1000;
    }
    return moved;
  }

  function walkToBuilding(id) {
    const b = getBuilding(id);
    if (!b) return false;
    const from = tileOf(player.x, player.y);
    const p = findPath(from, b.goal);
    if (!p) return false;
    path = p;
    pathBuilding = b;
    return true;
  }

  function tapAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const wx = camX + (clientX - rect.left) / zoom;
    const wy = camY + (clientY - rect.top) / zoom;
    const tx = Math.floor(wx / TS);
    const ty = Math.floor(wy / TS);
    const b = buildingAt(tx, ty);
    if (b) { walkToBuilding(b.id); return; }
    const target = nearestWalkable(tx, ty, 5);
    if (!target) return;
    const from = tileOf(player.x, player.y);
    const p = findPath(from, target);
    if (p && p.length) { path = p; pathBuilding = null; }
  }

  function interact() {
    if (paused) return false;
    const target = hint || (() => {
      for (const b of BUILDINGS) {
        const g = tileCenter(b.goal.x, b.goal.y);
        if (Math.hypot(g.x - player.x, g.y - player.y) < 22) return b;
      }
      return null;
    })();
    if (!target) return false;
    path = [];
    pathBuilding = null;
    if (opts.onEnter) opts.onEnter(target);
    return true;
  }

  // ── NPC logic ───────────────────────────────────────────────────────
  function updateWanderer(n, dt, t) {
    if (n.path.length) {
      const goal = tileCenter(n.path[0].x, n.path[0].y);
      const dx = goal.x - n.x;
      const dy = goal.y - n.y;
      const dist = Math.hypot(dx, dy);
      const step = n.speed * dt;
      if (dist <= step) { n.x = goal.x; n.y = goal.y; n.path.shift(); }
      else {
        n.x += (dx / dist) * step;
        n.y += (dy / dist) * step;
        n.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
      }
      n.animT += step / 9;
      n.frame = Math.floor(n.animT) % 4;
    } else {
      n.frame = 0;
      n.wait -= dt;
      if (n.wait <= 0) {
        const target = randomWalkableIn(n.area);
        if (target) {
          const from = tileOf(n.x, n.y);
          const p = findPath(from, target);
          if (p) { n.path = p; n.wait = 0.4; } else n.wait = 0.5;
        } else n.wait = 1;
      }
    }
    if (n.bubbles.length && t > n.nextBubble) {
      n.bubble = pick(n.bubbles);
      n.bubbleUntil = t + 2.6;
      n.nextBubble = t + 6 + Math.random() * 6;
    }
  }

  function updateCrowd(n, dt, t) {
    n.animT += dt;
    if (n.mode === 'builder') n.hammer = Math.sin(t * 9 + n.phase);
    if (t > n.nextBubble) {
      n.bubble = n.bubbles[(Math.floor(t / 3.4) + Math.floor(n.phase)) % n.bubbles.length];
      n.bubbleUntil = t + 2.4;
      n.nextBubble = t + 3.4;
    }
  }

  function updateSoccerAll(dt, t) {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    const fr = Math.pow(0.42, dt);
    ball.vx *= fr;
    ball.vy *= fr;
    if (ball.x < fieldBox.x0) { ball.x = fieldBox.x0; ball.vx = Math.abs(ball.vx) * 0.85; }
    if (ball.x > fieldBox.x1) { ball.x = fieldBox.x1; ball.vx = -Math.abs(ball.vx) * 0.85; }
    if (ball.y < fieldBox.y0) { ball.y = fieldBox.y0; ball.vy = Math.abs(ball.vy) * 0.85; }
    if (ball.y > fieldBox.y1) { ball.y = fieldBox.y1; ball.vy = -Math.abs(ball.vy) * 0.85; }

    for (const n of npcs) {
      if (n.mode !== 'soccer') continue;
      n.kickCool = Math.max(0, n.kickCool - dt);
      const dx = ball.x - n.x;
      const dy = ball.y - n.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 10 && n.kickCool <= 0 && t - ball.kickAt > 0.3) {
        const gx = Math.random() < 0.5 ? fieldBox.x0 + 2 : fieldBox.x1 - 2;
        const gy = fieldBox.y0 + 14 + Math.random() * (fieldBox.y1 - fieldBox.y0 - 28);
        const ang = Math.atan2(gy - ball.y, gx - ball.x) + (Math.random() - 0.5) * 0.5;
        const power = 75 + Math.random() * 55;
        ball.vx = Math.cos(ang) * power;
        ball.vy = Math.sin(ang) * power;
        ball.kickAt = t;
        n.kickCool = 0.8 + Math.random() * 0.5;
        n.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
        n.bubble = pick(['GOAL!', 'PASS!', 'SHOOT!']);
        n.bubbleUntil = t + 1.1;
      } else if (dist > 9) {
        const step = n.speed * dt;
        const tx = ball.x - (dx / (dist || 1)) * 4;
        const ty = ball.y - (dy / (dist || 1)) * 4;
        const ddx = tx - n.x;
        const ddy = ty - n.y;
        const dl = Math.hypot(ddx, ddy);
        if (dl > 0.5) {
          n.x += (ddx / dl) * Math.min(step, dl);
          n.y += (ddy / dl) * Math.min(step, dl);
          n.dir = Math.abs(ddx) > Math.abs(ddy) ? (ddx < 0 ? 'left' : 'right') : (ddy < 0 ? 'up' : 'down');
          n.animT += step / 8;
          n.frame = Math.floor(n.animT) % 4;
        }
        n.x = Math.min(fieldBox.x1, Math.max(fieldBox.x0, n.x));
        n.y = Math.min(fieldBox.y1, Math.max(fieldBox.y0, n.y));
      } else n.frame = 0;
    }
  }

  function updateRemotes(dt, t) {
    for (const [id, r] of remotes) {
      if (t - r.lastSeen > 16) { remotes.delete(id); continue; }
      const dx = r.tx - r.x;
      const dy = r.ty - r.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 160) { r.x = r.tx; r.y = r.ty; }
      else if (dist > 0.8) {
        const k = Math.min(1, dt * 9);
        r.x += dx * k;
        r.y += dy * k;
        r.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
        r.animT += Math.min(dist, 40 * dt) / 9;
        r.frame = Math.floor(r.animT) % 4;
        r.moving = true;
      } else { r.moving = false; r.frame = 0; }
    }
  }

  function updateHint() {
    let found = null;
    for (const b of BUILDINGS) {
      const g = tileCenter(b.goal.x, b.goal.y);
      if (Math.hypot(g.x - player.x, g.y - player.y) < 22) { found = b; break; }
    }
    if (found !== hint) {
      hint = found;
      if (opts.onHint) opts.onHint(found);
    }
  }

  function update(dt, t) {
    // manual keys override auto-walk
    let kx = 0;
    let ky = 0;
    for (const dir of keys) { kx += DIRV[dir][0]; ky += DIRV[dir][1]; }
    if (kx || ky) {
      if (path.length || pathBuilding) { path = []; pathBuilding = null; }
      movePlayer(kx, ky, SPEED * dt);
    } else if (path.length) {
      const goal = tileCenter(path[0].x, path[0].y);
      const dx = goal.x - player.x;
      const dy = goal.y - player.y;
      const dist = Math.hypot(dx, dy);
      const step = SPEED * dt;
      if (dist <= step) {
        player.x = goal.x; player.y = goal.y; path.shift();
        if (path.length) setDirFromVec(dx, dy);
      } else {
        movePlayer(dx, dy, step);
      }
    } else {
      if (!pathBuilding) player.frame = 0;
    }
    if (!path.length && pathBuilding) {
      const b = pathBuilding;
      pathBuilding = null;
      player.frame = 0;
      if (opts.onEnter) opts.onEnter(b);
    }

    for (const n of npcs) {
      if (n.mode === 'wander') updateWanderer(n, dt, t);
      else if (n.mode === 'soccer') { /* handled in updateSoccerAll */ }
      else updateCrowd(n, dt, t);
    }
    updateSoccerAll(dt, t);
    updateRemotes(dt, t);
    updateHint();
  }

  // ── Rendering ───────────────────────────────────────────────────────
  const nameTag = (e, t, fallback) => {
    let text = '';
    let bubbleStyle = false;
    const chat = bubbles.get(e.key);
    if (chat && chat.until > t) { text = chat.text; bubbleStyle = true; }
    else if (e.bubble && e.bubbleUntil > t) { text = e.bubble; bubbleStyle = true; }
    if (text) {
      drawTag(ctx, e.x, e.y - 30, text, { size: 5, bubble: true, border: bubbleStyle ? '#241a14' : undefined });
    } else if (fallback) {
      drawTag(ctx, e.x, e.y - 29, fallback, { size: 5 });
    }
  };

  function drawBall() {
    const bx = Math.round(ball.x);
    const by = Math.round(ball.y);
    ctx.fillStyle = 'rgba(18,14,10,0.3)';
    ctx.fillRect(bx - 3, by + 3, 7, 2);
    ctx.fillStyle = '#fffdf5';
    ctx.fillRect(bx - 3, by - 3, 6, 6);
    ctx.fillStyle = '#241a14';
    ctx.fillRect(bx - 3, by - 4, 5, 1);
    ctx.fillRect(bx - 4, by - 2, 1, 4);
    ctx.fillRect(bx + 2, by - 2, 1, 4);
    ctx.fillRect(bx - 3, by + 3, 5, 1);
    ctx.fillRect(bx - 1, by - 1, 2, 2);
    ctx.fillStyle = '#d8d2c0';
    ctx.fillRect(bx + 1, by + 1, 1, 1);
  }

  function drawFountainFx(t) {
    const cx = (FOUNTAIN.x + FOUNTAIN.w / 2) * TS;
    const cy = (FOUNTAIN.y + FOUNTAIN.h / 2) * TS + 3;
    ctx.fillStyle = '#d8f2ff';
    for (let i = 0; i < 3; i += 1) {
      const ph = (t * 1.8 + i * 0.37) % 1;
      ctx.globalAlpha = 1 - ph * 0.7;
      ctx.fillRect(cx - 1 + (i - 1) * 4 * ph, cy - 14 - ph * 9, 2, 3);
      ctx.fillRect(cx + 1 - (i - 1) * 4 * ph, cy - 12 - ph * 7, 1, 2);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i += 1) {
      const a = (Math.sin(t * 2.2 + i * 1.9) + 1) / 2;
      if (a < 0.35) continue;
      const px = cx - 12 + ((i * 11) % 24);
      const py = cy - 13 + ((i * 7) % 26);
      ctx.fillRect(px, py, 2, 1);
    }
  }

  function drawEntity(e) {
    const n = e.ref;
    const isPlayer = e.kind === 'player';
    const isRemote = e.kind === 'remote';
    const isNpc = e.kind === 'npc';
    const lk = isPlayer ? player.look : n.look;
    drawPerson(ctx, e.x, e.y, lk, isPlayer ? player.dir : (n.dir || 'down'), isPlayer ? player.frame : (n.frame || 0), {
      normalized: true, mayor: isNpc && n.mayor === true
    });
    if (isNpc && n.mode === 'builder') {
      const off = Math.round(n.hammer * 2);
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(Math.round(e.x) + 5, Math.round(e.y) - 14 - off, 2, 7);
      ctx.fillStyle = '#9aa0a6';
      ctx.fillRect(Math.round(e.x) + 4, Math.round(e.y) - 17 - off, 6, 4);
    }
  }

  function render(t) {
    const { w, h, dpr } = view;
    const vw = w / zoom;
    const vh = h / zoom;
    let txc = player.x - vw / 2;
    let tyc = player.y - vh / 2;
    txc = vw >= WORLD_W ? -(vw - WORLD_W) / 2 : Math.min(WORLD_W - vw, Math.max(0, txc));
    tyc = vh >= WORLD_H ? -(vh - WORLD_H) / 2 : Math.min(WORLD_H - vh, Math.max(0, tyc));
    if (!camInit) { camX = txc; camY = tyc; camInit = true; }
    else { camX += (txc - camX) * 0.16; camY += (tyc - camY) * 0.16; }

    // Camera culling: only paint what the screen is looking at, plus a small margin
    // for tall sprites and bubbles above heads.
    const vx0 = camX - 24;
    const vy0 = camY - 72;
    const vx1 = camX + vw + 24;
    const vy1 = camY + vh + 24;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#2f7d3a';
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.scale(zoom, zoom);
    ctx.translate(-camX, -camY);
    for (const c of chunks) {
      if (c.x < vx1 && c.x + c.w > vx0 && c.y < vy1 && c.y + c.h > vy0) ctx.drawImage(c.canvas, c.x, c.y);
    }
    const fcx = (FOUNTAIN.x + FOUNTAIN.w / 2) * TS;
    const fcy = (FOUNTAIN.y + FOUNTAIN.h / 2) * TS;
    if (fcx > vx0 - 32 && fcx < vx1 + 32 && fcy > vy0 - 32 && fcy < vy1 + 32) drawFountainFx(t);

    const list = [];
    const inView = (e) => e.x > vx0 && e.x < vx1 && e.y > vy0 && e.y < vy1;
    for (const n of npcs) if (inView(n)) list.push({ kind: 'npc', y: n.y, x: n.x, ref: n });
    for (const [id, r] of remotes) if (inView(r)) list.push({ kind: 'remote', y: r.y, x: r.x, ref: r, id });
    if (inView(ball)) list.push({ kind: 'ball', y: ball.y, x: ball.x, ref: ball });
    if (inView(player)) list.push({ kind: 'player', y: player.y, x: player.x, ref: player });
    list.sort((a, b) => a.y - b.y || a.x - b.x);

    for (const e of list) {
      if (e.kind === 'ball') drawBall();
      else drawEntity(e);
    }
    for (const e of list) {
      if (e.kind === 'player') {
        e.ref.key = 'self';
        nameTag({ key: 'self', x: player.x, y: player.y, bubble: '', bubbleUntil: 0 }, t, player.name);
      } else if (e.kind === 'remote') {
        const r = e.ref;
        nameTag({ key: e.id, x: r.x, y: r.y, bubble: '', bubbleUntil: 0 }, t, r.name);
      } else if (e.kind === 'npc') {
        const n = e.ref;
        const near = Math.hypot(n.x - player.x, n.y - player.y) < 190;
        nameTag({ key: null, x: n.x, y: n.y, bubble: n.bubble, bubbleUntil: n.bubbleUntil }, t, near ? n.name : '');
      }
    }
    ctx.restore();
  }

  function loop(now) {
    if (destroyed) return;
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (paused) return;
    time += dt;
    update(dt, time);
    render(time);
  }

  // ── Events ──────────────────────────────────────────────────────────
  const isTyping = (target) => {
    const el = target;
    return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
  };
  const onKeyDown = (e) => {
    if (paused || isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.toLowerCase();
    const dir = KEYMAP[key];
    if (dir) { e.preventDefault(); keys.add(dir); return; }
    if (key === 'e' || key === 'enter' || key === ' ') { e.preventDefault(); interact(); }
  };
  const onKeyUp = (e) => {
    const dir = KEYMAP[e.key.toLowerCase()];
    if (dir) keys.delete(dir);
  };
  const onBlur = () => keys.clear();
  const onPointerDown = (e) => {
    if (paused) return;
    if (e.button !== undefined && e.button !== 0) return;
    tapAt(e.clientX, e.clientY);
  };
  const onResize = () => resize();
  const onVis = () => { if (!document.hidden) last = performance.now(); };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVis);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  resize();
  last = performance.now();
  raf = requestAnimationFrame(loop);

  return {
    setLook(next) { player.look = normalizeLook(next); },
    setName(name) { player.name = String(name || 'Visitor').trim().slice(0, 16) || 'Visitor'; },
    setPaused(v) {
      paused = !!v;
      keys.clear();
      last = performance.now();
    },
    setKey(dir, on) {
      if (paused) return;
      if (on) keys.add(dir); else keys.delete(dir);
    },
    walkToBuilding,
    interact,
    getPos() { return { x: player.x, y: player.y, dir: player.dir }; },
    getHint() { return hint; },
    say(id, text) {
      const clean = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 28);
      if (!clean) return;
      bubbles.set(id, { text: clean, until: time + 4.5 });
    },
    remotes: {
      set(id, data) {
        if (!id || !data) return;
        const x = Number(data.x);
        const y = Number(data.y);
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        const cx = Math.min(WORLD_W - 8, Math.max(8, x));
        const cy = Math.min(WORLD_H - 8, Math.max(8, y));
        const r = remotes.get(id);
        if (r) {
          r.tx = cx; r.ty = cy;
          r.look = normalizeLook(data.look);
          r.name = String(data.name || 'Visitor').trim().slice(0, 16) || 'Visitor';
          r.lastSeen = time;
        } else {
          remotes.set(id, {
            x: cx, y: cy, tx: cx, ty: cy, look: normalizeLook(data.look), name: String(data.name || 'Visitor').trim().slice(0, 16) || 'Visitor',
            dir: 'down', frame: 0, animT: 0, moving: false, lastSeen: time
          });
        }
      },
      remove(id) { remotes.delete(id); bubbles.delete(id); },
      has(id) { return remotes.has(id); },
      clear() { remotes.clear(); }
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('pointerdown', onPointerDown);
    }
  };
}
