// Open Town — interior room art (480x160 logical px, one distinct look per building).
// Pure paint helpers; app.js owns crew, bubbles, NPC and animation state.

import {
  INK, SHADOW, CREAM, CREAM_D, STONE, STONE_D, STONE_DD, PLANK, PLANK_D, PLANK_DD,
  TIMBER, TIMBER_D, LEAF, LEAF_M, LEAF_D, WATER, WATER_M, WATER_D, DIRT, DIRT_D,
  TERRA, TERRA_D, SLATE, SLATE_D, RED, TEAL, MUSTARD, SKIN,
  MUSTARD_D, VID, VID_D, VID_DD, BLUE, BLUE_D, TEAL_D, RED_D
} from './render.js';

const W = 480;
const H = 160;
const WALL = 86;

function rp(ctx, c, x, y, w, h) {
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w, h);
}

function rDisc(ctx, c, cx, cy, r) {
  ctx.fillStyle = c;
  for (let dy = -r; dy <= r; dy += 1) {
    const half = Math.floor(Math.sqrt(r * r - dy * dy));
    ctx.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
  }
}

function rTextW(ctx, text, size = 5) {
  ctx.save();
  ctx.font = `${size}px Silkscreen, monospace`;
  const w = Math.ceil(ctx.measureText(text).width);
  ctx.restore();
  return w;
}

function rText(ctx, text, x, y, c, size = 5, align = 'center') {
  ctx.save();
  ctx.font = `${size}px Silkscreen, monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c;
  ctx.fillText(text, x, y);
  ctx.restore();
}

// Signboard / plaque with 1px hard outline, flat fill and optional top highlight.
function rPlaque(ctx, cx, cy, text, bg, fg, hi, size = 5) {
  const w = rTextW(ctx, text, size) + 12;
  const h = size + 6;
  const x = Math.round(cx - w / 2);
  const y = Math.round(cy - h / 2);
  rp(ctx, INK, x - 1, y - 1, w + 2, h + 2);
  rp(ctx, bg, x, y, w, h);
  if (hi) rp(ctx, hi, x + 1, y + 1, w - 2, 1);
  rText(ctx, text, cx, cy + 0.5, fg, size);
  return { x, y, w, h };
}

function rArrowDown(ctx, cx, y, c, s = 1) {
  rp(ctx, c, cx - 2 * s, y, 4 * s, 4 * s);
  for (let i = 0; i < 4 * s; i += 1) {
    const half = 4 * s - i;
    rp(ctx, c, cx - half, y + 4 * s + i, half * 2, 1);
  }
}

function rPlay(ctx, cx, cy, s, c) {
  ctx.fillStyle = c;
  for (let i = 0; i < 2 * s; i += 1) {
    const half = i <= s - 1 ? i : 2 * s - 1 - i;
    ctx.fillRect(cx - s + i, cy - half, 1, half * 2 + 1);
  }
}

function rCrate(ctx, x, y, w, h) {
  rp(ctx, INK, x - 1, y - 1, w + 2, h + 2);
  rp(ctx, TIMBER, x, y, w, h);
  rp(ctx, TIMBER_D, x, y, w, 2);
  rp(ctx, TIMBER_D, x, y + h - 2, w, 2);
  rp(ctx, TIMBER_D, x, y, 2, h);
  rp(ctx, TIMBER_D, x + w - 2, y, 2, h);
  const n = w - 4;
  for (let i = 0; i < n; i += 2) {
    const t = n <= 2 ? 0 : i / (n - 2);
    rp(ctx, TIMBER_D, x + 2 + i, y + 3 + Math.round(t * (h - 8)), 2, 2);
  }
}

function rKeys(ctx, x, y, w, c) {
  rp(ctx, INK, x - 1, y - 1, w + 2, 5);
  rp(ctx, c, x, y, w, 3);
  for (let i = 2; i < w - 1; i += 3) rp(ctx, SHADOW, x + i, y + 1, 1, 1);
}

/* ── Xavon HQ: plank walls, terracotta cornice, flags + seal, bookcases ── */

function hqBase(ctx) {
  rp(ctx, TERRA, 0, 0, W, 8);
  rp(ctx, TERRA_D, 0, 8, W, 2);
  rp(ctx, INK, 0, 10, W, 1);
  rp(ctx, PLANK, 0, 11, W, 61);
  for (let x = 15; x < W; x += 16) rp(ctx, PLANK_D, x, 11, 1, 57);
  rp(ctx, PLANK_D, 0, 67, W, 5);
  rp(ctx, INK, 0, 72, W, 1);
  rp(ctx, TIMBER_D, 0, 73, W, 13);
  for (let x = 17; x < W; x += 32) rp(ctx, TIMBER, x, 73, 5, 13);
  rp(ctx, INK, 0, 85, W, 1);

  // checker stone floor
  for (let y = 86; y < H; y += 18) {
    for (let x = 0; x < W; x += 24) {
      rp(ctx, ((x / 24 + (y - 86) / 18) & 1) ? STONE : STONE_D, x, y, 24, 18);
    }
  }
  rp(ctx, INK, 0, 86, W, 1);

  // terracotta runner
  rp(ctx, INK, 204, 88, 72, 72);
  rp(ctx, TERRA_D, 205, 89, 70, 71);
  rp(ctx, TERRA, 208, 90, 64, 70);
  rp(ctx, MUSTARD, 211, 90, 2, 70);
  rp(ctx, MUSTARD, 267, 90,2, 70);
  for (let y = 94; y < H; y += 14) {
    rp(ctx, TERRA_D, 228, y, 4, 4);
    rp(ctx, TERRA_D, 248, y + 7, 4, 4);
  }

  // crossed flags
  for (let i = 0; i <= 24; i += 1) {
    const lx = 258 - Math.round(i * 2.58);
    const y = 62 - i * 2;
    rp(ctx, TIMBER_D, lx, y, 3, 3);
    rp(ctx, TIMBER_D, W - 3 - lx, y, 3, 3);
  }
  rp(ctx, RED, 198, 16, 26, 18);
  rp(ctx, MUSTARD, 198, 23, 26, 3);
  rp(ctx, INK, 198, 33, 26, 1);
  rp(ctx, RED, 256, 16, 26, 18);
  rp(ctx, MUSTARD, 256, 23, 26, 3);
  rp(ctx, INK, 256, 33, 26, 1);

  // gold town seal
  rDisc(ctx, INK, 240, 38, 15);
  rDisc(ctx, MUSTARD_D, 240, 38, 14);
  rDisc(ctx, MUSTARD, 240, 38, 12);
  rDisc(ctx, MUSTARD_D, 240, 38, 9);
  rDisc(ctx, MUSTARD, 240, 38, 8);
  rDisc(ctx, TERRA_D, 240, 38, 4);
  rp(ctx, TERRA_D, 238, 31, 4, 14);
  rp(ctx, TERRA_D, 231, 36, 18, 4);
  rp(ctx, MUSTARD, 239, 37, 2, 2);

  rPlaque(ctx, 240, 63, 'XAVON HQ', TIMBER_D, CREAM, TIMBER, 5);

  // bookcases + framed documents
  rBookcase(ctx, 10, 28, 48, 58);
  rBookcase(ctx, 422, 28, 48, 58);
  for (const fx of [96, 344]) {
    rp(ctx, INK, fx, 30, 42, 28);
    rp(ctx, TIMBER_D, fx + 1, 31, 40, 26);
    rp(ctx, CREAM, fx + 4, 34, 34, 20);
    rp(ctx, TERRA, fx + 4, 34, 34, 4);
    for (let k = 0; k < 3; k += 1) rp(ctx, PLANK_DD, fx + 7, 41 + k * 4, 22 - k * 4, 1);
    rp(ctx, RED, fx + 30, 49, 5, 5);
  }
}

function rBookcase(ctx, x, y, w, h) {
  rp(ctx, INK, x, y, w, h);
  rp(ctx, TIMBER_D, x + 1, y + 1, w - 2, h - 2);
  rp(ctx, TIMBER, x + 1, y + 1, w - 2, 2);
  const ix = x + 4;
  const iw = w - 8;
  const cols = [RED, TEAL, MUSTARD, SLATE, LEAF, TERRA, PLANK_D, VID];
  for (let r = 0; r < 3; r += 1) {
    const rh = 14;
    const ry = y + 4 + r * 18;
    rp(ctx, SHADOW, ix, ry, iw, rh);
    let bx = ix + 1;
    let k = r * 5;
    while (bx < ix + iw - 2) {
      const bw = 3 + ((k * 7 + r * 3) % 3) * 2;
      const bh = rh - 2 - ((k * 5 + r) % 4) * 2;
      if (bx + bw > ix + iw - 1) break;
      rp(ctx, cols[(k + r * 3) % cols.length], bx, ry + rh - 1 - bh, bw, bh);
      bx += bw + 2;
      k += 1;
    }
    rp(ctx, TIMBER, ix, ry + rh, iw, 2);
  }
}

function hqStation(ctx, px, py, t, busy) {
  rp(ctx, INK, px - 23, py - 8, 46, 6);
  rp(ctx, PLANK_D, px - 22, py - 7, 44, 4);
  rp(ctx, PLANK, px - 22, py - 7, 44, 1);
  rp(ctx, INK, px - 21, py - 2, 42, 6);
  rp(ctx, TIMBER_D, px - 20, py - 1, 40, 4);
  rp(ctx, TIMBER, px - 20, py - 1, 40, 1);
  rp(ctx, MUSTARD, px - 8, py + 1, 16, 1);

  // document monitor
  const mx = px + 4;
  const my = py - 19;
  rp(ctx, INK, mx - 1, my - 1, 16, 13);
  rp(ctx, SLATE_D, mx, my, 14, 11);
  rp(ctx, SLATE, mx, my, 14, 1);
  rp(ctx, CREAM, mx + 2, my + 2, 10, 7);
  rp(ctx, MUSTARD, mx + 2, my + 2, 10, 2);
  rp(ctx, PLANK_DD, mx + 3, my + 5, 7, 1);
  rp(ctx, PLANK_DD, mx + 3, my + 7, 5, 1);

  // papers + tiny red seal
  rp(ctx, INK, px - 20, py - 12, 14, 5);
  rp(ctx, CREAM, px - 19, py - 11, 12, 3);
  rp(ctx, PLANK_D, px - 17, py - 10, 7, 1);
  rp(ctx, RED, px - 10, py - 11, 2, 2);

  // banker lamp (glow ticks when busy)
  rp(ctx, MUSTARD_D, px - 16, py - 10, 6, 3);
  rp(ctx, LEAF_D, px - 18, py - 14, 10, 4);
  rp(ctx, LEAF, px - 17, py - 14, 8, 2);
  if (busy && Math.floor(t * 5) % 2) rp(ctx, CREAM, px - 14, py - 8, 2, 1);
}

function hqDesk(ctx) {
  // scroll + inkwell tucked behind tabletop edge
  rp(ctx, INK, 195, 106, 20, 9);
  rp(ctx, CREAM, 196, 107, 18, 6);
  rp(ctx, PLANK_D, 197, 109, 16, 1);
  rp(ctx, PLANK_D, 197, 111, 12, 1);
  rp(ctx, TERRA, 210, 107, 3, 6);
  rp(ctx, INK, 268, 105, 9, 10);
  rp(ctx, SHADOW, 269, 107, 7, 7);
  rp(ctx, SLATE_D, 269, 105, 7, 2);
  rp(ctx, CREAM, 274, 97, 2, 9);
  rp(ctx, CREAM, 276, 99, 3, 2);
  rp(ctx, CREAM_D, 276, 102, 2, 2);

  // timber desk with gold trim
  rp(ctx, INK, 185, 114, 110, 11);
  rp(ctx, TIMBER, 186, 115, 108, 8);
  rp(ctx, PLANK_D, 186, 115, 108, 2);
  rp(ctx, TIMBER_D, 186, 121, 108, 2);
  rp(ctx, INK, 187, 125, 106, 22);
  rp(ctx, TIMBER_D, 188, 126, 104, 20);
  rp(ctx, MUSTARD_D, 188, 126, 104, 2);
  rp(ctx, MUSTARD, 188, 126, 104, 1);
  for (const bx of [194, 260]) {
    rp(ctx, INK, bx, 130, 26, 14);
    rp(ctx, TIMBER, bx + 1, 131, 24, 12);
    rp(ctx, MUSTARD, bx + 2, 132, 2, 2);
    rp(ctx, MUSTARD, bx + 22, 132, 2, 2);
    rp(ctx, MUSTARD, bx + 2, 140, 2, 2);
    rp(ctx, MUSTARD, bx + 22, 140, 2, 2);
  }
  rPlaque(ctx, 240, 137, 'MAYOR', MUSTARD, INK, CREAM, 5);
}

/* ── Files Hall: cream walls, slate filing cabinets, corkboard, paper stacks ── */

function rCabinet(ctx, x, y) {
  rp(ctx, INK, x, y, 48, 60);
  rp(ctx, SLATE_D, x + 1, y + 1, 46, 58);
  rp(ctx, SLATE, x + 1, y + 1, 46, 3);
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      const dx = x + 3 + c * 15;
      const dy = y + 6 + r * 18;
      rp(ctx, SHADOW, dx - 1, dy - 1, 15, 17);
      rp(ctx, SLATE, dx, dy, 13, 15);
      rp(ctx, SLATE_D, dx, dy + 12, 13, 3);
      rp(ctx, CREAM, dx + 4, dy + 2, 5, 3);
      rp(ctx, MUSTARD, dx + 4, dy + 8, 5, 2);
    }
  }
}

function rNote(ctx, x, y, w, h, bg, pin, lines = 2) {
  rp(ctx, INK, x - 1, y - 1, w + 2, h + 2);
  rp(ctx, bg, x, y, w, h);
  rp(ctx, PLANK_DD, x + 2, y + 4, w - 5, 1);
  if (lines > 1) rp(ctx, PLANK_DD, x + 2, y + 7, w - 7, 1);
  if (lines > 2) rp(ctx, PLANK_DD, x + 2, y + 10, w - 9, 1);
  rp(ctx, pin, x + Math.floor(w / 2) - 1, y, 2, 2);
}

function filesBase(ctx) {
  rp(ctx, TERRA, 0, 0, W, 7);
  rp(ctx, TERRA_D, 0, 7, W, 2);
  rp(ctx, INK, 0, 9, W, 1);
  rp(ctx, CREAM, 0, 10, W, 61);
  for (let y = 17; y < 70; y += 8) rp(ctx, CREAM_D, 0, y, W, 1);
  rp(ctx, INK, 0, 71, W, 1);
  rp(ctx, PLANK_D, 0, 72, W, 14);
  for (let x = 6; x < W; x += 28) rp(ctx, DIRT_D, x, 72, 3, 14);
  rp(ctx, PLANK, 0, 73, W, 1);
  rp(ctx, INK, 0, 85, W, 1);

  // terracotta / dirt checker floor
  for (let y = 86; y < H; y += 18) {
    for (let x = 0; x < W; x += 24) {
      rp(ctx, ((x / 24 + (y - 86) / 18) & 1) ? TERRA : DIRT, x, y, 24, 18);
    }
  }
  rp(ctx, INK, 0, 86, W, 1);

  // mat in front of the desk
  rp(ctx, INK, 210, 92, 60, 66);
  rp(ctx, PLANK_D, 211, 93, 58, 64);
  rp(ctx, CREAM_D, 215, 96, 50, 57);
  rp(ctx, PLANK_D, 215, 96, 50, 2);
  rp(ctx, PLANK_D, 215, 152, 50, 2);

  rPlaque(ctx, 240, 18, 'FILES HALL', TERRA_D, CREAM, TERRA, 5);

  rCabinet(ctx, 10, 26);
  rCabinet(ctx, 422, 26);

  // corkboard
  rp(ctx, INK, 186, 28, 108, 38);
  rp(ctx, TIMBER_D, 187, 29, 106, 36);
  rp(ctx, DIRT, 190, 32, 100, 30);
  for (let y = 35; y < 60; y += 5) {
    for (let x = 194 + ((y / 5) & 1) * 4; x < 286; x += 9) rp(ctx, DIRT_D, x, y, 1, 1);
  }
  rNote(ctx, 195, 35, 14, 12, CREAM, RED, 2);
  rNote(ctx, 213, 42, 12, 11, MUSTARD, SLATE, 2);
  rNote(ctx, 229, 34, 16, 13, CREAM_D, RED, 3);
  rNote(ctx, 249, 45, 12, 10, PLANK, TEAL, 2);
  rNote(ctx, 265, 35, 15, 12, CREAM, MUSTARD, 2);
  rNote(ctx, 272, 48, 11, 9, CREAM_D, RED, 1);

  // wall calendar
  rp(ctx, INK, 356, 30, 22, 24);
  rp(ctx, CREAM, 357, 31, 20, 22);
  rp(ctx, RED, 357, 31, 20, 5);
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 4; c += 1) rp(ctx, (r === 1 && c === 2) ? RED : PLANK_D, 360 + c * 4, 39 + r * 4, 2, 2);
  }

  // copier
  rp(ctx, INK, 72, 56, 42, 30);
  rp(ctx, STONE, 73, 57, 40, 28);
  rp(ctx, INK, 78, 50, 26, 8);
  rp(ctx, CREAM, 80, 51, 22, 5);
  rp(ctx, STONE_D, 73, 57, 40, 4);
  rp(ctx, SLATE_D, 78, 58, 22, 3);
  rp(ctx, TEAL, 100, 63, 9, 6);
  rp(ctx, Math.floor(ctx._t || 0) % 2 ? LEAF : WATER, 101, 64, 7, 4);
  rp(ctx, MUSTARD, 76, 64, 3, 3);
  rp(ctx, RED, 80, 64, 3, 3);
  rp(ctx, STONE_D, 75, 72, 36, 11);
  rp(ctx, STONE, 75, 72, 36, 2);
  rp(ctx, SLATE_D, 88, 77, 10, 2);

  // paper box + bundle
  rp(ctx, INK, 124, 68, 38, 18);
  rp(ctx, TIMBER_D, 125, 69, 36, 16);
  rp(ctx, TIMBER, 125, 69, 36, 2);
  rp(ctx, CREAM, 128, 64, 30, 8);
  rp(ctx, CREAM_D, 128, 67, 30, 1);
  rp(ctx, CREAM_D, 128, 70, 30, 1);
  rp(ctx, PLANK_D, 131, 74, 24, 1);
  rp(ctx, PLANK_D, 131, 77, 24, 1);
  rp(ctx, INK, 318, 72, 30, 14);
  rp(ctx, CREAM, 320, 70, 26, 6);
  rp(ctx, CREAM_D, 320, 73, 26, 1);
  rp(ctx, TIMBER, 319, 76, 28, 9);
  rp(ctx, TIMBER_D, 319, 83, 28, 2);

  // waste bin
  rp(ctx, INK, 62, 82, 12, 16);
  rp(ctx, SLATE_D, 63, 83, 10, 14);
  rp(ctx, SLATE, 63, 83, 10, 2);
  rp(ctx, CREAM, 65, 80, 6, 4);
  rp(ctx, CREAM_D, 66, 82, 4, 1);
}

function filesStation(ctx, px, py, t, busy) {
  rp(ctx, INK, px - 23, py - 8, 46, 6);
  rp(ctx, PLANK, px - 22, py - 7, 44, 4);
  rp(ctx, CREAM, px - 22, py - 7, 44, 1);
  rp(ctx, PLANK_D, px - 22, py - 4, 44, 1);
  rp(ctx, INK, px - 21, py - 2, 42, 6);
  rp(ctx, SLATE_D, px - 20, py - 1, 40, 4);
  rp(ctx, SLATE, px - 20, py - 1, 40, 1);
  rp(ctx, MUSTARD, px - 6, py + 1, 12, 1);

  // document monitor + scanner light
  const mx = px + 4;
  const my = py - 19;
  rp(ctx, INK, mx - 1, my - 1, 16, 13);
  rp(ctx, SLATE_D, mx, my, 14, 11);
  rp(ctx, CREAM, mx + 2, my + 2, 10, 7);
  rp(ctx, TERRA, mx + 2, my + 2, 10, 2);
  rp(ctx, PLANK_DD, mx + 3, my + 5, 7, 1);
  rp(ctx, PLANK_DD, mx + 3, my + 7, 4, 1);
  rp(ctx, busy && Math.floor(t * 6) % 2 ? LEAF : CREAM, mx + 11, my, 2, 2);

  // paper stack + teal folder
  rp(ctx, INK, px - 20, py - 11, 15, 4);
  rp(ctx, CREAM, px - 19, py - 11, 13, 3);
  rp(ctx, CREAM_D, px - 19, py - 9, 13, 1);
  rp(ctx, INK, px - 17, py - 16, 7, 6);
  rp(ctx, TEAL, px - 16, py - 15, 5, 4);
  rp(ctx, CREAM, px - 15, py - 11, 3, 1);
}

function filesDesk(ctx) {
  // paper trays (left) and upright folders (right)
  rp(ctx, INK, 193, 104, 24, 11);
  rp(ctx, SLATE_D, 194, 105, 22, 9);
  rp(ctx, SLATE, 194, 105, 22, 1);
  rp(ctx, CREAM, 197, 107, 16, 3);
  rp(ctx, CREAM_D, 197, 109, 16, 1);
  rp(ctx, INK, 193, 94, 24, 10);
  rp(ctx, SLATE, 194, 95, 22, 8);
  rp(ctx, CREAM, 197, 96, 16, 3);
  rp(ctx, PLANK_D, 198, 98, 12, 1);
  rp(ctx, INK, 193, 114, 24, 4);
  const folders = [TERRA, TEAL, MUSTARD];
  folders.forEach((c, k) => {
    const fx = 268 + k * 7;
    rp(ctx, INK, fx, 100 + k, 8, 16);
    rp(ctx, c, fx + 1, 101 + k, 6, 14);
    rp(ctx, CREAM, fx + 3, 104 + k, 2, 3);
  });

  // slate + plank desk
  rp(ctx, INK, 185, 114, 110, 11);
  rp(ctx, PLANK, 186, 115, 108, 8);
  rp(ctx, CREAM, 186, 115, 108, 2);
  rp(ctx, PLANK_D, 186, 121, 108, 2);
  rp(ctx, INK, 187, 125, 106, 22);
  rp(ctx, SLATE_D, 188, 126, 104, 20);
  rp(ctx, SLATE, 188, 126, 104, 2);
  for (const bx of [192, 268]) {
    rp(ctx, SHADOW, bx, 130, 20, 13);
    rp(ctx, SLATE, bx + 1, 131, 18, 11);
    rp(ctx, SLATE_D, bx + 1, 139, 18, 3);
    rp(ctx, MUSTARD, bx + 7, 135, 6, 2);
  }
  rPlaque(ctx, 240, 137, 'FILES', TERRA, CREAM, MUSTARD, 5);

  // loose sheet + stamp + ink pad on the tabletop
  rp(ctx, INK, 222, 116, 15, 7);
  rp(ctx, CREAM, 223, 117, 13, 5);
  rp(ctx, PLANK_DD, 225, 118, 9, 1);
  rp(ctx, PLANK_DD, 225, 120, 6, 1);
  rp(ctx, INK, 256, 117, 12, 3);
  rp(ctx, SLATE_D, 257, 118, 10, 1);
  rp(ctx, INK, 260, 113, 5, 5);
  rp(ctx, RED, 261, 114, 3, 4);
  rp(ctx, MUSTARD_D, 260, 116, 5, 1);
}

/* ── Video Hall: film strips, green screen, marquee, clapperboard, tripod camera ── */

function filmStrip(ctx, x, y, h) {
  rp(ctx, INK, x, y, 16, h);
  rp(ctx, SHADOW, x + 1, y + 1, 14, h - 2);
  const frames = [VID, TEAL, TERRA, MUSTARD, WATER_D];
  let k = 0;
  for (let fy = y + 3; fy < y + h - 11; fy += 15, k += 1) {
    rp(ctx, frames[k % frames.length], x + 3, fy, 10, 9);
    rp(ctx, INK, x + 5, fy + 2, 6, 5);
    rp(ctx, CREAM, x + 6 + (k % 2) * 2, fy + 3, 2, 2);
    rp(ctx, CREAM_D, x + 1, fy - 2, 2, 2);
    rp(ctx, CREAM_D, x + 13, fy - 2, 2, 2);
    rp(ctx, CREAM_D, x + 1, fy + 10, 2, 2);
    rp(ctx, CREAM_D, x + 13, fy + 10, 2, 2);
  }
}

function videoBase(ctx, t, busy) {
  rp(ctx, VID, 0, 0, W, 7);
  rp(ctx, VID_D, 0, 7, W, 2);
  rp(ctx, INK, 0, 9, W, 1);
  rp(ctx, VID_DD, 0, 10, W, 76);
  for (let x = 8; x < W; x += 24) rp(ctx, VID_D, x, 10, 1, 62);
  rp(ctx, INK, 0, 85, W, 1);

  // dark studio checker floor + purple carpet runner
  for (let y = 86; y < H; y += 18) {
    for (let x = 0; x < W; x += 24) {
      rp(ctx, ((x / 24 + (y - 86) / 18) & 1) ? SHADOW : INK, x, y, 24, 18);
    }
  }
  rp(ctx, INK, 193, 89, 94, 72);
  rp(ctx, VID_D, 194, 90, 92, 70);
  rp(ctx, VID, 198, 94, 84, 2);
  rp(ctx, VID, 198, 94, 2, 64);
  rp(ctx, VID, 280, 94, 2, 64);
  for (let y = 104; y < 152; y += 12) {
    for (let x = 207; x < 274; x += 12) rp(ctx, VID, x, y, 2, 2);
  }

  // marquee sign with chasing bulbs
  rp(ctx, INK, 186, 2, 108, 25);
  rp(ctx, SHADOW, 187, 3, 106, 23);
  rp(ctx, VID_DD, 189, 6, 102, 17);
  rText(ctx, 'VIDEO HALL', 240, 15, CREAM, 5);
  for (let i = 0; i < 13; i += 1) {
    const bx = 191 + i * 8;
    const lit = (i + Math.floor(t * 4)) % 2 === 0;
    rp(ctx, lit ? MUSTARD : TIMBER_D, bx, 4, 3, 2);
    rp(ctx, lit ? MUSTARD : TIMBER_D, bx, 23, 3, 2);
  }

  // chroma green screen with corner markers
  rp(ctx, INK, 194, 27, 92, 59);
  rp(ctx, LEAF, 195, 28, 90, 57);
  rp(ctx, LEAF_D, 195, 28, 90, 2);
  for (let y = 36; y < 82; y += 10) {
    for (let x = 204; x < 280; x += 10) rp(ctx, LEAF_M, x, y, 1, 1);
  }
  for (const [cx, cy] of [[199, 32], [273, 32], [199, 76], [273, 76]]) {
    rp(ctx, LEAF_D, cx + 2, cy + 2, 8, 3);
    rp(ctx, LEAF_D, cx + 2, cy + 2, 3, 8);
  }

  // film strips
  filmStrip(ctx, 12, 18, 68);
  filmStrip(ctx, 40, 18, 68);
  filmStrip(ctx, 424, 18, 68);
  filmStrip(ctx, 452, 18, 68);

  // terracotta play poster (left) + clapperboard (right)
  rp(ctx, INK, 104, 28, 60, 42);
  rp(ctx, TERRA, 105, 29, 58, 40);
  rp(ctx, TERRA_D, 105, 61, 58, 8);
  rp(ctx, CREAM, 108, 33, 52, 5);
  for (let x = 111; x < 156; x += 9) rp(ctx, TERRA_D, x, 35, 5, 1);
  rPlay(ctx, 135, 51, 8, TERRA_D);
  rPlay(ctx, 134, 50, 8, CREAM);
  rp(ctx, CREAM, 105, 29, 2, 2);
  rp(ctx, CREAM, 161, 29, 2, 2);

  rp(ctx, INK, 318, 28, 62, 42);
  rp(ctx, SHADOW, 319, 29, 60, 8);
  for (let k = 0; k < 4; k += 1) {
    for (let r = 0; r < 6; r += 1) rp(ctx, CREAM, 322 + k * 15 + r, 30 + r, 7, 1);
  }
  rp(ctx, INK, 319, 37, 60, 2);
  rp(ctx, CREAM, 320, 39, 58, 29);
  for (const [lx, lw] of [[44, 50], [49, 42], [54, 48], [59, 30]]) rp(ctx, SHADOW, 325, lx, lw, 2);
  rp(ctx, SLATE, 326, 38, 7, 3);
  rp(ctx, SLATE, 365, 38, 7, 3);

  // tripod camera between desk and right stations
  for (let r = 0; r < 24; r += 1) {
    rp(ctx, INK, 322 - Math.floor(r * 0.5), 104 + r, 2, 1);
    rp(ctx, INK, 326 + Math.floor(r * 0.5), 104 + r, 2, 1);
  }
  rp(ctx, INK, 323, 102, 3, 26);
  rp(ctx, SHADOW, 324, 102, 1, 24);
  rp(ctx, INK, 302, 83, 10, 12);
  rp(ctx, SLATE_D, 303, 84, 8, 10);
  rp(ctx, WATER, 303, 86, 3, 5);
  rp(ctx, WATER_M, 304, 87, 1, 2);
  rp(ctx, INK, 310, 76, 28, 22);
  rp(ctx, VID_D, 311, 77, 26, 20);
  rp(ctx, VID, 311, 77, 26, 3);
  rp(ctx, SHADOW, 314, 85, 20, 5);
  rp(ctx, INK, 328, 80, 8, 5);
  rp(ctx, SLATE_D, 329, 81, 6, 3);
  const rec = busy && Math.floor(t * 3) % 2 === 0;
  rp(ctx, INK, 332, 73, 6, 4);
  rp(ctx, rec ? RED : RED_D, 333, 74, 4, 2);
}

function videoStation(ctx, px, py, t, busy) {
  rp(ctx, INK, px - 23, py - 8, 46, 6);
  rp(ctx, SLATE_D, px - 22, py - 7, 44, 4);
  rp(ctx, SLATE, px - 22, py - 7, 44, 1);
  rp(ctx, INK, px - 21, py - 2, 42, 6);
  rp(ctx, SLATE_D, px - 20, py - 1, 40, 4);
  rp(ctx, VID, px - 20, py - 1, 40, 1);
  rp(ctx, MUSTARD, px - 6, py + 1, 12, 1);

  // film reel on the left
  rDisc(ctx, INK, px - 13, py - 11, 7);
  rDisc(ctx, SLATE_D, px - 13, py - 11, 6);
  rDisc(ctx, SHADOW, px - 13, py - 11, 3);
  rp(ctx, CREAM, px - 14, py - 12, 2, 2);
  rp(ctx, CREAM_D, px - 17, py - 14, 2, 2);
  rp(ctx, CREAM_D, px - 9, py - 14, 2, 2);
  rp(ctx, CREAM_D, px - 17, py - 9, 2, 2);
  rp(ctx, CREAM_D, px - 9, py - 9, 2, 2);

  // playback monitor
  const mx = px + 4;
  const my = py - 19;
  rp(ctx, INK, mx - 1, my - 1, 16, 13);
  rp(ctx, SLATE_D, mx, my, 14, 11);
  rp(ctx, busy ? SHADOW : INK, mx + 1, my + 1, 12, 9);
  rPlay(ctx, mx + 7, my + 5, 3, busy ? MUSTARD : SLATE_D);
  if (busy) rp(ctx, VID, mx + 2, my + 8, 10, 1);
  rp(ctx, busy && Math.floor(t * 6) % 2 ? RED : RED_D, mx, my, 2, 2);
}

function videoDesk(ctx, t, busy) {
  rp(ctx, INK, 185, 114, 110, 11);
  rp(ctx, SLATE_D, 186, 115, 108, 8);
  rp(ctx, SLATE, 186, 115, 108, 2);
  rp(ctx, VID_D, 186, 121, 108, 2);

  // colour bars monitor
  rp(ctx, INK, 194, 91, 24, 20);
  rp(ctx, SLATE_D, 195, 92, 22, 18);
  rp(ctx, SLATE, 195, 92, 22, 1);
  const bars = [CREAM, MUSTARD, WATER, LEAF, VID, RED];
  bars.forEach((c, i) => rp(ctx, c, 197 + i * 3, 94, 3, 9));
  rp(ctx, SHADOW, 197, 103, 6, 3);
  rp(ctx, SLATE_D, 203, 103, 6, 3);
  rp(ctx, SHADOW, 209, 103, 6, 3);
  rp(ctx, INK, 204, 111, 4, 3);
  rp(ctx, SLATE_D, 200, 113, 12, 1);

  // playback monitor
  rp(ctx, INK, 222, 91, 24, 20);
  rp(ctx, SLATE_D, 223, 92, 22, 18);
  rp(ctx, SLATE, 223, 92, 22, 1);
  rp(ctx, SHADOW, 225, 94, 18, 11);
  rPlay(ctx, 235, 99, 4, MUSTARD);
  rp(ctx, INK, 225, 105, 18, 2);
  rp(ctx, MUSTARD, 226, 105, busy ? 2 + Math.floor(((t * 0.5) % 1) * 14) : 8, 1);
  rp(ctx, INK, 232, 111, 4, 3);
  rp(ctx, SLATE_D, 228, 113, 12, 1);

  // keyboard + mouse
  rKeys(ctx, 250, 116, 30, SLATE);
  rp(ctx, MUSTARD, 283, 116, 3, 4);

  // front panel
  rp(ctx, INK, 187, 125, 106, 22);
  rp(ctx, SLATE_D, 188, 126, 104, 20);
  rp(ctx, SLATE, 188, 126, 104, 1);
  rp(ctx, VID, 188, 127, 104, 2);
  for (const fx of [191, 271]) {
    rp(ctx, SHADOW, fx, 132, 18, 8);
    for (let i = 0; i < 3; i += 1) {
      rp(ctx, CREAM_D, fx + 1 + i * 6, 133, 2, 2);
      rp(ctx, CREAM_D, fx + 1 + i * 6, 137, 2, 2);
      rp(ctx, VID_D, fx + 3 + i * 6, 133, 2, 2);
      rp(ctx, VID_D, fx + 3 + i * 6, 137, 2, 2);
    }
  }
  rPlaque(ctx, 240, 137, 'VIDEO', VID_D, CREAM, VID, 5);
}

/* ── Audio Hall: acoustic foam, booth window, ON AIR sign, wedge EQ bars ── */

function audioBase(ctx, t, busy) {
  rp(ctx, TEAL_D, 0, 0, W, WALL);
  rp(ctx, SHADOW, 0, 0, W, 6);
  rp(ctx, INK, 0, 6, W, 1);

  // acoustic foam panels: 5 x 2 per side, alternating shades
  for (const ox of [12, 322]) {
    for (let r = 0; r < 2; r += 1) {
      for (let c = 0; c < 5; c += 1) {
        const x = ox + c * 30;
        const y = 14 + r * 26;
        const alt = (r + c) & 1;
        rp(ctx, INK, x - 1, y - 1, 28, 24);
        rp(ctx, alt ? TIMBER_D : SHADOW, x, y, 26, 22);
        rp(ctx, alt ? TIMBER : TEAL_D, x + 1, y + 1, 24, 1);
        for (let d = 0; d < 4; d += 1) {
          for (let e = 0; e < 4; e += 1) {
            rp(ctx, alt ? SHADOW : TEAL_D, x + 4 + e * 6 + (d & 1) * 3, y + 4 + d * 5, 2, 2);
          }
        }
      }
    }
  }

  // ON AIR sign
  const on = busy && Math.floor(t * 3) % 2 === 0;
  rp(ctx, INK, 199, 5, 82, 17);
  rp(ctx, busy ? (on ? RED : RED_D) : RED_D, 200, 6, 80, 15);
  rp(ctx, busy ? (on ? TERRA : RED_D) : RED_D, 201, 7, 78, 1);
  rText(ctx, 'ON AIR', 240, 14, busy && on ? CREAM : CREAM_D, 5);

  // booth window with mic + pop filter
  rp(ctx, INK, 194, 26, 92, 39);
  rp(ctx, TIMBER, 195, 27, 90, 37);
  rp(ctx, TIMBER_D, 195, 59, 90, 5);
  rp(ctx, INK, 199, 31, 82, 27);
  rp(ctx, WATER_D, 200, 32, 80, 25);
  rp(ctx, WATER_M, 202, 33, 16, 1);
  rp(ctx, WATER_M, 202, 35, 8, 1);
  rp(ctx, WATER_M, 270, 53, 8, 1);
  rp(ctx, INK, 219, 38, 8, 13);
  rp(ctx, SLATE_D, 220, 39, 6, 11);
  rp(ctx, SLATE, 221, 40, 4, 3);
  rp(ctx, INK, 222, 51, 2, 10);
  rDisc(ctx, INK, 236, 44, 9);
  rDisc(ctx, WATER_M, 236, 44, 8);
  rDisc(ctx, WATER_D, 236, 44, 6);
  rp(ctx, INK, 234, 52, 2, 8);

  // pulsing wall speakers
  for (const sx of [164, 292]) {
    const cx = sx + 12;
    rp(ctx, INK, sx, 32, 24, 54);
    rp(ctx, TIMBER_D, sx + 1, 33, 22, 52);
    rp(ctx, TIMBER, sx + 1, 33, 22, 2);
    rp(ctx, TIMBER, sx + 2, 34, 2, 50);
    rDisc(ctx, INK, cx, 43, 5);
    rDisc(ctx, SLATE_D, cx, 43, 4);
    rp(ctx, SLATE, cx - 1, 42, 2, 2);
    rDisc(ctx, INK, cx, 64, 9);
    rDisc(ctx, SLATE_D, cx, 64, 8);
    rDisc(ctx, SHADOW, cx, 64, 5);
    const pulse = busy && Math.floor(t * 6) % 2;
    rDisc(ctx, pulse ? MUSTARD : SLATE, cx, 64, pulse ? 4 : 3);
    rp(ctx, CREAM, cx - 1, 63, 2, 2);
    rp(ctx, INK, cx - 4, 80, 8, 2);
  }

  // wall equalizer bars (animate while busy)
  for (const ox of [24, 320]) {
    for (let i = 0; i < 23; i += 1) {
      const x = ox + i * 6;
      const wave = busy
        ? 0.5 + 0.5 * Math.sin(t * 6 + i * 0.9 + (ox === 320 ? 1.7 : 0))
        : ((i * 7) % 5) / 5;
      const h = 2 + Math.round(wave * 11);
      const col = i % 3 === 0 ? LEAF : i % 3 === 1 ? MUSTARD : TEAL;
      rp(ctx, INK, x, 84 - h, 4, h + 1);
      rp(ctx, col, x + 1, 85 - h, 2, h - 1);
    }
  }

  rPlaque(ctx, 240, 75, 'AUDIO HALL', TEAL_D, CREAM, TEAL, 5);

  // wood plank floor
  rp(ctx, INK, 0, WALL, W, 1);
  rp(ctx, PLANK, 0, 87, W, H - 87);
  for (let r = 0; r < 6; r += 1) {
    const y = 87 + r * 13;
    rp(ctx, PLANK_D, 0, y + 12, W, 1);
    for (let x = (r & 1) * 26 + 10; x < W; x += 52) {
      rp(ctx, PLANK_D, x, y, 1, 12);
      rp(ctx, CREAM_D, x + 4 + ((r * 7) % 18), y + 3, 10, 1);
    }
  }
}

function audioStation(ctx, px, py, t, busy) {
  rp(ctx, INK, px - 23, py - 8, 46, 6);
  rp(ctx, TEAL_D, px - 22, py - 7, 44, 4);
  rp(ctx, TEAL, px - 22, py - 7, 44, 1);
  rp(ctx, INK, px - 21, py - 2, 42, 6);
  rp(ctx, TEAL_D, px - 20, py - 1, 40, 4);
  rp(ctx, TEAL, px - 20, py - 1, 40, 1);
  rp(ctx, MUSTARD, px - 6, py + 1, 12, 1);

  // headphones
  rp(ctx, INK, px - 18, py - 20, 12, 2);
  rp(ctx, SHADOW, px - 17, py - 19, 10, 1);
  rp(ctx, INK, px - 20, py - 18, 4, 6);
  rp(ctx, SLATE_D, px - 19, py - 17, 2, 4);
  rp(ctx, INK, px - 8, py - 18, 5, 6);
  rp(ctx, SLATE_D, px - 7, py - 17, 3, 4);

  // mini mixer with live faders
  rp(ctx, INK, px - 20, py - 12, 16, 11);
  rp(ctx, TEAL_D, px - 19, py - 11, 14, 9);
  rp(ctx, TEAL, px - 19, py - 11, 14, 1);
  for (const fx of [px - 17, px - 13, px - 9]) rp(ctx, SHADOW, fx, py - 9, 1, 6);
  for (let i = 0; i < 3; i += 1) {
    const pos = busy ? Math.floor(t * 5 + i * 1.3) % 3 : (i + 1) % 3;
    rp(ctx, MUSTARD, px - 18 + i * 4, py - 9 + pos, 3, 2);
  }

  // waveform monitor
  const mx = px + 4;
  const my = py - 19;
  rp(ctx, INK, mx - 1, my - 1, 16, 13);
  rp(ctx, SLATE_D, mx, my, 14, 11);
  rp(ctx, SHADOW, mx + 1, my + 1, 12, 9);
  for (let i = 0; i < 5; i += 1) {
    const bh = busy ? 2 + (Math.floor(t * 8 + i * 1.3) % 4) * 2 : i % 2 ? 4 : 2;
    rp(ctx, i % 2 ? LEAF : TEAL, mx + 2 + i * 2, my + 5 - Math.floor(bh / 2), 1, bh);
  }
  rp(ctx, busy && Math.floor(t * 6) % 2 ? RED : RED_D, mx, my, 2, 2);
}

function audioDesk(ctx, t, busy) {
  rp(ctx, INK, 185, 114, 110, 11);
  rp(ctx, TEAL_D, 186, 115, 108, 8);
  rp(ctx, TEAL, 186, 115, 108, 2);
  rp(ctx, SHADOW, 186, 122, 108, 1);

  // faders
  for (let i = 0; i < 6; i += 1) {
    const fx = 197 + i * 9;
    rp(ctx, SHADOW, fx, 116, 2, 6);
    const pos = busy ? Math.floor(t * 5 + i) % 4 : [1, 2, 0, 3, 1, 2][i];
    rp(ctx, MUSTARD, fx - 1, 116 + pos, 4, 2);
  }
  // knobs
  for (let i = 0; i < 5; i += 1) {
    const kx = 252 + i * 8;
    rp(ctx, INK, kx, 117, 5, 5);
    rp(ctx, MUSTARD, kx + 1, 118, 3, 3);
    rp(ctx, CREAM, kx + 1, 118, 1, 1);
  }

  // mini speakers on the table ends
  for (const sx of [189, 282]) {
    rp(ctx, INK, sx, 103, 10, 12);
    rp(ctx, TIMBER_D, sx + 1, 104, 8, 10);
    rp(ctx, TIMBER, sx + 1, 104, 8, 1);
    rDisc(ctx, INK, sx + 5, 110, 3);
    rDisc(ctx, busy && Math.floor(t * 6) % 2 ? MUSTARD : SLATE_D, sx + 5, 110, 2);
  }

  // front panel
  rp(ctx, INK, 187, 125, 106, 22);
  rp(ctx, TEAL_D, 188, 126, 104, 20);
  rp(ctx, TEAL, 188, 126, 104, 1);
  for (const vx of [195, 265]) {
    for (let vy = 131; vy <= 143; vy += 4) rp(ctx, SHADOW, vx, vy, 20, 1);
  }
  rPlaque(ctx, 240, 137, 'AUDIO', MUSTARD, INK, CREAM, 5);
}

/* ── Download Hall: ribbed blue walls, hazard stripe, terminal, server racks ── */

function downloadBase(ctx, t, busy) {
  rp(ctx, BLUE, 0, 0, W, 7);
  rp(ctx, BLUE_D, 0, 7, W, 3);
  rp(ctx, INK, 0, 10, W, 1);
  rp(ctx, BLUE_D, 0, 11, W, 60);
  for (let x = 0; x < W; x += 12) {
    rp(ctx, BLUE, x, 11, 2, 60);
    rp(ctx, SHADOW, x + 2, 11, 2, 60);
  }
  // hazard baseboard
  rp(ctx, INK, 0, 71, W, 1);
  rp(ctx, MUSTARD, 0, 72, W, 14);
  for (let k = -14; k < W; k += 16) {
    for (let r = 0; r < 14; r += 1) {
      const x = k + r;
      if (x >= 0 && x + 4 <= W) rp(ctx, INK, x, 72 + r, 4, 1);
    }
  }
  rp(ctx, INK, 0, 85, W, 1);

  // steel plate floor + dashed loading zone
  rp(ctx, SLATE_D, 0, 86, W, H - 86);
  rp(ctx, SLATE, 0, 86, W, 2);
  for (let x = 0; x < W; x += 24) rp(ctx, SHADOW, x, 88, 1, H - 88);
  for (let y = 104; y < H; y += 18) rp(ctx, SHADOW, 0, y, W, 1);
  for (let x = 172; x < 304; x += 10) {
    rp(ctx, MUSTARD, x, 92, 6, 2);
    rp(ctx, MUSTARD, x, 156, 6, 2);
  }
  for (let y = 96; y < 154; y += 10) {
    rp(ctx, MUSTARD, 172, y, 2, 6);
    rp(ctx, MUSTARD, 306, y, 2, 6);
  }

  // terminal
  rp(ctx, INK, 176, 22, 128, 48);
  rp(ctx, SLATE_D, 177, 23, 126, 46);
  rp(ctx, SLATE, 177, 23, 126, 2);
  rp(ctx, INK, 181, 27, 118, 33);
  rp(ctx, SHADOW, 182, 28, 116, 31);
  rText(ctx, 'DOWNLOAD HALL', 240, 34, CREAM, 5);
  rp(ctx, MUSTARD_D, 185, 40, 44, 2);
  rp(ctx, TEAL, 185, 44, 70, 2);
  rp(ctx, CREAM_D, 185, 48, 30, 2);
  rp(ctx, INK, 185, 52, 110, 6);
  rp(ctx, MUSTARD, 186, 53, busy ? 4 + Math.floor(((t * 0.4) % 1) * 104) : 34, 4);
  for (const vx of [186, 191, 196]) rp(ctx, SHADOW, vx, 63, 20 - (vx - 186), 1);
  const leds = [LEAF, MUSTARD, WATER];
  for (let k = 0; k < 3; k += 1) {
    const on = busy ? Math.floor(t * 5 + k * 1.3) % 2 === 0 : k === 0;
    rp(ctx, on ? leds[k] : SHADOW, 282 + k * 7, 62, 4, 4);
  }

  // bobbing down-arrow disc above the terminal
  const bob = busy ? Math.round(Math.sin(t * 4) * 2) : 0;
  const ay = 15 + bob;
  rDisc(ctx, INK, 240, ay, 11);
  rDisc(ctx, MUSTARD, 240, ay, 10);
  rp(ctx, CREAM, 233, ay - 7, 3, 2);
  rp(ctx, CREAM, 232, ay - 5, 2, 2);
  rArrowDown(ctx, 240, ay - 4, INK, 1);

  // server racks
  for (const rx of [8, 422]) {
    rp(ctx, INK, rx, 22, 50, 64);
    rp(ctx, SLATE_D, rx + 1, 23, 48, 62);
    rp(ctx, SLATE, rx + 1, 23, 48, 2);
    for (let u = 0; u < 5; u += 1) {
      const uy = 27 + u * 11;
      rp(ctx, INK, rx + 4, uy, 42, 9);
      rp(ctx, SHADOW, rx + 5, uy + 1, 40, 7);
      rp(ctx, SLATE_D, rx + 5, uy + 1, 40, 1);
      for (let v = 0; v < 4; v += 1) rp(ctx, SLATE_D, rx + 8 + v * 5, uy + 3, 3, 4);
      const phase = busy
        ? Math.floor(t * 5 + u * 1.7 + (rx > 200 ? 2 : 0)) % 3
        : (u + (rx > 200 ? 1 : 0)) % 3;
      rp(ctx, phase === 0 ? LEAF : phase === 1 ? MUSTARD : SHADOW, rx + 40, uy + 2, 2, 2);
      rp(ctx, phase === 1 ? LEAF : SHADOW, rx + 40, uy + 5, 2, 2);
    }
    rp(ctx, SHADOW, rx + 6, 81, 38, 3);
    rp(ctx, MUSTARD, rx + 8, 82, 6, 1);
  }

  // parcel crates by the wall
  rCrate(ctx, 142, 98, 24, 14);
  rCrate(ctx, 148, 87, 16, 11);
  rCrate(ctx, 316, 98, 24, 14);
  rCrate(ctx, 320, 87, 16, 11);
}

function downloadStation(ctx, px, py, t, busy) {
  // steel desk with blue stripe
  rp(ctx, INK, px - 23, py - 8, 46, 6);
  rp(ctx, SLATE_D, px - 22, py - 7, 44, 4);
  rp(ctx, SLATE, px - 22, py - 7, 44, 1);
  rp(ctx, BLUE, px - 22, py - 5, 44, 1);
  rp(ctx, INK, px - 21, py - 2, 42, 6);
  rp(ctx, SLATE_D, px - 20, py - 1, 40, 4);
  rp(ctx, BLUE_D, px - 20, py + 1, 40, 2);

  // parcel with tape + label
  rCrate(ctx, px - 20, py - 14, 14, 11);
  rp(ctx, MUSTARD, px - 14, py - 14, 3, 11);
  rp(ctx, CREAM_D, px - 11, py - 8, 4, 3);

  // down-arrow monitor
  const mx = px + 4;
  const my = py - 19;
  rp(ctx, INK, mx - 1, my - 1, 16, 13);
  rp(ctx, SLATE_D, mx, my, 14, 11);
  rp(ctx, SHADOW, mx + 1, my + 1, 12, 9);
  const c = busy && Math.floor(t * 4) % 2 ? CREAM : MUSTARD;
  rArrowDown(ctx, mx + 7, my + 2, c, 1);
  rp(ctx, busy && Math.floor(t * 6) % 2 ? LEAF : SHADOW, mx, my, 2, 2);
}

function downloadDesk(ctx, t, busy) {
  rp(ctx, INK, 185, 114, 110, 11);
  rp(ctx, SLATE, 186, 115, 108, 8);
  rp(ctx, SLATE_D, 186, 115, 108, 2);
  rp(ctx, BLUE_D, 186, 122, 108, 1);

  // small arrow monitor
  rp(ctx, INK, 198, 95, 22, 17);
  rp(ctx, SLATE_D, 199, 96, 20, 15);
  rp(ctx, SHADOW, 200, 97, 18, 13);
  rArrowDown(ctx, 209, 100, busy && Math.floor(t * 4) % 2 ? CREAM : MUSTARD, 1);
  rp(ctx, SLATE_D, 207, 112, 4, 3);

  rKeys(ctx, 222, 117, 20, SLATE_D);

  // parcel with tape + label
  rCrate(ctx, 246, 106, 28, 17);
  rp(ctx, MUSTARD, 258, 106, 4, 17);
  rp(ctx, CREAM, 250, 112, 6, 4);

  // front panel
  rp(ctx, INK, 187, 125, 106, 22);
  rp(ctx, SLATE_D, 188, 126, 104, 20);
  rp(ctx, BLUE_D, 188, 126, 104, 2);
  for (const rx of [195, 281]) {
    rp(ctx, SLATE, rx, 130, 4, 4);
    rp(ctx, SLATE, rx, 142, 4, 4);
  }
  rPlaque(ctx, 240, 137, 'DOWNLOAD', BLUE_D, CREAM, BLUE, 5);
}

export function paintRoomBase(ctx, key, t, busy) {
  if (key === 'hq') hqBase(ctx, t, busy);
  else if (key === 'files') filesBase(ctx, t, busy);
  else if (key === 'video') videoBase(ctx, t, busy);
  else if (key === 'audio') audioBase(ctx, t, busy);
  else downloadBase(ctx, t, busy);
}

export function paintRoomDesk(ctx, key, t, busy) {
  if (key === 'hq') hqDesk(ctx, t, busy);
  else if (key === 'files') filesDesk(ctx, t, busy);
  else if (key === 'video') videoDesk(ctx, t, busy);
  else if (key === 'audio') audioDesk(ctx, t, busy);
  else downloadDesk(ctx, t, busy);
}

export function paintCrewStation(ctx, key, px, py, i, t, busy) {
  if (key === 'hq') hqStation(ctx, px, py, t, busy, i);
  else if (key === 'files') filesStation(ctx, px, py, t, busy);
  else if (key === 'video') videoStation(ctx, px, py, t, busy);
  else if (key === 'audio') audioStation(ctx, px, py, t, busy);
  else downloadStation(ctx, px, py, t, busy);
}
