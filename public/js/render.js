// Open Town — static world renderer (drawn once into an offscreen canvas).

import {
  TS, MAP_W, MAP_H, WORLD_W, WORLD_H, BUILDINGS, HOUSES, LAMPS, PATHS, PLAZA, FOUNTAIN, LAKE, SOCCER,
  STALLS, CONSTRUCTIONS, TREES, isBlockedTile
} from './world.js';

const INK = '#10121C';
const SHADOW = '#2A2D3F';
const CREAM = '#FFF6E0';
const CREAM_D = '#D7C7A5';
const STONE = '#D9D0BC';
const STONE_D = '#A69D8B';
const STONE_DD = '#6E675C';
const PLANK = '#E6D5B8';
const PLANK_D = '#C1AA86';
const PLANK_DD = '#8A7254';
const TIMBER = '#B9783F';
const TIMBER_D = '#5B3220';
const LEAF = '#8CCB5E';
const LEAF_M = '#3F8F4F';
const LEAF_D = '#1F5B3A';
const WATER = '#8BE0E8';
const WATER_M = '#3AA7C9';
const WATER_D = '#1B628C';
const DIRT = '#C9945E';
const DIRT_D = '#7A4A2E';
const TERRA = '#F08A5D';
const TERRA_D = '#A8432E';
const SLATE = '#8896B2';
const SLATE_D = '#465573';
const RED = '#C93F4A';
const TEAL = '#2E9090';
const MUSTARD = '#D8A52F';
const SKIN = '#E9B98A';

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
  for (const h of HOUSES) if (inRect(x, y, h)) return true;
  for (const [lx, ly] of LAMPS) if (x === lx && y === ly) return true;
  return false;
}

// ── tiny pixel helpers for the new art ────────────────────────────────
function px(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}
function pixelDisc(ctx, color, cx, cy, r) {
  ctx.fillStyle = color;
  for (let dy = -r; dy <= r; dy += 1) {
    const half = Math.floor(Math.sqrt(r * r - dy * dy) + 0.35);
    ctx.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
  }
}
function pixelRing(ctx, color, cx, cy, r, t) {
  ctx.fillStyle = color;
  for (let dy = -r; dy <= r; dy += 1) {
    const half = Math.floor(Math.sqrt(r * r - dy * dy) + 0.35);
    if (Math.abs(dy) >= r - t + 1) { ctx.fillRect(cx - half, cy + dy, half * 2 + 1, 1); continue; }
    ctx.fillRect(cx - half, cy + dy, t, 1);
    ctx.fillRect(cx + half - t + 1, cy + dy, t, 1);
  }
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

// ── residential houses (4x3 tiles, 3 variants) ────────────────────────
const GLYPHS = {
  book: ['11110', '11010', '11110', '11010', '11110'],
  note: ['11110', '10000', '11110', '10000', '11110'],
  cup: ['11100', '10110', '10110', '10000', '11100'],
  leaf: ['00110', '01111', '01110', '01100', '11000'],
  star: ['00100', '01110', '11111', '01110', '01010'],
  heart: ['01010', '11111', '11111', '01110', '00100'],
  wrench: ['01100', '01110', '00110', '01100', '11000']
};
function drawGlyph(ctx, name, x, y, color) {
  const rows = GLYPHS[name] || GLYPHS.note;
  ctx.fillStyle = color;
  for (let j = 0; j < 5; j += 1) for (let i = 0; i < 5; i += 1) if (rows[j][i] === '1') ctx.fillRect(x + i, y + j, 1, 1);
}
function drawCrate(ctx, x, y, w, hgt) {
  px(ctx, INK, x - 1, y - 1, w + 2, hgt + 2);
  px(ctx, TIMBER, x, y, w, hgt);
  px(ctx, PLANK_D, x + 1, y + 1, w - 2, hgt - 2);
  px(ctx, TIMBER_D, x, y, w, 1);
  px(ctx, TIMBER_D, x, y + hgt - 1, w, 1);
  px(ctx, TIMBER_D, x, y + (hgt >> 1) - 1, w, 2);
  px(ctx, PLANK_DD, x + (w >> 1), y + 1, 1, (hgt >> 1) - 2);
  px(ctx, PLANK_DD, x + (w >> 1), y + (hgt >> 1) + 1, 1, hgt - (hgt >> 1) - 2);
}
function drawLamp(ctx, tx, ty) {
  const x = tx * TS + 8;
  const base = ty * TS + 15;
  px(ctx, SHADOW, x - 5, base - 1, 11, 3);
  px(ctx, INK, x - 3, base - 4, 7, 4);
  px(ctx, STONE_DD, x - 2, base - 3, 5, 2);
  px(ctx, INK, x - 1, base - 20, 3, 17);
  px(ctx, STONE_DD, x, base - 19, 1, 15);
  px(ctx, INK, x - 4, base - 27, 9, 8);
  px(ctx, MUSTARD, x - 3, base - 26, 7, 6);
  px(ctx, CREAM, x - 2, base - 25, 3, 4);
  px(ctx, INK, x - 5, base - 28, 11, 2);
  px(ctx, STONE_DD, x - 1, base - 29, 3, 1);
}

function drawHouse(ctx, h) {
  const bx = h.x * TS;
  const by = h.y * TS;
  const cx = bx + 32;
  const doorCx = (h.doorX + 0.5) * TS;
  const roofL = h.roof === 'terracotta' ? TERRA : SLATE;
  const roofD = h.roof === 'terracotta' ? TERRA_D : SLATE_D;
  const accent = h.accent;
  const glow = accent.toUpperCase() === MUSTARD ? TIMBER_D : accent;

  // flat shadow step (bottom)
  px(ctx, SHADOW, bx + 5, by + 45, 61, 4);

  // chimney + 1px smoke column
  px(ctx, INK, bx + 7, by - 8, 12, 24);
  px(ctx, STONE_D, bx + 8, by - 7, 10, 22);
  px(ctx, STONE_DD, bx + 15, by - 6, 3, 20);
  px(ctx, INK, bx + 6, by - 10, 14, 4);
  px(ctx, STONE, bx + 7, by - 9, 12, 2);
  for (let k = 0; k < 4; k += 1) {
    px(ctx, k % 2 ? CREAM_D : CREAM, bx + 13 + (k % 2) * 2, by - 15 - k * 5, 2, 2);
  }

  // front-gable roof (dithered top ridge, split lit/shade halves)
  for (let r = 0; r <= 16; r += 1) {
    const y = by + 2 + r;
    const half = Math.round(2 + (r * 28) / 16);
    px(ctx, INK, cx - half - 1, y, half * 2 + 2, 1);
    if (r < 4) {
      for (let i = -half; i < half; i += 1) px(ctx, ((i + r) & 1) ? roofL : roofD, cx + i, y, 1, 1);
    } else {
      px(ctx, roofL, cx - half, y, half, 1);
      px(ctx, roofD, cx, y, half, 1);
    }
  }
  px(ctx, INK, bx + 1, by + 19, 62, 2);
  px(ctx, roofD, bx + 2, by + 19, 60, 1);

  // plank wall
  px(ctx, INK, bx + 2, by + 20, 60, 28);
  px(ctx, PLANK, bx + 3, by + 21, 58, 26);
  px(ctx, PLANK_D, bx + 54, by + 21, 7, 26);
  px(ctx, PLANK_D, bx + 3, by + 21, 58, 2);
  for (const sy of [by + 29, by + 35, by + 41]) px(ctx, PLANK_D, bx + 3, sy, 51, 1);
  for (const sx of [bx + 10, bx + 34, bx + 58]) {
    px(ctx, PLANK_D, sx, by + 23, 1, 6);
    px(ctx, PLANK_D, sx, by + 36, 1, 5);
  }
  px(ctx, PLANK_DD, bx + 3, by + 46, 58, 1);

  // sign above the door
  px(ctx, INK, doorCx - 10, by + 21, 20, 11);
  px(ctx, TIMBER, doorCx - 9, by + 22, 18, 9);
  px(ctx, PLANK, doorCx - 8, by + 23, 16, 7);
  px(ctx, PLANK_D, doorCx - 8, by + 29, 16, 1);
  drawGlyph(ctx, h.icon, doorCx - 2, by + 24, glow);

  // door
  px(ctx, INK, doorCx - 6, by + 31, 12, 16);
  px(ctx, TIMBER_D, doorCx - 5, by + 32, 10, 15);
  px(ctx, DIRT_D, doorCx - 3, by + 34, 5, 4);
  px(ctx, DIRT_D, doorCx - 3, by + 40, 5, 4);
  px(ctx, MUSTARD, doorCx + 2, by + 39, 2, 2);

  // shuttered window + flower box
  const wx = doorCx + 13;
  const wy = by + 29;
  px(ctx, INK, wx - 5, wy - 1, 22, 13);
  px(ctx, accent, wx - 4, wy, 4, 11);
  px(ctx, accent, wx + 12, wy, 4, 11);
  for (const sy of [wy + 2, wy + 5, wy + 8]) {
    px(ctx, SHADOW, wx - 4, sy, 4, 1);
    px(ctx, SHADOW, wx + 12, sy, 4, 1);
  }
  px(ctx, WATER, wx, wy, 12, 11);
  px(ctx, WATER_M, wx, wy + 9, 12, 2);
  px(ctx, CREAM, wx + 1, wy + 1, 2, 3);
  px(ctx, CREAM, wx + 5, wy, 2, 11);
  px(ctx, CREAM, wx, wy + 4, 12, 2);
  px(ctx, INK, wx - 2, wy + 12, 16, 5);
  px(ctx, TIMBER, wx - 1, wy + 13, 14, 3);
  px(ctx, TIMBER_D, wx - 1, wy + 15, 14, 1);
  px(ctx, LEAF, wx, wy + 10, 3, 2);
  px(ctx, LEAF_M, wx + 1, wy + 11, 1, 1);
  px(ctx, LEAF, wx + 4, wy + 10, 3, 2);
  px(ctx, LEAF_M, wx + 5, wy + 11, 1, 1);
  px(ctx, LEAF, wx + 8, wy + 10, 3, 2);
  px(ctx, LEAF_M, wx + 9, wy + 11, 1, 1);
  px(ctx, accent, wx + 1, wy + 9, 2, 2);
  px(ctx, CREAM_D, wx + 5, wy + 9, 2, 2);
  px(ctx, accent, wx + 9, wy + 9, 2, 2);

  if (h.variant === 'B') {
    // balcony over the right roof half
    px(ctx, INK, bx + 28, by + 17, 34, 6);
    px(ctx, TIMBER, bx + 29, by + 18, 32, 2);
    px(ctx, TIMBER_D, bx + 29, by + 20, 32, 2);
    px(ctx, INK, bx + 29, by + 8, 32, 4);
    px(ctx, PLANK, bx + 30, by + 9, 30, 2);
    for (const px0 of [bx + 31, bx + 43, bx + 55]) {
      px(ctx, INK, px0 - 1, by + 11, 4, 7);
      px(ctx, PLANK, px0, by + 11, 2, 6);
    }
  } else if (h.variant === 'C') {
    // striped awning over the window
    px(ctx, INK, bx + 33, by + 23, 26, 7);
    for (let i = 0; i < 8; i += 1) px(ctx, i % 2 ? CREAM : accent, bx + 34 + i * 3, by + 24, 3, 4);
    px(ctx, SHADOW, bx + 34, by + 28, 24, 1);
    // stacked crates on the left wall
    drawCrate(ctx, bx + 4, by + 34, 9, 13);
    drawCrate(ctx, bx + 4, by + 24, 8, 10);
  }

  // doorstep stone
  px(ctx, INK, doorCx - 11, by + 46, 22, 4);
  px(ctx, STONE, doorCx - 10, by + 46, 20, 2);
  px(ctx, STONE_D, doorCx - 10, by + 48, 20, 1);
}

const MUSTARD_D = '#A87B1E';
const VID = '#7357E8';
const VID_D = '#43309F';
const VID_DD = '#2A1E66';
const BLUE = '#2563EB';
const BLUE_D = '#153E96';
const TEAL_D = '#075E56';
const RED_D = '#8E2A33';

function drawWindow(ctx, wx, wy, w, h) {
  px(ctx, INK, wx - 2, wy - 2, w + 4, h + 4);
  px(ctx, CREAM_D, wx - 1, wy - 1, w + 2, h + 2);
  px(ctx, WATER, wx, wy, w, h);
  px(ctx, WATER_M, wx, wy + h - 3, w, 3);
  px(ctx, CREAM, wx + 1, wy + 1, Math.min(3, w - 4), 1);
  px(ctx, CREAM, wx + 1, wy + 1, 2, 3);
  px(ctx, CREAM_D, wx + (w >> 1), wy, 2, h);
  px(ctx, CREAM_D, wx, wy + (h >> 1) - 1, w, 2);
  px(ctx, INK, wx - 3, wy + h + 2, w + 6, 2);
  px(ctx, STONE_D, wx - 2, wy + h + 2, w + 4, 1);
}
function drawReel(ctx, cx, cy, r) {
  pixelDisc(ctx, INK, cx, cy, r + 1);
  pixelDisc(ctx, STONE, cx, cy, r);
  pixelRing(ctx, STONE_D, cx, cy, r, 1);
  const hs = Math.max(2, Math.round(r * 0.5));
  for (const [dx, dy] of [[-hs, -hs], [hs, -hs], [-hs, hs], [hs, hs], [0, 0]]) {
    pixelDisc(ctx, INK, cx + dx, cy + dy, Math.max(1, Math.round(r * 0.24)));
  }
  pixelDisc(ctx, MUSTARD, cx, cy, 2);
}
function drawPlay(ctx, x, y, color) {
  for (let i = 0; i < 4; i += 1) px(ctx, color, x + i * 2, y + 3 - i, 2, i * 2 + 1);
}
function drawDownArrow(ctx, cx, y, color) {
  px(ctx, color, cx - 2, y, 4, 7);
  px(ctx, color, cx - 6, y + 7, 12, 1);
  px(ctx, color, cx - 4, y + 8, 8, 1);
  px(ctx, color, cx - 2, y + 9, 4, 1);
}
function drawPlaque(ctx, x, y, w, hgt, border, face, shade, title, sub, tc, sc, fs) {
  px(ctx, INK, x, y, w, hgt);
  px(ctx, border, x + 1, y + 1, w - 2, hgt - 2);
  px(ctx, face, x + 2, y + 2, w - 4, hgt - 4);
  px(ctx, shade, x + 2, y + hgt - 5, w - 4, 3);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = tc;
  ctx.font = `700 ${fs}px Silkscreen, monospace`;
  ctx.fillText(title, x + w / 2, y + Math.round(hgt * 0.38));
  ctx.fillStyle = sc;
  ctx.font = '400 5px Silkscreen, monospace';
  ctx.fillText(sub, x + w / 2, y + hgt - 9);
}

function drawBuilding(ctx, b) {
  if (b.id === 'hq') return drawHQ(ctx, b);
  if (b.id === 'files') return drawFiles(ctx, b);
  if (b.id === 'video') return drawVideo(ctx, b);
  if (b.id === 'audio') return drawAudio(ctx, b);
  return drawDownload(ctx, b);
}

// ── Xavon HQ: red city hall, stepped terracotta roof, clock tower ──────
function drawHQ(ctx, b) {
  const bx = b.x * TS;
  const by = b.y * TS;
  const c = bx + 88;

  px(ctx, SHADOW, bx + 4, by + 124, 154, 4);
  px(ctx, SHADOW, bx + 155, by + 60, 5, 68);

  // cream wall with stone wainscot and quoins
  px(ctx, INK, bx + 5, by + 56, 150, 70);
  px(ctx, CREAM, bx + 6, by + 57, 148, 68);
  px(ctx, CREAM_D, bx + 132, by + 57, 22, 68);
  px(ctx, STONE_D, bx + 6, by + 112, 148, 12);
  px(ctx, STONE, bx + 6, by + 112, 148, 2);
  px(ctx, STONE_DD, bx + 6, by + 123, 148, 1);
  for (let x = bx + 20; x < bx + 150; x += 18) px(ctx, STONE_DD, x, by + 115, 1, 8);
  for (let i = 0; i < 5; i += 1) {
    px(ctx, STONE, bx + 7, by + 61 + i * 10, 7, 6);
    px(ctx, STONE_D, bx + 142, by + 61 + i * 10, 7, 6);
  }
  drawWindow(ctx, bx + 18, by + 76, 16, 24);
  drawWindow(ctx, bx + 136, by + 76, 14, 24);

  // stepped terracotta roof (50% checker dither on top 4 rows)
  const tier = (x0, x1, y, hgt) => {
    const w = x1 - x0;
    const mid = x0 + (w >> 1);
    px(ctx, INK, x0 - 1, y - 1, w + 2, hgt + 3);
    px(ctx, TERRA, x0, y, mid - x0, hgt);
    px(ctx, TERRA_D, mid, y, x1 - mid, hgt);
    for (let r = 0; r < 4; r += 1) {
      for (let i = r & 1; i < w; i += 2) px(ctx, x0 + i < mid ? TERRA_D : TERRA, x0 + i, y + r, 1, 1);
    }
    px(ctx, TERRA_D, x0, y + hgt - 4, w, 4);
  };
  tier(bx + 28, bx + 132, by + 18, 12);
  tier(bx + 14, bx + 146, by + 30, 13);
  tier(bx + 2, bx + 158, by + 43, 13);

  // flagpole + flag
  px(ctx, INK, c - 1, by - 21, 3, 27);
  px(ctx, CREAM, c, by - 21, 1, 24);
  px(ctx, INK, c + 1, by - 20, 18, 13);
  px(ctx, MUSTARD, c + 2, by - 19, 16, 11);
  px(ctx, RED, c + 2, by - 15, 16, 3);
  px(ctx, CREAM, c + 9, by - 14, 2, 2);

  // clock tower cap + body
  for (let r = 0; r <= 10; r += 1) {
    const half = Math.round(3 + (r * 16) / 10);
    const y = by + 4 + r;
    px(ctx, INK, c - half - 1, y, half * 2 + 2, 1);
    px(ctx, TERRA, c - half, y, half, 1);
    px(ctx, TERRA_D, c, y, half, 1);
    if (r < 3) for (let i = -half + ((r & 1) ? 1 : 0); i < half; i += 2) px(ctx, i < 0 ? TERRA_D : TERRA, c + i, y, 1, 1);
  }
  px(ctx, INK, c - 14, by + 14, 28, 43);
  px(ctx, CREAM, c - 13, by + 15, 26, 41);
  px(ctx, CREAM_D, c + 7, by + 15, 6, 41);
  pixelDisc(ctx, INK, c, by + 27, 11);
  pixelDisc(ctx, MUSTARD, c, by + 27, 10);
  pixelDisc(ctx, CREAM, c, by + 27, 8);
  px(ctx, INK, c - 1, by + 21, 2, 7);
  px(ctx, INK, c, by + 26, 5, 2);
  px(ctx, RED, c - 1, by + 26, 2, 2);
  pixelDisc(ctx, INK, c, by + 46, 6);
  pixelDisc(ctx, MUSTARD, c, by + 46, 5);
  px(ctx, RED, c - 1, by + 44, 3, 5);

  // pediment + gold medallion
  for (let r = 0; r <= 12; r += 1) {
    const half = Math.round(3 + (r * 31) / 12);
    const y = by + 57 + r;
    px(ctx, INK, c - half - 1, y, half * 2 + 2, 1);
    px(ctx, CREAM, c - half, y, half, 1);
    px(ctx, CREAM_D, c, y, half, 1);
  }
  px(ctx, INK, c - 21, by + 56, 42, 2);
  pixelDisc(ctx, INK, c, by + 63, 4);
  pixelDisc(ctx, MUSTARD, c, by + 63, 3);

  drawPlaque(ctx, c - 50, by + 69, 100, 20, MUSTARD, CREAM, CREAM_D, 'XAVON HQ', 'CITY HALL', INK, TIMBER_D, 8);

  // flanking columns
  for (const x of [c - 44, c - 31, c + 25, c + 38]) {
    px(ctx, INK, x - 1, by + 91, 8, 4);
    px(ctx, STONE, x, by + 91, 6, 3);
    px(ctx, INK, x - 1, by + 95, 8, 27);
    px(ctx, CREAM, x, by + 95, 6, 26);
    px(ctx, CREAM_D, x + 4, by + 95, 2, 26);
    px(ctx, INK, x - 2, by + 121, 10, 4);
    px(ctx, STONE_D, x - 1, by + 121, 8, 3);
  }

  // double door
  px(ctx, INK, c - 16, by + 91, 33, 34);
  px(ctx, TIMBER_D, c - 15, by + 92, 31, 32);
  px(ctx, MUSTARD, c - 15, by + 92, 31, 2);
  px(ctx, CREAM, c - 13, by + 95, 11, 3);
  px(ctx, CREAM, c + 2, by + 95, 11, 3);
  px(ctx, DIRT_D, c - 13, by + 101, 11, 10);
  px(ctx, DIRT_D, c + 2, by + 101, 11, 10);
  px(ctx, DIRT_D, c - 13, by + 113, 11, 8);
  px(ctx, DIRT_D, c + 2, by + 113, 11, 8);
  px(ctx, INK, c - 1, by + 98, 2, 24);
  px(ctx, MUSTARD, c - 4, by + 108, 2, 3);
  px(ctx, MUSTARD, c + 2, by + 108, 2, 3);

  // stone steps
  px(ctx, INK, c - 24, by + 122, 49, 6);
  px(ctx, STONE, c - 23, by + 122, 47, 3);
  px(ctx, STONE_D, c - 23, by + 125, 47, 2);
  px(ctx, STONE_DD, c - 23, by + 127, 47, 1);
}

// ── Files Hall: terracotta checked gable roof, timber-framed wall, filing cabinets ──
function drawFiles(ctx, b) {
  const bx = b.x * TS;
  const by = b.y * TS;
  const c = bx + 72;

  px(ctx, SHADOW, bx + 10, by + 125, 126, 3);

  // chimney with stacked papers
  px(ctx, INK, bx + 12, by - 5, 20, 24);
  px(ctx, STONE_D, bx + 13, by - 4, 18, 22);
  px(ctx, STONE_DD, bx + 27, by - 4, 4, 22);
  px(ctx, INK, bx + 10, by - 9, 24, 5);
  px(ctx, STONE, bx + 11, by - 8, 22, 3);
  for (const [sx, sy] of [[bx + 16, by - 19], [bx + 20, by - 17]]) {
    px(ctx, INK, sx - 1, sy - 1, 11, 12);
    px(ctx, CREAM, sx, sy, 9, 10);
    px(ctx, CREAM_D, sx + 1, sy + 2, 6, 1);
    px(ctx, CREAM_D, sx + 1, sy + 5, 5, 1);
  }

  // wall + wainscot
  px(ctx, INK, bx + 11, by + 38, 122, 87);
  px(ctx, CREAM, bx + 12, by + 39, 120, 85);
  px(ctx, CREAM_D, bx + 122, by + 39, 10, 85);
  px(ctx, PLANK_D, bx + 12, by + 40, 120, 1);
  px(ctx, STONE_D, bx + 12, by + 106, 120, 16);
  px(ctx, STONE, bx + 12, by + 106, 120, 2);
  px(ctx, STONE_DD, bx + 12, by + 121, 120, 1);
  for (let x = bx + 18; x < bx + 130; x += 12) px(ctx, STONE_DD, x, by + 109, 1, 11);

  // timber posts + beams
  for (const x of [bx + 12, bx + 50, bx + 92, bx + 128]) px(ctx, TIMBER_D, x, by + 41, 4, 65);
  px(ctx, TIMBER_D, bx + 12, by + 60, 120, 3);

  // shuttered windows flanking the plaque
  for (const wx of [bx + 18, bx + 110]) {
    px(ctx, INK, wx - 5, by + 43, 26, 20);
    px(ctx, TERRA_D, wx - 4, by + 44, 4, 18);
    px(ctx, TERRA_D, wx + 16, by + 44, 4, 18);
    for (const sy of [by + 47, by + 50, by + 53, by + 56]) {
      px(ctx, TERRA, wx - 4, sy, 4, 1);
      px(ctx, TERRA, wx + 16, sy, 4, 1);
    }
    px(ctx, INK, wx - 1, by + 44, 18, 18);
    px(ctx, WATER, wx, by + 45, 16, 16);
    px(ctx, WATER_M, wx, by + 58, 16, 3);
    px(ctx, CREAM, wx + 1, by + 46, 2, 3);
    px(ctx, CREAM, wx + 7, by + 45, 2, 16);
    px(ctx, CREAM, wx, by + 52, 16, 2);
  }
  drawPlaque(ctx, c - 48, by + 42, 96, 20, TERRA_D, CREAM, CREAM_D, 'FILES HALL', 'DOCS & IMAGES', INK, TIMBER_D, 8);

  // slate filing cabinets
  for (const cx0 of [bx + 15, bx + 90]) {
    px(ctx, INK, cx0 - 1, by + 64, 40, 43);
    px(ctx, SLATE, cx0, by + 65, 38, 41);
    px(ctx, SLATE_D, cx0 + 32, by + 65, 6, 41);
    px(ctx, STONE, cx0, by + 65, 38, 2);
    for (let d = 0; d < 4; d += 1) {
      const dy = by + 68 + d * 9;
      px(ctx, SLATE_D, cx0, dy + 8, 38, 1);
      px(ctx, INK, cx0 + 11, dy + 2, 14, 4);
      px(ctx, CREAM, cx0 + 12, dy + 3, 12, 2);
      px(ctx, STONE, cx0 + 17, dy + 3, 3, 2);
    }
  }

  // dark brown door with glass transom
  px(ctx, INK, c - 15, by + 61, 31, 63);
  px(ctx, TIMBER_D, c - 14, by + 62, 29, 61);
  px(ctx, INK, c - 11, by + 65, 23, 12);
  px(ctx, WATER, c - 10, by + 66, 21, 10);
  px(ctx, WATER_M, c - 10, by + 74, 21, 2);
  px(ctx, CREAM, c - 1, by + 66, 2, 10);
  px(ctx, DIRT_D, c - 10, by + 83, 9, 15);
  px(ctx, DIRT_D, c + 2, by + 83, 9, 15);
  px(ctx, DIRT_D, c - 10, by + 102, 9, 15);
  px(ctx, DIRT_D, c + 2, by + 102, 9, 15);
  px(ctx, MUSTARD, c - 4, by + 93, 2, 3);
  px(ctx, MUSTARD, c + 3, by + 93, 2, 3);

  // stone steps
  px(ctx, INK, c - 23, by + 123, 47, 5);
  px(ctx, STONE, c - 22, by + 122, 45, 3);
  px(ctx, STONE_D, c - 22, by + 125, 45, 2);
  px(ctx, STONE_DD, c - 22, by + 127, 45, 1);

  // checked terracotta gable roof
  for (let r = 0; r <= 34; r += 1) {
    const y = by + 4 + r;
    const half = Math.round(5 + (r * 57) / 34);
    px(ctx, INK, c - half - 1, y, half * 2 + 2, 1);
    if (r < 5) {
      for (let i = -half; i < half; i += 1) px(ctx, ((i + r) & 1) ? TERRA : TERRA_D, c + i, y, 1, 1);
    } else {
      px(ctx, TERRA, c - half, y, half, 1);
      px(ctx, TERRA_D, c, y, half, 1);
      if (r % 6 === 0) {
        px(ctx, TERRA_D, c - half, y, half, 1);
        px(ctx, TERRA, c, y, half, 1);
      }
    }
  }
  px(ctx, INK, c - 63, by + 38, 127, 2);
  px(ctx, TERRA_D, c - 62, by + 38, 62, 1);
  px(ctx, TERRA_D, c, by + 38, 62, 1);
}

// ── Video Hall: purple Art-Deco ziggurat roof, film reels, red/ink marquee ──
function drawVideo(ctx, b) {
  const bx = b.x * TS;
  const by = b.y * TS;
  const c = bx + 72;

  px(ctx, SHADOW, bx + 10, by + 125, 126, 3);

  // wall (deep purple with fluted pilasters)
  px(ctx, INK, bx + 11, by + 38, 122, 87);
  px(ctx, VID_D, bx + 12, by + 39, 120, 85);
  px(ctx, VID_DD, bx + 112, by + 39, 20, 85);
  for (let x = bx + 18; x < bx + 112; x += 10) px(ctx, VID_DD, x, by + 42, 2, 62);
  px(ctx, MUSTARD, bx + 12, by + 104, 120, 2);
  px(ctx, VID, bx + 12, by + 106, 120, 18);
  px(ctx, VID_DD, bx + 12, by + 121, 120, 1);
  px(ctx, VID_DD, bx + 30, by + 108, 1, 13);
  px(ctx, VID_DD, bx + 50, by + 108, 1, 13);
  px(ctx, VID_DD, bx + 94, by + 108, 1, 13);
  px(ctx, VID_DD, bx + 114, by + 108, 1, 13);

  // gold star finial
  px(ctx, INK, c - 1, by - 13, 3, 10);
  px(ctx, MUSTARD, c, by - 13, 1, 9);
  drawGlyph(ctx, 'star', c - 3, by - 22, INK);
  drawGlyph(ctx, 'star', c - 2, by - 21, MUSTARD);

  // three-step ziggurat roof with gold trims and checker-dither tops
  const tier = (half, y, hgt) => {
    px(ctx, INK, c - half - 1, y - 1, half * 2 + 2, hgt + 2);
    px(ctx, VID, c - half, y, half, hgt);
    px(ctx, VID_D, c, y, half, hgt);
    for (let r = 0; r < 2; r += 1) for (let i = -half; i < half; i += 1) px(ctx, ((i + r) & 1) ? VID : VID_D, c + i, y + r, 1, 1);
    px(ctx, MUSTARD, c - half, y + hgt - 3, half * 2, 2);
    px(ctx, VID_DD, c - half, y + hgt - 1, half * 2, 1);
  };
  tier(26, by + 4, 12);
  tier(44, by + 16, 12);
  tier(62, by + 28, 12);

  // film reels flanking the top tier
  drawReel(ctx, c - 36, by + 22, 8);
  drawReel(ctx, c + 36, by + 22, 8);

  // framed posters on the wall flanks
  for (const [px0, kind] of [[bx + 15, 'play'], [bx + 109, 'star']]) {
    px(ctx, INK, px0, by + 77, 20, 24);
    px(ctx, MUSTARD, px0 + 1, by + 78, 18, 22);
    px(ctx, VID, px0 + 2, by + 79, 16, 20);
    px(ctx, VID_DD, px0 + 2, by + 95, 16, 4);
    if (kind === 'play') drawPlay(ctx, px0 + 5, by + 84, CREAM);
    else drawGlyph(ctx, 'star', px0 + 7, by + 85, CREAM);
  }

  // red/ink marquee canopy
  px(ctx, SHADOW, c - 55, by + 73, 111, 3);
  px(ctx, INK, c - 57, by + 51, 115, 22);
  px(ctx, RED, c - 56, by + 52, 113, 18);
  px(ctx, RED_D, c - 56, by + 67, 113, 3);
  for (let i = 0; i < 15; i += 1) {
    px(ctx, i % 2 ? CREAM : MUSTARD, c - 54 + i * 8, by + 54, 2, 2);
    px(ctx, i % 2 ? CREAM : MUSTARD, c - 54 + i * 8, by + 64, 2, 2);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = INK;
  ctx.font = '700 8px Silkscreen, monospace';
  ctx.fillText('VIDEO HALL', c + 1, by + 61);
  ctx.fillStyle = CREAM;
  ctx.fillText('VIDEO HALL', c, by + 60);

  // red double doors
  px(ctx, INK, c - 17, by + 76, 35, 48);
  px(ctx, MUSTARD, c - 16, by + 77, 33, 2);
  px(ctx, RED, c - 16, by + 79, 16, 44);
  px(ctx, RED, c + 1, by + 79, 16, 44);
  px(ctx, RED_D, c - 16, by + 108, 33, 15);
  px(ctx, VID_DD, c - 11, by + 84, 7, 12);
  px(ctx, VID_DD, c + 5, by + 84, 7, 12);
  px(ctx, INK, c - 1, by + 79, 2, 44);
  px(ctx, MUSTARD, c - 5, by + 99, 3, 4);
  px(ctx, MUSTARD, c + 3, by + 99, 3, 4);

  // stone steps + red carpet
  px(ctx, INK, c - 26, by + 122, 53, 6);
  px(ctx, STONE, c - 25, by + 122, 51, 3);
  px(ctx, STONE_D, c - 25, by + 125, 51, 2);
  px(ctx, STONE_DD, c - 25, by + 127, 51, 1);
  px(ctx, INK, c - 12, by + 114, 25, 14);
  px(ctx, RED, c - 11, by + 114, 23, 13);
  px(ctx, RED_D, c - 11, by + 114, 3, 13);
  px(ctx, RED_D, c + 9, by + 114, 3, 13);
  px(ctx, MUSTARD, c - 11, by + 125, 23, 1);
}

// ── Audio Hall: teal sound dome with speaker medallion, acoustic-panel wall ──
function drawAudio(ctx, b) {
  const bx = b.x * TS;
  const by = b.y * TS;
  const c = bx + 72;

  px(ctx, SHADOW, bx + 10, by + 125, 126, 3);

  // cream acoustic-panel wall + teal wainscot
  px(ctx, INK, bx + 11, by + 40, 122, 85);
  px(ctx, CREAM, bx + 12, by + 41, 120, 82);
  px(ctx, CREAM_D, bx + 122, by + 41, 10, 82);
  for (let y = by + 44; y < by + 106; y += 10) px(ctx, CREAM_D, bx + 12, y, 120, 1);
  for (let x = bx + 24; x < bx + 132; x += 12) px(ctx, CREAM_D, x, by + 41, 1, 66);
  px(ctx, TEAL_D, bx + 12, by + 108, 120, 16);
  px(ctx, TEAL, bx + 12, by + 108, 120, 2);
  for (let x = bx + 24; x < bx + 132; x += 12) px(ctx, INK, x, by + 111, 1, 13);
  px(ctx, INK, bx + 12, by + 123, 120, 1);

  // dark waveform windows
  for (const wx of [bx + 18, bx + 102]) {
    const wy = by + 46;
    px(ctx, INK, wx - 2, wy - 2, 26, 22);
    px(ctx, TEAL_D, wx - 1, wy - 1, 24, 20);
    px(ctx, INK, wx, wy, 22, 18);
    const hs = [6, 10, 14, 8, 12, 16, 9, 13, 7];
    for (let i = 0; i < hs.length; i += 1) {
      const bh = hs[i];
      px(ctx, i % 2 ? WATER_M : TEAL, wx + 2 + i * 2, wy + 9 - (bh >> 1), 2, bh);
    }
  }
  drawPlaque(ctx, c - 46, by + 68, 92, 20, TEAL_D, CREAM, CREAM_D, 'AUDIO HALL', 'SOUND LAB', INK, TEAL_D, 8);

  // studio monitor speakers
  for (const sx of [bx + 18, bx + 104]) {
    px(ctx, INK, sx - 1, by + 87, 24, 20);
    px(ctx, TEAL_D, sx, by + 88, 22, 18);
    px(ctx, TEAL, sx, by + 88, 22, 2);
    pixelDisc(ctx, INK, sx + 11, by + 99, 6);
    pixelDisc(ctx, STONE_D, sx + 11, by + 99, 5);
    pixelDisc(ctx, INK, sx + 11, by + 99, 3);
    px(ctx, MUSTARD, sx + 9, by + 91, 4, 3);
  }

  // studio door with porthole
  px(ctx, INK, c - 15, by + 90, 31, 35);
  px(ctx, TEAL_D, c - 14, by + 91, 29, 33);
  px(ctx, TEAL, c - 14, by + 91, 29, 2);
  pixelDisc(ctx, INK, c, by + 101, 8);
  pixelDisc(ctx, WATER, c, by + 101, 7);
  pixelDisc(ctx, WATER_M, c, by + 104, 4);
  px(ctx, CREAM, c - 5, by + 97, 3, 2);
  px(ctx, MUSTARD, c + 7, by + 108, 3, 4);
  px(ctx, TEAL, c - 9, by + 114, 18, 2);
  px(ctx, TEAL, c - 9, by + 118, 18, 2);

  // stone steps
  px(ctx, INK, c - 23, by + 122, 47, 6);
  px(ctx, STONE, c - 22, by + 122, 45, 3);
  px(ctx, STONE_D, c - 22, by + 125, 45, 2);
  px(ctx, STONE_DD, c - 22, by + 127, 45, 1);

  // teal dome (checker dither on top rings) + sound arcs + speaker medallion
  const R = 40;
  for (let dy = -R; dy <= 0; dy += 1) {
    const half = Math.floor(Math.sqrt(R * R - dy * dy) + 0.35);
    const y = by + 40 + dy;
    px(ctx, INK, c - half - 1, y, half * 2 + 2, 1);
    px(ctx, TEAL, c - half, y, half, 1);
    px(ctx, TEAL_D, c, y, half, 1);
    if (dy >= -R && dy < -R + 5) {
      for (let i = -half; i < half; i += 1) if (((i + dy) & 1) === 0) px(ctx, i < 0 ? TEAL_D : TEAL, c + i, y, 1, 1);
    }
  }
  for (const rr of [22, 31]) {
    for (let dy = -rr; dy <= 0; dy += 1) {
      const half = Math.floor(Math.sqrt(rr * rr - dy * dy) + 0.35);
      const y = by + 40 + dy;
      px(ctx, CREAM_D, c - half, y, 2, 1);
      px(ctx, CREAM_D, c + half - 1, y, 2, 1);
    }
  }
  pixelDisc(ctx, INK, c, by + 16, 9);
  pixelDisc(ctx, MUSTARD, c, by + 16, 8);
  pixelDisc(ctx, INK, c, by + 16, 5);
  pixelDisc(ctx, STONE_D, c, by + 16, 4);
  pixelDisc(ctx, INK, c, by + 16, 2);

  // eave band
  px(ctx, INK, bx + 29, by + 38, 87, 5);
  px(ctx, TEAL_D, bx + 30, by + 39, 85, 3);
  px(ctx, TEAL, bx + 30, by + 39, 85, 1);
}

// ── Download Hall: blue stepped corrugated roof, cargo crane, steel wall + shutter ──
function drawDownload(ctx, b) {
  const bx = b.x * TS;
  const by = b.y * TS;
  const c = bx + 72;
  const WT = by + 24;

  px(ctx, SHADOW, bx + 10, by + 125, 126, 3);

  // steel wall with ribs, blue corner posts, base band
  px(ctx, INK, bx + 11, WT, 122, 101);
  px(ctx, SLATE_D, bx + 12, WT + 1, 120, 99);
  for (let x = bx + 20; x < bx + 126; x += 8) px(ctx, SLATE, x, WT + 2, 1, 84);
  px(ctx, SLATE, bx + 18, by + 104, 106, 2);
  px(ctx, INK, bx + 18, by + 106, 106, 1);
  for (let x = bx + 30; x < bx + 124; x += 12) px(ctx, INK, x, by + 107, 1, 17);
  for (const px0 of [bx + 12, bx + 126]) {
    px(ctx, INK, px0 - 1, WT + 1, 8, 100);
    px(ctx, BLUE, px0, WT + 2, 6, 98);
    px(ctx, BLUE_D, px0 + 4, WT + 2, 2, 98);
    px(ctx, MUSTARD, px0, WT + 2, 6, 2);
  }

  // stepped corrugated roof (left high → right low)
  for (let k = 0; k < 4; k += 1) {
    const x0 = bx + 6 + k * 33;
    const y0 = by + 2 + k * 6;
    px(ctx, INK, x0 - 1, y0 - 1, 36, 24);
    px(ctx, BLUE, x0, y0, 34, 11);
    px(ctx, BLUE_D, x0, y0 + 11, 34, 11);
    for (let rx = x0 + 3; rx < x0 + 33; rx += 5) {
      px(ctx, BLUE_D, rx, y0, 1, 11);
      px(ctx, BLUE, rx, y0 + 11, 1, 11);
    }
  }

  // cargo crane with jib, cable and hanging crate
  px(ctx, INK, bx + 21, by - 22, 14, 36);
  px(ctx, MUSTARD, bx + 22, by - 21, 12, 34);
  px(ctx, MUSTARD_D, bx + 30, by - 21, 4, 34);
  for (let y = by - 15; y < by + 12; y += 6) px(ctx, MUSTARD_D, bx + 22, y, 8, 1);
  px(ctx, INK, bx + 21, by - 27, 64, 9);
  px(ctx, MUSTARD, bx + 22, by - 26, 62, 7);
  px(ctx, MUSTARD_D, bx + 22, by - 21, 62, 2);
  for (let x = bx + 32; x < bx + 80; x += 10) px(ctx, MUSTARD_D, x, by - 25, 2, 4);
  px(ctx, INK, bx + 65, by - 19, 2, 25);
  px(ctx, INK, bx + 63, by + 4, 6, 3);
  drawCrate(ctx, bx + 58, by + 6, 16, 14);

  // plaque
  drawPlaque(ctx, c - 50, by + 44, 100, 20, BLUE_D, CREAM, CREAM_D, 'DOWNLOAD HALL', 'YT & TIKTOK', INK, BLUE_D, 7);

  // crate stack (left) + download emblem (right)
  drawCrate(ctx, bx + 21, by + 90, 12, 12);
  drawCrate(ctx, bx + 20, by + 102, 15, 15);
  pixelDisc(ctx, INK, bx + 108, by + 84, 12);
  pixelDisc(ctx, MUSTARD, bx + 108, by + 84, 11);
  pixelDisc(ctx, BLUE, bx + 108, by + 84, 10);
  pixelRing(ctx, BLUE_D, bx + 108, by + 84, 10, 2);
  drawDownArrow(ctx, bx + 108, by + 78, CREAM);

  // roll-up shutter half raised over a dark doorway
  px(ctx, SHADOW, c - 18, by + 69, 37, 55);
  for (let k = 0; k < 8; k += 1) {
    const y = by + 69 + k * 3;
    px(ctx, k % 2 ? SLATE_D : SLATE, c - 18, y, 37, 3);
    px(ctx, INK, c - 18, y + 2, 37, 1);
  }
  px(ctx, INK, c - 20, by + 93, 41, 5);
  px(ctx, MUSTARD, c - 19, by + 94, 39, 3);
  for (const rx of [c - 22, c + 18]) {
    px(ctx, INK, rx, by + 67, 4, 59);
    px(ctx, SLATE_D, rx + 1, by + 68, 2, 56);
  }
  px(ctx, STONE_DD, c - 18, by + 118, 37, 6);
  for (const sx of [c - 8, c + 4]) px(ctx, INK, sx, by + 119, 1, 5);
  drawCrate(ctx, c - 16, by + 103, 14, 15);
  drawCrate(ctx, c - 1, by + 109, 13, 9);
  px(ctx, INK, c + 12, by + 97, 1, 8);
  px(ctx, INK, c + 9, by + 104, 7, 6);
  px(ctx, MUSTARD, c + 10, by + 105, 5, 4);
  px(ctx, CREAM, c + 11, by + 105, 2, 2);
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
  for (const [tx, ty] of LAMPS) drawLamp(ctx, tx, ty);
  drawFountainBase(ctx);
  for (const stall of STALLS) drawStall(ctx, stall);
  const ordered = [...BUILDINGS, ...HOUSES].sort((a, b) => a.y + a.h - (b.y + b.h));
  for (const p of ordered) {
    if ('variant' in p) drawHouse(ctx, p);
    else drawBuilding(ctx, p);
  }

  return canvas;
}

export const CHUNK = 16 * TS; // 16x16 tile chunks for viewport culling

export function buildWorldChunks() {
  const full = buildWorldCanvas();
  const chunks = [];
  for (let cy = 0; cy < WORLD_H; cy += CHUNK) {
    for (let cx = 0; cx < WORLD_W; cx += CHUNK) {
      const w = Math.min(CHUNK, WORLD_W - cx);
      const h = Math.min(CHUNK, WORLD_H - cy);
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.drawImage(full, cx, cy, w, h, 0, 0, w, h);
      chunks.push({ x: cx, y: cy, w, h, canvas: c });
    }
  }
  return chunks;
}

export {
  INK, SHADOW, CREAM, CREAM_D, STONE, STONE_D, STONE_DD, PLANK, PLANK_D, PLANK_DD,
  TIMBER, TIMBER_D, LEAF, LEAF_M, LEAF_D, WATER, WATER_M, WATER_D, DIRT, DIRT_D,
  TERRA, TERRA_D, SLATE, SLATE_D, RED, TEAL, MUSTARD, SKIN,
  MUSTARD_D, VID, VID_D, VID_DD, BLUE, BLUE_D, TEAL_D, RED_D
};
