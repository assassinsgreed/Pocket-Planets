import { test, assert, assertEq } from './harness.js';
import { generatePlanet, generateDay, dayModifier, isLegacy } from '../js/generator.js';
import { evaluateFate, assessFate, GENERIC_LOG, MAX_GENERIC } from '../js/fate.js';
import { fillTemplate } from '../js/text.js';
import { resolveLoreUnlocks } from '../js/lore.js';
import { createRng } from '../js/rng.js';
import { CONTENT } from '../js/content/index.js';
import { addDays } from '../js/date.js';

const SEEDS = 3000;
const seedKeys = Array.from({ length: SEEDS }, (_, i) => i % 2 ? addDays('2026-12-16', i) : `endless:test:${i}`);
const days = seedKeys.map(k => generateDay(k));
const fragById = new Map();
for (const cat of ['worlds', 'skies', 'quirks', 'life', 'twists']) for (const f of CONTENT[cat]) fragById.set(f.id, f);
// Rare worlds' fixed cores live outside the pools.
for (const r of CONTENT.rares) for (const f of [r.world, r.sky, r.twist]) fragById.set(f.id, f);
// A planet from rewriteFrom on reads its fragment's reworded lines (js/content/rewrites.js).
const fragOf = (p, id) => { const f = fragById.get(id); const r = CONTENT.rewrites[id]; const d = (/\d{4}-\d\d-\d\d/.exec(p.key) || [''])[0]; return f && r && d >= CONTENT.rewriteFrom ? { ...f, ...r } : f; };

test('generateDay is deterministic for a date', () => {
  assertEq(JSON.stringify(generateDay('2026-12-16')), JSON.stringify(generateDay('2026-12-16')));
});
test('different dates give different planets', () => {
  assert(JSON.stringify(generateDay('2026-12-16')) !== JSON.stringify(generateDay('2026-12-17')));
});
test('every day has 4 planets with 4 distinct worlds', () => {
  for (const d of days) {
    assertEq(d.length, 4);
    assertEq(new Set(d.map(p => p.world)).size, 4, d[0].key);
  }
});
test('every day has 1 to 3 survivors', () => {
  for (const d of days) {
    const s = d.filter(p => p.fate.survived).length;
    assert(s >= 1 && s <= 3, `${d[0].key} had ${s} survivors`);
  }
});
test('no unfilled placeholders in any rendered text', () => {
  for (const d of days) for (const p of d) {
    const texts = [p.name, p.brochure, p.fate.line, p.pip.comment, ...p.lines.map(l => l.text)];
    for (const t of texts) assert(typeof t === 'string' && t.length && !/[{}]/.test(t), `${p.key}: "${t}"`);
  }
});
test('every planet has a diary that ends on its fate day', () => {
  for (const d of days) for (const p of d) {
    const log = p.fate.log;
    assert(log.length >= (p.fate.day === 1 ? 1 : 2), `${p.key}: log too short`);
    assertEq(log[0].day, 1, p.key);
    for (let i = 1; i < log.length; i++) assert(log[i].day > log[i - 1].day, `${p.key}: days out of order`);
    const last = log[log.length - 1];
    assertEq(last.day, p.fate.day, p.key);
    assertEq(last.tone, p.fate.survived ? 'alive' : 'dead', p.key);
    for (const e of log) assert(e.text && !/[{}]/.test(e.text) && /^[A-Z"']/.test(e.text), `${p.key}: bad log text "${e.text}"`);
  }
});
test('a death is foreshadowed when there is room for it', () => {
  for (const d of days) for (const p of d) if (!p.fate.survived && p.fate.day >= 6)
    assert(p.fate.log.some(e => e.tone === 'omen'), `${p.key}: died on day ${p.fate.day} with no warning (${p.fate.causeId})`);
});
test('dangers have omens; worlds and skies have diary lines; texts are short', () => {
  const bad = [];
  for (const cat of ['worlds', 'skies', 'quirks', 'life', 'twists']) for (const f of CONTENT[cat]) {
    if ((f.danger || f.dooms) && !(f.omens && f.omens.length >= 1 && f.omens.length <= 3)) bad.push(`${f.id}: omens`);
    if ((cat === 'worlds' || cat === 'skies') && !f.log) bad.push(`${f.id}: log`);
    if (f.text.length > 90) bad.push(`${f.id}: text ${f.text.length} chars`);
  }
  assert(!bad.length, bad.join('; '));
});
test('no tag contradictions and requires always satisfied', () => {
  for (const d of days) for (const p of d) {
    const frs = p.fragments.map(id => fragOf(p, id));
    for (const f of frs) {
      for (const r of f.requires || []) assert(p.tags.includes(r), `${p.key} ${f.id} requires ${r}`);
      for (const g of frs) for (const x of f.excludes || []) assert(!(g.tags || []).includes(x), `${p.key} ${f.id} excludes ${x} from ${g.id}`);
    }
  }
});
test('reveal lines are ordered world, sky, quirks, life, clue, twist', () => {
  const order = { world: 0, sky: 1, quirk: 2, life: 3, clue: 4, twist: 5 };
  for (const p of days.slice(0, 300).flat()) {
    const ks = p.lines.map(l => order[l.kind]);
    assertEq(ks, [...ks].sort((a, b) => a - b));
  }
});
test('planet stats are sane', () => {
  for (const p of days.slice(0, 200).flat()) {
    assert(Number.isFinite(p.stats.tempC) && Number.isFinite(p.stats.gravity) && p.stats.gravity > 0);
    assert(p.stats.dayHours === null || p.stats.dayHours > 0);
    assert(p.pip.stars >= 1 && p.pip.stars <= 5);
  }
});

// fate rules on synthetic fragments
const r = () => createRng(1);
test('fate: uncountered lethal kills within its window', () => {
  const f = evaluateFate([{ id: 'x', danger: 'lethal', window: [10, 20], death: 'boom.' }], [], r());
  assert(!f.survived); assert(f.day >= 10 && f.day <= 20); assertEq(f.causeId, 'x');
  assert(f.line.startsWith(`Day ${f.day}: `));
});
test('fate: countered lethal survives', () => {
  const f = evaluateFate([{ id: 'x', danger: 'lethal', counters: ['caves'], window: [1, 2], death: 'd', survive: 'the caves saved you.' }], ['caves'], r());
  assert(f.survived); assertEq(f.day, 365); assertEq(f.line, 'Day 365: the caves saved you.');
});
test('fate: two harsh kill, one harsh survives', () => {
  const h1 = { id: 'a', danger: 'harsh', window: [50, 60], death: 'a.' };
  const h2 = { id: 'b', danger: 'harsh', window: [100, 120], death: 'b.' };
  const two = evaluateFate([h1, h2], [], r());
  assert(!two.survived); assertEq(two.causeId, 'b');
  assert(evaluateFate([h1], [], r()).survived);
});
test('fate: saves twist overrides lethal', () => {
  const f = evaluateFate([{ id: 'x', danger: 'lethal', window: [1, 2], death: 'd' }, { id: 't', saves: true, survive: 'rescued.' }], [], r());
  assert(f.survived); assertEq(f.line, 'Day 365: rescued.');
});
test('fate: dooms twist kills a safe planet', () => {
  const f = evaluateFate([{ id: 's' }, { id: 't', dooms: true, window: [300, 310], death: 'surprise.' }], [], r());
  assert(!f.survived); assertEq(f.causeId, 't');
});
test('fate: earliest lethal is the cause', () => {
  const f = evaluateFate([{ id: 'late', danger: 'lethal', window: [200, 210], death: 'l' }, { id: 'early', danger: 'lethal', window: [3, 5], death: 'e' }], [], r());
  assertEq(f.causeId, 'early');
});
test('fate: same rng seed gives same day', () => {
  const fr = [{ id: 'x', danger: 'lethal', window: [1, 300], death: 'd' }];
  assertEq(evaluateFate(fr, [], createRng(9)).day, evaluateFate(fr, [], createRng(9)).day);
});
test('fate: a survival line from a hazard comes after that hazard\'s warning', () => {
  const mimic = { id: 'm', danger: 'lethal', window: [60, 250], counters: ['caves'], omens: ['A second dome appears.'], survive: 'you never trusted that door.' };
  for (let s = 1; s < 40; s++) {
    const f = evaluateFate([{ id: 'w', log: 'w' }, mimic], ['caves'], createRng(s));
    assertEq(f.line, 'Day 365: you never trusted that door.');
    assert(f.log.some(e => e.text === 'A second dome appears.'), `seed ${s}`);
  }
});
test('fate: a diary never repeats a line', () => {
  for (const d of days) for (const p of d) {
    const texts = p.fate.log.map(e => e.text.trim().toLowerCase());
    assertEq(new Set(texts).size, texts.length, `${p.key}: ${texts.join(' | ')}`);
  }
  // A threat met earlier in the year that also closes it: its survival line appears once.
  const shared = { id: 'm', danger: 'lethal', window: [60, 250], counters: ['caves'], omens: ['A dome appears.'], survive: 'you never trusted that door.' };
  for (let s = 1; s < 40; s++) {
    const f = evaluateFate([shared, { id: 'h', danger: 'harsh', window: [20, 40], counters: ['caves'], omens: ['Wind.'], survive: 'you never trusted that door.' }], ['caves'], createRng(s));
    assertEq(f.log.filter(e => /never trusted that door/i.test(e.text)).length, 1, `seed ${s}`);
  }
});
test('fate: generic diary lines are few and land on days they make sense', () => {
  const filler = new Map(GENERIC_LOG.map(g => [g.text, g]));
  let seen = 0;
  for (const d of days) for (const p of d) {
    const found = p.fate.log.filter(e => filler.has(e.text));
    seen += found.length;
    assert(found.length <= MAX_GENERIC, `${p.key}: ${found.length} filler lines`);
    for (const e of found) {
      const g = filler.get(e.text);
      assert(e.day >= (g.from || 2) && e.day <= (g.by || 364), `${p.key}: "${e.text}" on day ${e.day}`);
      assert(!(g.excludes || []).some(t => p.tags.includes(t)), `${p.key}: "${e.text}" on a ${g.excludes} planet`);
    }
  }
  assert(seen > 0, 'no filler lines found at all');
});

// story beats
const storyFrag = (id, beats = ['B1 {name}', 'B2', 'B3']) => ({ id, log: `L-${id}`, story: beats });
const storyEntries = f => f.log.filter(e => e.tone === 'story');
const ascending = es => es.every((e, i) => i === 0 || e.day > es[i - 1].day);
test('fate: a story\'s beats appear in order, and its last beat closes a year with no ending of its own', () => {
  for (let s = 1; s <= 40; s++) {
    const f = evaluateFate([storyFrag('s')], [], createRng(s), { name: 'Zed' });
    const st = storyEntries(f);
    assertEq(st.map(e => e.text), ['B1 Zed', 'B2'], `seed ${s}`);
    assert(ascending(st) && st.every(e => e.day < 365), `seed ${s}: ${JSON.stringify(st)}`);
    assertEq(f.log[f.log.length - 1].text, 'B3', `seed ${s}`);
    assertEq(f.line, 'Day 365: B3', `seed ${s}`);
    assert(!f.log.some(e => e.text === 'L-s'), `seed ${s}: log line shown alongside story`);
  }
});
test('fate: only one story per diary', () => {
  for (let s = 1; s <= 40; s++) {
    const f = evaluateFate([storyFrag('a', ['A1', 'A2']), storyFrag('b', ['B1', 'B2'])], [], createRng(s));
    const st = [...storyEntries(f), f.log[f.log.length - 1]].map(e => e.text[0]);
    assertEq(st.length, 2, `seed ${s}`);
    assertEq(new Set(st).size, 1, `seed ${s}: ${st}`);
  }
});
test('fate: a twist with a story shows its beats, not its log', () => {
  for (let s = 1; s <= 40; s++) {
    const f = evaluateFate([storyFrag('t')], [], createRng(s), {}, { twistId: 't' });
    assertEq(storyEntries(f).length, 2, `seed ${s}`);
    assertEq(f.log[f.log.length - 1].text, 'B3', `seed ${s}`);
    assert(!f.log.some(e => e.text === 'L-t'), `seed ${s}`);
  }
});
test('fate: short years keep a story in order and never shown without its start', () => {
  const beats = ['B1', 'B2', 'B3'];
  for (let s = 1; s <= 40; s++) {
    const f = evaluateFate([storyFrag('s', beats), { id: 'd', danger: 'lethal', window: [6, 6], death: 'x', omens: ['o'] }], [], createRng(s));
    const st = storyEntries(f);
    assert(ascending(st) && st.every(e => e.day < 6), `seed ${s}: ${JSON.stringify(st)}`);
    if (st.length) assertEq(st[0].text, 'B1', `seed ${s}`);
  }
});
test('fate: a story cut short still reaches its ending', () => {
  // Death on day 100 with one omen leaves room for two quiet days: the story's first and last beats.
  for (let s = 1; s <= 40; s++) {
    const f = evaluateFate([storyFrag('s', ['B1', 'B2', 'B3']), { id: 'd', danger: 'lethal', window: [100, 100], death: 'x', omens: ['o'] }], [], createRng(s));
    assertEq(storyEntries(f).map(e => e.text), ['B1', 'B3'], `seed ${s}`);
  }
});
test('fate: dead on arrival has no story beats', () => {
  const f = evaluateFate([storyFrag('s'), { id: 'd', danger: 'lethal', window: [1, 1], death: 'x' }], [], createRng(3));
  assertEq(storyEntries(f).length, 0);
});
test('fate: generated diaries show at most one story and stay short', () => {
  for (const d of days) for (const p of d) {
    const st = storyEntries(p.fate);
    const owners = new Set(st.map(e => p.fragments.find(id => (fragById.get(id).story || []).some(b => e.text.startsWith(b.split('{')[0])))));
    assert(owners.size <= 1, `${p.key}: stories from ${[...owners]}`);
    // 9 is the longest diary before stories existed (arrival, omens, close calls, quiet days,
    // end). From newFrom on a diary may run to 11, so no long stretch of the year goes untold.
    const most = isLegacy(p.key) ? 9 : 11;
    assert(p.fate.log.length <= most, `${p.key}: ${p.fate.log.length} entries`);
  }
});
test('fate: story beats count toward the quiet-day target', () => {
  for (let s = 1; s <= 40; s++) {
    const frags = () => [storyFrag('s'), { id: 'w', log: 'W' }, { id: 'x', log: 'X' }, { id: 'y', log: 'Y' }];
    const old = evaluateFate(frags(), [], createRng(s), {}, { legacy: true }), now = evaluateFate(frags(), [], createRng(s));
    assert(old.log.length <= 7, `seed ${s}: ${old.log.length} entries before newFrom`);
    assert(now.log.length <= 9, `seed ${s}: ${now.log.length} entries`);
  }
});

// bonds: allies that step in, and either-way creatures
const bondFrag = (id = 'c') => ({ id, tags: ['ground'], bond: {
  likes: ['food'], dislikes: ['noisy'], meet: 'MEET',
  won: { food: 'WON-food' }, lost: { noisy: 'LOST-noisy' }, tie: { won: 'TIE-W', lost: 'TIE-L' },
  friend: { tags: ['allies'], rescue: 'C-RESCUE', log: 'C-LOG', survive: 'C-SURV' },
  foe: { danger: 'harsh', window: [150, 250], omens: ['FOE-O1', 'FOE-O2'], escape: 'FOE-ESC', aftermath: 'FOE-AFT', death: 'FOE-DEATH', survive: 'FOE-SURV' },
} });
const foodQ = { id: 'q-food', tags: ['food'], log: 'FOOD' };
const noisyQ = { id: 'q-noisy', tags: ['noisy'], log: 'NOISY' };
const allyDanger = (extra = {}) => ({ id: 'd', danger: 'lethal', window: [120, 200], counters: ['allies'], omens: ['D-O1', 'D-O2'], escape: 'D-ESC', death: 'D-DEATH', ...extra });
const dayOf = (f, text) => (f.log.find(e => e.text === text) || {}).day;
const before = (f, ...texts) => texts.every((t, i) => i === 0 || dayOf(f, texts[i - 1]) < dayOf(f, t));

test('bonds: liked facts make a friend, disliked ones a foe, and the twist never counts', () => {
  for (let s = 1; s <= 20; s++) {
    assertEq(evaluateFate([bondFrag(), foodQ], [], createRng(s)).explain.bonds, [{ creature: 'c', way: 'friend', by: 'q-food' }]);
    assertEq(evaluateFate([bondFrag(), noisyQ], [], createRng(s)).explain.bonds, [{ creature: 'c', way: 'foe', by: 'q-noisy' }]);
    assertEq(evaluateFate([bondFrag(), noisyQ, foodQ], [], createRng(s), {}, { twistId: 'q-food' }).explain.bonds[0].way, 'foe');
  }
});
test('bonds: a tie is a coin flip that goes both ways, the same way every time for a seed', () => {
  const ways = new Set();
  for (let s = 1; s <= 40; s++) {
    const a = evaluateFate([bondFrag(), foodQ, noisyQ], [], createRng(s)), b = evaluateFate([bondFrag(), foodQ, noisyQ], [], createRng(s));
    assertEq(a.explain.bonds, b.explain.bonds, `seed ${s}`);
    assertEq(a.explain.bonds[0].by, null);
    ways.add(a.explain.bonds[0].way);
    assert(a.log.some(e => e.text === (a.explain.bonds[0].way === 'friend' ? 'TIE-W' : 'TIE-L')), `seed ${s}: no tie line`);
  }
  assertEq(ways.size, 2);
});
test('bonds: assessFate agrees, and reads a tie as a foe', () => {
  assertEq(assessFate([bondFrag(), foodQ, allyDanger()], ['food']), 'safe');
  assertEq(assessFate([bondFrag(), noisyQ], ['noisy']), 'risky');
  assertEq(assessFate([bondFrag()], []), 'risky');
  assertEq(assessFate([bondFrag(), foodQ, noisyQ, allyDanger()], ['food', 'noisy']), 'deadly');
});
test('bonds: a friend meets you, turns, steps in against the danger, and has the last word', () => {
  for (let s = 1; s <= 40; s++) {
    const f = evaluateFate([bondFrag(), foodQ, allyDanger()], ['food'], createRng(s));
    assert(f.survived, `seed ${s}`);
    assert(before(f, 'MEET', 'WON-food', 'D-O1', 'C-RESCUE'), `seed ${s}: ${JSON.stringify(f.log)}`);
    assertEq(f.log[f.log.length - 1].text, 'C-SURV', `seed ${s}`);
    assert(!f.log.some(e => e.text === 'D-ESC'), `seed ${s}: solo escape shown`);
    assertEq(f.explain.saved, [{ danger: 'd', by: 'c' }]);
  }
});
test('bonds: a foe turns before its warnings, and can kill you', () => {
  for (let s = 1; s <= 40; s++) {
    const f = evaluateFate([bondFrag(), noisyQ], ['noisy'], createRng(s), {}, { harshRisk: 1 });
    assert(!f.survived && f.causeId === 'c', `seed ${s}`);
    assert(before(f, 'MEET', 'LOST-noisy', 'FOE-O1'), `seed ${s}: ${JSON.stringify(f.log)}`);
    assertEq(f.explain.killedBy, 'c');
    assert(!f.log.some(e => e.text === 'C-LOG'), `seed ${s}: friend line on a foe`);
  }
});
test('bonds: an either-way creature takes the story slot', () => {
  for (let s = 1; s <= 40; s++) {
    const f = evaluateFate([bondFrag(), foodQ, storyFrag('s')], ['food'], createRng(s));
    assertEq(storyEntries(f).length, 0, `seed ${s}`);
    assert(f.log.some(e => e.text === 'WON-food'), `seed ${s}`);
  }
});
const ally = { id: 'a', tags: ['allies'], meet: 'A-MEET', rescue: 'A-RESCUE', log: 'A-LOG' };
test('allies: an ally that saw off the closing danger meets you first and steps in after its warnings', () => {
  for (let s = 1; s <= 40; s++) {
    const f = evaluateFate([ally, allyDanger({ survive: 'D-SURV' })], ['allies'], createRng(s));
    assert(before(f, 'A-MEET', 'D-O1', 'D-O2', 'A-RESCUE'), `seed ${s}: ${JSON.stringify(f.log)}`);
    // No survive line of its own: the danger's closes the year.
    assertEq(f.log[f.log.length - 1].text, 'D-SURV', `seed ${s}`);
    assert(!f.log.some(e => e.text === 'A-LOG' || e.text === 'D-ESC'), `seed ${s}`);
  }
});
test('allies: a danger an ally sees off mid-year always gets its thread, rescue in place of escape', () => {
  for (let s = 1; s <= 40; s++) {
    const others = [{ id: 'h', log: 'H', survive: 'H-SURV' }, { id: 'x', log: 'X' }, { id: 'y', log: 'Y' }];
    const f = evaluateFate([ally, allyDanger(), ...others], ['allies'], createRng(s));
    assert(before(f, 'A-MEET', 'D-O1', 'A-RESCUE'), `seed ${s}: ${JSON.stringify(f.log)}`);
    assert(!f.log.some(e => e.text === 'D-ESC'), `seed ${s}`);
    assertEq(f.log.filter(e => e.tone === 'rescue').length, 1);
  }
});

// lore
const codex = [
  { id: 'mystery-1', thread: 'mystery', order: 1 }, { id: 'mystery-2', thread: 'mystery', order: 2 },
  { id: 'bw-1', thread: 'brightwell', order: 1 },
];
test('lore: thread links unlock in order', () => {
  const p = [{ loreIds: ['#mystery'] }];
  assertEq(resolveLoreUnlocks(p, [], codex), ['mystery-1']);
  assertEq(resolveLoreUnlocks(p, ['mystery-1'], codex), ['mystery-2']);
  assertEq(resolveLoreUnlocks(p, ['mystery-1', 'mystery-2'], codex), []);
});
test('lore: direct ids unlock once, two thread links in a day unlock two', () => {
  const p = [{ loreIds: ['bw-1', '#mystery'] }, { loreIds: ['bw-1', '#mystery'] }];
  assertEq(resolveLoreUnlocks(p, [], codex), ['bw-1', 'mystery-1', 'mystery-2']);
});
test('lore: unknown ids are ignored', () => {
  assertEq(resolveLoreUnlocks([{ loreIds: ['nope', '#nothread'] }], [], codex), []);
});

// Theme coherence: planet-wide rules forbid whole classes of combination.
test('content declares theme rules', () => {
  assert(Array.isArray(CONTENT.rules) && CONTENT.rules.length >= 6, 'CONTENT.rules missing');
});
test('no generated planet breaks a theme rule', () => {
  for (const d of days) for (const p of d) for (const r of CONTENT.rules || []) {
    const a = r.when.find(t => p.tags.includes(t)), b = r.forbid.find(t => p.tags.includes(t));
    assert(!(a && b), `${p.key} ${p.name}: has ${a} and ${b} (${p.fragments.join(',')})`);
  }
});
test('aquatic things only appear where there is open water', () => {
  for (const d of days) for (const p of d) if (p.tags.includes('aquatic'))
    assert(p.tags.includes('ocean') || p.tags.includes('water'), `${p.key} aquatic without water`);
});
test('theme rule blocks a lava world from taking aquatic life', () => {
  const content = {
    ...CONTENT,
    worlds: [{ id: 'w-l', text: 'lava', tags: ['lava', 'scorching'], temp: [80, 90] }],
    quirks: [{ id: 'q-x', text: 'x' }, { id: 'q-y', text: 'y' }, { id: 'q-z', text: 'z' }],
    life: [{ id: 'l-fish', text: 'fish', tags: ['aquatic'] }],
    twists: [],
  };
  for (let i = 0; i < 50; i++) assert(generatePlanet(`lava${i}`, 0, {}, content).life === null);
});
test('fate: a single harsh fragment kills when harshRisk is 1, never when 0', () => {
  const h = [{ id: 'a', danger: 'harsh', window: [50, 60], death: 'a.', survive: 's.' }];
  assert(!evaluateFate(h, [], createRng(1), {}, { harshRisk: 1 }).survived);
  assert(evaluateFate(h, [], createRng(1), {}, { harshRisk: 0 }).survived);
});
test('fate: harshRisk never applies to a countered harsh fragment', () => {
  const h = [{ id: 'a', danger: 'harsh', counters: ['caves'], window: [50, 60], death: 'a.' }];
  assert(evaluateFate(h, ['caves'], createRng(1), {}, { harshRisk: 1 }).survived);
});

test('dry-lightning skies never get rain', () => {
  let seen = 0;
  for (const d of days) for (const p of d) if (p.sky === 's-lightning') {
    seen++;
    assert(!p.tags.includes('rain'), `${p.key} ${p.name}: dry lightning with rain (${p.fragments.join(',')})`);
  }
  assert(seen > 20, `only ${seen} lightning planets sampled`);
});
test('glass lakes only appear on hard, mineral worlds', () => {
  const hard = ['rock', 'frozen', 'desert', 'sand', 'salt', 'crystal', 'mirror', 'metal', 'volcanic', 'lava'];
  let seen = 0;
  for (const d of days) for (const p of d) if (p.quirks.includes('q-glass-lakes')) {
    seen++;
    assert(hard.some(t => p.tags.includes(t)), `${p.key} ${p.name}: glass lakes on ${p.world}`);
  }
  assert(seen > 20, `only ${seen} glass-lake planets sampled`);
});

// Facts that change the odds: aggravation, aftermath, ordering, hidden quirks.
const harshA = { id: 'a', danger: 'harsh', window: [100, 200], aggravates: { slick: 'The slick ground makes it worse.' }, omens: ['A1.', 'A2.'], death: 'a.', survive: 'sa.' };
test('fate: a harsh danger kills when another fact aggravates it', () => {
  for (let s = 1; s <= 30; s++) {
    const f = evaluateFate([{ id: 'w', log: 'W.' }, harshA, { id: 'q', tags: ['slick'], log: 'Q.' }], ['slick'], createRng(s));
    assert(!f.survived, `seed ${s}`); assertEq(f.causeId, 'a');
    const worse = f.log.find(e => e.tone === 'worse');
    assert(worse && worse.text === 'The slick ground makes it worse.', `seed ${s}: ${JSON.stringify(f.log)}`);
    const omens = f.log.filter(e => e.tone === 'omen').map(e => e.day);
    assert(worse.day < Math.max(...omens), `seed ${s}: worse line after the last warning`);
  }
});
test('fate: a danger is not aggravated by its own tags, and a counter still wins', () => {
  assert(evaluateFate([{ ...harshA, tags: ['slick'] }], ['slick'], createRng(1)).survived);
  const countered = { ...harshA, counters: ['caves'] };
  assert(evaluateFate([countered, { id: 'q', tags: ['slick', 'caves'] }], ['slick', 'caves'], createRng(1)).survived);
});
test('fate: on a fatal year nothing comes between the last warning and the death', () => {
  for (const d of days) for (const p of d) {
    if (p.fate.survived) continue;
    const log = p.fate.log, cause = fragOf(p, p.fate.causeId);
    const omens = (cause.omens || []).map(o => o.split('{')[0]);
    const lastOmen = log.map((e, i) => [e, i]).filter(([e]) => e.tone === 'omen' && omens.some(o => e.text.startsWith(o))).pop();
    if (!lastOmen) continue;
    assertEq(lastOmen[1], log.length - 2, `${p.key}: ${log.map(e => `${e.day}:${e.tone}`).join(' ')}`);
  }
});
test('fate: on a fatal year an aftermath replaces the close call, after its warning', () => {
  const h = { id: 'h', danger: 'harsh', window: [20, 60], omens: ['H.'], survive: 'you ducked.', aftermath: 'The cut never heals.' };
  const killer = { id: 'k', danger: 'lethal', window: [300, 320], omens: ['K1.', 'K2.'], death: 'k.' };
  let seen = 0;
  for (let s = 1; s <= 40; s++) {
    const f = evaluateFate([h, killer], [], createRng(s));
    const omen = f.log.find(e => e.text === 'H.'), scar = f.log.find(e => e.tone === 'scar');
    if (scar) { seen++; assert(omen && omen.day < scar.day && !f.log.some(e => e.tone === 'close'), `seed ${s}`); }
    assert(!evaluateFate([h], [], createRng(s)).log.some(e => e.tone === 'scar'), `seed ${s}: aftermath on a survived year`);
  }
  assert(seen > 30, `aftermath shown on only ${seen}/40`);
});
test('fate: hidden facts are revealed in the diary before quiet days', () => {
  for (let s = 1; s <= 30; s++) {
    const f = evaluateFate([{ id: 'w', log: 'W.' }, { id: 'h1', log: 'H1.' }, { id: 'h2', log: 'H2.' }], [], createRng(s), {}, { hiddenIds: ['h1', 'h2'] });
    assertEq(f.log.filter(e => e.tone === 'found').map(e => e.text).sort(), ['H1.', 'H2.'], `seed ${s}`);
  }
});
test('fate: a world with a story tells it ahead of other stories', () => {
  for (let s = 1; s <= 30; s++) {
    const f = evaluateFate([storyFrag('w', ['W1', 'W2']), storyFrag('q', ['Q1', 'Q2'])], [], createRng(s));
    assertEq([...storyEntries(f), f.log[f.log.length - 1]].map(e => e.text), ['W1', 'W2'], `seed ${s}`);
  }
});
test('generated cards: at most one harmless quirk shown, and hidden quirks never matter to a danger', () => {
  let hiddenSeen = 0;
  for (const d of days) for (const p of d) {
    const frs = p.fragments.map(id => fragOf(p, id));
    const dangers = frs.filter(f => f.danger || f.dooms);
    for (const l of p.lines.filter(l => l.hidden)) {
      hiddenSeen++;
      const q = fragById.get(l.id);
      assertEq(l.kind, 'quirk', p.key);
      assert(!q.danger && !q.dooms, `${p.key}: hid a danger ${q.id}`);
      for (const t of q.tags || []) for (const dg of dangers)
        assert(!(dg.counters || []).includes(t) && !(dg.aggravates && t in dg.aggravates), `${p.key}: hid ${q.id}, which matters to ${dg.id}`);
    }
    const shownHarmless = p.lines.filter(l => l.kind === 'quirk' && !l.hidden && !fragById.get(l.id).danger);
    if (p.lines.some(l => l.hidden)) assertEq(shownHarmless.length >= 1, true, p.key);
    // Every hidden quirk is revealed in the diary from its log line.
    const found = p.fate.log.filter(e => e.tone === 'found').length;
    assertEq(found, p.lines.filter(l => l.hidden).length, `${p.key}: hidden quirks not all revealed`);
  }
  assert(hiddenSeen > 500, `only ${hiddenSeen} hidden quirks`);
});
test('PIP beacon and drone star counts match the card', () => {
  let seen = 0;
  for (const d of days) for (const p of d) for (const l of p.lines) {
    const m = l.text.match(/given this planet (\d) stars|All gave this planet (\d) stars/);
    if (m) { seen++; assertEq(+(m[1] || m[2]), p.pip.stars, `${p.key} ${l.id}`); }
  }
  assert(seen > 10, `only ${seen} star quotes sampled`);
});
test('alien names are pronounceable and rarely numbered', () => {
  let numbered = 0, n = 0;
  for (const d of days) for (const p of d) {
    if (p.rare) continue;   // rare worlds' names are written by hand
    n++;
    if (/-\d+$/.test(p.name)) numbered++;
    if (CONTENT.names.brand.some(b => p.name.startsWith(b))) continue;
    const nick = new Set(['Port', 'Old', ...CONTENT.names.place, ...Object.values(CONTENT.names.byTag).flat()]);
    if (p.name.split(' ').some(w => nick.has(w)) || /home$/.test(p.name)) continue;
    for (const word of p.name.replace(/\(Lot \d+\)|-\d+$/g, '').split(' ').filter(w => w && !CONTENT.names.roman.includes(w) && !CONTENT.names.epithet.includes(w))) {
      assert(!/[^aeiouy\s]{4,}/i.test(word), `${p.name}: consonant pile-up`);
      assert(!/(qu|ph|w|v|j|c)$/i.test(word), `${p.name}: awkward ending`);
    }
  }
  assert(numbered / n < 0.12, `${(100 * numbered / n).toFixed(1)}% numbered`);
});

test('story features: collected from every fragment, secret only from the twist or a hidden quirk', () => {
  let seen = 0, secret = 0;
  for (const d of days) for (const p of d) {
    const want = new Map();
    for (const id of p.fragments) {
      const f = fragById.get(id);
      for (const name of (f && f.visual && f.visual.features) || []) {
        const hidden = id === p.twist || p.lines.some(l => l.id === id && l.hidden);
        want.set(name, want.has(name) ? want.get(name) && hidden : hidden);
      }
    }
    assertEq(p.visual.features, [...want].map(([name, s]) => ({ name, secret: s })), p.key);
    seen += want.size; secret += p.visual.features.filter(f => f.secret).length;
  }
  assert(seen > 200 && secret > 0, `features: ${seen} seen, ${secret} secret`);
});

// Round-two review: an unbroken killer arc, no dangling warnings, one wildcard quirk.
test('fate: on a fatal year the killer\'s arc runs unbroken from its first warning to the end', () => {
  for (const d of days) for (const p of d) {
    if (p.fate.survived) continue;
    const cause = fragOf(p, p.fate.causeId), log = p.fate.log;
    const starts = (cause.omens || []).map(o => o.split('{')[0]);
    const first = log.findIndex(e => e.tone === 'omen' && starts.some(o => e.text.startsWith(o)));
    if (first < 0) continue;
    const tail = log.slice(first, -1);
    assert(tail.every(e => e.tone === 'worse' || (e.tone === 'omen' && starts.some(o => e.text.startsWith(o)))),
      `${p.key}: ${log.map(e => `${e.day}:${e.tone}`).join(' ')}`);
  }
});
test('fate: every warning from a danger that does not end the year pays off', () => {
  for (const d of days) for (const p of d) {
    const log = p.fate.log;
    const cause = p.fate.causeId && fragOf(p, p.fate.causeId);
    const causeOmens = cause ? (cause.omens || []).map(o => o.split('{')[0]) : [];
    const ender = p.fate.survived && p.fragments.map(id => fragOf(p, id)).find(f => f.survive && p.fate.line.endsWith(f.survive.split('{')[0].slice(-20)));
    for (const [i, e] of log.entries()) {
      if (e.tone !== 'omen' || causeOmens.some(o => e.text.startsWith(o))) continue;
      const owner = p.fragments.map(id => fragOf(p, id)).find(f => (f.omens || []).some(o => e.text.startsWith(o.split('{')[0])));
      if (!owner || owner === ender) continue;
      assert(log.slice(i + 1).some(x => x.tone === 'close' || x.tone === 'scar' || x.tone === 'rescue' || x.tone === 'alive'), `${p.key}: "${e.text}" never pays off`);
    }
  }
});
test('planets carry at most one wildcard quirk when themed ones fit', () => {
  const themedFrag = f => !!((f.requires && f.requires.length) || (f.requiresAny && f.requiresAny.length));
  let two = 0, n = 0;
  for (const d of days) for (const p of d) {
    n++;
    const off = p.quirks.map(id => fragById.get(id)).filter(q => !themedFrag(q) && !(q.suits || []).some(t => p.tags.includes(t)));
    if (off.length >= 2) two++;
  }
  assert(two / n < 0.12, `${(100 * two / n).toFixed(1)}% of planets have 2+ wildcard quirks`);
});
test('fate: a close call or aftermath comes at least three days after its warning', () => {
  for (const d of days) for (const p of d) {
    const log = p.fate.log;
    const start = s => s.split('{')[0].toLowerCase();
    for (const e of log) if (e.tone === 'close' || e.tone === 'scar') {
      const owner = p.fragments.map(id => fragOf(p, id)).find(f =>
        [f.survive, f.aftermath].some(s => s && e.text.toLowerCase().startsWith(start(s))));
      if (!owner || !owner.omens) continue;
      const warn = log.find(x => x.tone === 'omen' && x.text.toLowerCase().startsWith(start(owner.omens[0])));
      assert(warn && e.day - warn.day >= 3, `${p.key} ${owner.id}: ${warn && warn.day} -> ${e.day}`);
    }
  }
});

// Round-three review: close calls use `escape`, diaries start early, names have no numbers.
test('fate: a close call is the danger\'s escape line, never its year-end survive line', () => {
  const h = { id: 'h', danger: 'harsh', window: [20, 200], omens: ['H.'], survive: 'you kept going.', escape: 'You duck behind a rock.' };
  for (let s = 1; s <= 30; s++) {
    const killer = { id: 'k', danger: 'lethal', window: [300, 320], omens: ['K.'], death: 'k.' };
    const quiet = { id: 'h2', danger: 'harsh', counters: ['caves'], window: [20, 200], omens: ['G.'], survive: 'you hid.' };
    const f = evaluateFate([{ id: 'w', log: 'W.' }, { ...h, counters: ['caves'] }, quiet, killer], ['caves'], createRng(s), {}, {});
    for (const e of f.log.filter(e => e.tone === 'close')) assertEq(e.text, 'You duck behind a rock.', `seed ${s}`);
    assert(!f.log.some(e => e.text === 'G.'), `seed ${s}: a danger without an escape line showed a warning that cannot pay off`);
  }
});
test('fate: a diary with quiet days starts within the first three weeks', () => {
  for (const d of days) for (const p of d) {
    const log = p.fate.log;
    if (p.fate.day < 60 || !log.slice(1, -1).some(e => ['found', 'calm', 'story'].includes(e.tone))) continue;
    assert(log.some(e => e.day >= 2 && e.day <= 21), `${p.key}: first entry after landing on day ${log[1] && log[1].day}`);
  }
});
// A number in a name is the exception, not the rule: no letter blob plus digits, and a
// numeral ("Vessa IV") on only a few names.
test('alien names carry no digits, and a numeral only rarely', () => {
  let names = 0, numbered = 0;
  for (const d of days) for (const p of d) if (!CONTENT.names.brand.some(b => p.name.startsWith(b))) {
    assert(!/\d/.test(p.name), p.name);
    names++;
    if (/\s(II|III|IV|VI|IX|XII)$/.test(p.name)) numbered++;
  }
  assert(numbered / names < 0.05, `${numbered} of ${names} names carry a numeral`);
});
test('tidally locked planets are drawn locked to their sun', () => {
  for (const d of days) for (const p of d) assertEq(!!p.visual.locked, p.tags.includes('tidally-locked'), p.key);
});

// Danger colours on the pick card
test('lines carry the danger of their fragment', () => {
  for (const d of days) for (const p of d) for (const l of p.lines) {
    if (l.kind === 'clue') { assert(!('danger' in l), `${p.key}: clue line has danger`); continue; }
    const f = fragById.get(l.id);
    const want = f.dooms ? 'lethal' : f.danger;
    assertEq(l.danger, want, `${p.key} ${l.id}`);
  }
});

// Twist clues
const allTwists = CONTENT.twists;
test('every twist that can kill has a clue', () => {
  const missing = allTwists.filter(t => (t.dooms || t.danger) && !t.clue).map(t => t.id);
  assert(!missing.length, `no clue: ${missing.join(', ')}`);
});
test('clues are short and fill every placeholder', () => {
  for (const t of allTwists) if (t.clue !== undefined) {
    assert(typeof t.clue === 'string' && t.clue.trim(), `${t.id}: empty clue`);
    assert(t.clue.length <= 90, `${t.id}: clue ${t.clue.length} chars`);
    const filled = fillTemplate(t.clue, createRng(1), { name: 'Zed', stars: 3 }, t);
    assert(!/[{}]/.test(filled), `${t.id}: unfilled "${filled}"`);
  }
});
test('a twist with a clue shows it as a line just before the hidden twist', () => {
  let seen = 0;
  for (const d of days) for (const p of d) {
    const clue = p.lines.find(l => l.kind === 'clue');
    const tw = p.twist && fragById.get(p.twist);
    if (!tw || !tw.clue) { assert(!clue, `${p.key}: clue without a clued twist`); continue; }
    seen++;
    assertEq(clue.id, `${p.twist}:clue`, p.key);
    const i = p.lines.indexOf(clue);
    assertEq(p.lines[i + 1].id, p.twist, p.key);
  }
  assert(seen > 1000, `only ${seen} clues seen`);
});

// Why it happened
const ex = f => f.explain;
test('fate.explain: killedBy matches the cause and names a fragment on the planet', () => {
  for (const d of days) for (const p of d) {
    const e = ex(p.fate), ids = new Set(p.lines.map(l => l.id));
    assertEq(e.killedBy, p.fate.causeId, p.key);
    for (const w of e.worsened) assert(ids.has(w.danger) && ids.has(w.by), `${p.key}: worsened ${JSON.stringify(w)}`);
    for (const s of e.saved) assert(ids.has(s.danger) && ids.has(s.by), `${p.key}: saved ${JSON.stringify(s)}`);
    assert(e.luck === null || e.luck === 'lucky' || e.luck === 'unlucky', p.key);
    if (e.luck === 'unlucky') assert(!p.fate.survived, p.key);
    if (e.luck === 'lucky') assert(p.fate.survived, p.key);
    for (const s of e.saved) assert(s.danger !== e.killedBy, `${p.key}: saved from what killed you`);
  }
});
test('fate.explain: a saved danger prefers a counter shown on the card', () => {
  for (const d of days) for (const p of d) for (const s of ex(p.fate).saved) {
    const d = fragById.get(s.danger), by = fragById.get(s.by);
    if (by.saves) continue;
    // A countered either-way foe keeps its counters on its foe side.
    const f = d.bond ? d.bond.foe : d;
    // An either-way creature counters with its friend side's tags.
    const byTags = [...(by.tags || []), ...(by.bond ? by.bond.friend.tags : [])];
    assert(byTags.some(t => f.counters.includes(t)), `${p.key}: ${s.by} does not counter ${s.danger}`);
    if (s.by === p.twist) {
      const shown = p.fragments.filter(id => id !== p.twist && id !== s.danger).map(id => fragById.get(id));
      assert(!shown.some(g => (g.tags || []).some(t => f.counters.includes(t))), `${p.key}: hidden twist credited over a shown fact`);
    }
  }
});
test('fate.explain on synthetic years', () => {
  const h1 = { id: 'a', danger: 'harsh', window: [50, 60], death: 'a.' };
  const h2 = { id: 'b', danger: 'harsh', window: [100, 120], death: 'b.' };
  const two = evaluateFate([h1, h2], [], r());
  assertEq(two.explain, { killedBy: 'b', worsened: [{ danger: 'b', by: 'a' }], saved: [], luck: null });
  assertEq(evaluateFate([h1], [], r(), {}, { harshRisk: 1 }).explain.luck, 'unlucky');
  assertEq(evaluateFate([h1], [], r(), {}, { harshRisk: 0.000001 }).explain.luck, 'lucky');
  assertEq(evaluateFate([h1], [], r(), {}, { harshRisk: 0 }).explain.luck, null);
  const cave = { id: 'c', tags: ['caves'] }, tw = { id: 't', tags: ['caves'] };
  const lethal = { id: 'l', danger: 'lethal', counters: ['caves'], window: [1, 2], death: 'd' };
  assertEq(evaluateFate([lethal, tw, cave], ['caves'], r(), {}, { twistId: 't' }).explain.saved, [{ danger: 'l', by: 'c' }]);
  assertEq(evaluateFate([lethal, tw], ['caves'], r(), {}, { twistId: 't' }).explain.saved, [{ danger: 'l', by: 't' }]);
  const saver = { id: 's', saves: true, survive: 'ok.' };
  assertEq(evaluateFate([{ ...lethal, counters: [] }, saver], [], r()).explain, { killedBy: null, worsened: [], saved: [{ danger: 'l', by: 's' }], luck: null });
});
// PIP
test('PIP: stars are 2–5 and agree with a lifeless survey about seven times in ten', () => {
  let agree = 0, n = 0;
  for (const d of days) for (const p of d) {
    assert(p.pip.stars >= 2 && p.pip.stars <= 5, p.key);
    const seen = p.fragments.filter(id => id !== p.life).map(id => fragById.get(id));
    const good = assessFate(seen, [...new Set(seen.flatMap(f => f.tags || []))]) !== 'deadly';
    if (good === p.pip.stars >= 4) agree++;
    n++;
  }
  const rate = agree / n;
  assert(rate > 0.65 && rate < 0.75, `PIP agrees ${(100 * rate).toFixed(1)}%`);
});
test('fillTemplate fills {stars} from the context', () => {
  assertEq(fillTemplate('{stars} stars', createRng(1), { stars: 4 }), '4 stars');
});

// Daily modifiers
test('modifiers are well formed', () => {
  const mods = CONTENT.modifiers;
  assert(mods.length >= 10 && mods.length <= 18, `${mods.length} modifiers`);
  assertEq(new Set(mods.map(m => m.id)).size, mods.length, 'duplicate ids');
  for (const m of mods) {
    assert(m.title && m.title.length <= 24, `${m.id}: title`);
    assert(m.text && m.text.length <= 90, `${m.id}: text ${m.text.length} chars`);
    for (const w of m.weigh || []) assert(w.by > 0 && (w.tags || w.lore), `${m.id}: weigh`);
  }
});
test('about 35% of rounds have a modifier, the same on all four planets', () => {
  let n = 0;
  for (const d of days) {
    const m = dayModifier(d[0].key.split('#')[0]);
    if (m) n++;
    for (const p of d) assertEq(p.modifier, m, p.key);
    if (m) assertEq(Object.keys(m).sort(), ['id', 'text', 'title'], d[0].key);
  }
  const rate = n / days.length;
  assert(rate > 0.31 && rate < 0.39, `${(100 * rate).toFixed(1)}% modifier rounds`);
});
test('modifiers never change the shared content', () => {
  const before = JSON.stringify(CONTENT);
  for (const m of CONTENT.modifiers) generateDay('2026-12-16', CONTENT, { modifier: m.id });
  assertEq(JSON.stringify(CONTENT), before);
});
test('a forced modifier applies, and null forces none', () => {
  const quiet = Array.from({ length: 40 }, (_, i) => generateDay(addDays('2027-01-01', i), CONTENT, { modifier: 'm-quiet-sector' }));
  assert(quiet.flat().every(p => p.life === null && p.modifier.id === 'm-quiet-sector'), 'quiet sector had life');
  assert(generateDay('2026-12-16', CONTENT, { modifier: null }).every(p => p.modifier === null));
});
test('fate.explain: an aggravated danger names what made it worse', () => {
  const h = { id: 'h', danger: 'harsh', window: [50, 60], death: 'h.', aggravates: { rain: 'Wet.' } };
  const f = evaluateFate([h, { id: 'w', tags: ['rain'] }], ['rain'], r());
  assertEq(f.explain.killedBy, 'h');
  assertEq(f.explain.worsened, [{ danger: 'h', by: 'w' }]);
});
test('forest content stays off gas giants unless it flies or is weather', () => {
  const F = ['forest', 'swamp', 'garden', 'plants'];
  const forest = f => [...(f.requiresAny || []), ...(f.requires || [])].some(t => F.includes(t));
  const aloft = f => (f.tags || []).some(t => t === 'airborne' || t === 'weather');
  for (const d of days) for (const p of d) if (p.tags.includes('gas'))
    for (const id of p.fragments) { const f = fragById.get(id); assert(!forest(f) || aloft(f), `${p.key}: ${id} on a gas world`); }
});

// ── rare worlds ──────────────────────────────────────────────────────────
test('rares: twelve records, each with a fixed core kept out of the normal pools', () => {
  const R = CONTENT.rares;
  assertEq(R.length, 12);
  assertEq(new Set(R.map(r => r.id)).size, 12);
  const normal = new Set(['worlds', 'skies', 'quirks', 'life', 'twists'].flatMap(c => CONTENT[c].map(f => f.id)));
  for (const r of R) {
    assert(r.title && r.name && r.world && r.sky && r.twist, r.id);
    for (const f of [r.world, r.sky, r.twist]) {
      assert(f.id.startsWith('r-'), f.id);
      assert(!normal.has(f.id), `${f.id} is in a normal pool`);
    }
    assert(r.twist.clue, `${r.id} twist has a clue`);
  }
});
test('rares: about 2% of rounds have one, never more than one', () => {
  const rareDays = days.filter(d => d.some(p => p.rare));
  const rate = rareDays.length / days.length;
  assert(rate > 0.01 && rate < 0.035, `rare rounds ${(100 * rate).toFixed(1)}%`);
  for (const d of rareDays) assertEq(d.filter(p => p.rare).length, 1);
});
test('rares: a rare planet carries its core, name and title', () => {
  const p = days.flat().find(x => x.rare);
  assert(p, 'some rare in 3000 rounds');
  const r = CONTENT.rares.find(x => x.id === p.rare.id);
  assertEq(p.rare.title, r.title);
  assertEq(p.name, r.name);
  assertEq([p.world, p.sky, p.twist], [r.world.id, r.sky.id, r.twist.id]);
});
test('rares: forcing one with opts.rare puts it in that slot, and the day rule holds', () => {
  for (const r of CONTENT.rares) {
    for (const k of ['2027-03-01', '2027-03-02', 'endless:x:4']) {
      const d = generateDay(k, CONTENT, { rare: { id: r.id, slot: 2 } });
      assertEq(d[2].rare && d[2].rare.id, r.id);
      assertEq(d.filter(p => p.rare).length, 1);
      const alive = d.filter(p => p.fate.survived).length;
      assert(alive >= 1 && alive <= 3, `${r.id} ${k}: ${alive} survivors`);
    }
  }
});
test('rares: every rare world can end either way (15–85% survived)', () => {
  for (const r of CONTENT.rares) {
    let lived = 0;
    const N = 200;
    for (let i = 0; i < N; i++) if (generatePlanet(`rare-test:${i}`, 0, { rare: r }).fate.survived) lived++;
    assert(lived >= 0.15 * N && lived <= 0.85 * N, `${r.id} survived ${lived}/${N}`);
  }
});
test('rares: rare text fills every placeholder', () => {
  for (const r of CONTENT.rares) {
    for (let i = 0; i < 20; i++) {
      const p = generatePlanet(`rare-text:${i}`, 0, { rare: r });
      const all = [...p.lines.map(l => l.text), ...p.fate.log.map(e => e.text), p.fate.line, p.brochure];
      for (const t of all) assert(!/[{}]/.test(t), `${r.id}: ${t}`);
    }
  }
});
test('rares: none on dates before rareFrom, daily or endless', () => {
  const before = { ...CONTENT, rareChance: 1 };
  const d = addDays(CONTENT.rareFrom, -1);
  assert(!generateDay(d, before).some(p => p.rare), 'daily before launch');
  assert(!generateDay(`endless:${d}:3`, before).some(p => p.rare), 'endless before launch');
  assert(generateDay(CONTENT.rareFrom, before).some(p => p.rare), 'launch day can have one');
});

test('fate log: entries carry a hidden about, the id of the fragment they came from', () => {
  let told = 0, tagged = 0;
  for (const day of days.slice(0, 400)) for (const p of day) for (const e of p.fate.log) {
    assert(!Object.keys(e).includes('about'), 'about is enumerable');
    assert(!('about' in JSON.parse(JSON.stringify(e))), 'about reaches JSON');
    if (e.about !== undefined) assert(fragById.has(e.about), `about ${e.about} is no fragment`);
    if (e.generic || e.tone === 'alive' || e.tone === 'dead') continue;
    told++;
    if (e.about) tagged++;
  }
  assert(tagged / told >= 0.6, `only ${tagged}/${told} entries say what they are about`);
});
