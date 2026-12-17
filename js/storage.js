// Browser persistence with graceful fallback: private mode, quota errors or corrupt
// JSON must never stop the game from being played.
const KEYS = { history: 'pp.history', codex: 'pp.codex', settings: 'pp.settings' };

function memoryBackend() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}

function defaultBackend() {
  try {
    const ls = globalThis.localStorage;
    const probe = '__pp_probe__';
    ls.setItem(probe, '1');
    ls.removeItem(probe);
    return ls;
  } catch { return memoryBackend(); }
}

export function createStore(backend = defaultBackend()) {
  let store = backend;
  const fallback = () => { if (!store.__memory) { store = memoryBackend(); store.__memory = true; } };

  const read = (key, isValid, empty) => {
    let raw = null;
    try { raw = store.getItem(key); } catch { fallback(); raw = cache[key] ?? null; }
    if (raw == null) return empty();
    try { const v = JSON.parse(raw); return isValid(v) ? v : empty(); } catch { return empty(); }
  };
  const cache = {};
  const write = (key, value) => {
    const raw = JSON.stringify(value);
    cache[key] = raw;
    try { store.setItem(key, raw); } catch { fallback(); store.setItem(key, raw); }
  };
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);

  return {
    history: () => read(KEYS.history, isObj, () => ({})),
    recordPlay(key, record) {
      const h = this.history();
      if (h[key]) return false;
      h[key] = { slot: record.slot, survived: !!record.survived, deathDay: record.deathDay ?? null };
      write(KEYS.history, h);
      return true;
    },
    codex: () => read(KEYS.codex, Array.isArray, () => []),
    unlock(ids) {
      const have = this.codex();
      const fresh = [];
      for (const id of ids) if (!have.includes(id) && !fresh.includes(id)) fresh.push(id);
      if (fresh.length) write(KEYS.codex, [...have, ...fresh]);
      return fresh;
    },
    getSetting(name, dflt) {
      const s = read(KEYS.settings, isObj, () => ({}));
      return name in s ? s[name] : dflt;
    },
    setSetting(name, value) {
      const s = read(KEYS.settings, isObj, () => ({}));
      s[name] = value;
      write(KEYS.settings, s);
    },
  };
}
