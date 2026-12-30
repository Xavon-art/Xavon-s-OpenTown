// Open Town — static world renderer (drawn once into an offscreen canvas).

import {
  TS, MAP_W, MAP_H, WORLD_W, WORLD_H, BUILDINGS, PATHS, PLAZA, FOUNTAIN, LAKE, SOCCER,
  STALLS, CONSTRUCTIONS, TREES, isBlockedTile
} from './world.js';

const INK = '#241a14';

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const inRect = (tx, ty, r) => tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h;
const pathSet = new Set();
for (const r of PATHS) for (let y = r.y; y < r.y + r.h; y += 1) for (let x = r.x; x < r.x + r.w; x += 1) pathSet.add(`${x},${y}`);
const isPath = (x, y) => pathSet.has(`${x},${y}`);
const isTree = new Set(TREES.map(([x, y]) => `${x},${y}`));

function paved(x, y) {
  if (isPath(x, y) || isTree.has(`${x},${y}`)) return true;
  if (inRect(x, y, PLAZA) || inRect(x, y, SOCCER)) return true;
  if (inRect(x, y, LAKE) || (y === LAKE.sandY && x >= LAKE.sandX && x < LAKE.sandX + LAKE.sandW)) return true;
  if (y >= LAKE.y && y < LAKE.y + LAKE.sandH && (x === LAKE.sandX || x === LAKE.sandX + LAKE.sandW - 1)) return true;
  for (const c of CONSTRUCTIONS) if (inRect(x, y, c)) return true;
  for (const b of BUILDINGS) if (inRect(x, y, b)) return true;
  return false;
}

function drawGround(ctx) {
  for (let ty = 0; ty < MAP_H; ty += 1) {
    for (let tx = 0; tx < MAP_W; tx += 1) {
      ctx.fillStyle = (tx + ty) % 2 ? '#79c24c' : '#73ba47';
      ctx.fillRect(tx * TS, ty * TS, TS, TS);
    }
  }
  const rand = rng(77);
  for (let i = 0; i < 2600; i += 1) {
    const tx = Math.floor(rand() * MAP_W);
    const ty = Math.floor(rand() * MAP_H);
    if (paved(tx, ty)) continue;
    const px = tx * TS + Math.floor(rand() * 14);
    const py = ty * TS + Math.floor(rand() * 12) + 2;
    const r = rand();
    if (r < 0.55) {
      ctx.fillStyle = '#5ea53a';
      ctx.fillRect(px, py, 1, 3);
      ctx.fillRect(px + 2, py + 1, 1, 2);
    } else if (r < 0.8) {
      ctx.fillStyle = rand() < 0.5 ? '#f7f1df' : '#f2c14e';
      ctx.fillRect(px, py, 2, 2);
      ctx.fillStyle = '#5ea53a';
      ctx.fillRect(px, py + 2, 1, 2);
    } else {
      ctx.fillStyle = '#8ad35f';
      ctx.fillRect(px, py, 3, 1);
    }
  }
}

function drawPaths(ctx) {
  for (const key of pathSet) {
    const [tx, ty] = key.split(',').map(Number);
    const x = tx * TS;
    const y = ty * TS;
    ctx.fillStyle = '#ead8a4';
    ctx.fillRect(x, y, TS, TS);
    ctx.fillStyle = 'rgba(190,160,100,0.35)';
    if (!isPath(tx, ty - 1)) ctx.fillRect(x, y, TS, 2);
    if (!isPath(tx, ty + 1)) ctx.fillRect(x, y + TS - 2, TS, 2);
    if (!isPath(tx - 1, ty)) ctx.fillRect(x, y, 2, TS);
    if (!isPath(tx + 1, ty)) ctx.fillRect(x + TS - 2, y, 2, TS);
  }
  const rand = rng(31);
  for (const key of pathSet) {
    const [tx, ty] = key.split(',').map(Number);
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = rand() < 0.5 ? '#d8bf88' : '#f4e7bd';
      ctx.fillRect(tx * TS + 2 + Math.floor(rand() * 12), ty * TS + 3 + Math.floor(rand() * 10), 2, 1);
    }
  }
}

function drawPlaza(ctx) {
  for (let ty = PLAZA.y; ty < PLAZA.y + PLAZA.h; ty += 1) {
    for (let tx = PLAZA.x; tx < PLAZA.x + PLAZA.w; tx += 1) {
      const x = tx * TS;
      const y = ty * TS;
      ctx.fillStyle = (tx + ty) % 2 ? '#eaddc3' : '#e4d6b9';
      ctx.fillRect(x, y, TS, TS);
      ctx.fillStyle = 'rgba(160,135,95,0.32)';
      ctx.fillRect(x, y + TS - 1, TS, 1);
      ctx.fillRect(x + TS - 1, y, 1, TS);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(x + 2, y + 2, 3, 1);
    }
  }
  ctx.fillStyle = '#c9b48c';
  const px = PLAZA.x * TS;
  const py = PLAZA.y * TS;
  const pw = PLAZA.w * TS;
  const ph = PLAZA.h * TS;
  ctx.fillRect(px, py, pw, 2);
  ctx.fillRect(px, py + ph - 2, pw, 2);
  ctx.fillRect(px, py, 2, ph);
  ctx.fillRect(px + pw - 2, py, 2, ph);
}

function drawLake(ctx) {
  const sand = '#efdca3';
  const sY = LAKE.sandY * TS;
  for (let tx = LAKE.sandX; tx < LAKE.sandX + LAKE.sandW; tx += 1) {
    ctx.fillStyle = sand;
    ctx.fillRect(tx * TS, sY, TS, TS);
  }
  for (let ty = LAKE.y; ty < LAKE.y + LAKE.sandH; ty += 1) {
    ctx.fillStyle = sand;
    ctx.fillRect(LAKE.sandX * TS, ty * TS, TS, TS);
    ctx.fillRect((LAKE.sandX + LAKE.sandW - 1) * TS, ty * TS, TS, TS);
  }
  const rand = rng(9);
  for (let i = 0; i < 90; i += 1) {
    const tx = LAKE.sandX + Math.floor(rand() * LAKE.sandW);
    const ty = LAKE.sandY + Math.floor(rand() * LAKE.sandH);
    ctx.fillStyle = rand() < 0.5 ? '#e0c98c' : '#f7e8bd';
    ctx.fillRect(tx * TS + Math.floor(rand() * 13), ty * TS + Math.floor(rand() * 13), 2, 1);
  }
  for (let ty = LAKE.y; ty < LAKE.y + LAKE.h; ty += 1) {
    for (let tx = LAKE.x; tx < LAKE.x + LAKE.w; tx += 1) {
      const x = tx * TS;
      const y = ty * TS;
      ctx.fillStyle = (tx + ty) % 2 ? '#3f9bd8' : '#3a92cf';
      ctx.fillRect(x, y, TS, TS);
      if (!inRect(tx, ty - 1, LAKE)) { ctx.fillStyle = '#2d78b6'; ctx.fillRect(x, y, TS, 2); }
      if (!inRect(tx, ty + 1, LAKE)) { ctx.fillStyle = '#2d78b6'; ctx.fillRect(x, y + TS - 2, TS, 2); }
      if (!inRect(tx - 1, ty, LAKE)) { ctx.fillStyle = '#2d78b6'; ctx.fillRect(x, y, 2, TS); }
      if (!inRect(tx + 1, ty, LAKE)) { ctx.fillStyle = '#2d78b6'; ctx.fillRect(x + TS - 2, y, 2, TS); }
      if ((tx * 3 + ty * 5) % 4 === 0) {
        ctx.fillStyle = '#7cc4ee';
        ctx.fillRect(x + 3, y + 5 + ((tx + ty) % 3), 7, 1);
        ctx.fillRect(x + 6, y + 6 + ((tx + ty) % 3), 6, 1);
      }
    }
  }
}

function drawSoccer(ctx) {
  const x0 = SOCCER.x * TS;
  const y0 = SOCCER.y * TS;
  const w = SOCCER.w * TS;
  const h = SOCCER.h * TS;
  for (let ty = SOCCER.y; ty < SOCCER.y + SOCCER.h; ty += 1) {
    ctx.fillStyle = (ty - SOCCER.y) % 2 ? '#55aa50' : '#4ea14a';
    ctx.fillRect(x0, ty * TS, w, TS);
  }
  ctx.fillStyle = '#f4f1e6';
  const lx = x0 + 8;
  const rx = x0 + w - 8;
  const ty0 = y0 + 8;
  const by0 = y0 + h - 4;
  const lw = 2;
  ctx.fillRect(lx, ty0, rx - lx, lw);
  ctx.fillRect(lx, by0, rx - lx, lw);
  ctx.fillRect(lx, ty0, lw, by0 - ty0);
  ctx.fillRect(rx - lw, ty0, lw, by0 - ty0);
  const cx = x0 + w / 2;
  const cy = y0 + (h - 4) / 2 + 2;
  ctx.fillRect(cx - 1, ty0, 2, by0 - ty0);
  ctx.strokeStyle = '#f4f1e6';
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - 14, cy - 14, 28, 28);
  ctx.strokeRect(lx, cy - 22, 22, 44);
  ctx.strokeRect(rx - 22, cy - 22, 22, 44);
  ctx.fillStyle = '#fffdf5';
  ctx.fillRect(lx - 6, cy - 9, 3, 18);
  ctx.fillRect(rx + 3, cy - 9, 3, 18);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(lx - 6, cy - 9, 1, 18);
  ctx.fillRect(rx + 5, cy - 9, 1, 18);
}

function drawConstruction(ctx, site) {
  const x0 = site.x * TS;
  const y0 = site.y * TS;
  const w = site.w * TS;
  const h = site.h * TS;
  ctx.fillStyle = '#cba46d';
  ctx.fillRect(x0, y0, w, h);
  ctx.fillStyle = '#bc9460';
  for (let i = 0; i < 14; i += 1) ctx.fillRect(x0 + ((i * 37) % (w - 6)), y0 + 6 + ((i * 23) % (h - 12)), 4, 2);
  // concrete slab + bricks
  ctx.fillStyle = '#d6ccb8';
  ctx.fillRect(x0 + 8, y0 + 32, w - 16, 30);
  ctx.fillStyle = '#b85a3c';
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 9; c += 1) {
      ctx.fillStyle = (r + c) % 2 ? '#b85a3c' : '#a54c31';
      ctx.fillRect(x0 + 12 + c * 9 + (r % 2 ? 4 : 0), y0 + 46 + r * 6, 8, 5);
    }
  }
  // scaffold poles
  ctx.fillStyle = '#8a5a2b';
  for (const px of [x0 + 10, x0 + w - 14]) ctx.fillRect(px, y0 + 26, 4, 46);
  ctx.fillRect(x0 + 8, y0 + 34, w - 16, 3);
  ctx.fillRect(x0 + 8, y0 + 56, w - 16, 3);
  ctx.fillStyle = '#b98a4a';
  ctx.fillRect(x0 + 14, y0 + 38, 2, 20);
  ctx.fillRect(x0 + w - 18, y0 + 38, 2, 20);
  // fence
  ctx.fillStyle = '#7a4a21';
  for (let px = x0; px < x0 + w; px += 12) {
    ctx.fillRect(px, y0 + h - 12, 4, 12);
    ctx.fillRect(px, y0 + 2, 4, 8);
  }
  ctx.fillRect(x0, y0 + h - 9, w, 3);
  ctx.fillRect(x0, y0 + 6, w, 3);
  // signboard
  const sw = 80;
  const sx = x0 + (w - sw) / 2;
  const sy = y0 + 3;
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(sx, sy, sw, 26);
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(sx, sy, sw, 2);
  ctx.fillRect(sx, sy + 24, sw, 2);
  ctx.fillRect(sx, sy, 2, 26);
  ctx.fillRect(sx + sw - 2, sy, 2, 26);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f2c14e';
  ctx.font = '700 6px Silkscreen, monospace';
  ctx.fillText(site.name.toUpperCase(), sx + sw / 2, sy + 9);
  ctx.fillStyle = '#fff7e0';
  ctx.font = '400 5px Silkscreen, monospace';
  ctx.fillText(site.sub, sx + sw / 2, sy + 18);
}

function drawTree(ctx, tx, ty) {
  const cx = tx * TS + 8;
  const base = ty * TS + 14;
  ctx.fillStyle = 'rgba(18,14,10,0.22)';
  ctx.fillRect(cx - 9, base - 2, 18, 4);
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(cx - 2, base - 9, 4, 9);
  ctx.fillStyle = '#5d3717';
  ctx.fillRect(cx, base - 8, 2, 8);
  const layers = [
    [-10, -24, 20, 7, '#2f7d3a'],
    [-12, -19, 24, 8, '#368a41'],
    [-9, -13, 18, 7, '#2f7d3a'],
    [-8, -25, 7, 3, '#57b85a'],
    [-5, -20, 6, 2, '#57b85a'],
    [2, -17, 4, 2, '#2a6f34']
  ];
  for (const [dx, dy, w, h, color] of layers) {
    ctx.fillStyle = color;
    ctx.fillRect(cx + dx, base + dy, w, h);
  }
}

function drawStall(ctx, stall) {
  const x = stall.x * TS;
  const y = stall.y * TS;
  ctx.fillStyle = 'rgba(18,14,10,0.22)';
  ctx.fillRect(x - 2, y + 15, 36, 4);
  // awning
  for (let i = 0; i < 7; i += 1) {
    ctx.fillStyle = i % 2 ? '#fffdf5' : stall.color;
    ctx.fillRect(x - 3 + i * 6, y - 4, 6, 10);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(x - 3, y + 4, 42, 2);
  // counter
  ctx.fillStyle = '#a8642f';
  ctx.fillRect(x, y + 8, 32, 16);
  ctx.fillStyle = '#c47a3c';
  ctx.fillRect(x + 2, y + 9, 28, 6);
  ctx.fillStyle = '#7a4520';
  ctx.fillRect(x, y + 21, 32, 3);
  ctx.fillRect(x + 1, y + 24, 3, 5);
  ctx.fillRect(x + 28, y + 24, 3, 5);
  // goods
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(x + 5, y + 6, 4, 4);
  ctx.fillStyle = '#e4572e';
  ctx.fillRect(x + 11, y + 6, 4, 4);
  ctx.fillStyle = '#3fa34d';
  ctx.fillRect(x + 17, y + 6, 4, 4);
  // sign
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(x + 3, y + 12, 26, 8);
  ctx.fillStyle = '#fff7e0';
  ctx.font = '400 5px Silkscreen, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(stall.sign, x + 16, y + 16.5);
}

function drawWindow(ctx, wx, wy, w, h) {
  const f = 2;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(wx - f, wy - f, w + f * 2, h + f * 2);
  ctx.fillStyle = '#8ad4f0';
  ctx.fillRect(wx, wy, w, h);
  ctx.fillStyle = '#b9e8fa';
  ctx.fillRect(wx + 1, wy + 1, w - 2, 3);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillRect(wx + 3, wy + 4, 2, 8);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(wx + w / 2 - 1, wy, 2, h);
  ctx.fillRect(wx, wy + h / 2 - 1, w, 2);
  ctx.fillStyle = '#b9a58a';
  ctx.fillRect(wx - 4, wy + h + f, w + 8, 2);
}

function drawBuilding(ctx, b) {
  const bx = b.x * TS;
  const by = b.y * TS;
  const bw = b.w * TS;
  const bh = b.h * TS;
  const roofH = Math.round(bh * 0.56);
  const wallY = by + roofH;
  const wallH = bh - roofH;
  const doorCx = bx + (b.doorX - b.x + 0.5) * TS;

  // ground shadow
  ctx.fillStyle = 'rgba(18,14,10,0.2)';
  ctx.fillRect(bx + 6, by + bh - 2, bw + 4, 6);

  // walls
  ctx.fillStyle = b.wall;
  ctx.fillRect(bx, wallY, bw, wallH);
  ctx.fillStyle = b.wallShade;
  ctx.fillRect(bx + bw - 14, wallY, 14, wallH);
  ctx.fillRect(bx, by + bh - 5, bw, 5);
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let i = 0; i < 24; i += 1) {
    ctx.fillRect(bx + 4 + ((i * 29) % (bw - 10)), wallY + 12 + ((i * 17) % (wallH - 16)), 3, 2);
  }

  // roof bands (pixel pyramid)
  const insets = [20, 13, 6, -1, -6];
  const bands = insets.length - 1;
  for (let i = 0; i < bands; i += 1) {
    const y0 = by + Math.round((i * roofH) / bands);
    const y1 = by + Math.round(((i + 1) * roofH) / bands);
    ctx.fillStyle = i % 2 ? b.roof : b.roofDark;
    ctx.fillRect(bx + insets[i], y0, bw - insets[i] * 2, y1 - y0);
    ctx.fillStyle = i % 2 ? b.roofDark : b.roof;
    ctx.fillRect(bx + insets[i] + 3, y0 + 2, bw - (insets[i] + 3) * 2, y1 - y0 - 4);
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    for (let sx = bx + insets[i] + 8; sx < bx + bw - insets[i] - 6; sx += 12) {
      ctx.fillRect(sx, y0 + 4, 1, Math.max(2, y1 - y0 - 8));
    }
  }
  // ridge highlight + eaves
  ctx.fillStyle = b.trim;
  ctx.fillRect(bx + 24, by, bw - 48, 3);
  ctx.fillStyle = b.roofDark;
  ctx.fillRect(bx - 6, wallY - 5, bw + 12, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(bx - 6, wallY - 1, bw + 12, 2);

  // chimney
  if (b.kind === 'dept') {
    ctx.fillStyle = '#8d6e63';
    ctx.fillRect(bx + bw - 44, by + 6, 12, 20);
    ctx.fillStyle = '#6d5046';
    ctx.fillRect(bx + bw - 46, by + 4, 16, 4);
  }
  // city hall flag
  if (b.kind === 'hq') {
    ctx.fillStyle = '#e9dcc0';
    ctx.fillRect(bx + bw / 2 - 2, by - 20, 3, 24);
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(bx + bw / 2 + 1, by - 20, 16, 10);
    ctx.fillStyle = '#b83a2e';
    ctx.fillRect(bx + bw / 2 + 6, by - 16, 6, 2);
  }

  // trim band on wall
  ctx.fillStyle = b.trim;
  ctx.fillRect(bx, wallY, bw, 4);

  // windows on both sides of the door
  const doorHalf = 15;
  const placeWindows = (x0, x1, count) => {
    if (count <= 0 || x1 - x0 < 18) return;
    const ww = 16;
    const wh = 18;
    const step = (x1 - x0 - ww) / Math.max(1, count - 1);
    for (let i = 0; i < count; i += 1) {
      const wx = count === 1 ? (x0 + x1 - ww) / 2 : x0 + i * step;
      drawWindow(ctx, Math.round(wx), wallY + 16, ww, wh);
    }
  };
  const innerL = bx + 10;
  const innerR = bx + bw - 12;
  const leftW = doorCx - doorHalf - innerL;
  const rightW = innerR - (doorCx + doorHalf);
  placeWindows(innerL, doorCx - doorHalf, Math.min(2, Math.max(0, Math.floor(leftW / 26))));
  placeWindows(doorCx + doorHalf, innerR, Math.min(2, Math.max(0, Math.floor(rightW / 26))));

  // door
  const dw = 24;
  const dh = 34;
  const dx = Math.round(doorCx - dw / 2);
  const dy = by + bh - dh - 2;
  ctx.fillStyle = b.wallShade;
  ctx.fillRect(dx - 5, dy - 4, dw + 10, dh + 4);
  ctx.fillStyle = b.trim;
  ctx.fillRect(dx - 3, dy - 2, dw + 6, 3);
  ctx.fillRect(dx - 3, dy - 2, 3, dh + 2);
  ctx.fillRect(dx + dw, dy - 2, 3, dh + 2);
  ctx.fillStyle = '#3b2a1f';
  ctx.fillRect(dx, dy, dw, dh);
  ctx.fillStyle = '#6b3f24';
  ctx.fillRect(dx + 2, dy + 2, dw - 4, dh - 2);
  ctx.fillStyle = '#7d4d2e';
  ctx.fillRect(dx + 4, dy + 4, dw - 8, 11);
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(dx + dw - 6, dy + 18, 2, 2);
  ctx.fillStyle = '#c96a3a';
  ctx.fillRect(dx - 5, by + bh - 2, dw + 10, 4);
  ctx.fillStyle = '#a8542b';
  ctx.fillRect(dx - 5, by + bh, dw + 10, 1);

  // signboard
  const sw = Math.min(bw - 28, b.kind === 'hq' ? 122 : 108);
  const sh = 30;
  const sx = Math.round(bx + (bw - sw) / 2);
  const sy = Math.round(by + roofH - 40);
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(sx, sy, sw, sh);
  ctx.fillStyle = b.trim;
  ctx.fillRect(sx, sy, sw, 2);
  ctx.fillRect(sx, sy + sh - 2, sw, 2);
  ctx.fillRect(sx, sy, 2, sh);
  ctx.fillRect(sx + sw - 2, sy, 2, sh);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff7e0';
  ctx.font = `700 ${b.kind === 'hq' ? 8 : 7}px Silkscreen, monospace`;
  ctx.fillText(b.sign, sx + sw / 2, sy + 11);
  ctx.fillStyle = '#f2c14e';
  ctx.font = '400 5px Silkscreen, monospace';
  ctx.fillText(b.sub, sx + sw / 2, sy + 22);
}

function drawFountainBase(ctx) {
  const cx = (FOUNTAIN.x + FOUNTAIN.w / 2) * TS;
  const cy = (FOUNTAIN.y + FOUNTAIN.h / 2) * TS + 3;
  ctx.fillStyle = 'rgba(18,14,10,0.22)';
  ctx.fillRect(cx - 30, cy + 14, 64, 8);
  ctx.fillStyle = '#9c9484';
  ctx.fillRect(cx - 26, cy - 24, 52, 48);
  ctx.fillStyle = '#bdb5a3';
  ctx.fillRect(cx - 24, cy - 26, 48, 48);
  ctx.fillStyle = '#d7cfbd';
  ctx.fillRect(cx - 20, cy - 22, 40, 40);
  ctx.fillStyle = '#6d6658';
  ctx.fillRect(cx - 18, cy - 20, 36, 36);
  ctx.fillStyle = '#58b7e8';
  ctx.fillRect(cx - 16, cy - 18, 32, 32);
  ctx.fillStyle = '#8fd4f4';
  ctx.fillRect(cx - 14, cy - 16, 28, 4);
  ctx.fillStyle = '#3d93c8';
  ctx.fillRect(cx - 12, cy + 10, 24, 3);
  ctx.fillStyle = '#c9c1af';
  ctx.fillRect(cx - 5, cy - 8, 10, 18);
  ctx.fillStyle = '#e5dfd0';
  ctx.fillRect(cx - 3, cy - 10, 6, 18);
  ctx.fillStyle = '#58b7e8';
  ctx.fillRect(cx - 7, cy - 11, 14, 3);
}

export function buildWorldCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD_W;
  canvas.height = WORLD_H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  drawGround(ctx);
  drawPaths(ctx);
  drawPlaza(ctx);
  drawLake(ctx);
  drawSoccer(ctx);

  for (const site of CONSTRUCTIONS) drawConstruction(ctx, site);
  for (const [tx, ty] of TREES) drawTree(ctx, tx, ty);
  drawFountainBase(ctx);
  for (const stall of STALLS) drawStall(ctx, stall);
  const ordered = [...BUILDINGS].sort((a, b) => a.y + a.h - (b.y + b.h));
  for (const b of ordered) drawBuilding(ctx, b);

  return canvas;
}

export { INK };
