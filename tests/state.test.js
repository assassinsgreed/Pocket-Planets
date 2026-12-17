import { test, assert, assertEq } from './harness.js';
import { createStore } from '../js/storage.js';
import { computeStats } from '../js/stats.js';
import { shareText } from '../js/share.js';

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

test('share: win text', () => {
  assertEq(shareText({ dayNo: 42, slot: 1, survived: true, deathDay: null, streak: 3, rate: 64, url: 'https://x.io/pp/' }),
    'Pocket Planets #42 🪐\nPicked II → ✅ survived 365 days\nStreak 3 · 64% overall\nhttps://x.io/pp/');
});
test('share: loss text', () => {
  assertEq(shareText({ dayNo: 7, slot: 3, survived: false, deathDay: 147, streak: 0, rate: 50, url: 'u' }),
    'Pocket Planets #7 🪐\nPicked IV → ❌ died on day 147\nStreak 0 · 50% overall\nu');
});
