// Convert HQ — the office floor. Builds the 2×2 SVG cutaway diorama full of
// slacking agents, drives the camera, and flips agents between idle / work / done.

const INK = '#1c1a16';
const CREAM = '#fbf7ec';
const FONT_MONO = "'Space Mono', 'Cascadia Mono', Consolas, monospace";
const FONT_DISPLAY = "'Bricolage Grotesque', 'DM Sans', sans-serif";

export const ROOM_W = 522;
export const ROOM_H = 330;
export const ROOMS = {
  files: { x: 28, y: 26 },
  video: { x: 570, y: 26 },
  audio: { x: 28, y: 384 },
  download: { x: 570, y: 384 }
};

const centerOf = (id) => {
  const r = ROOMS[id];
  return { x: r.x + ROOM_W / 2, y: r.y + ROOM_H / 2 };
};

/* ─────────────────────────── Xavon-art ─────────────────────────── */

export function xavonAvatarSVG() {
  return `<svg viewBox="0 0 64 64" role="img" aria-label="Xavon-art, the lead">
    <rect width="64" height="64" fill="#ffd39f"/>
    <circle cx="32" cy="34" r="27" fill="#ffc57e" opacity=".7"/>
    <path d="M5 64 Q7 47 32 45 Q57 47 59 64 Z" fill="#24201b"/>
    <path d="M25 45 L32 56 L39 45 Z" fill="#fffaf0"/>
    <path d="M30 48 L34 48 L35.5 61 L32 64 L28.5 61 Z" fill="#e4572e" stroke="#1c1a16" stroke-width="1.4" stroke-linejoin="round"/>
    <ellipse cx="32" cy="31" rx="13" ry="14" fill="#f2bd93" stroke="#1c1a16" stroke-width="2.5"/>
    <path d="M18 31 Q16 13 32 13 Q48 13 46 31 Q42 21 33 21 Q24 21 18 31 Z" fill="#1c1a16"/>
    <path d="M38 16 Q43 20 44.5 27" fill="none" stroke="#c9c2b3" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M20 16 L22 6 L27.5 11 L32 4 L36.5 11 L42 6 L44 16 Z" fill="#ffd23f" stroke="#1c1a16" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="20" cy="16" r="1.6" fill="#e4572e" stroke="#1c1a16" stroke-width="1"/>
    <circle cx="32" cy="13.5" r="1.8" fill="#0f8f82" stroke="#1c1a16" stroke-width="1"/>
    <circle cx="44" cy="16" r="1.6" fill="#7357e8" stroke="#1c1a16" stroke-width="1"/>
    <g class="xavon-brows" stroke="#1c1a16" stroke-width="2.3" stroke-linecap="round">
      <path d="M24 26.5 L30 28.2"/><path d="M40 26.5 L34 28.2"/>
    </g>
    <circle cx="26.6" cy="32" r="1.8" fill="#1c1a16"/>
    <circle cx="37.4" cy="32" r="1.8" fill="#1c1a16"/>
    <path d="M26.5 38.5 Q32 43 38.5 37.5" fill="none" stroke="#1c1a16" stroke-width="2.3" stroke-linecap="round"/>
    <circle cx="45" cy="56" r="3.2" fill="#ffd23f" stroke="#1c1a16" stroke-width="1.5"/>
  </svg>`;
}

/* ─────────────────────────── Agent characters ─────────────────────────── */

const ACT_LABEL = {
  sleep: 'power nap',
  eat: 'snack break',
  phone: 'doomscrolling',
  chat: 'gossiping',
  cat: 'cat duty',
  vibe: 'vibing'
};

function armPath(d, shirt, skin, cls = '', hand = null) {
  let out = `<g class="${cls}"><path d="${d}" fill="none" stroke="${INK}" stroke-width="10.5" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${shirt}" stroke-width="6" stroke-linecap="round"/>`;
  if (hand) out += `<circle cx="${hand[0]}" cy="${hand[1]}" r="3.9" fill="${skin}" stroke="${INK}" stroke-width="2"/>`;
  return `${out}</g>`;
}

function hairSVG(style, color, accent) {
  const s = { back: '', front: '' };
  const fringe = `<path d="M-15 -75 Q-16 -90 0 -90 Q16 -90 15 -75 Q10 -82 0 -81 Q-10 -82 -15 -75 Z" fill="${color}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
  switch (style) {
    case 'bob':
      s.back = `<path d="M-19 -62 Q-20 -90 0 -90 Q20 -90 19 -62 L19 -54 L-19 -54 Z" fill="${color}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
      s.front = fringe;
      break;
    case 'spiky':
      s.front = `<path d="M-15 -76 L-17 -86 L-10 -83 L-9 -94 L-2 -86 L3 -96 L7 -86 L14 -92 L13 -81 Q6 -85 0 -84 Q-8 -85 -15 -76 Z" fill="${color}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
      break;
    case 'bun':
      s.back = `<circle cx="0" cy="-92" r="6.5" fill="${color}" stroke="${INK}" stroke-width="2.2"/>`;
      s.front = fringe;
      break;
    case 'long':
      s.back = `<path d="M-19 -64 Q-21 -91 0 -91 Q21 -91 19 -64 L21 -36 Q10 -31 0 -33 Q-10 -31 -21 -36 Z" fill="${color}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
      s.front = fringe;
      break;
    case 'pony':
      s.back = `<path d="M14 -84 Q27 -82 25 -66 Q24 -56 17 -50 Q21 -62 15 -72 Z" fill="${color}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
      s.front = fringe;
      break;
    case 'cap':
      s.front = `<path d="M-16 -76 Q-16 -91 0 -91 Q16 -91 16 -76 Z" fill="${accent}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M-16 -77 L15 -77 Q28 -77 28 -70 Q12 -72 -16 -72 Z" fill="${accent}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M0 -91 v12" stroke="${INK}" stroke-width="1.4" opacity=".45"/>`;
      break;
    case 'beanie':
      s.front = `<path d="M-16 -74 Q-16 -93 0 -93 Q16 -93 16 -74 Z" fill="${accent}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><rect x="-16.5" y="-79" width="33" height="6.5" rx="3.2" fill="${accent}" stroke="${INK}" stroke-width="2.2"/><circle cx="0" cy="-96" r="4" fill="#fffaf0" stroke="${INK}" stroke-width="2"/>`;
      break;
    case 'curly':
      s.front = `<g fill="${color}" stroke="${INK}" stroke-width="2.2"><circle cx="-10" cy="-83" r="6"/><circle cx="0" cy="-88" r="6.5"/><circle cx="10" cy="-83" r="6"/><circle cx="-5" cy="-80" r="5"/><circle cx="5" cy="-80" r="5"/></g>`;
      break;
    default:
      s.front = fringe;
  }
  return s;
}

function faceIdle(act) {
  const eye = (x, y = -72.5, r = 2.1) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.25}" fill="${INK}"/>`;
  if (act === 'sleep') {
    return `<g class="face-idle">
      <path d="M-9.5 -72 q3.3 3.2 6.6 0 M2.9 -72 q3.3 3.2 6.6 0" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
      <ellipse cx="0" cy="-63" rx="2.2" ry="2.6" fill="#7a2e2e" stroke="${INK}" stroke-width="1.5"/>
    </g>`;
  }
  if (act === 'vibe') {
    return `<g class="face-idle">
      <path d="M-9.5 -72 q3.3 -3.4 6.6 0 M2.9 -72 q3.3 -3.4 6.6 0" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M-4.5 -64 Q0 -58.5 4.5 -64 Z" fill="#7a2e2e" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <ellipse cx="-10.5" cy="-66.5" rx="2.6" ry="1.6" fill="#f08a7a" opacity=".6"/><ellipse cx="10.5" cy="-66.5" rx="2.6" ry="1.6" fill="#f08a7a" opacity=".6"/>
    </g>`;
  }
  if (act === 'eat') {
    return `<g class="face-idle">
      ${eye(-5.8)}${eye(5.8)}
      <ellipse cx="0" cy="-62.8" rx="3.1" ry="3.6" fill="#7a2e2e" stroke="${INK}" stroke-width="1.7"/>
      <ellipse cx="-10.5" cy="-66" rx="2.6" ry="1.6" fill="#f08a7a" opacity=".6"/>
    </g>`;
  }
  if (act === 'chat') {
    return `<g class="face-idle">
      ${eye(-5.8)}${eye(5.8)}
      <path d="M-4.2 -64 Q0 -58 4.2 -64 Z" fill="#7a2e2e" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
    </g>`;
  }
  if (act === 'phone') {
    return `<g class="face-idle">
      ${eye(-5.8, -71)}${eye(5.8, -71)}
      <path d="M-3.5 -63.5 q3.5 2.6 7 0" fill="none" stroke="${INK}" stroke-width="2.1" stroke-linecap="round"/>
    </g>`;
  }
  return `<g class="face-idle">
    ${eye(-5.8)}${eye(5.8)}
    <path d="M-3.8 -63.8 q3.8 3 7.6 0" fill="none" stroke="${INK}" stroke-width="2.1" stroke-linecap="round"/>
  </g>`;
}

function faceWork() {
  return `<g class="face-work">
    <path d="M-10.5 -79.5 L-4 -76.6 M10.5 -79.5 L4 -76.6" fill="none" stroke="${INK}" stroke-width="2.1" stroke-linecap="round"/>
    <circle cx="-5.8" cy="-72" r="3.9" fill="#fff" stroke="${INK}" stroke-width="1.6"/><circle cx="-5.5" cy="-71.5" r="1.5" fill="${INK}"/>
    <circle cx="5.8" cy="-72" r="3.9" fill="#fff" stroke="${INK}" stroke-width="1.6"/><circle cx="5.5" cy="-71.5" r="1.5" fill="${INK}"/>
    <path d="M-5.2 -62.2 q2.6 -2.6 5.2 0 q2.6 2.6 5.2 0" fill="none" stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;
}

function faceDone() {
  return `<g class="face-done">
    <path d="M-9.5 -72 q3.3 -3.6 6.6 0 M2.9 -72 q3.3 -3.6 6.6 0" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M-5.5 -64 Q0 -56 5.5 -64 Z" fill="#7a2e2e" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
    <ellipse cx="-10.5" cy="-66" rx="2.6" ry="1.6" fill="#f08a7a" opacity=".6"/><ellipse cx="10.5" cy="-66" rx="2.6" ry="1.6" fill="#f08a7a" opacity=".6"/>
  </g>`;
}

function catProp() {
  return `<g class="agent-cat" transform="translate(40,-4)">
    <ellipse cx="0" cy="0" rx="12" ry="3" fill="rgba(0,0,0,.16)"/>
    <path class="cat-tail" d="M9 -7 Q21 -7 19 -22" fill="none" stroke="${INK}" stroke-width="7.5" stroke-linecap="round"/>
    <path class="cat-tail" d="M9 -7 Q21 -7 19 -22" fill="none" stroke="#f4a340" stroke-width="4" stroke-linecap="round"/>
    <g class="cat-body">
      <ellipse cx="0" cy="-9" rx="11.5" ry="9.5" fill="#f4a340" stroke="${INK}" stroke-width="2.2"/>
      <path d="M3 -15 q3 2 0 4 M7 -9 q3 2 0 4" fill="none" stroke="#c97a1e" stroke-width="2" stroke-linecap="round"/>
    </g>
    <g class="cat-head">
      <path class="cat-ear" d="M-14 -24 l-2 -8 l7 4 Z" fill="#f7b055" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path class="cat-ear" d="M-4 -27 l2 -8 l5 6 Z" fill="#f7b055" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <circle cx="-7.5" cy="-19" r="8" fill="#f7b055" stroke="${INK}" stroke-width="2.2"/>
      <path d="M-11 -20 q1.6 1.6 3.2 0 M-7 -20 q1.6 1.6 3.2 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M-9.6 -16.5 l2.1 1.6 l2.1 -1.6" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M-15 -17 h-4 M-14 -14 l-4 1.5 M-1 -17 h4 M-2 -14 l4 1.5" stroke="${INK}" stroke-width="1.2" stroke-linecap="round" opacity=".65"/>
    </g>
  </g>`;
}

function agentSVG({ x, y, name, act, look, delay = 0, zzzColor = CREAM }) {
  const { hair, hairColor, skin, shirt, accent = '#ffd23f', style = 'short', tilt = 0 } = look;
  const hairParts = hairSVG(style, hairColor, accent);
  const tagLabel = `${name} · ${ACT_LABEL[act] || 'on break'}`;
  const tagW = Math.max(56, tagLabel.length * 5.7 + 16);

  const idleArms = [];
  let idleProps = '';
  let extraHead = '';
  let softHead = '';

  if (act === 'sleep') {
    idleArms.push(armPath('M-15 -42 Q-24 -28 -8 -8', shirt, skin, '', [-8, -7]));
    idleArms.push(armPath('M15 -42 Q24 -28 8 -8', shirt, skin, '', [8, -7]));
    idleProps += `<g class="zzz idle-only" fill="${zzzColor}" font-family="${FONT_MONO}" font-weight="700">
      <text x="3" y="-96" font-size="11">z</text><text x="13" y="-108" font-size="15">z</text><text x="26" y="-122" font-size="19">Z</text>
    </g>`;
  } else if (act === 'phone') {
    idleArms.push(armPath('M-15 -43 Q-25 -28 -21 -10', shirt, skin, '', [-21, -9]));
    idleProps += `<g class="phone-arm idle-only">
      <circle class="phone-glow" cx="18" cy="-56" r="14" fill="#9be7ff" opacity=".28"/>
      ${armPath('M15 -43 L26 -33 L18 -55', shirt, skin, '', [17, -57])}
      <rect x="10.5" y="-68" width="12" height="19" rx="3" fill="${INK}"/>
      <rect class="phone-glow" x="12.5" y="-66" width="8" height="13" rx="1.6" fill="#9be7ff"/>
    </g>`;
  } else if (act === 'eat') {
    idleArms.push(armPath('M-15 -43 Q-25 -28 -21 -10', shirt, skin, '', [-21, -9]));
    idleProps += `<g class="eat-arm idle-only">
      ${armPath('M15 -43 L27 -49 L15 -59', shirt, skin, '', [14, -60])}
      <g class="snack">
        <g transform="translate(13,-67)">
          <circle r="6.8" fill="#f2a65a" stroke="${INK}" stroke-width="2.1"/>
          <circle r="2.3" fill="#fff2df" stroke="${INK}" stroke-width="1.6"/>
          <path d="M-4.5 -2 l1.6 .8 M3.5 -4 l1.4 1.4 M2 2.6 l1.6 .4" stroke="#e4572e" stroke-width="1.6" stroke-linecap="round"/>
        </g>
      </g>
    </g>`;
  } else if (act === 'chat') {
    idleArms.push(armPath('M-15 -43 Q-25 -28 -21 -10', shirt, skin, '', [-21, -9]));
    idleArms.push(armPath('M15 -43 Q27 -46 24 -58', shirt, skin, '', [24, -59]));
    idleProps += `<g class="chat-bubble idle-only">
        <rect x="8" y="-113" width="34" height="17" rx="8.5" fill="#fffdf7" stroke="${INK}" stroke-width="2.2"/>
        <path d="M14 -97 l4 6 l4 -6" fill="#fffdf7" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
        <circle cx="17.5" cy="-104.5" r="1.8" fill="${INK}"/><circle cx="25" cy="-104.5" r="1.8" fill="${INK}"/><circle cx="32.5" cy="-104.5" r="1.8" fill="${INK}"/>
      </g>
      <g class="chat-bubble b2 idle-only">
        <rect x="-50" y="-128" width="27" height="15" rx="7.5" fill="#ffe7a8" stroke="${INK}" stroke-width="2.2"/>
        <path d="M-25 -114 l-3 5 l-5 -5" fill="#ffe7a8" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M-40 -120.5 h14 M-36 -116.5 h10" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
      </g>`;
  } else if (act === 'cat') {
    idleArms.push(armPath('M-15 -43 Q-25 -28 -21 -10', shirt, skin, '', [-21, -9]));
    idleArms.push(armPath('M15 -43 Q30 -34 34 -22', shirt, skin, 'pet-arm idle-only', [34, -22]));
  } else if (act === 'vibe') {
    idleArms.push(armPath('M-15 -43 Q-25 -28 -21 -10', shirt, skin, '', [-21, -9]));
    idleArms.push(armPath('M15 -43 Q27 -46 24 -58', shirt, skin, '', [24, -59]));
    extraHead += `<g><path d="M-17.5 -74 Q-17.5 -95 0 -95 Q17.5 -95 17.5 -74" fill="none" stroke="${INK}" stroke-width="6.5" stroke-linecap="round"/>
      <path d="M-17.5 -74 Q-17.5 -95 0 -95 Q17.5 -95 17.5 -74" fill="none" stroke="#ff6fb5" stroke-width="3.2" stroke-linecap="round"/>
      <rect x="-22" y="-79" width="9" height="15" rx="4.5" fill="#ff6fb5" stroke="${INK}" stroke-width="2.2"/>
      <rect x="13" y="-79" width="9" height="15" rx="4.5" fill="#ff6fb5" stroke="${INK}" stroke-width="2.2"/></g>`;
    idleProps += `<g class="idle-only" font-family="${FONT_DISPLAY}" font-weight="800">
      <g class="note n1"><text x="20" y="-96" font-size="17" fill="#c9b8ff" stroke="${INK}" stroke-width=".9">♪</text></g>
      <g class="note n2"><text x="-34" y="-104" font-size="15" fill="#ffd23f" stroke="${INK}" stroke-width="1">♫</text></g>
      <g class="note n3"><text x="34" y="-116" font-size="14" fill="#ff9dcb" stroke="${INK}" stroke-width="1">♪</text></g>
    </g>`;
  } else {
    idleArms.push(armPath('M-15 -43 Q-25 -28 -21 -10', shirt, skin, '', [-21, -9]));
    idleArms.push(armPath('M15 -43 Q25 -28 21 -10', shirt, skin, '', [21, -9]));
  }

  // Chat / phone / etc. get a little headset for flavour; vibe already has headphones.
  if ((act === 'chat' || act === 'phone' || act === 'eat') && style !== 'cap' && style !== 'beanie') {
    softHead += `<g opacity=".9"><path d="M-15 -75 Q-15 -93 0 -93 Q15 -93 15 -75" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
      <rect x="-18.5" y="-76" width="6.5" height="11" rx="3" fill="#3d3a34" stroke="${INK}" stroke-width="1.8"/>
      <rect x="12" y="-76" width="6.5" height="11" rx="3" fill="#3d3a34" stroke="${INK}" stroke-width="1.8"/>
      ${act === 'chat' ? `<path d="M15 -66 Q17 -58 8 -58" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/><circle cx="7" cy="-58" r="2.2" fill="#3d3a34" stroke="${INK}" stroke-width="1.4"/>` : ''}</g>`;
  }

  const isVibe = act === 'vibe';
  const baseTilt = tilt || (act === 'sleep' ? 13 : act === 'phone' ? 5 : 0);

  return `<g transform="translate(${x} ${y})"><g class="agent is-idle act-${act}" data-name="${name}" data-act="${act}" style="--d:${delay}s;--bob:${(3 + (delay % 1.3)).toFixed(2)}s">
    <ellipse cx="0" cy="6" rx="30" ry="6" fill="rgba(0,0,0,.14)"/>
    ${hairParts.back}
    <path d="M-17 2 V-33 Q-17 -50 0 -50 Q17 -50 17 -33 V2 Z" fill="${shirt}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M-7 -49 Q0 -42 7 -49" fill="none" stroke="${INK}" stroke-width="1.8" opacity=".45"/>
    <rect x="-4.5" y="-56" width="9" height="9" rx="3" fill="${skin}" stroke="${INK}" stroke-width="2.2"/>
    <g class="head-group" transform="rotate(${baseTilt} 0 -56)">
      <circle cx="-15.5" cy="-69" r="3.4" fill="${skin}" stroke="${INK}" stroke-width="2.2"/>
      <circle cx="15.5" cy="-69" r="3.4" fill="${skin}" stroke="${INK}" stroke-width="2.2"/>
      <ellipse cx="0" cy="-71" rx="15.5" ry="16.5" fill="${skin}" stroke="${INK}" stroke-width="2.5"/>
      ${hairParts.front}
      ${isVibe ? '' : ''}
      <g class="face-calm">${faceIdle(act)}</g>
      <g class="face-work">${faceWork()}</g>
      <g class="face-done">${faceDone()}</g>
      ${extraHead}
      ${softHead}
    </g>
    ${idleArms.join('')}
    ${act === 'cat' ? catProp() : ''}
    ${idleProps}
    <g class="work-only">
      ${armPath('M-15 -42 Q-25 -30 -16 -6', shirt, skin, 'type-arm', [-15, -5])}
      ${armPath('M15 -42 Q25 -30 16 -6', shirt, skin, 'type-arm r', [15, -5])}
      <g class="agent-stress-lines" stroke="#ffb020" stroke-width="2.8" stroke-linecap="round">
        <path d="M-25 -99 l-6 -6"/><path d="M0 -105 v-8"/><path d="M25 -99 l6 -6"/>
      </g>
      <path class="sweat" d="M19 -88 q4.2 6 0 8.8 q-4.2 -2.8 0 -8.8 z" fill="#8fd8ff" stroke="${INK}" stroke-width="1.8"/>
      <path class="sweat sw2" d="M-22 -84 q-4 6 0 8.8 q4 -2.8 0 -8.8 z" fill="#8fd8ff" stroke="${INK}" stroke-width="1.8"/>
    </g>
    <g class="done-only">
      ${armPath('M-14 -43 Q-27 -56 -24 -70', shirt, skin, 'cheer-arm', [-24, -71])}
      ${armPath('M14 -43 Q27 -56 24 -70', shirt, skin, 'cheer-arm', [24, -71])}
      <text x="30" y="-104" font-family="${FONT_DISPLAY}" font-weight="800" font-size="18" fill="#ffd23f" stroke="${INK}" stroke-width=".9">★</text>
    </g>
    <g class="agent-name-tag" pointer-events="none">
      <rect x="${-tagW / 2}" y="-140" width="${tagW}" height="19" rx="9.5" fill="${INK}"/>
      <text x="0" y="-127" text-anchor="middle" font-family="${FONT_MONO}" font-size="9.5" font-weight="700" fill="${CREAM}">${tagLabel}</text>
    </g>
  </g></g>`;
}

/* ─────────────────────────── The cast ─────────────────────────── */

const AGENTS = {
  files: [
    { name: 'Mira', act: 'sleep', look: { style: 'bob', hairColor: '#5b3a22', skin: '#f4c7a1', shirt: '#e4572e' } },
    { name: 'Jun', act: 'eat', look: { style: 'spiky', hairColor: '#1f1f24', skin: '#e8b088', shirt: '#2f7d8f' } },
    { name: 'Tito', act: 'phone', look: { style: 'short', hairColor: '#2b1d16', skin: '#c98d62', shirt: '#f2b134' } },
    { name: 'Lia', act: 'chat', look: { style: 'long', hairColor: '#a34a24', skin: '#f7d7bd', shirt: '#8a5fd6' } }
  ],
  video: [
    { name: 'Nico', act: 'phone', look: { style: 'cap', hairColor: '#3d2a1c', skin: '#e8b088', shirt: '#8f78ff', accent: '#ff6fb5' } },
    { name: 'Bea', act: 'chat', look: { style: 'bun', hairColor: '#2b1d16', skin: '#8f5a3a', shirt: '#ff6fb5' } },
    { name: 'Ravi', act: 'eat', look: { style: 'curly', hairColor: '#1f1f24', skin: '#c98d62', shirt: '#ffb020' } },
    { name: 'Cleo', act: 'vibe', look: { style: 'pony', hairColor: '#6b4a2f', skin: '#f4c7a1', shirt: '#ffd23f' } }
  ],
  audio: [
    { name: 'Kai', act: 'cat', look: { style: 'short', hairColor: '#2b1d16', skin: '#f4c7a1', shirt: '#0f8f82' } },
    { name: 'Sofi', act: 'sleep', look: { style: 'bob', hairColor: '#d8b25a', skin: '#f7d7bd', shirt: '#f28c6b' } },
    { name: 'Milo', act: 'eat', look: { style: 'beanie', hairColor: '#1f1f24', skin: '#c98d62', shirt: '#e3b32c', accent: '#3d8f84' } },
    { name: 'Nica', act: 'chat', look: { style: 'long', hairColor: '#2b1d16', skin: '#8f5a3a', shirt: '#4fb3d9' } }
  ],
  download: [
    { name: 'Riku', act: 'phone', look: { style: 'spiky', hairColor: '#1f1f24', skin: '#e8b088', shirt: '#3b82f6' } },
    { name: 'Tala', act: 'eat', look: { style: 'pony', hairColor: '#3d2a1c', skin: '#c98d62', shirt: '#ff9f43' } },
    { name: 'Toto', act: 'sleep', look: { style: 'short', hairColor: '#2b1d16', skin: '#f4c7a1', shirt: '#60a5fa' } },
    { name: 'Ace', act: 'chat', look: { style: 'curly', hairColor: '#5b3a22', skin: '#8f5a3a', shirt: '#7cd0ff' } }
  ]
};

/* ─────────────────────────── SVG helpers ─────────────────────────── */

const STATION_X = [70, 196, 322, 448];
const DESK_TOP_Y = 264;

const T = (x, y, str, { size = 11, fill = INK, anchor = 'start', weight = 700, family = FONT_MONO, extra = '' } = {}) =>
  `<text x="${x}" y="${y}" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" ${extra}>${str}</text>`;

function plate(code, label, color) {
  const w = Math.round(42 + label.length * 6.4);
  return `<g transform="translate(14 12)">
    <rect width="${w}" height="26" rx="8" fill="${INK}"/>
    <circle cx="14" cy="13" r="5" fill="${color}" stroke="${CREAM}" stroke-width="1.5"/>
    ${T(26, 17, `${code} · ${label}`, { size: 10.5, fill: CREAM })}
  </g>`;
}

function pendant(cx, accent, beamFill = '#fff2c4', beamOpacity = 0.2) {
  return `<path d="M${cx} 0 V25" stroke="${INK}" stroke-width="2.5"/>
    <path class="lamp-beam" d="M${cx - 17} 46 L${cx - 52} 212 H${cx + 52} L${cx + 17} 46 Z" fill="${beamFill}" opacity="${beamOpacity}"/>
    <path d="M${cx - 22} 43 Q${cx - 20} 26 ${cx} 26 Q${cx + 20} 26 ${cx + 22} 43 Z" fill="${accent}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <ellipse cx="${cx}" cy="44" rx="8" ry="3.6" fill="#fff2c4" stroke="${INK}" stroke-width="1.8"/>`;
}

function monitor(cx, topY, { side = 'right', screen = '#dfe9f5', inner = '' } = {}) {
  const mx = cx + (side === 'left' ? -36 : 36);
  return `<g transform="translate(${mx} ${topY})">
    <rect x="-5" y="-9" width="10" height="10" fill="#2a2620" stroke="${INK}" stroke-width="1.8"/>
    <rect x="-11" y="-3" width="22" height="4.5" rx="2" fill="#2a2620" stroke="${INK}" stroke-width="1.8"/>
    <rect x="-15.5" y="-38" width="31" height="31" rx="4.5" fill="#25232b" stroke="${INK}" stroke-width="2.4"/>
    <rect class="monitor-screen" x="-12.5" y="-35" width="25" height="24" rx="2.2" fill="${screen}"/>
    ${inner}
  </g>`;
}

function stationBase(x, topY, w, colors, glow) {
  return `<g>
    <ellipse cx="${x}" cy="${topY + 44}" rx="${w / 2 + 2}" ry="7" fill="rgba(0,0,0,.17)"/>
    <rect x="${x - w / 2 + 6}" y="${topY + 36}" width="8" height="10" fill="${colors.leg}" stroke="${INK}" stroke-width="2"/>
    <rect x="${x + w / 2 - 14}" y="${topY + 36}" width="8" height="10" fill="${colors.leg}" stroke="${INK}" stroke-width="2"/>
    <rect x="${x - w / 2 + 5}" y="${topY + 10}" width="${w - 10}" height="30" rx="4" fill="${colors.front}" stroke="${INK}" stroke-width="2.2"/>
    <rect x="${x - 15}" y="${topY + 16}" width="30" height="14" rx="3" fill="none" stroke="${INK}" stroke-width="1.6" opacity=".4"/>
    <circle cx="${x}" cy="${topY + 23}" r="2.2" fill="${colors.top}" stroke="${INK}" stroke-width="1.5"/>
    <rect x="${x - w / 2}" y="${topY}" width="${w}" height="11" rx="4" fill="${colors.top}" stroke="${INK}" stroke-width="2.4"/>
    ${glow ? `<path d="M${x - w / 2 + 9} ${topY + 12.5} H${x + w / 2 - 9}" stroke="${glow}" stroke-width="2.4" stroke-linecap="round" opacity=".9"/>` : ''}
  </g>`;
}

function stationsFor(dept, opts) {
  const topY = opts.topY ?? DESK_TOP_Y;
  return AGENTS[dept].map((a, i) => {
    const cx = STATION_X[i];
    const ax = cx - 4;
    const side = opts.monitorSide ? opts.monitorSide(i) : 'right';
    const inner = typeof opts.screenInner === 'function' ? opts.screenInner(i) : opts.screenInner;
    return `<g>
      <rect x="${ax - 21}" y="${topY - 54}" width="42" height="50" rx="11" fill="${opts.chair}" stroke="${INK}" stroke-width="2.3"/>
      ${stationBase(cx, topY, 104, opts.colors, opts.glow)}
      ${side === 'left' ? '' : opts.leftProp(cx, topY, i)}
      ${monitor(cx, topY, { side, screen: opts.screen, inner })}
      ${agentSVG({ x: ax, y: topY + 6, name: a.name, act: a.act, look: a.look, delay: Number((i * 0.37 + (dept.length % 3) * 0.23).toFixed(2)), zzzColor: opts.zzzColor || CREAM })}
    </g>`;
  }).join('');
}

function roomShell(id, accent, wall, extraDefs, content) {
  const { x, y } = ROOMS[id];
  return `<g class="room room--${id}" data-dept="${id}" transform="translate(${x} ${y})">
    <clipPath id="clip-${id}"><rect width="${ROOM_W}" height="${ROOM_H}" rx="20"/></clipPath>
    <g clip-path="url(#clip-${id})">
      <rect width="${ROOM_W}" height="${ROOM_H}" fill="${wall}"/>
      ${content}
    </g>
    <rect x="1.75" y="1.75" width="${ROOM_W - 3.5}" height="${ROOM_H - 3.5}" rx="19" fill="none" stroke="${INK}" stroke-width="3.5"/>
    <rect class="room-focus-ring" x="4.5" y="4.5" width="${ROOM_W - 9}" height="${ROOM_H - 9}" rx="17" fill="none" stroke="${accent}" stroke-width="5"/>
  </g>`;
}

/* ─────────────────────────── 01 · Files ─────────────────────────── */

function filesRoom() {
  const accent = '#e4572e';
  const cx = 300;
  const sticky = (x, y, r, fill) =>
    `<g transform="translate(${x} ${y}) rotate(${r})"><rect width="20" height="19" rx="1.5" fill="${fill}" stroke="${INK}" stroke-width="1.5"/><path d="M4 6 h12 M4 10 h9" stroke="${INK}" stroke-width="1.2" opacity=".55"/></g>`;

  let binders = '';
  const binderColors = ['#e4572e', '#2f6f9f', '#f2b134', '#4a9d6a', '#8a5fd6', '#d65f8a'];
  binderColors.forEach((c, i) => {
    const x = 8 + i * 19;
    const h = 24 + (i % 3) * 2;
    binders += `<rect x="${x}" y="${37 - h}" width="14" height="${h}" rx="1.5" fill="${c}" stroke="${INK}" stroke-width="1.8"/><rect x="${x + 3}" y="${37 - h + 5}" width="8" height="8" fill="#fffdf7" opacity=".85"/>`;
  });
  let books = '';
  [['#0f8f82', 14, 22], ['#7357e8', 11, 18], ['#e4572e', 16, 20], ['#f2b134', 10, 24]].forEach(([c, w, h], i) => {
    const x = 8 + i * 15;
    books += `<rect x="${x}" y="${72 - h}" width="${w}" height="${h}" rx="1.5" fill="${c}" stroke="${INK}" stroke-width="1.8"/>`;
  });

  const content = `
    <rect x="0" y="174" width="522" height="38" fill="#efcfac"/>
    <path d="M0 174 H522" stroke="#c99a6c" stroke-width="2"/>
    ${pendant(cx, accent, '#ffe6ad', 0.3)}

    <!-- corkboard -->
    <g transform="translate(44 50)">
      <rect width="98" height="68" rx="6" fill="#b97f4c" stroke="${INK}" stroke-width="2.5"/>
      <rect x="5" y="5" width="88" height="58" rx="3" fill="#d6a26c"/>
      ${sticky(12, 12, -5, '#ffe36e')}${sticky(38, 9, 4, '#ffb3c1')}${sticky(64, 14, -3, '#b9e3ff')}
      ${sticky(24, 36, 3, '#c8f0b0')}${sticky(54, 38, -4, '#ffd8a8')}
      <circle cx="22" cy="16" r="2.4" fill="${accent}" stroke="${INK}" stroke-width="1.2"/>
      <circle cx="48" cy="13" r="2.4" fill="#2f6f9f" stroke="${INK}" stroke-width="1.2"/>
      <circle cx="74" cy="18" r="2.4" fill="#4a9d6a" stroke="${INK}" stroke-width="1.2"/>
    </g>

    <!-- binder shelf -->
    <g transform="translate(162 44)">
      <rect width="112" height="72" rx="5" fill="#f6dfc2" stroke="${INK}" stroke-width="2.5"/>
      <path d="M0 37 H112" stroke="${INK}" stroke-width="2.4"/>
      <rect x="0" y="72" width="112" height="0" fill="none"/>
      ${binders}
      ${books}
    </g>

    <!-- window with sky -->
    <g transform="translate(336 48)">
      <rect x="-5" y="-4" width="102" height="76" rx="10" fill="#fff3e2" stroke="${INK}" stroke-width="2.6"/>
      <rect x="0" y="0" width="92" height="68" rx="7" fill="#b9e2f4"/>
      <circle cx="70" cy="18" r="10" fill="#ffd23f" stroke="${INK}" stroke-width="2"/>
      <path d="M14 48 q0 -9 9 -9 q3 -7 11 -4 q8 -2 9 7 q7 1 6 8 Z" fill="#fffdf7" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M46 0 V68 M0 34 H92" stroke="${INK}" stroke-width="3"/>
      <rect x="-8" y="70" width="108" height="7" rx="3.5" fill="#e8c39d" stroke="${INK}" stroke-width="2.2"/>
    </g>

    <!-- wall clock -->
    <g transform="translate(474 66)">
      <circle r="19" fill="#fffdf7" stroke="${INK}" stroke-width="2.8"/>
      <path d="M0 -15 v3 M15 0 h-3 M0 15 v-3 M-15 0 h3" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
      <path d="M0 0 V-11 M0 0 L8 4" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
      <circle r="2.6" fill="${accent}" stroke="${INK}" stroke-width="1.4"/>
    </g>

    <!-- floor -->
    <rect x="0" y="212" width="522" height="118" fill="#d9a173"/>
    <rect x="0" y="208" width="522" height="7" fill="#bb8558"/>
    <path d="M0 215 H522" stroke="${INK}" stroke-width="1.5" opacity=".35"/>
    <g stroke="#b37a4c" stroke-width="2" opacity=".55">
      <path d="M40 212 L-8 330 M128 212 L92 330 M228 212 L210 330 M292 212 L312 330 M394 212 L430 330 M484 212 L532 330"/>
      <path d="M0 252 H522 M0 292 H522"/>
    </g>

    ${stationsFor('files', {
      colors: { top: '#cf9159', front: '#ad6f3f', leg: '#7c4a25' },
      chair: '#b5653c',
      screen: '#ffe9cf',
      screenInner: `<rect x="-6" y="-31" width="12" height="15" rx="1.5" fill="#fffdf7" stroke="${INK}" stroke-width="1.4"/><path d="M-3 -27 h6 M-3 -24 h6 M-3 -21 h4" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/>`,
      leftProp: (x, topY) => `<g transform="translate(${x - 38} ${topY})">
        <rect x="-12" y="-11" width="25" height="5" rx="1.6" fill="#fffdf7" stroke="${INK}" stroke-width="1.8"/>
        <rect x="-10" y="-7" width="25" height="5" rx="1.6" fill="#fff3dd" stroke="${INK}" stroke-width="1.8"/>
        <rect x="-12" y="-3" width="24" height="4" rx="1.5" fill="#fffdf7" stroke="${INK}" stroke-width="1.8"/>
        <path d="M-7 -8.5 h13 M-5 -4.5 h13" stroke="#c9bda6" stroke-width="1.3"/>
      </g>`
    })}

    ${plate('01', 'PAPER & FILE DEPT', accent)}
  `;
  return roomShell('files', accent, '#f8e2c8', '', content);
}

/* ─────────────────────────── 02 · Video ─────────────────────────── */

function videoRoom() {
  const accent = '#7357e8';
  let foam = '';
  for (let r = 0; r < 5; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      const x = 42 + c * 26;
      const y = 60 + r * 23;
      foam += `<rect x="${x}" y="${y}" width="22" height="19" rx="4" fill="#4a3d96" stroke="#241c52" stroke-width="1.6"/><circle cx="${x + 11}" cy="${y + 9.5}" r="4.5" fill="none" stroke="#2f2666" stroke-width="1.6"/>`;
    }
  }
  let sprockets = '';
  for (let x = 6; x < 520; x += 18) {
    sprockets += `<rect x="${x}" y="168" width="9" height="7" rx="1.5" fill="#f1ecff" opacity=".85"/>`;
  }
  const content = `
    <!-- acoustic foam -->
    ${foam}
    <!-- film strip band -->
    <rect x="0" y="160" width="522" height="26" fill="#15122e"/>
    <rect x="0" y="180" width="522" height="31" fill="#2a215c"/>
    ${sprockets}

    <!-- ON AIR neon -->
    <g transform="translate(290 88) rotate(-3)">
      <rect x="-64" y="-26" width="128" height="46" rx="12" fill="#211a4b" stroke="#ff6fb5" stroke-width="3.6"/>
      <rect x="-64" y="-26" width="128" height="46" rx="12" fill="none" stroke="#ff6fb5" stroke-width="8" opacity=".22"/>
      ${T(0, 7, 'ON AIR', { size: 27, fill: '#ffc2e4', anchor: 'middle', family: FONT_DISPLAY, weight: 800, extra: 'letter-spacing="1.5"' })}
      <circle cx="-48" cy="-14" r="3.5" fill="#ff6fb5"/>
    </g>

    <!-- posters -->
    <g transform="translate(346 54) rotate(-3)">
      <rect width="54" height="70" rx="4" fill="#ffd23f" stroke="${INK}" stroke-width="2.6"/>
      <rect x="5" y="5" width="44" height="44" rx="2" fill="#ff6fb5" stroke="${INK}" stroke-width="2"/>
      <path d="M27 12 l5.5 11.5 12.5 1.6 -9.2 8.6 2.4 12.4 -11.2 -6.2 -11.2 6.2 2.4 -12.4 -9.2 -8.6 12.5 -1.6 Z" fill="#fffdf7" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      ${T(27, 63, 'TAKE 47', { size: 9.5, anchor: 'middle' })}
    </g>
    <g transform="translate(414 62) rotate(4)">
      <rect width="46" height="58" rx="4" fill="#7cd0ff" stroke="${INK}" stroke-width="2.6"/>
      <circle cx="23" cy="23" r="12" fill="#fffdf7" stroke="${INK}" stroke-width="2"/>
      <path d="M23 29 q-7 -4 -5 -9 q1.6 -3 5 0 q3.4 -3 5 0 q2 5 -5 9 z" fill="#ff6fb5" stroke="${INK}" stroke-width="1.6"/>
      ${T(23, 49, 'WRAP!', { size: 9.5, anchor: 'middle' })}
    </g>

    <!-- studio spotlight -->
    <g transform="translate(486 26) rotate(18)">
      <rect x="-12" y="-12" width="24" height="20" rx="4" fill="#3a2f7a" stroke="${INK}" stroke-width="2.4"/>
      <circle cx="0" cy="0" r="5" fill="#fff2c4" stroke="${INK}" stroke-width="1.8"/>
      <path class="lamp-beam" d="M-9 8 L-48 190 H48 L9 8 Z" fill="#c9b8ff" opacity=".16"/>
    </g>

    <!-- purple floor -->
    <rect x="0" y="212" width="522" height="118" fill="#221b4d"/>
    <rect x="0" y="208" width="522" height="7" fill="#3a2f7a"/>
    <g stroke="#372c74" stroke-width="2" opacity=".9">
      <path d="M40 212 L-8 330 M128 212 L92 330 M228 212 L210 330 M292 212 L312 330 M394 212 L430 330 M484 212 L532 330"/>
      <path d="M0 252 H522 M0 292 H522"/>
    </g>
    <path d="M20 300 H502" stroke="#7357e8" stroke-width="3.5" stroke-linecap="round" opacity=".35"/>

    ${stationsFor('video', {
      colors: { top: '#463b8f', front: '#241f4e', leg: '#151233' },
      glow: '#8f78ff',
      chair: '#2a2357',
      screen: '#241c58',
      zzzColor: '#efe9ff',
      screenInner: `<path d="M-8 -30 l9 5.5 l-9 5.5 Z" fill="#fff" opacity=".92"/><rect x="-9" y="-16" width="7" height="3.4" rx="1.2" fill="#ff6fb5"/><rect x="-0.5" y="-16" width="5" height="3.4" rx="1.2" fill="#ffd23f"/><rect x="5.5" y="-16" width="4.5" height="3.4" rx="1.2" fill="#7cd0ff"/><path d="M-2 -32 V-12" stroke="#ffd23f" stroke-width="1.4"/>`,
      leftProp: (x, topY) => `<g transform="translate(${x - 37} ${topY}) rotate(-6)">
        <rect x="-11" y="-15" width="25" height="16" rx="2" fill="#26223f" stroke="${INK}" stroke-width="2"/>
        <rect x="-11" y="-21" width="25" height="6.5" rx="2" fill="#f4f1ff" stroke="${INK}" stroke-width="2"/>
        <path d="M-6 -20.5 l3.5 5.5 M0 -20.5 l3.5 5.5 M6 -20.5 l3.5 5.5" stroke="${INK}" stroke-width="1.8"/>
        <path d="M-6 -8 h14 M-6 -4.5 h9" stroke="#8f78ff" stroke-width="1.5" stroke-linecap="round"/>
      </g>`
    })}

    ${plate('02', 'VIDEO DEPT', accent)}
  `;
  return roomShell('video', accent, '#372c74', '', content);
}

/* ─────────────────────────── 03 · Audio ─────────────────────────── */

function audioRoom() {
  const accent = '#0f8f82';
  let slats = '';
  for (let x = 48; x <= 144; x += 9) slats += `<path d="M${x} 48 V164" stroke="#8a5c3c" stroke-width="3.2"/>`;
  let records = '';
  [['#e4572e', 182], ['#f2b134', 216], ['#8a5fd6', 250]].forEach(([c, x]) => {
    records += `<g transform="translate(${x} 70)">
      <circle r="16" fill="#1c1a16" stroke="${INK}" stroke-width="2.2"/>
      <circle r="11.5" fill="none" stroke="#4a463d" stroke-width="1.4"/>
      <circle r="7.5" fill="none" stroke="#4a463d" stroke-width="1.2"/>
      <circle r="4.8" fill="${c}" stroke="${INK}" stroke-width="1.4"/>
      <circle r="1.4" fill="${CREAM}"/>
    </g>`;
  });
  const bulbs = [[166, 39, '#ffd23f'], [196, 45, '#ff8fa3'], [228, 48, '#7cd0ff'], [260, 48, '#b9f5c0'], [292, 45, '#ffd23f'], [324, 40, '#ff8fa3'], [354, 34, '#7cd0ff']];
  let lights = '';
  bulbs.forEach(([x, y, c]) => {
    lights += `<path d="M${x} ${y - 8} v4" stroke="#7c6a54" stroke-width="1.6"/><circle cx="${x}" cy="${y}" r="5" fill="${c}" stroke="${INK}" stroke-width="1.7"/><circle cx="${x - 1.5}" cy="${y - 1.5}" r="1.3" fill="#fff" opacity=".7"/>`;
  });
  const eqHeights = [14, 30, 20, 38, 24, 34, 16, 28];
  const eqColors = ['#7ef0dc', '#ffd23f', '#ff9f43'];
  let eq = '';
  eqHeights.forEach((h, i) => {
    eq += `<rect class="eq-bar" style="--d:${(i * 0.11).toFixed(2)}s" x="${406 + i * 9.5}" y="${104 - h}" width="6" height="${h}" rx="2" fill="${eqColors[i % 3]}"/>`;
  });

  const content = `
    <!-- acoustic slat wall -->
    <g>
      <rect x="42" y="44" width="108" height="124" rx="6" fill="#b9855a" stroke="${INK}" stroke-width="2.6"/>
      ${slats}
      <rect x="42" y="44" width="108" height="11" rx="4" fill="#9c6c45" stroke="${INK}" stroke-width="2.2"/>
    </g>

    <!-- string lights -->
    <path d="M152 34 Q262 60 372 32" fill="none" stroke="#7c6a54" stroke-width="1.8"/>
    ${lights}

    <!-- vinyl records -->
    ${records}

    <!-- equalizer -->
    <g transform="translate(398 52)">
      <rect x="0" y="0" width="84" height="85" rx="9" fill="#0e3a35" stroke="${INK}" stroke-width="2.6"/>
      ${eq}
      ${T(42, 78, 'NOW PLAYING', { size: 8.5, anchor: 'middle', fill: '#9fe7da', extra: 'letter-spacing="1.2"' })}
    </g>

    ${pendant(296, accent, '#fff6d6', 0.3)}

    <!-- little neon note -->
    <g transform="translate(482 58)">
      <path d="M0 14 V-8 l12 -4 v20" fill="none" stroke="#ff8fa3" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="-4" cy="15" r="4.6" fill="#ff8fa3" stroke="${INK}" stroke-width="1.8"/>
      <circle cx="8" cy="10" r="4.6" fill="#ff8fa3" stroke="${INK}" stroke-width="1.8"/>
    </g>

    <!-- warm wood floor -->
    <rect x="0" y="212" width="522" height="118" fill="#d6b07c"/>
    <rect x="0" y="208" width="522" height="7" fill="#b9905f"/>
    <g stroke="#b58c5e" stroke-width="2" opacity=".6">
      <path d="M40 212 L-8 330 M128 212 L92 330 M228 212 L210 330 M292 212 L312 330 M394 212 L430 330 M484 212 L532 330"/>
      <path d="M0 252 H522 M0 292 H522"/>
    </g>
    <ellipse cx="261" cy="300" rx="188" ry="27" fill="#bfe8dd" stroke="#7fbfb2" stroke-width="2.2" opacity=".8"/>

    ${stationsFor('audio', {
      colors: { top: '#c39262', front: '#9b6f45', leg: '#6f4c2c' },
      chair: '#3d8f84',
      screen: '#0f2f2b',
      screenInner: `<path d="M-9 -25 v4 M-6 -29 v12 M-3 -23 v5 M0 -31 v16 M3 -25 v6 M6 -28 v10 M9 -23 v4" stroke="#7ef0dc" stroke-width="2.2" stroke-linecap="round"/>`,
      monitorSide: (i) => (i === 0 ? 'left' : 'right'),
      leftProp: (x, topY) => `<g transform="translate(${x - 38} ${topY})">
        <rect x="-11" y="-24" width="23" height="25" rx="4" fill="#1f5a54" stroke="${INK}" stroke-width="2.2"/>
        <circle cx="0.5" cy="-16" r="5.5" fill="#0d3b36" stroke="${INK}" stroke-width="1.8"/>
        <circle cx="0.5" cy="-16" r="2" fill="#ffd23f"/>
        <circle cx="0.5" cy="-6" r="3" fill="#0d3b36" stroke="${INK}" stroke-width="1.8"/>
      </g>`
    })}

    ${plate('03', 'AUDIO DEPT', accent)}
  `;
  return roomShell('audio', accent, '#cdeee4', '', content);
}

/* ─────────────────────────── 04 · Download ─────────────────────────── */

function downloadRoom() {
  const accent = '#2563eb';
  let rack = '';
  const ledColors = ['#5ff0a0', '#7cd0ff', '#ffd166'];
  for (let r = 0; r < 5; r += 1) {
    const y = 56 + r * 22;
    rack += `<g>
      <rect x="50" y="${y}" width="56" height="17" rx="3" fill="#1d2c5e" stroke="#0c1430" stroke-width="1.6"/>
      <path d="M56 ${y + 5} h20 M56 ${y + 9} h14 M56 ${y + 12.5} h22" stroke="#0c1430" stroke-width="1.4" stroke-linecap="round"/>
      <circle class="led-blink" style="--d:${(r * 0.23).toFixed(2)}s" cx="96" cy="${y + 6}" r="2.3" fill="${ledColors[r % 3]}"/>
      <circle cx="96" cy="${y + 12}" r="2.1" fill="${r % 2 ? '#5ff0a0' : '#ffd166'}" opacity=".85"/>
    </g>`;
  }
  const stars = [[334, 58], [352, 70], [366, 54], [388, 66], [420, 56], [456, 60], [340, 82], [378, 84], [430, 86], [460, 92], [330, 100], [410, 98]];
  let starSvg = '';
  stars.forEach(([x, y], i) => {
    starSvg += `<circle cx="${x}" cy="${y}" r="${i % 3 === 0 ? 1.8 : 1.2}" fill="#fff7d6" opacity="${i % 2 ? 0.75 : 0.95}"/>`;
  });
  const buildings = [[326, 112, 20, 26, '#17264f'], [348, 102, 18, 36, '#1b2d5c'], [368, 116, 22, 22, '#132046'], [392, 106, 16, 32, '#1b2d5c'], [410, 118, 20, 20, '#17264f'], [432, 108, 16, 30, '#132046'], [450, 114, 16, 24, '#1b2d5c']];
  let skyline = '';
  buildings.forEach(([x, y, w, h, fill], bi) => {
    skyline += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="#0b1330" stroke-width="1.4"/>`;
    for (let wy = y + 5; wy < y + h - 4; wy += 8) {
      for (let wx = x + 4; wx < x + w - 4; wx += 6) {
        if ((wx + wy + bi) % 3 === 0) skyline += `<rect x="${wx}" y="${wy}" width="3" height="4" fill="#ffd166" opacity=".9"/>`;
      }
    }
  });

  const content = `
    <rect x="0" y="174" width="522" height="38" fill="#16224a"/>
    <path d="M0 174 H522" stroke="#59c3ff" stroke-width="2.4" opacity=".55"/>

    <!-- server rack -->
    <g>
      <rect x="40" y="48" width="76" height="128" rx="7" fill="#0f1838" stroke="${INK}" stroke-width="2.6"/>
      ${rack}
      ${T(78, 47, 'SRV-04', { size: 8.5, anchor: 'middle', fill: '#8fb4ff' })}
    </g>

    <!-- neon 24/7 -->
    <g transform="translate(206 88)">
      ${T(0, 10, '24/7', { size: 38, anchor: 'middle', family: FONT_DISPLAY, weight: 800, fill: '#7cd0ff', extra: 'opacity=".3" stroke="#7cd0ff" stroke-width="7"' })}
      ${T(0, 10, '24/7', { size: 38, anchor: 'middle', family: FONT_DISPLAY, weight: 800, fill: '#c9ecff' })}
      ${T(0, 30, 'NIGHT SHIFT', { size: 10, anchor: 'middle', fill: '#9db9ee', extra: 'letter-spacing="2.4"' })}
    </g>

    <!-- router shelf + parcels -->
    <g>
      <rect x="150" y="160" width="134" height="8" rx="3" fill="#2e437c" stroke="${INK}" stroke-width="2.2"/>
      <rect x="160" y="136" width="44" height="24" rx="4" fill="#16234d" stroke="${INK}" stroke-width="2.2"/>
      <path d="M167 136 v-11 M197 136 v-11" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
      <circle class="led-blink" style="--d:.1s" cx="168" cy="148" r="2.2" fill="#5ff0a0"/>
      <circle class="led-blink" style="--d:.5s" cx="175" cy="148" r="2.2" fill="#7cd0ff"/>
      <circle cx="182" cy="148" r="2.2" fill="#ffd166"/>
      <path d="M221 133 h26 v27 h-26 z" fill="#c98a4f" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M234 133 v27 M221 144 h26" stroke="${INK}" stroke-width="1.6" opacity=".6"/>
      <rect x="252" y="146" width="22" height="14" rx="2" fill="#d9a26a" stroke="${INK}" stroke-width="2.2"/>
    </g>

    ${pendant(290, '#3b82f6', '#bfe4ff', 0.16)}

    <!-- night city window -->
    <g>
      <rect x="312" y="40" width="162" height="106" rx="10" fill="#0b1330" stroke="${INK}" stroke-width="3"/>
      <rect x="320" y="48" width="146" height="90" rx="6" fill="#101d47"/>
      ${starSvg}
      <circle cx="438" cy="70" r="12" fill="#ffe9a8"/>
      <circle cx="444" cy="65" r="11" fill="#101d47"/>
      ${skyline}
      <path d="M393 44 V142 M312 94 H474" stroke="#0b1330" stroke-width="5"/>
      <rect x="306" y="142" width="174" height="8" rx="3.5" fill="#2a3d74" stroke="${INK}" stroke-width="2.2"/>
    </g>

    <!-- tech floor -->
    <rect x="0" y="212" width="522" height="118" fill="#1f2f5f"/>
    <rect x="0" y="208" width="522" height="7" fill="#3a4f8c"/>
    <g stroke="#31488a" stroke-width="2" opacity=".85">
      <path d="M40 212 L-8 330 M128 212 L92 330 M228 212 L210 330 M292 212 L312 330 M394 212 L430 330 M484 212 L532 330"/>
      <path d="M0 252 H522 M0 292 H522"/>
    </g>
    <path d="M24 304 H498" stroke="#59c3ff" stroke-width="3" stroke-linecap="round" opacity=".3"/>

    ${stationsFor('download', {
      colors: { top: '#3b559e', front: '#1f2f60', leg: '#131e42' },
      glow: '#59c3ff',
      chair: '#2c3f77',
      screen: '#0f1c3f',
      zzzColor: '#eaf3ff',
      screenInner: `<path d="M0 -32 v8 m-4 -3.5 l4 4 l4 -4" stroke="#7cd0ff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="-9" y="-21" width="18" height="4" rx="2" fill="#22325f"/><rect x="-9" y="-21" width="12" height="4" rx="2" fill="#7cd0ff"/><rect x="-9" y="-15" width="18" height="3" rx="1.5" fill="#22325f"/><rect x="-9" y="-15" width="6" height="3" rx="1.5" fill="#ffd166"/>`,
      leftProp: (x, topY) => `<g transform="translate(${x - 38} ${topY})">
        <rect x="-12" y="-17" width="24" height="18" rx="2.5" fill="#c98a4f" stroke="${INK}" stroke-width="2"/>
        <path d="M-12 -11 H12 M0 -17 V1" stroke="${INK}" stroke-width="1.6" opacity=".65"/>
        <rect x="-6" y="-7" width="12" height="5" rx="1" fill="#fff3dd" opacity=".85"/>
      </g>`
    })}

    ${plate('04', 'DOWNLOAD DEPT', accent)}
  `;
  return roomShell('download', accent, '#1c2a57', '', content);
}

/* ─────────────────────────── Floor + world assembly ─────────────────────────── */

function floorBase() {
  const ticks = [];
  for (let i = 0; i <= 1120; i += 80) {
    ticks.push(`<path d="M${i} 6 v8 M${i} 726 v8" stroke="#8f8268" stroke-width="1.6"/>`);
    ticks.push(`<text x="${i + 4}" y="22" font-family="${FONT_MONO}" font-size="8" fill="#8f8268">${String(i).padStart(4, '0')}</text>`);
  }
  for (let j = 0; j <= 740; j += 80) {
    ticks.push(`<path d="M6 ${j} h8 M1106 ${j} h8" stroke="#8f8268" stroke-width="1.6"/>`);
  }
  return `
    <rect width="1120" height="740" fill="#e6dcc6"/>
    <rect width="1120" height="740" fill="url(#bp-grid)"/>
    <rect x="12" y="12" width="1096" height="716" rx="28" fill="none" stroke="#bfb297" stroke-width="1.6" stroke-dasharray="3 7"/>
    <g opacity=".8">${ticks.join('')}</g>
    <g transform="translate(560 370)" pointer-events="none">
      <rect x="-68" y="-14" width="136" height="28" rx="14" fill="${INK}" stroke="${CREAM}" stroke-width="2"/>
      <circle cx="-53" cy="0" r="4.5" fill="#ffd23f"/>
      <text x="6" y="4" text-anchor="middle" font-family="${FONT_MONO}" font-size="9.5" font-weight="700" letter-spacing="1.2" fill="${CREAM}">XAVON-ART · HQ</text>
    </g>`;
}

export function buildWorldSVG() {
  return `<svg viewBox="0 0 1120 740" role="group" aria-label="Convert HQ office floor with four departments">
    <defs>
      <pattern id="bp-grid" width="28" height="28" patternUnits="userSpaceOnUse">
        <path d="M28 0H0V28" fill="none" stroke="#d9cdb5" stroke-width="1"/>
      </pattern>
    </defs>
    ${floorBase()}
    <g class="scene">
      ${filesRoom()}
      ${videoRoom()}
      ${audioRoom()}
      ${downloadRoom()}
    </g>
  </svg>`;
}

/* ─────────────────────────── Office controller ─────────────────────────── */

const VW = 1120;
const VH = 740;
const ZOOM = { lobby: 1, focus: 1.82, work: 1.94, done: 1.88 };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const AGENT_LOOKUP = Object.fromEntries(
  Object.entries(AGENTS).flatMap(([dept, crew]) => crew.map((a) => [a.name, { ...a, dept }]))
);

export const ACT_INFO = {
  sleep: (n) => `${n} is deep in a power nap. The "zzz" is load-bearing.`,
  eat: (n) => `${n} is on a very serious snack break. Do not disturb the crumbs.`,
  phone: (n) => `${n} is doomscrolling. "Research," apparently.`,
  chat: (n) => `${n} is gossiping with the desk next door.`,
  cat: (n) => `${n} is on cat duty. The cat is the real manager here.`,
  vibe: (n) => `${n} is vibing to the office playlist. Headphones on, world off.`
};

export function createOffice({ world, viewport, confettiLayer, onRoomFocus, onAgentPoke }) {
  world.innerHTML = buildWorldSVG();
  const rooms = {};
  const deptState = { files: 'idle', video: 'idle', audio: 'idle', download: 'idle' };
  let mode = 'lobby';
  let activeDept = null;
  let baseScale = 1;

  world.querySelectorAll('.room').forEach((room) => {
    rooms[room.dataset.dept] = room;
    room.setAttribute('tabindex', '0');
    room.setAttribute('role', 'button');
    room.setAttribute('aria-label', `${room.dataset.dept} department office. Zoom in.`);
  });

  function applyTransform(animate = true) {
    const rect = viewport.getBoundingClientRect();
    baseScale = rect.width / VW || 1;
    let zoom = 1;
    let tx = 0;
    let ty = 0;
    if (mode !== 'lobby' && activeDept) {
      zoom = ZOOM[mode] || ZOOM.focus;
      const r = ROOMS[activeDept];
      // Working / done camera drifts a little lower to frame desks & agents.
      const focusY = r.y + (mode === 'focus' ? ROOM_H / 2 : ROOM_H / 2 + 22);
      const cx = r.x + ROOM_W / 2;
      tx = clamp(VW / 2 - cx * zoom, VW - VW * zoom, 0);
      ty = clamp(VH / 2 - focusY * zoom, VH - VH * zoom, 0);
    }
    if (!animate) world.classList.add('no-anim');
    world.style.transform = `scale(${baseScale}) translate(${tx}px, ${ty}px) scale(${zoom})`;
    if (!animate) {
      void world.offsetWidth;
      world.classList.remove('no-anim');
    }
  }

  function paintRoom(dept) {
    const room = rooms[dept];
    if (!room) return;
    const state = deptState[dept];
    room.classList.toggle('is-active', activeDept === dept && mode !== 'lobby');
    room.classList.toggle('is-dimmed', mode !== 'lobby' && activeDept !== dept);
    room.classList.toggle('is-working', state === 'working');
    room.classList.toggle('is-done', state === 'done');
    room.querySelectorAll('.agent').forEach((agent) => {
      agent.classList.toggle('is-idle', state === 'idle');
      agent.classList.toggle('is-working', state === 'working');
      agent.classList.toggle('is-done', state === 'done');
    });
    if (state === 'working' && mode === 'lobby') {
      // Let background rooms keep working without the screen-shake.
    }
  }

  function syncViewport() {
    viewport.classList.toggle('working', mode === 'work' && activeDept && deptState[activeDept] === 'working');
  }

  function repaintAll() {
    Object.keys(rooms).forEach(paintRoom);
    syncViewport();
  }

  function lobby() {
    mode = 'lobby';
    activeDept = null;
    repaintAll();
    applyTransform(true);
  }

  function focus(dept, nextMode = 'focus') {
    if (!ROOMS[dept]) return;
    if (activeDept !== dept) {
      // Leaving a finished room → its crew goes back to slacking.
      if (activeDept && deptState[activeDept] === 'done') deptState[activeDept] = 'idle';
    }
    activeDept = dept;
    mode = nextMode;
    repaintAll();
    applyTransform(true);
  }

  function setState(dept, state) {
    if (!ROOMS[dept]) return;
    deptState[dept] = state;
    if (activeDept !== dept) activeDept = dept;
    if (state === 'working') mode = 'work';
    else if (state === 'done') mode = 'done';
    else if (mode === 'work' || mode === 'done') mode = 'focus';
    repaintAll();
    applyTransform(true);
  }

  /* ── Confetti ── */
  const CONFETTI_COLORS = ['#e4572e', '#7357e8', '#0f8f82', '#2563eb', '#ffd23f', '#ff6fb5', '#1c1a16', '#fbf7ec'];
  let confettiTimer = 0;
  function celebrate(dept = activeDept) {
    if (!confettiLayer) return;
    const room = ROOMS[dept] || { x: 0, y: 0 };
    // Burst roughly above the focused room's on-screen position.
    const pick = () => CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
    for (let i = 0; i < 56; i += 1) {
      const bit = document.createElement('span');
      const fromLeft = Math.random() > 0.5;
      bit.style.setProperty('--x', `${fromLeft ? 4 + Math.random() * 22 : 74 + Math.random() * 22}%`);
      bit.style.setProperty('--y', `${18 + Math.random() * 34}%`);
      bit.style.setProperty('--dx', `${(fromLeft ? 1 : -1) * (60 + Math.random() * 300)}px`);
      bit.style.setProperty('--dy', `${120 + Math.random() * 340}px`);
      bit.style.setProperty('--rot', `${360 + Math.random() * 900}deg`);
      bit.style.setProperty('--c', pick());
      bit.style.setProperty('--w', `${6 + Math.random() * 8}px`);
      bit.style.setProperty('--h', `${9 + Math.random() * 12}px`);
      bit.style.setProperty('--br', Math.random() > 0.6 ? '50%' : '2px');
      bit.style.setProperty('--dur', `${1.1 + Math.random() * 0.9}s`);
      bit.style.setProperty('--delay', `${Math.random() * 0.35}s`);
      confettiLayer.appendChild(bit);
    }
    clearTimeout(confettiTimer);
    confettiTimer = window.setTimeout(() => { confettiLayer.innerHTML = ''; }, 2800);
  }

  /* ── Pointer + keyboard ── */
  world.addEventListener('click', (event) => {
    const agentEl = event.target.closest('.agent');
    const roomEl = event.target.closest('.room');
    const dept = roomEl?.dataset.dept;
    if (!dept) return;
    if (agentEl) {
      const name = agentEl.dataset.name;
      const look = AGENT_LOOKUP[name];
      const state = deptState[dept];
      if (onAgentPoke && look) onAgentPoke({ name, dept, act: look.act, state });
      return;
    }
    if (onRoomFocus) onRoomFocus(dept);
  });
  world.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const roomEl = event.target.closest('.room');
    if (!roomEl) return;
    event.preventDefault();
    if (onRoomFocus) onRoomFocus(roomEl.dataset.dept);
  });

  const ro = new ResizeObserver(() => applyTransform(false));
  ro.observe(viewport);

  applyTransform(false);

  return {
    lobby,
    focus,
    setState,
    celebrate,
    refresh: () => applyTransform(false),
    get mode() { return mode; },
    get activeDept() { return activeDept; },
    get state() { return { ...deptState }; },
    setHighlight(dept) {
      // Highlight only the focus ring without moving the camera (used on hover).
      Object.entries(rooms).forEach(([id, room]) => {
        room.classList.toggle('is-hover', id === dept);
      });
    }
  };
}
