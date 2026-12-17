import { test, assert, assertEq } from './harness.js';
import { generatePlanet, generateDay } from '../js/generator.js';
import { evaluateFate } from '../js/fate.js';
import { resolveLoreUnlocks } from '../js/lore.js';
import { createRng } from '../js/rng.js';
import { CONTENT } from '../js/content/index.js';
import { addDays } from '../js/date.js';

const SEEDS = 3000;
const seedKeys = Array.from({ length: SEEDS }, (_, i) => i % 2 ? addDays('2026-12-16', i) : `endless:test:${i}`);
const days = seedKeys.map(k => generateDay(k));
const fragById = new Map();
for (const cat of ['worlds', 'skies', 'quirks', 'life', 'twists']) for (const f of CONTENT[cat]) fragById.set(f.id, f);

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
    const frs = p.fragments.map(id => fragById.get(id));
    for (const f of frs) {
      for (const r of f.requires || []) assert(p.tags.includes(r), `${p.key} ${f.id} requires ${r}`);
      for (const g of frs) for (const x of f.excludes || []) assert(!(g.tags || []).includes(x), `${p.key} ${f.id} excludes ${x} from ${g.id}`);
    }
  }
});
test('reveal lines are ordered world, sky, quirks, life, twist', () => {
  const order = { world: 0, sky: 1, quirk: 2, life: 3, twist: 4 };
  for (const p of days[0]) {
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
  for (const d of days) for (const p of d) {
    const texts = p.fate.log.map(e => e.text);
    const at = t => p.fate.log.find(e => e.text === t);
    const diary = at('You start a diary. This is it.'), dome = at('You finish building the dome. It is slightly crooked, but it is yours.');
    assert(!diary || diary.day <= 6, `${p.key}: diary started on day ${diary && diary.day}`);
    assert(!dome || dome.day <= 30, `${p.key}: dome finished on day ${dome && dome.day}`);
    assert(texts.filter(t => /^(You (start|finish|run out|name|try|grow|catch|realise|find a rock|walk)|A (supply|quiet)|The water|Brightwell sends)/.test(t)).length <= 3, p.key);
  }
});

// story beats
const storyFrag = (id, beats = ['B1 {name}', 'B2', 'B3']) => ({ id, log: `L-${id}`, story: beats });
const storyEntries = f => f.log.filter(e => e.tone === 'story');
const ascending = es => es.every((e, i) => i === 0 || e.day > es[i - 1].day);
test('fate: a story\'s beats appear in order before the last day', () => {
  for (let s = 1; s <= 40; s++) {
    const f = evaluateFate([storyFrag('s')], [], createRng(s), { name: 'Zed' });
    const st = storyEntries(f);
    assertEq(st.map(e => e.text), ['B1 Zed', 'B2', 'B3'], `seed ${s}`);
    assert(ascending(st) && st.every(e => e.day < 365), `seed ${s}: ${JSON.stringify(st)}`);
    assert(!f.log.some(e => e.text === 'L-s'), `seed ${s}: log line shown alongside story`);
  }
});
test('fate: only one story per diary', () => {
  for (let s = 1; s <= 40; s++) {
    const f = evaluateFate([storyFrag('a', ['A1', 'A2']), storyFrag('b', ['B1', 'B2'])], [], createRng(s));
    const st = storyEntries(f).map(e => e.text[0]);
    assertEq(st.length, 2, `seed ${s}`);
    assertEq(new Set(st).size, 1, `seed ${s}: ${st}`);
  }
});
test('fate: a twist with a story shows its beats, not its log', () => {
  for (let s = 1; s <= 40; s++) {
    const f = evaluateFate([storyFrag('t')], [], createRng(s), {}, { twistId: 't' });
    assertEq(storyEntries(f).length, 3, `seed ${s}`);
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
    // 9 is the longest diary before stories existed (arrival, omens, close calls, quiet days, end).
    assert(p.fate.log.length <= 9, `${p.key}: ${p.fate.log.length} entries`);
  }
});
test('fate: story beats count toward the quiet-day target', () => {
  for (let s = 1; s <= 40; s++) {
    const f = evaluateFate([storyFrag('s'), { id: 'w', log: 'W' }, { id: 'x', log: 'X' }, { id: 'y', log: 'Y' }], [], createRng(s));
    assert(f.log.length <= 7, `seed ${s}: ${f.log.length} entries`);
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
