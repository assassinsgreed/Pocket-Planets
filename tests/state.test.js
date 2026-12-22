import { test, assert, assertEq } from './harness.js';
import { createStore } from '../js/storage.js';
import { computeStats, endlessStats } from '../js/stats.js';
import { shareText, yearRow } from '../js/share.js';

const memBackend = (init = {}) => {
  const m = { ...init };
  return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, _m: m };
};
const throwingBackend = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };

test('store: records and reads back a play', () => {
  const s = createStore(memBackend());
  assert(s.recordPlay('2026-12-16', { slot: 2, survived: true, deathDay: null }));
  assertEq(s.history()['2026-12-16'], { slot: 2, survived: true, deathDay: null });
});
test('store: persists to the backend under pp.history', () => {
  const b = memBackend();
  createStore(b).recordPlay('2026-12-16', { slot: 1, survived: false, deathDay: 40 });
  assertEq(createStore(b).history()['2026-12-16'].deathDay, 40);
});
test('store: refuses to overwrite an existing day', () => {
  const s = createStore(memBackend());
  s.recordPlay('2026-12-16', { slot: 0, survived: false, deathDay: 3 });
  assertEq(s.recordPlay('2026-12-16', { slot: 1, survived: true, deathDay: null }), false);
  assertEq(s.history()['2026-12-16'].slot, 0);
});
test('store: corrupt JSON is treated as empty and still records', () => {
  const s = createStore(memBackend({ 'pp.history': '{bad', 'pp.codex': 'nope' }));
  assertEq(s.history(), {});
  assertEq(s.codex(), []);
  assert(s.recordPlay('2026-12-16', { slot: 0, survived: true, deathDay: null }));
  assertEq(s.history()['2026-12-16'].slot, 0);
});
test('store: a full backend keeps what was saved when it falls back to memory', () => {
  const b = memBackend({ 'pp.history': JSON.stringify({ '2026-12-15': { slot: 1, survived: true, deathDay: null } }), 'pp.codex': '["x"]' });
  const s = createStore(b);
  b.setItem = () => { throw new Error('QuotaExceededError'); };
  s.unlock(['y']);   // this write fails: the store moves to memory
  assertEq(s.history()['2026-12-15'].slot, 1);
  assertEq(s.codex(), ['x', 'y']);
  assert(s.recordPlay('2026-12-16', { slot: 2, survived: false, deathDay: 9 }));
  assertEq(Object.keys(s.history()).sort(), ['2026-12-15', '2026-12-16']);
});
test('store: a throwing backend falls back to memory', () => {
  const s = createStore(throwingBackend);
  assert(s.recordPlay('2026-12-16', { slot: 3, survived: true, deathDay: null }));
  assertEq(s.history()['2026-12-16'].slot, 3);
  assertEq(s.unlock(['a']), ['a']);
});
test('store: unlock returns only new ids, in order', () => {
  const s = createStore(memBackend());
  assertEq(s.unlock(['a', 'b']), ['a', 'b']);
  assertEq(s.unlock(['b', 'c', 'c']), ['c']);
  assertEq(s.codex(), ['a', 'b', 'c']);
});
test('store: settings round-trip with defaults', () => {
  const s = createStore(memBackend());
  assertEq(s.getSetting('fx', true), true);
  s.setSetting('fx', false);
  assertEq(s.getSetting('fx', true), false);
});

const W = (survived) => ({ slot: 0, survived, deathDay: survived ? null : 10 });
test('stats: empty history', () => {
  const st = computeStats({}, '2026-12-20');
  assertEq([st.played, st.wins, st.rate, st.streak, st.best], [0, 0, 0, 0, 0]);
  assertEq(st.strip.length, 14);
  assert(st.strip.every(x => x === null));
});
test('stats: streak across the year boundary', () => {
  const h = { '2026-12-30': W(true), '2026-12-31': W(true), '2027-01-01': W(true), '2027-01-02': W(true) };
  assertEq(computeStats(h, '2027-01-02').streak, 4);
});
test('stats: streak still counts when today is not yet played', () => {
  const h = { '2027-01-01': W(true), '2027-01-02': W(true) };
  assertEq(computeStats(h, '2027-01-03').streak, 2);
});
test('stats: a gap resets the current streak but best remembers', () => {
  const h = { '2027-01-01': W(true), '2027-01-02': W(true), '2027-01-03': W(true), '2027-01-05': W(true) };
  const st = computeStats(h, '2027-01-05');
  assertEq(st.streak, 1); assertEq(st.best, 3);
});
test('stats: a death resets the streak', () => {
  const h = { '2027-01-01': W(true), '2027-01-02': W(false), '2027-01-03': W(true) };
  const st = computeStats(h, '2027-01-03');
  assertEq(st.streak, 1); assertEq(st.best, 1); assertEq(st.rate, 67); assertEq(st.wins, 2);
});
test('stats: streak across the March DST change', () => {
  const h = {}; for (const d of ['2027-03-12', '2027-03-13', '2027-03-14', '2027-03-15']) h[d] = W(true);
  assertEq(computeStats(h, '2027-03-15').streak, 4);
});
test('stats: strip starts today, newest first', () => {
  const st = computeStats({ '2027-01-14': W(true), '2027-01-13': W(false) }, '2027-01-14');
  assertEq(st.strip.slice(0, 3), [true, false, null]);
});
test('endless stats: this run, the best run and its last 14 rounds, newest first', () => {
  const run = { tally: { played: 5, survived: 3 }, results: [true, false, true, true, false] };
  const st = endlessStats(run, 2);
  assertEq([st.played, st.survived, st.rate, st.best], [5, 3, 60, 3]);
  assertEq(st.strip.length, 14);
  assertEq(st.strip.slice(0, 6), [false, true, true, false, true, null]);
  assertEq(endlessStats(run, 9).best, 9, 'an older run can be the best');
});
test('endless stats: hideCurrent leaves out the round being read', () => {
  const won = endlessStats({ tally: { played: 3, survived: 2 }, results: [false, true, true] }, 1, { hideCurrent: true });
  assertEq([won.played, won.survived, won.rate, won.best], [2, 1, 50, 1]);
  assertEq(won.strip.slice(0, 3), [true, false, null]);
  const lost = endlessStats({ tally: { played: 2, survived: 1 }, results: [true, false] }, 1, { hideCurrent: true });
  assertEq([lost.played, lost.survived], [1, 1]);
});
test('endless stats: a fresh run, and an old run saved without results', () => {
  const st = endlessStats({ tally: { played: 0, survived: 0 }, results: [] });
  assertEq([st.played, st.survived, st.rate, st.best], [0, 0, 0, 0]);
  assert(st.strip.every(x => x === null));
  const old = endlessStats({ tally: { played: 4, survived: 2 } }, 0);
  assertEq([old.played, old.survived, old.rate, old.best], [4, 2, 50, 2]);
  assert(old.strip.every(x => x === null));
});

test('share: win text is a full green year', () => {
  assertEq(shareText({ dayNo: 42, survived: true, deathDay: null, streak: 3, rate: 64, url: 'https://x.io/pp/' }),
    'Pocket Planets #42 🪐\n🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩 survived 365 days\nStreak 3 · 64% overall\nhttps://x.io/pp/');
});
test('share: loss text shows the month you died in', () => {
  assertEq(shareText({ dayNo: 7, survived: false, deathDay: 147, streak: 0, rate: 50, url: 'u' }),
    'Pocket Planets #7 🪐\n🟩🟩🟩🟩🟥⬛⬛⬛⬛⬛⬛⬛ died on day 147\nStreak 0 · 50% overall\nu');
});
test('share: the daily surveyor class, and nothing else about them', () => {
  assertEq(shareText({ dayNo: 7, survived: false, deathDay: 147, streak: 0, rate: 50, url: 'u', as: 'Botanist' }),
    'Pocket Planets #7 🪐\n🟩🟩🟩🟩🟥⬛⬛⬛⬛⬛⬛⬛ died on day 147 as the Botanist\nStreak 0 · 50% overall\nu');
});
test('share: year row puts the death in the right month', () => {
  const deadAt = d => yearRow(false, d).indexOf('dead');
  assertEq([1, 31, 32, 365].map(deadAt), [0, 0, 1, 11]);
  assertEq(yearRow(false, 365).filter(c => c === 'live').length, 11);
  assertEq(yearRow(true, null), Array(12).fill('live'));
});

import { ALBUM_CAP } from '../js/storage.js';
import { albumEntry, fmtDate, entryWhen } from '../js/album.js';
import { generateDay } from '../js/generator.js';

const entry = (key, extra = {}) => ({ key, name: `P ${key}`, visual: { seed: 1 }, survived: true, log: [], facts: [], ...extra });
test('album: newest first, once per planet', () => {
  const s = createStore(memBackend());
  assert(s.addToAlbum(entry('a')));
  assert(s.addToAlbum(entry('b')));
  assertEq(s.addToAlbum(entry('a')), false);
  assertEq(s.album().map(e => e.key), ['b', 'a']);
});
test('album: capped, dropping the oldest', () => {
  const s = createStore(memBackend());
  for (let i = 0; i < 7; i++) s.addToAlbum(entry(`k${i}`), 5);
  assertEq(s.album().map(e => e.key), ['k6', 'k5', 'k4', 'k3', 'k2']);
  assertEq(ALBUM_CAP, 20);
});
test('album: an older save past the cap reads as the newest 20, and storage is cut to match', () => {
  const old = Array.from({ length: 30 }, (_, i) => entry(`o${i}`));
  const backend = memBackend({ 'pp.album': JSON.stringify(old) });
  const s = createStore(backend);
  assertEq(s.album().map(e => e.key), old.slice(0, 20).map(e => e.key));
  assertEq(JSON.parse(backend.getItem('pp.album')).length, 20);
  s.addToAlbum(entry('new'));
  assertEq(s.album().length, 20);
  assertEq(s.album()[0].key, 'new');
});
test('album: corrupt storage reads as empty, bad entries are dropped', () => {
  assertEq(createStore(memBackend({ 'pp.album': '{nope' })).album(), []);
  assertEq(createStore(memBackend({ 'pp.album': '{"a":1}' })).album(), []);
  const mixed = JSON.stringify([entry('ok'), { key: 'x' }, null, 7, entry('bad', { log: 'no' })]);
  const s = createStore(memBackend({ 'pp.album': mixed }));
  assertEq(s.album().map(e => e.key), ['ok']);
  assert(s.addToAlbum(entry('new')));
  assertEq(s.album().map(e => e.key), ['new', 'ok']);
});
test('album: a full backend never breaks the history', () => {
  const b = memBackend();
  const set = b.setItem;
  b.setItem = (k, v) => { if (k === 'pp.album' && String(v).length > 200) throw new Error('QuotaExceeded'); set(k, v); };
  const s = createStore(b);
  s.recordPlay('2026-12-16', { slot: 1, survived: true, deathDay: null });
  for (let i = 0; i < 6; i++) assert(s.addToAlbum(entry(`k${i}`)));
  assertEq(s.history()['2026-12-16'].slot, 1);
  assertEq(s.album()[0].key, 'k5');
  assert(s.recordPlay('2026-12-17', { slot: 2, survived: false, deathDay: 9 }));
  assertEq(createStore(b).history()['2026-12-17'].slot, 2, 'history still persisted');
});
test('album: a throwing backend still keeps the album in memory', () => {
  const s = createStore(throwingBackend);
  assert(s.addToAlbum(entry('a')));
  assertEq(s.album().map(e => e.key), ['a']);
});
test('album: a snapshot holds what the album shows, and stores', () => {
  const planets = generateDay('2026-12-16');
  const e = albumEntry({ mode: 'endless', round: 2, planets, picked: 3 }, '2026-12-16');
  const p = planets[3];
  assertEq([e.key, e.name, e.slot, e.survived, e.day, e.mode, e.round], [p.key, p.name, 3, p.fate.survived, p.fate.day, 'endless', 2]);
  assertEq(e.log.length, p.fate.log.length);
  assertEq(e.facts.length, p.lines.length);
  assertEq(e.visual, p.visual);
  assertEq(e.pip, { stars: p.pip.stars, comment: p.pip.comment });
  assertEq(e.brochure, p.brochure);
  assert(Array.isArray(e.why));
  const s = createStore(memBackend());
  assert(s.addToAlbum(e));
  assertEq(JSON.stringify(s.album()[0]), JSON.stringify(e));
});
test('album: a snapshot keeps the reveal\'s chips and why; old snapshots still load', () => {
  let found = 0;
  for (const d of ['2026-12-16', '2026-12-17', '2026-12-18']) {
    const planets = generateDay(d);
    planets.forEach((p, i) => {
      const e = albumEntry({ mode: 'daily', planets, picked: i }, d);
      if (e.facts.some(f => f.chips && f.chips.length)) found++;
      if (!p.fate.survived && p.fate.explain && p.fate.explain.killedBy) assert(e.facts.some(f => (f.chips || []).some(c => c.text === 'KILLED YOU')), p.key);
    });
  }
  assert(found > 0, 'some facts carry chips');
  const old = { key: 'old', name: 'Old', visual: {}, survived: false, log: [], facts: [{ kind: 'world', text: 'w' }] };
  const s = createStore(memBackend());
  assert(s.addToAlbum(old));
  assertEq(s.album()[0].key, 'old');
});
test('album: dates read like the game', () => {
  assertEq(fmtDate('2026-12-07'), '7 DEC 2026');
  assertEq(entryWhen({ mode: 'daily', date: '2027-01-02' }), '2 JAN 2027');
  assertEq(entryWhen({ mode: 'endless', date: '2027-01-02', round: 0 }), 'ENDLESS · 2 JAN 2027 · ROUND 1');
});
test('share: the day\'s modifier is shared, the planet is not', () => {
  const t = shareText({ dayNo: 9, slot: 0, survived: false, deathDay: 12, streak: 0, rate: 0, url: 'u', name: 'Sesnio', modifier: 'Solar Maximum' });
  assertEq(t, 'Pocket Planets #9 🪐\n🟥⬛⬛⬛⬛⬛⬛⬛⬛⬛⬛⬛ died on day 12\n★ Solar Maximum\nStreak 0 · 0% overall\nu');
});

const death = (name) => ({ text: 'the moon hatched.', name, date: '2026-12-16', day: 301, mode: 'daily' });
test('register: first death records, repeats only count', () => {
  const s = createStore(memBackend());
  assertEq(s.recordDeath('t-moon-egg', death('Vessa')), true);
  assertEq(s.recordDeath('t-moon-egg', death('Ulm')), false);
  const r = s.register()['t-moon-egg'];
  assertEq(r.count, 2);
  assertEq(r.name, 'Vessa');
  assertEq(r.seq, 1);
});
test('register: corrupt pp.register reads as empty and still records', () => {
  assertEq(createStore(memBackend({ 'pp.register': '[1,2]' })).register(), {});
  const s = createStore(memBackend({ 'pp.register': '{"x":{"text":1}}' }));
  assertEq(s.register(), {});
  assertEq(s.recordDeath('t-moon-egg', death('Vessa')), true);
  assertEq(Object.keys(s.register()), ['t-moon-egg']);
});
test('register: a throwing backend falls back to memory', () => {
  const s = createStore(throwingBackend);
  assertEq(s.recordDeath('t-moon-egg', death('Vessa')), true);
  assertEq(s.register()['t-moon-egg'].count, 1);
});

test('rares store: first find records, a repeat does not', () => {
  const s = createStore(memBackend());
  assertEq(s.recordRare('rare-ark', { date: '2026-12-22', name: 'Arkhold', survived: true }), true);
  assertEq(s.recordRare('rare-ark', { date: '2026-12-30', name: 'Arkhold', survived: false }), false);
  assertEq(s.rares()['rare-ark'], { date: '2026-12-22', name: 'Arkhold', survived: true });
});
test('rares store: corrupt pp.rares reads as empty and still records', () => {
  assertEq(createStore(memBackend({ 'pp.rares': '[1]' })).rares(), {});
  const s = createStore(memBackend({ 'pp.rares': '{"x":{"date":5}}' }));
  assertEq(s.rares(), {});
  assert(s.recordRare('rare-ark', { date: '2026-12-22', name: 'Arkhold', survived: true }));
  assertEq(Object.keys(s.rares()), ['rare-ark']);
});
test('share: never gives away the pick, its name or a rare world', () => {
  const t = shareText({ dayNo: 9, slot: 2, survived: false, deathDay: 300, streak: 0, rate: 40, url: 'u', name: 'Arkhold', rare: 'The Ark That Never Left' });
  for (const bad of ['Arkhold', 'Ark That', 'Rare', 'Picked', 'III']) assert(!t.includes(bad), `${bad} in ${t}`);
});
