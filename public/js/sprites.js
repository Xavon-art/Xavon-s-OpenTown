// Open Town — pixel people palettes + tiny procedural sprite renderer.

export const SKINS = ['#f6d3b3', '#e8b48c', '#c98a5e', '#9c6238', '#6e4224', '#f9e0c8'];
export const HAIRS = ['#2b1d14', '#4b2e1b', '#7a4a21', '#c98a3c', '#e8d06a', '#3b3f52', '#d9d9e0', '#b03a48', '#7357e8', '#0f8f82'];
export const SHIRTS = ['#e4572e', '#7357e8', '#0f8f82', '#2563eb', '#f2b134', '#e05a8a', '#3fa34d', '#f4ecdc', '#3b3f52', '#8f5bd6'];
export const PANTS = ['#2b3a67', '#2c2f38', '#5b4636', '#1f5f5b', '#4a3b76', '#6b7280', '#7a2f2f', '#274c77'];
export const STYLES = [
  { id: 'short', label: 'Short' },
  { id: 'long', label: 'Long' },
  { id: 'bun', label: 'Bun' },
  { id: 'cap', label: 'Cap' },
  { id: 'bald', label: 'Bald' }
];

export const PRESETS = [
  { label: 'Boy', look: { skin: '#f6d3b3', hair: '#2b1d14', shirt: '#e4572e', pants: '#2b3a67', style: 'short' } },
  { label: 'Girl', look: { skin: '#f9e0c8', hair: '#4b2e1b', shirt: '#e05a8a', pants: '#4a3b76', style: 'long' } },
  { label: 'Gamer', look: { skin: '#e8b48c', hair: '#7357e8', shirt: '#3b3f52', pants: '#2c2f38', style: 'cap' } },
  { label: 'Lola', look: { skin: '#c98a5e', hair: '#d9d9e0', shirt: '#0f8f82', pants: '#5b4636', style: 'bun' } },
  { label: 'Kuya', look: { skin: '#9c6238', hair: '#2b1d14', shirt: '#f2b134', pants: '#274c77', style: 'short' } },
  { label: 'Any', look: { skin: '#e8b48c', hair: '#b03a48', shirt: '#2563eb', pants: '#2c2f38', style: 'long' } }
];

const HEX = /^#[0-9a-fA-F]{6}$/;
const colorOr = (value, fallback) => (HEX.test(String(value || '')) ? String(value).toLowerCase() : fallback);

export function normalizeLook(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  return {
    skin: colorOr(r.skin, SKINS[0]),
    hair: colorOr(r.hair, HAIRS[0]),
    shirt: colorOr(r.shirt, SHIRTS[0]),
    pants: colorOr(r.pants, PANTS[0]),
    style: STYLES.some((s) => s.id === r.style) ? r.style : 'short'
  };
}

/** Draws a ~14x26px person with feet at (x, y) in world pixels. */
export function drawPerson(ctx, x, y, rawLook, dir = 'down', frame = 0, opts = {}) {
  const look = opts.normalized ? rawLook : normalizeLook(rawLook);
  const f = ((frame | 0) % 4 + 4) % 4;
  const dy = f === 2 ? 1 : 0;
  const ink = '#241a14';
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  // shadow
  ctx.fillStyle = 'rgba(18,14,10,0.28)';
  ctx.fillRect(-6, -1, 12, 3);

  // legs (step frame 1 = left leg lift, 3 = right leg lift)
  ctx.fillStyle = look.pants;
  ctx.fillRect(-4, -6, 3, f === 1 ? 5 : 6);
  ctx.fillRect(1, -6, 3, f === 3 ? 5 : 6);
  ctx.fillStyle = ink;
  ctx.fillRect(-4, -1, 3, 1);
  ctx.fillRect(1, -1, 3, 1);

  // torso
  ctx.fillStyle = look.shirt;
  ctx.fillRect(-5, -14 + dy, 10, 8);
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.fillRect(2, -14 + dy, 3, 8);
  // arms + hands
  const swing = f === 1 ? -1 : (f === 3 ? 1 : 0);
  ctx.fillStyle = look.shirt;
  ctx.fillRect(-6, -13 + dy + (swing < 0 ? swing : 0), 2, 4);
  ctx.fillRect(4, -13 + dy + (swing > 0 ? swing : 0), 2, 4);
  ctx.fillStyle = look.skin;
  ctx.fillRect(-6, -9 + dy + (swing < 0 ? swing : 0), 2, 2);
  ctx.fillRect(4, -9 + dy + (swing > 0 ? swing : 0), 2, 2);

  // mayor sash
  if (opts.mayor) {
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(-5, -13 + dy, 10, 2);
    ctx.fillStyle = '#c98a1c';
    ctx.fillRect(-5, -11 + dy, 10, 1);
  }

  // head
  ctx.fillStyle = look.skin;
  ctx.fillRect(-4, -21 + dy, 8, 7);
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(2, -21 + dy, 2, 7);

  // face
  ctx.fillStyle = ink;
  if (dir === 'down') {
    ctx.fillRect(-2, -18 + dy, 1, 2);
    ctx.fillRect(1, -18 + dy, 1, 2);
    ctx.fillStyle = '#b5685a';
    ctx.fillRect(0, -16 + dy, 2, 1);
  } else if (dir === 'left') {
    ctx.fillRect(-3, -18 + dy, 1, 2);
    ctx.fillRect(-4, -21 + dy, 1, 7); // profile side hair/lock
  } else if (dir === 'right') {
    ctx.fillRect(2, -18 + dy, 1, 2);
  }

  // hair styles
  ctx.fillStyle = look.hair;
  const style = look.style;
  if (style === 'short' || style === 'long' || style === 'bun') {
    ctx.fillRect(-4, -22 + dy, 8, 3);
    ctx.fillRect(-5, -21 + dy, 1, style === 'long' ? 8 : 3);
    ctx.fillRect(4, -21 + dy, 1, style === 'long' ? 8 : 3);
    if (dir === 'up') ctx.fillRect(-4, -19 + dy, 8, style === 'long' ? 11 : 4);
    if (style === 'bun') {
      ctx.fillRect(-2, -25 + dy, 4, 3);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(-1, -24 + dy, 2, 1);
    }
    if (style === 'long' && dir !== 'up') {
      ctx.fillRect(-5, -14 + dy, 1, 3);
      ctx.fillRect(4, -14 + dy, 1, 3);
    }
  } else if (style === 'cap') {
    ctx.fillRect(-4, -23 + dy, 8, 3);
    ctx.fillRect(-5, -21 + dy, 10, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(-4, -20 + dy, 8, 1);
    if (dir === 'down') {
      ctx.fillStyle = '#e4572e';
      ctx.fillRect(-4, -19 + dy, 8, 1);
    } else if (dir === 'left') {
      ctx.fillStyle = '#e4572e';
      ctx.fillRect(-6, -20 + dy, 2, 1);
    } else if (dir === 'right') {
      ctx.fillStyle = '#e4572e';
      ctx.fillRect(4, -20 + dy, 2, 1);
    }
  } else if (style === 'bald') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(-2, -22 + dy, 3, 1);
  }

  // mayor crown
  if (opts.mayor) {
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(-4, -26 + dy, 8, 2);
    ctx.fillRect(-4, -28 + dy, 1, 2);
    ctx.fillRect(-1, -28 + dy, 2, 2);
    ctx.fillRect(3, -28 + dy, 1, 2);
    ctx.fillStyle = '#d1443a';
    ctx.fillRect(0, -26 + dy, 1, 1);
  }

  ctx.restore();
}

/** Renders a crisp preview of an avatar into a canvas element. */
export function drawAvatarPreview(canvas, look, scale = 4) {
  if (!canvas) return;
  const cw = 26;
  const ch = 32;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(cw * scale * dpr);
  canvas.height = Math.round(ch * scale * dpr);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  ctx.clearRect(0, 0, cw, ch);
  drawPerson(ctx, 13, 29, look, 'down', 0, { normalized: true });
}

/** Small name/bubble helper used in-world. */
export function drawTag(ctx, x, y, text, opts = {}) {
  const size = opts.size || 5;
  ctx.save();
  ctx.font = `${size}px Silkscreen, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = Math.ceil(ctx.measureText(text).width) + 6;
  const h = size + 5;
  const bx = Math.round(x - w / 2);
  const by = Math.round(y - h);
  if (opts.bubble) {
    ctx.fillStyle = opts.bg || '#fffdf5';
    ctx.fillRect(bx, by, w, h);
    ctx.fillStyle = opts.border || '#241a14';
    ctx.fillRect(bx, by, w, 1);
    ctx.fillRect(bx, by + h - 1, w, 1);
    ctx.fillRect(bx, by, 1, h);
    ctx.fillRect(bx + w - 1, by, 1, h);
    ctx.fillRect(Math.round(x) - 1, by + h, 3, 1);
    ctx.fillRect(Math.round(x), by + h + 1, 1, 1);
    ctx.fillStyle = opts.color || '#241a14';
    ctx.fillText(text, Math.round(x), by + h / 2 + 0.5);
  } else {
    ctx.fillStyle = opts.bg || 'rgba(20,16,12,0.72)';
    ctx.fillRect(bx, by, w, h);
    ctx.fillStyle = opts.color || '#fff7e0';
    ctx.fillText(text, Math.round(x), by + h / 2 + 0.5);
  }
  ctx.restore();
}
