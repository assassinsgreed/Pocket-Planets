// The frontier pack: machine worlds, ruins, wrecks and time oddities.
import { test, assert } from './harness.js';
import { generateDay } from '../js/generator.js';
import { CONTENT } from '../js/content/index.js';
import { FRONTIER } from '../js/content/packs/frontier.js';
import { addDays } from '../js/date.js';

const KINDS = ['worlds', 'skies', 'quirks', 'life', 'twists'];
const pack = KINDS.flatMap(k => (FRONTIER[k] || []).map(f => ({ kind: k, f })));
const ids = new Set(pack.map(({ f }) => f.id));
const planets = [];
for (let i = 0; i < 1500; i++) planets.push(...generateDay(addDays('2026-12-16', i)));
const pct = n => (100 * n) / planets.length;

test('themes: every new twist has a clue that is short and is not its own text', () => {
  for (const t of FRONTIER.twists) {
    assert(typeof t.clue === 'string' && t.clue.trim(), `${t.id}: no clue`);
    assert(t.clue.length <= 90, `${t.id}: clue ${t.clue.length} chars`);
    assert(t.clue !== t.text, `${t.id}: clue repeats the twist`);
  }
});
test('themes: every counter a new danger needs is provided by some fragment', () => {
  const provided = new Set(KINDS.flatMap(k => CONTENT[k].flatMap(f => f.tags || [])));
  for (const { f } of pack) for (const c of f.counters || []) assert(provided.has(c), `${f.id}: nothing provides ${c}`);
});
test('themes: the pack is registered and its fragments come up', () => {
  for (const { kind, f } of pack) assert(CONTENT[kind].includes(f), `${f.id} not in CONTENT.${kind}`);
  const seen = new Set(planets.flatMap(p => p.fragments));
  const missing = [...ids].filter(id => !seen.has(id));
  assert(!missing.length, `never generated: ${missing.join(', ')}`);
});
test('themes: new worlds are a fair share of planets, and do not swamp the rest', () => {
  const worldIds = new Set(FRONTIER.worlds.map(w => w.id));
  const share = pct(planets.filter(p => worldIds.has(p.world)).length);
  assert(share >= 8 && share <= 25, `new worlds on ${share.toFixed(1)}% of planets`);
  const touched = pct(planets.filter(p => p.fragments.some(id => ids.has(id))).length);
  assert(touched >= 15 && touched <= 50, `new fragments on ${touched.toFixed(1)}% of planets`);
});
test('themes: every codex entry of the new thread is reachable', () => {
  for (const e of FRONTIER.codex) {
    assert(CONTENT.threads.some(t => t.id === e.thread), `${e.id}: unknown thread`);
    assert(KINDS.some(k => CONTENT[k].some(f => f.lore === '#' + e.thread || f.lore === e.id)), `${e.id}: unreachable`);
  }
});
