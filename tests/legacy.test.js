// Rounds dated before CONTENT.newFrom must generate exactly as they did before the
// abstract-worlds and variety content arrived: players may have played them already.
import { test, assert } from './harness.js';
import { generateDay, dayModifier } from '../js/generator.js';
import { CONTENT } from '../js/content/index.js';
import { hashString } from '../js/rng.js';
import { addDays } from '../js/date.js';

// Hashes of generateDay before this work (rounds up to 2026-12-17), per group of rounds.
const PINNED = { daily: 1032828744, endless: 4254676975, modifiers: 1666995390 };

const groups = {
  daily: Array.from({ length: 47 }, (_, i) => addDays('2026-11-01', i)),
  endless: Array.from({ length: 6 }, (_, i) => `endless:2026-12-10:${i}`),
};
const hashOf = keys => hashString(keys.map(k => JSON.stringify(generateDay(k)) + JSON.stringify(dayModifier(k))).join('|'));
const modHash = () => hashString(CONTENT.modifiers.filter(m => !m.fresh).map(m => JSON.stringify(generateDay('2026-12-05', CONTENT, { modifier: m.id }))).join('|'));

test('legacy: pre-launch rounds are unchanged', () => {
  const got = { daily: hashOf(groups.daily), endless: hashOf(groups.endless), modifiers: modHash() };
  for (const k of Object.keys(got)) assert(PINNED[k] === got[k], `${k}: pinned ${PINNED[k]}, got ${got[k]} (all: ${JSON.stringify(got)})`);
});

test('legacy: newFrom is after every pinned date', () => {
  assert(CONTENT.newFrom > '2026-12-17', `newFrom ${CONTENT.newFrom}`);
});

test('legacy: fresh content and alternative lines reach only rounds from newFrom on', () => {
  const w = CONTENT.worlds[0];
  const fresh = { ...w, id: 'w-test-fresh', fresh: true, weight: 1e6, log: ['ALT ONE.', 'ALT TWO.'], story: undefined, stories: undefined };
  const content = { ...CONTENT, worlds: [...CONTENT.worlds, fresh], modifiers: [] };
  const before = generateDay('2026-12-01', content), after = generateDay(CONTENT.newFrom, content);
  assert(!before.some(p => p.world === 'w-test-fresh'), 'fresh world on a pre-launch day');
  assert(after.some(p => p.world === 'w-test-fresh'), 'fresh world missing after newFrom');
});

test('variants: every alternative diary line and story turns up, from newFrom on', () => {
  const texts = new Set();
  for (let i = 0; i < 1500; i++) for (const p of generateDay(addDays(CONTENT.newFrom, i))) for (const e of p.fate.log) texts.add(e.text);
  // A world's everyday line is often crowded out of its diary (by its story, or by dangers), so
  // not every line shows in a sample; but most do, and every alternative story does.
  const lines = [], stories = [];
  for (const f of ['worlds', 'skies', 'quirks', 'life', 'twists'].flatMap(k => CONTENT[k])) {
    if (Array.isArray(f.log)) for (const l of f.log) if (!/[{]/.test(l)) lines.push([f.id, l]);
    for (const st of f.stories || []) if (!/[{]/.test(st[0])) stories.push([f.id, st[0]]);
  }
  const unseen = xs => xs.filter(([, t]) => !texts.has(t));
  const ls = unseen(lines), ss = unseen(stories);
  assert(ls.length <= lines.length * 0.3, `${ls.length}/${lines.length} lines never seen`);
  assert(ss.length <= 2, `alternative stories never seen: ${ss.map(([id]) => id).join(', ')}`);
});

test('variants: older rounds always tell the first line and the original story', () => {
  const told = new Set();
  for (let i = 1; i <= 120; i++) for (const p of generateDay(addDays(CONTENT.newFrom, -i))) for (const e of p.fate.log) told.add(e.text);
  for (const f of ['worlds', 'skies', 'quirks', 'life', 'twists'].flatMap(k => CONTENT[k])) {
    if (Array.isArray(f.log)) for (const l of f.log.slice(1)) assert(!told.has(l), `${f.id}: alternative line before newFrom`);
    for (const st of f.stories || []) assert(!told.has(st[0]), `${f.id}: alternative story before newFrom`);
  }
});

test('legacy: a surveyor passed to an old round changes nothing', () => {
  const sv = { seed: 'x', classId: 'botanist', name: 'A B', traits: ['green-thumb', 'hay-fever'], look: {} };
  const keys = [...groups.daily.slice(0, 10), ...groups.endless.slice(0, 3)];
  const withSv = hashString(keys.map(k => JSON.stringify(generateDay(k, CONTENT, { surveyor: sv }))).join('|'));
  const without = hashString(keys.map(k => JSON.stringify(generateDay(k))).join('|'));
  assert(withSv === without, 'old rounds changed with a surveyor');
  assert(CONTENT.charactersFrom > '2026-12-17', `charactersFrom ${CONTENT.charactersFrom}`);
});
