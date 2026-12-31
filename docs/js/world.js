// Open Town — world layout data, blocked tiles and tile pathfinding.

export const TS = 16;
export const MAP_W = 64;
export const MAP_H = 48;
export const WORLD_W = MAP_W * TS;
export const WORLD_H = MAP_H * TS;

export const BUILDINGS = [
  {
    id: 'hq', kind: 'hq', dept: null, name: 'Xavon HQ', role: 'City Hall',
    x: 27, y: 5, w: 10, h: 8, doorX: 32, goal: { x: 32, y: 13 },
    roof: '#b83a2e', roofDark: '#7e2219', wall: '#f4e3c4', wallShade: '#e3cda6', trim: '#f2c14e',
    sign: 'XAVON HQ', sub: 'CITY HALL'
  },
  {
    id: 'files', kind: 'dept', dept: 'files', name: 'Files Hall', role: 'File Department',
    x: 8, y: 11, w: 9, h: 8, doorX: 12, goal: { x: 12, y: 19 },
    roof: '#e4572e', roofDark: '#a5381a', wall: '#f8ead2', wallShade: '#e7d2ae', trim: '#8f2d10',
    sign: 'FILES HALL', sub: 'DOCS & IMAGES'
  },
  {
    id: 'video', kind: 'dept', dept: 'video', name: 'Video Hall', role: 'Video Department',
    x: 47, y: 11, w: 9, h: 8, doorX: 51, goal: { x: 51, y: 19 },
    roof: '#7357e8', roofDark: '#43309f', wall: '#f3e7d8', wallShade: '#dfceb8', trim: '#3d2a9e',
    sign: 'VIDEO HALL', sub: 'VIDEO TOOLS'
  },
  {
    id: 'audio', kind: 'dept', dept: 'audio', name: 'Audio Hall', role: 'Audio Department',
    x: 8, y: 28, w: 9, h: 8, doorX: 12, goal: { x: 12, y: 36 },
    roof: '#0f8f82', roofDark: '#075e56', wall: '#eef1dc', wallShade: '#d6dcc0', trim: '#075e56',
    sign: 'AUDIO HALL', sub: 'AUDIO TOOLS'
  },
  {
    id: 'download', kind: 'dept', dept: 'download', name: 'Download Hall', role: 'Download Department',
    x: 47, y: 28, w: 9, h: 8, doorX: 51, goal: { x: 51, y: 36 },
    roof: '#2563eb', roofDark: '#153e96', wall: '#eef0e4', wallShade: '#d8dcc8', trim: '#153e96',
    sign: 'DOWNLOAD HALL', sub: 'YT & TIKTOK'
  }
];

export const getBuilding = (id) => BUILDINGS.find((b) => b.id === id) || null;

// Decorative residential ring: 4x3 gable houses, 3 variants (A, B balcony, C awning + crates).
export const HOUSES = [
  { id: 'h1', x: 8, y: 3, w: 4, h: 3, doorX: 9, variant: 'A', roof: 'terracotta', icon: 'book', accent: '#C93F4A' },
  { id: 'h2', x: 14, y: 3, w: 4, h: 3, doorX: 15, variant: 'B', roof: 'slate', icon: 'note', accent: '#2E9090' },
  { id: 'h3', x: 19, y: 21, w: 4, h: 3, doorX: 20, variant: 'C', roof: 'terracotta', icon: 'cup', accent: '#D8A52F' },
  { id: 'h4', x: 19, y: 26, w: 4, h: 3, doorX: 20, variant: 'A', roof: 'slate', icon: 'leaf', accent: '#3F8F4F' },
  { id: 'h5', x: 37, y: 8, w: 4, h: 3, doorX: 38, variant: 'B', roof: 'terracotta', icon: 'star', accent: '#C93F4A' },
  { id: 'h6', x: 42, y: 8, w: 4, h: 3, doorX: 43, variant: 'A', roof: 'slate', icon: 'heart', accent: '#C93F4A' },
  { id: 'h7', x: 56, y: 21, w: 4, h: 3, doorX: 57, variant: 'C', roof: 'slate', icon: 'wrench', accent: '#2E9090' },
  { id: 'h8', x: 56, y: 26, w: 4, h: 3, doorX: 57, variant: 'B', roof: 'terracotta', icon: 'note', accent: '#D8A52F' }
];

// Border lampposts (drawn on the blocked border tiles, purely decorative).
export const LAMPS = [
  ...Array.from({ length: 15 }, (_, i) => [4 + i * 4, 1]),
  ...Array.from({ length: 10 }, (_, i) => [1, 6 + i * 4]),
  ...Array.from({ length: 10 }, (_, i) => [MAP_W - 2, 6 + i * 4])
];

export const PLAZA = { x: 23, y: 15, w: 19, h: 17 }; // x23..41, y15..31
export const FOUNTAIN = { x: 31, y: 20, w: 3, h: 3 };
export const LAKE = { x: 24, y: 40, w: 11, h: 7, sandX: 23, sandW: 13, sandY: 39, sandH: 8 };
export const SOCCER = { x: 36, y: 39, w: 10, h: 8 };

export const PATHS = [
  { x: 31, y: 13, w: 3, h: 3 },   // HQ doorstep
  { x: 12, y: 18, w: 12, h: 3 },  // Files Hall → plaza
  { x: 41, y: 18, w: 11, h: 3 },  // plaza → Video Hall
  { x: 11, y: 36, w: 3, h: 3 },   // Audio Hall doorstep
  { x: 11, y: 38, w: 8, h: 2 },   // Audio lane
  { x: 17, y: 30, w: 2, h: 10 },  // west corridor
  { x: 17, y: 30, w: 7, h: 2 },   // plaza → west corridor
  { x: 50, y: 36, w: 3, h: 3 },   // Download Hall doorstep
  { x: 45, y: 38, w: 6, h: 2 },   // Download lane
  { x: 45, y: 30, w: 2, h: 10 },  // east corridor
  { x: 41, y: 30, w: 5, h: 2 },   // plaza → east corridor
  { x: 35, y: 31, w: 2, h: 9 }    // plaza → soccer field
];

export const STALLS = [
  { x: 20, y: 17, w: 2, h: 1, color: '#e4572e', deep: '#8f2d10', sign: 'MERCH', keeper: { x: 20, y: 16 }, name: 'Aling Bebang' },
  { x: 42, y: 17, w: 2, h: 1, color: '#7357e8', deep: '#3d2a9e', sign: 'SNACKS', keeper: { x: 42, y: 16 }, name: 'Mang Tino' }
];

export const CONSTRUCTIONS = [
  { x: 19, y: 32, w: 6, h: 5, name: 'Pixel Notes', sub: 'COMING SOON', buildX: 21, buildY: 33 },
  { x: 39, y: 32, w: 6, h: 5, name: 'Study Buddy', sub: 'COMING SOON', buildX: 41, buildY: 33 }
];

export const TREES = [
  [3, 3], [4, 3], [6, 4], [3, 5], [5, 5], [19, 4], [22, 4], [41, 4], [44, 4],
  [57, 3], [59, 3], [58, 4], [60, 5], [3, 9], [4, 10], [3, 22],
  [3, 31], [4, 32], [3, 41], [4, 43], [6, 42], [5, 44], [3, 44],
  [57, 42], [59, 43], [58, 44], [60, 41], [60, 9], [59, 10], [60, 22],
  [60, 31], [59, 32], [60, 44], [2, 14], [2, 27]
];

// ── blocked tiles ─────────────────────────────────────────────────────
const blocked = new Uint8Array(MAP_W * MAP_H);
const idx = (x, y) => y * MAP_W + x;
const blockRect = (x, y, w, h) => {
  for (let j = y; j < y + h; j += 1) for (let i = x; i < x + w; i += 1) {
    if (i >= 0 && j >= 0 && i < MAP_W && j < MAP_H) blocked[idx(i, j)] = 1;
  }
};
blockRect(0, 0, 2, MAP_H);
blockRect(MAP_W - 2, 0, 2, MAP_H);
blockRect(0, 0, MAP_W, 2);
blockRect(0, MAP_H - 2, MAP_W, 2);
BUILDINGS.forEach((b) => blockRect(b.x, b.y, b.w, b.h));
HOUSES.forEach((h) => blockRect(h.x, h.y, h.w, h.h));
blockRect(FOUNTAIN.x, FOUNTAIN.y, FOUNTAIN.w, FOUNTAIN.h);
blockRect(LAKE.x, LAKE.y, LAKE.w, LAKE.h);
STALLS.forEach((s) => blockRect(s.x, s.y, s.w, s.h));
CONSTRUCTIONS.forEach((c) => blockRect(c.x, c.y, c.w, c.h));
TREES.forEach(([x, y]) => { blocked[idx(x, y)] = 1; });

export function inMap(tx, ty) {
  return tx >= 0 && ty >= 0 && tx < MAP_W && ty < MAP_H;
}
export function isBlockedTile(tx, ty) {
  if (!inMap(tx, ty)) return true;
  return blocked[idx(tx, ty)] === 1;
}
export function tileCenter(tx, ty) {
  return { x: (tx + 0.5) * TS, y: (ty + 1) * TS - 3 };
}
export function buildingAt(tx, ty) {
  return BUILDINGS.find((b) => tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h) || null;
}

const DIRS = [[0, -1], [0, 1], [-1, 0], [1, 0]];

/** BFS on the tile grid. Returns [{x, y}, ...] excluding the start tile, or null. */
export function findPath(from, to, opts = {}) {
  if (!inMap(to.x, to.y)) return null;
  if (isBlockedTile(to.x, to.y)) {
    if (!opts.nearest) return null;
    const near = nearestWalkable(to.x, to.y, 4);
    if (!near) return null;
    to = near;
  }
  if (from.x === to.x && from.y === to.y) return [];
  const prev = new Int32Array(MAP_W * MAP_H).fill(-1);
  const start = idx(from.x, from.y);
  prev[start] = start;
  const q = [start];
  let head = 0;
  const goal = idx(to.x, to.y);
  while (head < q.length) {
    const cur = q[head++];
    if (cur === goal) break;
    const cx = cur % MAP_W;
    const cy = (cur - cx) / MAP_W;
    for (const [dx, dy] of DIRS) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inMap(nx, ny) || isBlockedTile(nx, ny)) continue;
      const ni = idx(nx, ny);
      if (prev[ni] !== -1) continue;
      prev[ni] = cur;
      q.push(ni);
    }
  }
  if (prev[goal] === -1) return null;
  const path = [];
  let cur = goal;
  while (cur !== start) {
    const cx = cur % MAP_W;
    path.push({ x: cx, y: (cur - cx) / MAP_W });
    cur = prev[cur];
  }
  return path.reverse();
}

export function nearestWalkable(tx, ty, maxR = 6) {
  if (!isBlockedTile(tx, ty)) return { x: tx, y: ty };
  for (let r = 1; r <= maxR; r += 1) {
    for (let dy = -r; dy <= r; dy += 1) for (let dx = -r; dx <= r; dx += 1) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = tx + dx;
      const y = ty + dy;
      if (inMap(x, y) && !isBlockedTile(x, y)) return { x, y };
    }
  }
  return null;
}

export function randomWalkableIn(rect, rand = Math.random) {
  for (let tries = 0; tries < 60; tries += 1) {
    const x = rect.x + Math.floor(rand() * rect.w);
    const y = rect.y + Math.floor(rand() * rect.h);
    if (inMap(x, y) && !isBlockedTile(x, y)) return { x, y };
  }
  return null;
}

export function pointBlocked(px, py) {
  return isBlockedTile(Math.floor(px / TS), Math.floor(py / TS));
}

export { DIRS };
