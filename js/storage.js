// Browser persistence with graceful fallback: private mode, quota errors or corrupt
// JSON must never stop the game from being played.
const KEYS = { history: 'pp.history', codex: 'pp.codex', settings: 'pp.settings', endless: 'pp.endless', album: 'pp.album', register: 'pp.register', rares: 'pp.rares', played: 'pp.played', crew: 'pp.crew' };
/** The most fallen surveyors the crew memorial keeps, newest first. */
export const CREW_CAP = 100;
/** The most planets the album keeps: your most recent picks; the oldest go first. */
export const ALBUM_CAP = 20;

// An album entry is a snapshot of a planet you picked (see js/album.js). Only the fields
// the album draws with are checked; anything else malformed is dropped on read.
const isEntry = e => e && typeof e === 'object' && typeof e.key === 'string' && typeof e.name === 'string'
  && e.visual && typeof e.visual === 'object' && typeof e.survived === 'boolean' && Array.isArray(e.log) && Array.isArray(e.facts);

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
  // Moving to memory takes everything saved so far along, so a full disk never makes the
  // history, codex or register look empty (and today's pick playable again).
  const fallback = () => {
    if (store.__memory) return;
    const old = store, mem = memoryBackend();
    for (const key of Object.values(KEYS)) {
      let raw = cache[key] ?? null;
      if (raw == null) try { raw = old.getItem(key); } catch { /* unreadable: nothing to carry */ }
      if (raw != null) mem.setItem(key, raw);
    }
    store = mem; store.__memory = true;
  };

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
  // The album is big and optional: a write it can't fit (quota) must not switch the whole
  // store over to memory, so it gets its own attempt and, failing that, lives in memory.
  let albumMemory = null;
  const writeAlbum = list => {
    for (let keep = list.length; ; keep = Math.floor(keep / 2)) {
      try { store.setItem(KEYS.album, JSON.stringify(list.slice(0, keep))); albumMemory = null; return keep; }
      catch { if (keep <= 1) break; }
    }
    albumMemory = list;
    return 0;
  };

  return {
    history: () => read(KEYS.history, isObj, () => ({})),
    recordPlay(key, record) {
      const h = this.history();
      if (h[key]) return false;
      h[key] = { slot: record.slot, survived: !!record.survived, deathDay: record.deathDay ?? null };
      if (record.as) h[key].as = record.as;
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
    /** The Incident Register: { [causeId]: { text, name, date, day, mode, count, seq } }. Bad entries are dropped. */
    register() {
      const raw = read(KEYS.register, isObj, () => ({}));
      const out = {};
      for (const [id, e] of Object.entries(raw)) {
        if (isObj(e) && typeof e.text === 'string' && typeof e.name === 'string' && typeof e.date === 'string'
          && Number.isInteger(e.count) && e.count > 0) out[id] = e;
      }
      return out;
    },
    /** Records a death. True if it is the first of its cause; a repeat only adds to the count. */
    recordDeath(causeId, { text, name, date, day, mode, as = null }) {
      const r = this.register();
      const had = r[causeId];
      if (had) had.count++;
      else {
        r[causeId] = { text, name, date, day, mode, count: 1, seq: Object.keys(r).length + 1 };
        if (as) r[causeId].as = as;
      }
      write(KEYS.register, r);
      return !had;
    },
    /** Rare worlds you picked: { [rareId]: { date, name, survived } }, the first time each. */
    rares() {
      const raw = read(KEYS.rares, isObj, () => ({}));
      const out = {};
      for (const [id, e] of Object.entries(raw)) {
        if (isObj(e) && typeof e.date === 'string' && typeof e.name === 'string' && typeof e.survived === 'boolean') out[id] = e;
      }
      return out;
    },
    /** Collects a rare world. True the first time; later visits change nothing. */
    recordRare(id, { date, name, survived }) {
      const r = this.rares();
      if (r[id]) return false;
      r[id] = { date, name, survived: !!survived };
      write(KEYS.rares, r);
      return true;
    },
    /** The endless run in progress, or null. Only its position, tally and each round's outcome are kept: planets regenerate from the seed. */
    endless() {
      const ok = v => isObj(v) && typeof v.runId === 'string' && Number.isInteger(v.round) && v.round >= 0
        && isObj(v.tally) && Number.isInteger(v.tally.played) && Number.isInteger(v.tally.survived)
        && (v.picked === null || (Number.isInteger(v.picked) && v.picked >= 0 && v.picked <= 3))
        && (v.results === undefined || Array.isArray(v.results));   // runs saved before results were kept have none
      return read(KEYS.endless, ok, () => null);   // a crew saved wrong reads as the first surveyor (js/game.js)
    },
    saveEndless(run) {
      const out = { runId: run.runId, round: run.round, tally: { ...run.tally }, results: [...(run.results || [])], picked: run.picked };
      if (run.crew) out.crew = { ...run.crew, known: [...run.crew.known] };
      write(KEYS.endless, out);
    },
    /** The crew memorial: fallen endless surveyors, newest first. Bad entries are dropped. */
    crew() {
      const list = read(KEYS.crew, Array.isArray, () => []);
      return list.filter(e => isObj(e) && typeof e.key === 'string' && typeof e.name === 'string' && typeof e.className === 'string'
        && Array.isArray(e.traits) && Number.isInteger(e.years));
    },
    /** Adds a fallen surveyor once (by run and crew number) at the front, keeping at most CREW_CAP. */
    addCrew(entry) {
      const list = this.crew();
      if (list.some(e => e.key === entry.key)) return false;
      write(KEYS.crew, [entry, ...list].slice(0, CREW_CAP));
      return true;
    },
    /** Planets you picked, newest first, at most ALBUM_CAP: an older, longer save is cut down on read. */
    album() {
      if (albumMemory) return albumMemory.slice(0, ALBUM_CAP);
      const list = read(KEYS.album, Array.isArray, () => []);
      if (list.length <= ALBUM_CAP) return list.filter(isEntry);
      const kept = list.filter(isEntry).slice(0, ALBUM_CAP);
      writeAlbum(kept);
      return kept.slice();
    },
    /** Adds a snapshot (once per planet key) at the front, keeping at most `cap`. */
    addToAlbum(entry, cap = ALBUM_CAP) {
      if (!isEntry(entry)) return false;
      const list = this.album();
      if (list.some(e => e.key === entry.key)) return false;
      writeAlbum([entry, ...list].slice(0, cap));
      write(KEYS.played, Math.max(this.planetsPlayed(), list.length) + 1);
      return true;
    },
    /** Every planet you have ever picked, however many the album still keeps (never less than the album holds). */
    planetsPlayed() {
      const n = read(KEYS.played, Number.isInteger, () => 0);
      return Math.max(n, this.album().length);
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
