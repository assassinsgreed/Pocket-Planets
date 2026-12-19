// Content lint: review rules from the user's playtests, checked by machine (see tests/lint.js).
// A rule that fails here would have come back in a review round.
import { test, assert } from './harness.js';
import { generateDay } from '../js/generator.js';
import { CONTENT } from '../js/content/index.js';
import { addDays } from '../js/date.js';
import { lintContent, lintPlanet, overused, overlap, fragmentIndex, RESTATE_SHARE, RESTATE_MIN, lines } from './lint.js';
import { BASELINE } from './lint-baseline.js';

const byId = fragmentIndex();
const planets = [];
for (let i = 0; i < 1500; i++) planets.push(...generateDay(addDays(CONTENT.newFrom, i)));
const found = lintContent();

const fresh = rule => found.filter(x => x.rule === rule && !BASELINE[rule].includes(x.id));
const show = xs => xs.slice(0, 6).map(x => `${x.id}: ${x.detail}`).join('\n     ');

test('lint: the rule catches the card-restating lines flagged in review', () => {
  for (const id of ['lh-moths', 'qh-real-stars', 'qs-hollow', 'qo-velvet-hollow', 'qo-chair-shelter']) {
    const f = byId.get(id);
    assert(lines(f).some(l => { const o = overlap(f.text, l); return o.share >= RESTATE_SHARE && o.shared >= RESTATE_MIN; }), `${id} not caught`);
  }
});

test('lint: no new diary line restates its card text', () => {
  const bad = fresh('restates-card');
  assert(!bad.length, `${bad.length} lines repeat the card; write what happens instead:\n     ${show(bad)}`);
});

test('lint: escapes and survive lines lean only on what you always have', () => {
  const bad = fresh('escape-needs-luck');
  assert(!bad.length, `use the dome, ropes, high ground or your own body, not a cave or outpost the planet may lack:\n     ${show(bad)}`);
});

test('lint: the baseline only shrinks (a fixed line comes off it)', () => {
  for (const [rule, ids] of Object.entries(BASELINE)) {
    const still = new Set(found.filter(x => x.rule === rule).map(x => x.id));
    const gone = ids.filter(id => !still.has(id));
    assert(!gone.length, `${rule}: remove from tests/lint-baseline.js: ${gone.join(', ')}`);
  }
});

test('lint: generated diaries break no review rule', () => {
  const bad = [];
  for (const p of planets) for (const x of lintPlanet(p, byId)) bad.push(`${p.key} ${x.rule}: ${x.detail}`);
  assert(!bad.length, `${bad.length} problems:\n     ${bad.slice(0, 6).join('\n     ')}`);
});

test('lint: no diary line is read again and again (over 4% of years)', () => {
  const bad = overused(planets, 0.04);
  assert(!bad.length, bad.slice(0, 6).map(o => `${(100 * o.share).toFixed(1)}% ${o.text}`).join('\n     '));
});
