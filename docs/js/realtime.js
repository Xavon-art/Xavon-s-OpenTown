// Open Town — Supabase Realtime lobby: presence roster + position/chat broadcast.
// Falls back silently to local single-player mode when Supabase is missing or slow.

import { normalizeLook } from './sprites.js';

const SUPABASE_URL = 'https://igzzstngfdfxxyqfomgz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_4CMP5wX-IwWxKXaSi9ORyQ_54F9KJ1G';
const CHANNEL = 'open-town-lobby';
const JOIN_TIMEOUT_MS = 9000;
const HEARTBEAT_MS = 2000;

function getUid() {
  try {
    let uid = sessionStorage.getItem('opentown.uid');
    if (!uid) {
      uid = (crypto.randomUUID && crypto.randomUUID()) || `u-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
      sessionStorage.setItem('opentown.uid', uid);
    }
    return uid;
  } catch {
    return `u-${Math.random().toString(36).slice(2, 10)}`;
  }
}

function cleanUser(id, raw) {
  const m = raw && typeof raw === 'object' ? raw : {};
  return {
    id,
    name: String(m.name || 'Visitor').trim().slice(0, 16) || 'Visitor',
    look: normalizeLook(m.look),
    x: Number.isFinite(Number(m.x)) ? Number(m.x) : 0,
    y: Number.isFinite(Number(m.y)) ? Number(m.y) : 0,
    dir: typeof m.dir === 'string' ? m.dir : 'down',
    b: typeof m.b === 'string' ? m.b : ''
  };
}

export function createRealtime({ me, onRoster, onChat, onPos, onStatus }) {
  const uid = getUid();
  let profile = { name: me?.name || 'Visitor', look: normalizeLook(me?.look) };
  let pos = { x: Number(me?.x) || 0, y: Number(me?.y) || 0, dir: me?.dir || 'down', b: '' };
  let client = null;
  let channel = null;
  let status = 'connecting';
  let destroyed = false;
  let joined = false;
  let joinTimer = 0;
  let heartbeat = 0;
  let retryTimer = 0;
  let retries = 0;
  let lastTrackAt = 0;
  let lastPresenceKey = '';
  let lastPresenceAt = 0;

  const setStatus = (next) => {
    if (status === next) return;
    status = next;
    onStatus?.(next);
  };

  const rosterFromState = () => {
    if (!channel) return [];
    let state = {};
    try { state = channel.presenceState() || {}; } catch { state = {}; }
    const out = [];
    for (const [key, metas] of Object.entries(state)) {
      const raw = Array.isArray(metas) && metas[0] ? metas[0] : {};
      const id = raw.id || key;
      out.push(cleanUser(id, raw));
    }
    return out;
  };

  const publishRoster = () => {
    if (destroyed) return;
    const list = rosterFromState();
    onRoster?.(list, uid);
  };

  const payload = () => ({ id: uid, name: profile.name, look: profile.look, ...pos });

  const trackNow = () => {
    if (!joined || !channel || destroyed) return;
    lastTrackAt = Date.now();
    try { channel.track(payload()); } catch { /* ignore */ }
  };

  const onSync = () => { publishRoster(); };
  const onPosMsg = (msg) => {
    const p = msg?.payload;
    if (!p || p.id === uid) return;
    const x = Number(p.x);
    const y = Number(p.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    onPos?.({
      id: String(p.id),
      name: String(p.name || 'Visitor').slice(0, 16),
      look: normalizeLook(p.look),
      x, y,
      dir: typeof p.dir === 'string' ? p.dir : 'down',
      b: typeof p.b === 'string' ? p.b : ''
    });
  };
  const onChatMsg = (msg) => {
    const p = msg?.payload;
    if (!p || p.id === uid) return;
    const text = String(p.text || '').replace(/\s+/g, ' ').trim().slice(0, 160);
    if (!text) return;
    onChat?.({
      id: String(p.id),
      name: String(p.name || 'Visitor').slice(0, 16),
      look: normalizeLook(p.look),
      text,
      ts: Number(p.ts) || Date.now(),
      mine: false
    });
  };

  function join() {
    if (destroyed || !client) return;
    joined = false;
    if (channel) {
      try { client.removeChannel(channel); } catch { /* ignore */ }
      channel = null;
    }
    channel = client.channel(CHANNEL, {
      config: { presence: { key: uid }, broadcast: { self: false, ack: false } }
    });
    channel
      .on('presence', { event: 'sync' }, onSync)
      .on('presence', { event: 'join' }, onSync)
      .on('presence', { event: 'leave' }, onSync)
      .on('broadcast', { event: 'pos' }, onPosMsg)
      .on('broadcast', { event: 'chat' }, onChatMsg)
      .subscribe((state) => {
        if (destroyed) return;
        if (state === 'SUBSCRIBED') {
          joined = true;
          retries = 0;
          clearTimeout(joinTimer);
          setStatus('online');
          trackNow();
          publishRoster();
        } else if (state === 'CHANNEL_ERROR' || state === 'TIMED_OUT' || state === 'CLOSED') {
          joined = false;
          setStatus('local');
          scheduleRetry();
        }
      });
  }

  function scheduleRetry() {
    if (destroyed || retryTimer) return;
    const delay = Math.min(30000, 4000 * 2 ** Math.min(retries, 3));
    retries += 1;
    retryTimer = window.setTimeout(() => {
      retryTimer = 0;
      if (destroyed || joined) return;
      join();
    }, delay);
  }

  function start() {
    if (typeof window === 'undefined' || !window.supabase?.createClient) {
      setStatus('local');
      return;
    }
    try {
      client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
        realtime: { params: { eventsPerSecond: 20 } },
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
      });
    } catch {
      setStatus('local');
      return;
    }
    joinTimer = window.setTimeout(() => {
      if (!joined && !destroyed) {
        setStatus('local');
        scheduleRetry();
      }
    }, JOIN_TIMEOUT_MS);
    heartbeat = window.setInterval(() => {
      if (joined) trackNow();
    }, HEARTBEAT_MS);
    join();
  }

  // Dedicated broadcast + presence keepalive are intentionally simple:
  // ponytail: presence heartbeat every 2s for everyone; fine for a small town lobby.
  start();

  return {
    uid,
    getStatus: () => status,
    isOnline: () => joined,
    roster: () => rosterFromState(),
    setProfile(next = {}) {
      if (next.name) profile.name = String(next.name).trim().slice(0, 16) || 'Visitor';
      if (next.look) profile.look = normalizeLook(next.look);
      trackNow();
    },
    updatePos(next) {
      if (!next) return;
      if (Number.isFinite(Number(next.x))) pos.x = Number(next.x);
      if (Number.isFinite(Number(next.y))) pos.y = Number(next.y);
      if (typeof next.dir === 'string') pos.dir = next.dir;
      if (typeof next.b === 'string') pos.b = next.b;
    },
    // Call on every movement tick; broadcasts only when something changed.
    flushPos() {
      const key = `${Math.round(pos.x)},${Math.round(pos.y)},${pos.dir},${pos.b}`;
      if (key === lastPresenceKey || Date.now() - lastPresenceAt < 110) return;
      lastPresenceKey = key;
      lastPresenceAt = Date.now();
      if (joined && channel) {
        try { channel.send({ type: 'broadcast', event: 'pos', payload: payload() }); } catch { /* ignore */ }
      }
      if (Date.now() - lastTrackAt > HEARTBEAT_MS - 250) trackNow();
    },
    sendChat(text) {
      const clean = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 160);
      if (!clean) return null;
      const msg = { id: uid, name: profile.name, look: profile.look, text: clean, ts: Date.now(), mine: true };
      if (joined && channel) {
        try {
          channel.send({ type: 'broadcast', event: 'chat', payload: { id: uid, name: profile.name, look: profile.look, text: clean, ts: msg.ts } });
        } catch { /* ignore */ }
      }
      return msg;
    },
    destroy() {
      destroyed = true;
      clearTimeout(joinTimer);
      clearTimeout(retryTimer);
      clearInterval(heartbeat);
      try { if (channel) client?.removeChannel(channel); } catch { /* ignore */ }
      try { client?.realtime?.disconnect?.(); } catch { /* ignore */ }
    }
  };
}
