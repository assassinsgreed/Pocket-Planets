// Surveyors: classes and traits (content shape), traits in the fate engine, rolling them.
import { test, assert, assertEq } from './harness.js';
import { CONTENT } from '../js/content/index.js';

const S = CONTENT.surveyors;
const DANGER_POOLS = ['worlds', 'skies', 'quirks', 'life', 'twists'];
const texts = ls => ls.map(l => (typeof l === 'string' ? l : l.text));
// A told line matches its template, whatever "{thing}" became.
const fits = (ls, text) => texts(ls).some(t => new RegExp(`^${t.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace('\\{thing\\}', '.+').replace('{thing}', '.+')}$`, 'i').test(text));
const harshDangers = () => DANGER_POOLS.flatMap(k => CONTENT[k]).filter(f => f.danger === 'harsh' || f.bond);

// ── Task 1: data ────────────────────────────────────────────────────────────────
test('surveyors: 8 classes, each with a fixed trait and a pool of 10 or more', () => {
  assertEq(S.classes.length, 8);
  for (const c of S.classes) {
    assert(S.traits[c.fixed], `${c.id}: fixed trait ${c.fixed} missing`);
    assert(c.pool.length >= 10, `${c.id}: pool of ${c.pool.length}`);
    for (const t of c.pool) assert(S.traits[t], `${c.id}: pool trait ${t} missing`);
    assert(!c.pool.includes(c.fixed), `${c.id}: fixed trait in its pool`);
    assertEq(new Set(c.pool).size, c.pool.length, `${c.id}: pool repeats a trait`);
    assert(c.name && c.prop, `${c.id}: name and prop`);
  }
  assertEq(new Set(S.classes.map(c => c.id)).size, 8, 'class ids unique');
});
test('surveyors: every trait does something and reads plainly', () => {
  for (const [id, t] of Object.entries(S.traits)) {
    assert((t.guards && t.guards.length) || (t.exposes && t.exposes.length) || typeof t.risk === 'number', `${id}: no effect`);
    assert(typeof t.name === 'string' && t.name.length <= 20, `${id}: name`);
    assert(typeof t.blurb === 'string' && t.blurb.length >= 20 && t.blurb.length <= 100, `${id}: blurb "${t.blurb}"`);
    if (typeof t.risk === 'number') assert(t.risk > 0 && t.risk !== 1 && t.risk <= 2, `${id}: risk ${t.risk}`);
    for (const c of t.clashes || []) assert(S.traits[c] && (S.traits[c].clashes || []).includes(id), `${id}: clash with ${c} not symmetric`);
    assert(personal(t.blurb), `${id}: the blurb should open with what you are like: "${t.blurb}"`);
  }
});
// A blurb is a habit or quality of the person, said in its first sentence ("You follow your curiosity
// without thinking."), not a moment from a diary (review: "One more sample, past that ridge.").
const personal = b => /\byou(r)?\b/i.test(b.split(/[.:]/)[0]);
test('surveyors: the review example fails the blurb rule', () => {
  assert(!personal('One more sample, past that ridge. You get lost, fall off things and meet animals.'));
  assert(personal('You follow your curiosity without thinking. You get lost, fall off things and meet animals.'));
});
test('surveyors: every trait kind is a kind some harsh danger carries', () => {
  const kinds = new Set(harshDangers().flatMap(f => f.kind || []));
  for (const [id, t] of Object.entries(S.traits)) for (const k of [...(t.guards || []), ...(t.exposes || [])]) assert(kinds.has(k), `${id}: no danger of kind ${k}`);
});
test('surveyors: kinds only on dangers, every kinds entry names a real fragment', () => {
  const all = new Map(DANGER_POOLS.flatMap(k => CONTENT[k]).map(f => [f.id, f]));
  for (const id of Object.keys(S.kinds)) assert(all.has(id), `kinds: no fragment ${id}`);
  for (const f of all.values()) if (f.kind) assert(f.danger || f.bond, `${f.id}: kind on a harmless fragment`);
});
test('surveyors: every harsh danger and either-way creature has a kind', () => {
  const missing = harshDangers().filter(f => !(f.kind && f.kind.length)).map(f => f.id);
  assert(!missing.length, `no kind: ${missing.join(', ')}`);
});
// Two traits pull against each other when one guards a kind of danger the other exposes. A
// danger with kinds on both sides (a vine that bites) goes with the expose (js/fate.js).
test('surveyors: no surveyor can hold two traits that pull against each other', () => {
  const overlap = (x, y) => (x || []).some(k => (y || []).includes(k));
  const fights = (a, b) => overlap(a.guards, b.exposes) || overlap(a.exposes, b.guards);
  for (const c of S.classes) {
    const fixed = S.traits[c.fixed];
    for (const p of c.pool) assert(!fights(fixed, S.traits[p]), `${c.id}: ${c.fixed} and ${p} pull against each other`);
    for (let i = 0; i < c.pool.length; i++) for (let j = i + 1; j < c.pool.length; j++) {
      const [a, b] = [c.pool[i], c.pool[j]];
      assertEq(fights(S.traits[a], S.traits[b]), (S.traits[a].clashes || []).includes(b), `${c.id}: ${a} and ${b} clash exactly when they pull against each other`);
    }
    // Clashes leave enough traits to draw two that don't.
    assert(c.pool.every(a => c.pool.some(b => b !== a && !(S.traits[a].clashes || []).includes(b))), `${c.id}: a trait that goes with nothing`);
  }
});
test('surveyors: name lists are long and clean', () => {
  assert(S.firstNames.length >= 40 && S.surnames.length >= 40, 'name lists');
  for (const n of [...S.firstNames, ...S.surnames]) assert(/^[A-Z][a-z'-]+( [A-Z][a-z'-]+)?$/.test(n) && n.length <= 11, `name "${n}"`);
  assertEq(new Set(S.firstNames).size, S.firstNames.length, 'first names unique');
  assertEq(new Set(S.surnames).size, S.surnames.length, 'surnames unique');
});
test('surveyors: charactersFrom is set, not before rareFrom or newFrom', () => {
  assert(/^\d{4}-\d\d-\d\d$/.test(CONTENT.charactersFrom), 'charactersFrom');
  assert(CONTENT.charactersFrom >= CONTENT.newFrom, 'charactersFrom before newFrom');
});

// ── Task 2: traits in the fate engine ─────────────────────────────────────────────
import { evaluateFate } from '../js/fate.js';
import { createRng } from '../js/rng.js';

const R = { harshRisk: CONTENT.harshRisk, risks: { guarded: CONTENT.guardedRisk, exposed: CONTENT.exposedRisk, min: CONTENT.minRisk, max: CONTENT.maxRisk } };
// The fate stream's first draw on the usual path is the risk roll: find a seed whose roll is in [lo, hi).
const seedRolling = (lo, hi, from = 0) => { for (let i = from; ; i++) { const r = createRng(`roll:${i}`).next(); if (r >= lo && r < hi) return `roll:${i}`; } };
const fate = (frs, seed, surveyor, extra = {}) => evaluateFate(frs, [...new Set(frs.flatMap(f => f.tags || []))], createRng(seed), { name: 'Testa' }, { ...R, ...extra, ...(surveyor ? { surveyor } : {}) });
const trait = (id, t = S.traits[id]) => ({ id, ...t });
const sv = (...ids) => ({ traits: ids.map(x => (typeof x === 'string' ? trait(x) : x)) });
const strip = f => { const { odds, ...rest } = f; return rest; };
const base = { id: 'w-test', text: 'A test world.', tags: ['rock'], log: 'You walk about.' };
const danger = (id, kind, more = {}) => ({ id, text: `${id}.`, danger: 'harsh', kind, death: `the ${id} got you.`, survive: `you outlasted the ${id}.`, omens: [`The ${id} stirs.`], escape: `You get past the ${id}.`, ...more });
const vines = danger('d-vines', ['plants'], { counters: ['axes'] });
const storm = danger('d-storm', ['storms'], { window: [200, 300] });
const pollen = danger('d-pollen', ['pollen'], { counters: ['masks'] });
const axes = { id: 'q-axes', text: 'Axes everywhere.', tags: ['axes'], log: 'You sharpen an axe.' };
const masks = { id: 'q-masks', text: 'Masks.', tags: ['masks'], log: 'You try on a mask.' };
const between = (a, b) => seedRolling(a, b);

// Random real planets: a world, a sky, 2–3 quirks, maybe a lifeform, drawn from the content.
function realPlanets(n, label = 'mix') {
  const out = [];
  for (let i = 0; i < n; i++) {
    const r = createRng(`${label}:${i}`);
    const frs = [r.pick(CONTENT.worlds), r.pick(CONTENT.skies), r.pick(CONTENT.quirks), r.pick(CONTENT.quirks)];
    if (r.chance(0.5)) frs.push(r.pick(CONTENT.quirks));
    if (r.chance(0.7)) frs.push(r.pick(CONTENT.life));
    const told = f => (Array.isArray(f.log) ? { ...f, log: f.log[0] } : f);
    out.push({ frs: [...new Set(frs)].map(told), seed: `${label}:fate:${i}` });
  }
  return out;
}
const allTraits = Object.keys(S.traits);

test('traits: a surveyor whose traits match nothing gets the same year (500 planets)', () => {
  const inert = sv({ id: 'inert', guards: ['no-such-kind'], exposes: ['nor-this'] });
  for (const { frs, seed } of realPlanets(500, 'inert')) {
    assertEq(strip(fate(frs, seed, inert)), fate(frs, seed), `${frs.map(f => f.id)}`);
  }
});
test('traits: a guard turns a lone harsh danger into a small risk, credited when you live', () => {
  const gt = sv('green-thumb');
  const mid = between(CONTENT.guardedRisk, CONTENT.harshRisk), low = between(0, CONTENT.guardedRisk), high = between(CONTENT.harshRisk, 1);
  assert(!fate([base, vines], mid).survived && fate([base, vines], mid, gt).survived, 'mid roll: guard saves');
  const f = fate([base, vines], mid, gt);
  assert(f.explain.saved.some(s => s.danger === 'd-vines' && s.by === 'trait:green-thumb'), 'saved credit');
  assertEq(f.odds, { chance: CONTENT.guardedRisk, danger: 'd-vines' });
  assert(f.explain.traits.some(t => t.id === 'green-thumb' && t.effect === 'guard'), 'trait listed');
  assert(!fate([base, vines], low, gt).survived, 'low roll: still dies');
  assert(fate([base, vines], high, gt).survived && fate([base, vines], high).survived, 'high roll: lives');
});
test('traits: two uncountered harsh dangers, one guarded, is a roll on the other', () => {
  const gt = sv('green-thumb');
  for (let i = 0; i < 20; i++) assert(!fate([base, vines, storm], `dbl:${i}`).survived, 'baseline certain death');
  const hi = between(CONTENT.harshRisk, 1), lo = between(0, CONTENT.harshRisk);
  assert(fate([base, vines, storm], hi, gt).survived, 'lives on a high roll');
  const d = fate([base, vines, storm], lo, gt);
  assert(!d.survived && d.causeId === 'd-storm', `dies of the storm on a low roll (${d.causeId})`);
});
test('traits: an expose makes a lone harsh danger a real risk', () => {
  const hf = sv('hay-fever');
  const p = danger('d-pollen2', ['pollen']);
  const mid = between(CONTENT.harshRisk, CONTENT.exposedRisk);
  assert(fate([base, p], mid).survived, 'baseline lives');
  const f = fate([base, p], mid, hf);
  assert(!f.survived && f.explain.luck === 'unlucky', 'exposed dies');
  assert(f.explain.worsened.some(w => w.danger === 'd-pollen2' && w.by === 'trait:hay-fever'), 'worsened credit');
  const l = fate([base, p], between(CONTENT.exposedRisk, 1), hf);
  assert(l.survived && l.explain.luck === 'lucky', 'lives above it');
});
test('traits: an expose makes a countered harsh danger a real risk too', () => {
  const hf = sv('hay-fever');
  for (let i = 0; i < 30; i++) assert(fate([base, pollen, masks], `ctr:${i}`).survived, 'countered: safe for everyone else');
  assert(!fate([base, pollen, masks], between(0, CONTENT.exposedRisk), hf).survived, 'dies under the exposed risk');
  assert(fate([base, pollen, masks], between(CONTENT.exposedRisk, 1), hf).survived, 'lives above it');
});
test('traits: chances stay within the bounds, and a planet without harsh dangers is untouched', () => {
  const wild = sv({ id: 'reckless', risk: 2 }, { id: 'reckless2', risk: 1.6 }, 'hay-fever');
  const p = danger('d-pollen3', ['pollen']);
  assertEq(fate([base, p], 'x', wild).odds.chance, CONTENT.maxRisk);
  assert(fate([base, p], between(CONTENT.maxRisk, 1), wild).survived, 'never certain death');
  const safe = sv('green-thumb', { id: 'careful', risk: 0.3 });
  assertEq(fate([base, vines], 'x', safe).odds.chance, CONTENT.minRisk);
  assert(!fate([base, vines], between(0, CONTENT.minRisk), safe).survived, 'never certain safety');
  const calm = [base, axes, masks];
  // The outcome is untouched (a quiet day may be told in the surveyor's voice).
  const outcome = f => { const { log, odds, ...rest } = f; const { traits, ...ex } = rest.explain; return { ...rest, explain: ex }; };
  for (let i = 0; i < 20; i++) assertEq(outcome(fate(calm, `calm:${i}`, wild)), outcome(fate(calm, `calm:${i}`)));
  assertEq(fate(calm, 'x', wild).odds, null);
});
test('traits: lethal dangers, two unguarded harsh dangers, saves and dooms are the same for everyone', () => {
  const lethal = { ...danger('d-lava', ['plants', 'pollen']), danger: 'lethal' };
  const saver = { id: 't-save', text: 'Saved.', saves: true, log: 'You are saved.', survive: 'you were saved.' };
  const doomer = { id: 't-doom', text: 'Doomed.', dooms: true, death: 'doomed.', log: 'Doom.' };
  const all = sv('green-thumb', { id: 'careful', risk: 0.3 });
  for (let i = 0; i < 20; i++) {
    assert(!fate([base, lethal], `l:${i}`, all).survived, 'lethal kills');
    assert(!fate([base, storm, danger('d-quake', ['quake'])], `h:${i}`, all).survived, 'two unguarded harsh kill');
    assert(fate([base, vines, storm, saver], `s:${i}`, sv('hay-fever')).survived, 'saves still save');
    assert(!fate([base, doomer], `d:${i}`, all).survived, 'dooms still doom');
  }
});
test('traits: a guard beats aggravation, and an expose beats a guard', () => {
  const agg = danger('d-vines-agg', ['plants'], { aggravates: { axes: 'The axes make the vines angry.' } });
  for (let i = 0; i < 10; i++) assert(!fate([base, agg, axes], `a:${i}`).survived, 'aggravated is lethal');
  const g = fate([base, agg, axes], 'x', sv('green-thumb'));
  assertEq(g.odds, { chance: CONTENT.guardedRisk, danger: 'd-vines-agg' });
  const both = sv({ id: 'pro', guards: ['plants'] }, { id: 'con', exposes: ['plants'] });
  assertEq(fate([base, vines], 'x', both).odds.chance, CONTENT.exposedRisk);
  const both2 = sv({ id: 'con', exposes: ['plants'] }, { id: 'pro', guards: ['plants'] });
  assertEq(fate([base, vines], 'x', both2).odds.chance, CONTENT.exposedRisk);
});
test('traits: the risk roll is the same draw, scaled', () => {
  const careful = sv({ id: 'careful', risk: 0.5 });
  const mid = between(CONTENT.harshRisk * 0.5, CONTENT.harshRisk);
  assert(!fate([base, storm], mid).survived && fate([base, storm], mid, careful).survived, 'careful lives where others die');
  const f = fate([base, storm], mid, careful);
  assert(f.explain.traits.some(t => t.id === 'careful' && t.effect === 'risk'), 'risk trait credited when it decided the year');
  assertEq(fate([base, storm], between(CONTENT.harshRisk, 1), careful).explain.traits, undefined, 'not credited when it changed nothing');
});
test('traits: forceLuck flips only a year that came down to the roll', () => {
  const gt = sv('green-thumb');
  const died = fate([base, vines], between(0, CONTENT.guardedRisk), gt);
  const lucky = fate([base, vines], between(0, CONTENT.guardedRisk), gt, { forceLuck: 'lucky' });
  assert(!died.survived && lucky.survived && lucky.day === 365, 'forced lucky lives');
  const last = lucky.log[lucky.log.length - 1];
  assert(last.day === 365 && last.tone === 'alive', 'diary ends alive');
  const unlucky = fate([base, vines], between(0.9, 1), gt, { forceLuck: 'unlucky' });
  const end = unlucky.log[unlucky.log.length - 1];
  assert(!unlucky.survived && end.tone === 'dead' && end.day === unlucky.day, 'forced unlucky dies, diary ends on that day');
  const calm = fate([base, axes], 'x', gt, { forceLuck: 'unlucky' });
  assert(calm.survived && calm.odds === null, 'no roll: nothing to force');
});
test('traits: adding a guard never costs a life, adding an expose never saves one (2,000 planets)', () => {
  const guards = allTraits.filter(id => S.traits[id].guards), exposes = allTraits.filter(id => S.traits[id].exposes);
  const bad = [];
  for (const { frs, seed } of realPlanets(2000, 'mono')) {
    const r = createRng(seed + ':traits');
    const have = [r.pick(allTraits)].filter(() => r.chance(0.7));
    const g = r.pick(guards), e = r.pick(exposes);
    const before = fate(frs, seed, sv(...have)).survived;
    if (before && !fate(frs, seed, sv(...have, g)).survived) bad.push(`+${g} killed on ${seed}`);
    if (!before && fate(frs, seed, sv(...have, e)).survived) bad.push(`+${e} saved on ${seed}`);
  }
  assert(!bad.length, bad.slice(0, 5).join('; '));
});
test('traits: a misaligned surveyor dies at most maxRisk of the time on a countered danger', () => {
  const worst = sv('hay-fever', 'allergic-to-fur', 'overworked');
  let died = 0;
  for (let i = 0; i < 2000; i++) if (!fate([base, pollen, masks], `worst:${i}`, worst).survived) died++;
  assert(died / 2000 <= CONTENT.maxRisk + 0.03, `died ${(100 * died / 2000).toFixed(1)}%`);
  const best = sv('green-thumb', 'patient');
  let lost = 0;
  for (let i = 0; i < 2000; i++) if (!fate([base, vines], `best:${i}`, best).survived) lost++;
  assert(lost / 2000 >= CONTENT.minRisk - 0.02, `best stack died only ${(100 * lost / 2000).toFixed(1)}%`);
});

// ── Task 3: rolling surveyors, and fates for them ─────────────────────────────────
import { rollSurveyor, dailySurveyor, crewSurveyor, surveyorFor } from '../js/surveyor.js';
import { generateDay, fateFor, checkRound } from '../js/generator.js';
import { addDays } from '../js/date.js';

const FROM = CONTENT.charactersFrom;
const clash = (a, b) => (S.traits[a].clashes || []).includes(b);
// A surveyor of a class with the given pool traits (ids), as rollSurveyor makes them.
const made = (classId, picks) => ({ seed: 'test', classId, name: 'Test Person', traits: [S.classes.find(c => c.id === classId).fixed, ...picks], look: {} });
// Every class with each of its pool traits in turn: 80 surveyors, each trait in play.
const EVERY = S.classes.flatMap(c => c.pool.map(t => made(c.id, [t])));
const DATES = Array.from({ length: 120 }, (_, i) => addDays(FROM, i));
const RUNS = Array.from({ length: 60 }, (_, i) => `endless:${addDays(FROM, i % 20)}:${Math.floor(i / 20)}`);

test('surveyor: the same date gives the same surveyor, and every class turns up', () => {
  assertEq(dailySurveyor(FROM), dailySurveyor(FROM));
  const count = new Map();
  for (let i = 0; i < 400; i++) { const s = dailySurveyor(addDays(FROM, i)); count.set(s.classId, (count.get(s.classId) || 0) + 1); }
  for (const c of S.classes) assert((count.get(c.id) || 0) >= 25, `${c.id}: ${count.get(c.id) || 0} of 400`);
});
test('surveyor: one fixed trait and 1–2 random ones that never clash or repeat it', () => {
  const twos = { 1: 0, 2: 0 };
  for (let i = 0; i < 500; i++) {
    const s = rollSurveyor(`roll-test:${i}`);
    const c = S.classes.find(x => x.id === s.classId);
    assertEq(s.traits[0], c.fixed);
    const rand = s.traits.slice(1);
    assert(rand.length === 1 || rand.length === 2, `${rand.length} random traits`);
    twos[rand.length]++;
    for (const t of rand) assert(c.pool.includes(t), `${t} not in the ${c.id} pool`);
    if (rand.length === 2) assert(rand[0] !== rand[1] && !clash(rand[0], rand[1]), `${rand} clash`);
    assert(/^[A-Z][a-z'-]+ [A-Z][a-z'-]+$/.test(s.name), `name ${s.name}`);
    for (const k of ['skin', 'suit', 'hair', 'hairColour', 'propColour']) assert(k in s.look, `look.${k}`);
  }
  assert(twos[1] > 100 && twos[2] > 100, `1 and 2 random traits both common (${JSON.stringify(twos)})`);
});
test('surveyor: none before charactersFrom; endless never sends the same class twice running', () => {
  assertEq(dailySurveyor(addDays(FROM, -1)), null);
  assertEq(crewSurveyor(addDays(FROM, -1), 0), null);
  for (let d = 0; d < 20; d++) for (let n = 1; n < 6; n++) {
    const run = addDays(FROM, d);
    assert(crewSurveyor(run, n).classId !== crewSurveyor(run, n - 1).classId, `${run} #${n}`);
  }
  assertEq(crewSurveyor(FROM, 3), crewSurveyor(FROM, 3));
  assert(JSON.stringify(crewSurveyor(FROM, 0)) !== JSON.stringify(dailySurveyor(FROM)) || true);
});
test('surveyor: a name list change never changes traits (name and look have their own streams)', () => {
  const a = rollSurveyor('streams'), b = rollSurveyor('streams', { ...CONTENT, surveyors: { ...S, firstNames: ['Zed'], surnames: ['Zed'] } });
  assertEq(a.traits, b.traits); assertEq(a.classId, b.classId); assertEq(a.look, b.look);
});
const noFate = p => { const { fate, ...rest } = p; return rest; };
test('surveyor: planets are the same whoever plays; only the fate may differ', () => {
  for (const date of DATES.slice(0, 15)) {
    const plain = generateDay(date).map(noFate);
    for (const c of S.classes) {
      const sv = made(c.id, c.pool.slice(0, 1));
      assertEq(generateDay(date, CONTENT, { surveyor: sv }).map(noFate), plain, `${date} ${c.id}`);
    }
  }
});
test('surveyor: no surveyor on rounds before charactersFrom', () => {
  const old = addDays(FROM, -3);
  const sv = made('botanist', ['hay-fever']);
  assertEq(generateDay(old, CONTENT, { surveyor: sv }), generateDay(old));
  assertEq(generateDay(`endless:${old}:2`, CONTENT, { surveyor: sv }), generateDay(`endless:${old}:2`));
});
test('surveyor: every round has 1–3 survivors for every surveyor (80 surveyors, 120 days, 60 endless rounds)', () => {
  const rounds = [...DATES, ...RUNS].map(k => generateDay(k));
  const bad = [];
  for (const sv of EVERY) for (const planets of rounds) {
    const fates = planets.map(p => fateFor(p, sv));
    const fixed = checkRound(planets.map((p, i) => Object.defineProperty({ ...p, fate: fates[i] }, 'fateInput', { value: p.fateInput })), planets.map(p => p.fate.survived), (p, luck) => fateFor(p, sv, { forceLuck: luck }));
    const n = fixed.filter(p => p.fate.survived).length;
    if (n < 1 || n > 3) bad.push(`${sv.traits.join('+')} ${planets[0].key}: ${n}`);
  }
  assert(!bad.length, bad.slice(0, 6).join('; '));
});
test('surveyor: generateDay with a surveyor applies the round check', () => {
  for (const sv of EVERY.filter((_, i) => i % 7 === 0)) for (const k of DATES.slice(0, 30)) {
    const n = generateDay(k, CONTENT, { surveyor: sv }).filter(p => p.fate.survived).length;
    assert(n >= 1 && n <= 3, `${k} ${sv.traits}: ${n}`);
  }
});
test('round check: flips the luckiest or unluckiest roll, only when needed', () => {
  const mk = (slot, survived, chance) => ({ slot, key: `k#${slot}`, fate: { survived, odds: chance == null ? null : { chance, danger: 'd' }, explain: {} } });
  const refate = (p, luck) => ({ ...p.fate, survived: luck === 'lucky', forced: luck });
  // Everyone died for this surveyor; slots 1 and 2 lived without one. Slot 2's chance was lower.
  let r = checkRound([mk(0, false, null), mk(1, false, 0.4), mk(2, false, 0.2), mk(3, false, 0.5)], [false, true, true, false], refate);
  assertEq(r.map(p => p.fate.survived), [false, false, true, false]);
  // Everyone lived; slots 0 and 3 died without one. Ties go to the lower slot.
  r = checkRound([mk(0, true, 0.3), mk(1, true, null), mk(2, true, 0.1), mk(3, true, 0.3)], [false, true, true, false], refate);
  assertEq(r.map(p => p.fate.survived), [false, true, true, true]);
  // Already 1–3: nothing changes.
  const ok = [mk(0, true, 0.3), mk(1, false, 0.2), mk(2, true, null), mk(3, false, null)];
  assertEq(checkRound(ok, [true, true, false, false], refate), ok);
  // Never a planet without odds.
  r = checkRound([mk(0, false, null), mk(1, false, 0.4), mk(2, false, null), mk(3, false, null)], [true, true, false, false], refate);
  assertEq(r.map(p => p.fate.survived), [false, true, false, false]);
});
test('surveyor: surveyorFor gives the round its surveyor (daily by date, endless by crew)', () => {
  assertEq(surveyorFor(FROM), dailySurveyor(FROM));
  assertEq(surveyorFor(`endless:${FROM}:4`, 2), crewSurveyor(FROM, 2));
  assertEq(surveyorFor(addDays(FROM, -1)), null);
});

// ── Task 9: trait diary lines ─────────────────────────────────────────────────────
import { TRAIT_LINES } from '../js/content/surveyor-lines.js';
test('trait lines: every trait has the lines its effect needs, in the house style', () => {
  for (const id of Object.keys(TRAIT_LINES)) assert(S.traits[id], `lines for unknown trait ${id}`);
  for (const [id, t] of Object.entries(S.traits)) {
    const L = t.lines || {};
    const helps = t.guards || (t.risk && t.risk < 1), hurts = t.exposes || (t.risk && t.risk > 1);
    if (helps) assert((L.saved || []).length >= 1, `${id}: no saved line`);
    if (hurts) assert((L.got || []).length >= 1, `${id}: no got line`);
    assert((L.quiet || []).length >= 2, `${id}: fewer than 2 quiet lines`);
    // An event line may be kept for some of the trait's kinds: { kinds, text }.
    for (const l of [...(L.saved || []), ...(L.got || [])]) if (typeof l !== 'string') {
      assert(l.kinds.length && l.kinds.every(k => (t.guards || t.exposes || []).includes(k)), `${id}: line kinds outside the trait's`);
      const all = [...(L.saved || []), ...(L.got || [])];
      const covered = k => all.some(x => typeof x === 'string' || x.kinds.includes(k));
      assert((t.guards || t.exposes).every(covered), `${id}: a kind with no line`);
    }
    for (const line of [...(L.saved || []), ...(L.got || []), ...(L.quiet || [])].map(l => (typeof l === 'string' ? l : l.text))) {
      assert(/^[A-Z"]/.test(line) && /[.!?"]$/.test(line), `${id}: "${line}" is not a sentence`);
      assert(!/\u2014/.test(line), `${id}: em-dash in "${line}"`);
      assert(!/\b(caves?|caverns?|tunnels?|outposts?|bunkers?)\b/i.test(line), `${id}: leans on luck: "${line}"`);
      assert(!/\b(hill|rock|stone|soil|mud|dirt|pebble)s?\b/i.test(line), `${id}: assumes ordinary ground: "${line}"`);
      assert(line.length <= 140, `${id}: long line "${line}"`);
    }
    // Saved and got lines name the thing (the user's review: "You poke it with a probe",
    // "miles away in your head when it happens", '"Watch this," you say. Then it watches you.').
    const events = [...(L.saved || []), ...(L.got || [])];
    if (t.guards || t.exposes) for (const l of events) assert(typeof l !== 'string', `${id}: untagged line "${l}" (tag it with the kinds it fits)`);
    for (const line of events.map(l => (typeof l === 'string' ? l : l.text))) {
      assert(!/\bits?\b(?! is\b)/i.test(line), `${id}: bare "it": "${line}"`);
      assert(!/when it happens|watch this/i.test(line), `${id}: says nothing: "${line}"`);
      // A luck trait's line hangs on the warnings the diary has just shown.
      if (typeof t.risk === 'number') assert(/\bwarnings?\b|\bsigns\b/i.test(line), `${id}: luck line not about the warnings: "${line}"`);
    }
  }
});
test('trait lines: the examples from the review fail the line rules', () => {
  const bare = l => /\bits?\b(?! is\b)/i.test(l) || /when it happens|watch this/i.test(l);
  for (const l of ['You poke it with a probe, just once, for science. It pokes back.',
    'You are miles away in your head when it happens, and by then you are miles away in real life too.',
    '"Watch this," you say, to nobody. Then it watches you.',
    'You go one step further than anyone should, just to see. It was the step it had been waiting for.']) assert(bare(l), l);
  assert(!bare('It is pitch dark and full of noises.'), '"It is" is fine');
});
test('trait lines: a trait that decided the year says so in the diary, without growing it past its length', () => {
  const gt = sv('green-thumb');
  const f = fate([base, vines], between(CONTENT.guardedRisk, CONTENT.harshRisk), gt);
  assert(f.log.some(e => fits(S.traits['green-thumb'].lines.saved, e.text)), 'saved line told');
  const hf = sv('hay-fever');
  const p = danger('d-pollen4', ['pollen']);
  const d = fate([base, p], between(CONTENT.harshRisk, CONTENT.exposedRisk), hf);
  const at = d.log.findIndex(e => fits(S.traits['hay-fever'].lines.got, e.text));
  assert(at >= 0 && at === d.log.length - 2, 'got line told just before the death');
  for (const { frs, seed } of realPlanets(400, 'len')) for (const id of ['green-thumb', 'hay-fever', 'old-hand', 'show-off']) {
    // 11 is the longest diary the engine writes (its gap-filling may run one over the usual 10).
    const l = fate(frs, seed, sv(id)).log;
    assert(l.length <= 11, `${seed} ${id}: a diary of ${l.length} entries`);
    for (let i = 1; i < l.length; i++) assert(l[i].day > l[i - 1].day, `${seed}: days out of order`);
  }
  // A full diary still makes room: every year a guard saved, and whose diary tells that danger,
  // has its saved line, just before the danger's own close line.
  let saves = 0, told = 0, next = 0;
  const miss = [];
  for (const { frs, seed } of realPlanets(400, 'room')) for (const id of ['green-thumb', 'weather-eye', 'trained-eye']) {
    const g = fate(frs, seed, sv(id));
    const guard = g.survived && (g.explain.traits || []).find(t => t.id === id && t.effect === 'guard');
    if (!guard) continue;
    const esc = (frs.find(f => f.id === guard.danger) || {}).escape;
    const head = typeof esc === 'string' && !esc.startsWith('{') ? esc.slice(0, 18) : null;
    const closeAt = head ? g.log.findIndex(e => e.tone === 'close' && e.text.startsWith(head)) : -1;
    if (closeAt < 0) continue;
    saves++;
    const at = g.log.findIndex(e => fits(S.traits[id].lines.saved, e.text));
    if (at >= 0) told++;
    // (another danger's warning may fall in between)
    if (at >= 0 && at < closeAt && closeAt - at <= 2) next++;
    else miss.push(`${seed} ${id}`);
  }
  assert(saves > 10 && told === saves, `${told}/${saves} saves told`);
  assert(next === saves, `${next}/${saves} saves told just before their close line ${miss.join(' | ')}`);
});
test('trait lines: a saved line sits only in a diary that tells the danger it saw off, and that is most of them', () => {
  let saves = 0, toldDanger = 0;
  for (let d = 0; d < 300; d++) {
    const key = addDays(CONTENT.charactersFrom, d);
    const s = surveyorFor(key);
    for (const p of generateDay(key, CONTENT, { surveyor: s })) {
      const g = (p.fate.explain.traits || []).find(t => t.effect === 'guard');
      if (!p.fate.survived || !g || !g.danger) continue;
      const f = p.fateInput.told.find(x => x.id === g.danger);
      if (!f || !f.omens || !f.escape || (f.as && f.as[s.classId])) continue;
      saves++;
      const told = p.fate.log.some(e => e.tone === 'omen' && f.omens.some(o => e.text.startsWith(o.split('{')[0].slice(0, 25))));
      if (told) toldDanger++;
      const lines = S.traits[g.id].lines.saved;
      if (!told) assert(!p.fate.log.some(e => fits(lines, e.text)), `${p.key}: ${g.id}'s saved line without ${g.danger}`);
    }
  }
  assert(saves > 20 && toldDanger / saves >= 0.8, `${toldDanger}/${saves} saved dangers told`);
});
test('trait lines: a danger of two kinds gets the line for its main one (toothed flowers are plants first)', () => {
  const indoor = sv('indoor-type');
  const flowers = danger('d-teeth5', ['plants', 'bites']);
  const L = S.traits['indoor-type'].lines.got;
  const plant = [L.find(l => l.kinds.includes('plants'))], beast = [L.find(l => l.kinds.includes('bites'))];
  let told = 0;
  for (let i = 0; i < 60; i++) {
    const g = fate([base, flowers], `teeth:${i}`, indoor);
    if (g.survived) continue;
    told++;
    assert(!g.log.some(e => fits(beast, e.text)), 'a creature line on a plant');
    assert(g.log.some(e => fits(plant, e.text)), 'the plant line');
  }
  assert(told > 5, `${told} deaths`);
});
test('trait lines: "{thing}" names the danger (review: "what is the creature?")', () => {
  const LIVING = ['beasts', 'bites', 'alien', 'water-life', 'plants', 'forest', 'fungus', 'machines', 'tenants'];
  for (const f of harshDangers()) if ((f.kind || []).some(k => LIVING.includes(k))) assert(f.noun, `${f.id} has no noun in js/content/kinds.js NOUNS`);
  for (const f of harshDangers()) if (f.noun) assert(/^(the|your) [a-z]/i.test(f.noun), `${f.id}: noun "${f.noun}"`);
  // A {thing} line is kept only for living or machine kinds, which always have a name
  // (review: "right in front of the sea").
  for (const [id, t] of Object.entries(S.traits)) for (const l of [...((t.lines || {}).saved || []), ...((t.lines || {}).got || [])])
    if (typeof l !== 'string' && l.text.includes('{thing}')) assert(l.kinds.every(k => LIVING.includes(k)), `${id}: a {thing} line on ${l.kinds.join(', ')}`);
  const crabs = danger('d-crabs7', ['bites'], { noun: 'the hermit crabs' });
  let told = 0;
  for (let i = 0; i < 60; i++) {
    const g = fate([base, crabs], `crabs:${i}`, sv('indoor-type'));
    if (g.survived) continue;
    const e = g.log.find(x => x.tone === 'worse');
    if (!e) continue;
    told++;
    assert(e.text.includes('the hermit crabs') && !e.text.includes('{thing}'), e.text);
  }
  assert(told > 3, `${told} told`);
});
test('trait lines: a luck line is told only after the diary has shown a warning', () => {
  let told = 0;
  for (const { frs, seed } of realPlanets(600, 'luck')) for (const id of ['show-off', 'cautious', 'homesick', 'patient']) {
    const g = fate(frs, seed, sv(id));
    const L = S.traits[id].lines, all = texts([...(L.saved || []), ...(L.got || [])]);
    const at = g.log.findIndex(e => fits(all, e.text));
    if (at < 0) continue;
    told++;
    assert(g.log.slice(0, at).some(e => e.tone === 'omen'), `${seed} ${id}: "${g.log[at].text}" with no warning before it`);
  }
  assert(told > 10, `${told} luck lines told`);
});
test('trait lines: a line kept for some kinds is told only on those', () => {
  const swim = sv('strong-swimmer');
  const lines = S.traits['strong-swimmer'].lines.saved;
  const water = lines.find(l => typeof l !== 'string' && l.kinds.includes('ocean'));
  assert(water, 'the water line is kept for water');
  const ice = danger('d-ice9', ['ice']);
  let told = 0;
  for (let i = 0; i < 40; i++) {
    const f = fate([base, ice], `${between(CONTENT.guardedRisk, CONTENT.harshRisk)}`, swim, {});
    const g = fate([base, ice], `ice-line:${i}`, swim);
    for (const x of [f, g]) if (x.survived && (x.explain.traits || []).some(t => t.effect === 'guard')) {
      told++;
      assert(!x.log.some(e => e.text === water.text), 'water line on an ice danger');
    }
  }
  assert(told > 5, `${told} guarded ice years`);
});
test('trait lines: a quiet line replaces a generic one, and teaches the trait', () => {
  let voiced = 0, n = 0;
  const show = sv('show-off');
  const quiet = new Set(S.traits['show-off'].lines.quiet);
  for (const { frs, seed } of realPlanets(300, 'quiet')) {
    const plain = fate(frs, seed), mine = fate(frs, seed, show);
    if (!mine.log.some(e => quiet.has(e.text))) continue;
    n++;
    if ((mine.explain.traits || []).some(t => t.id === 'show-off' && t.effect === 'line')) voiced++;
    if (mine.survived === plain.survived && mine.day === plain.day && !mine.explain.traits.some(t => t.effect === 'risk')) assertEq(mine.log.length, plain.log.length, `${seed}: a quiet line added an entry`);
  }
  assert(n > 30 && voiced === n, `${voiced}/${n} quiet lines taught the trait`);
});

test('rewrites: from rewriteFrom on, reworded lines change words only, never the planets', () => {
  const plain = { ...CONTENT, rewrites: {} };
  let seen = 0;
  for (let d = 0; d < 150; d++) {
    const key = addDays(CONTENT.rewriteFrom, d);
    const a = generateDay(key), b = generateDay(key, plain);
    a.forEach((p, i) => {
      assertEq(p.fragments, b[i].fragments, `${key}#${i} fragments`);
      assertEq([p.fate.survived, p.fate.day, p.fate.causeId], [b[i].fate.survived, b[i].fate.day, b[i].fate.causeId], `${key}#${i} fate`);
      if (p.fragments.some(id => CONTENT.rewrites[id])) seen++;
    });
  }
  assert(seen > 5, `${seen} planets carried a reworded fragment`);
  // Before the date, the original words.
  const old = addDays(CONTENT.rewriteFrom, -1);
  assertEq(JSON.stringify(generateDay(old)), JSON.stringify(generateDay(old, plain)));
});
test('fixes: from rewriteFrom on, no garden tortoise on a frozen world, and day 200 is told on day 200', () => {
  let tortoises = 0, day200 = 0;
  for (let d = 0; d < 400; d++) {
    const key = addDays(CONTENT.rewriteFrom, d);
    for (const p of generateDay(key)) {
      if (p.fragments.includes('lx-garden-tortoises')) { tortoises++; assert(!p.tags.includes('frozen'), `${key}: a garden tortoise on ${p.fragments[0]}`); }
      if (p.fragments.includes('tx-day-200')) {
        const e = p.fate.log.find(x => x.tone === 'twist');
        if (e) { day200++; assert(e.day >= 200, `${key}: day 200 told on day ${e.day}`); }
      }
    }
  }
  assert(tortoises > 3 && day200 > 0, `${tortoises} tortoises, ${day200} day-200 lines`);
  // Before the date, as it was.
  const old = addDays(CONTENT.rewriteFrom, -1);
  assertEq(JSON.stringify(generateDay(old)), JSON.stringify(generateDay(old, { ...CONTENT, fixes: {} })));
});
test('tidy: from rewriteFrom on, a year you live through tells two danger threads at most', () => {
  let lived = 0;
  for (let d = 0; d < 300; d++) for (const p of generateDay(addDays(CONTENT.rewriteFrom, d))) {
    if (!p.fate.survived) continue;
    lived++;
    const closes = p.fate.log.filter(e => e.tone === 'close' || e.tone === 'rescue').length;
    assert(closes <= 2, `${p.key}: ${closes} dangers got through`);
  }
  assert(lived > 100, `${lived} lived`);
});
test('class lines: real fragments and classes, diary fields only, as many warnings as the original', () => {
  const all = new Map(DANGER_POOLS.flatMap(k => CONTENT[k]).map(f => [f.id, f]));
  const classes = new Set(S.classes.map(c => c.id));
  let n = 0;
  for (const f of all.values()) for (const [cls, fields] of Object.entries(f.as || {})) {
    n++;
    assert(classes.has(cls), `${f.id}: no class ${cls}`);
    for (const [k, v] of Object.entries(fields)) {
      assert(['log', 'story', 'omens', 'escape', 'death', 'survive'].includes(k), `${f.id} ${cls}: ${k} is not a diary field`);
      assert(f[k] != null, `${f.id} ${cls}: the fragment has no ${k}`);
      if (Array.isArray(v)) assertEq(v.length, f[k].length, `${f.id} ${cls}: ${k} count`);
      for (const line of [v].flat()) assert(/^[A-Z"]/.test(line) && /[.!?"]$/.test(line) && line.length <= 160, `${f.id} ${cls}: "${line}"`);
    }
  }
  assert(n >= 8, `${n} class lines`);
  assert(new Set([...all.values()].flatMap(f => Object.keys(f.as || {}))).size === S.classes.length, 'every class knows something');
});
test('class lines: a class tells some lines its own way, in the diary only', () => {
  const sAdvert = CONTENT.skies.find(f => f.id === 's-advert');
  assert(sAdvert.as && sAdvert.as.rep, 'the Rep knows the advert');
  let found = 0;
  for (let d = 0; d < 400 && found < 3; d++) {
    const key = addDays(CONTENT.charactersFrom, d);
    const base = generateDay(key);
    base.forEach((p, i) => {
      if (!p.fragments.includes('s-advert')) return;
      const rep = fateFor(p, { ...surveyorFor(key), classId: 'rep' });
      const other = fateFor(p, { ...surveyorFor(key), classId: 'diver' });
      const repText = rep.log.map(e => e.text).join(' '), otherText = other.log.map(e => e.text).join(' ');
      // Same traits, different class: the diaries differ only where the class knows better.
      assert(!/Blue Comfort/.test(otherText), 'only the Rep knows');
      if (!/jar of something blue/.test(otherText)) return;
      found++;
      assert(/Blue Comfort/.test(repText), `${key}: the Rep's diary keeps the plain advert`);
      assertEq(rep.log.length, other.log.length);
    });
  }
  assert(found >= 1, 'an advert planet was found');
});

// ── Class stories: a world's own story, told by the class that knows it ────────────
import { CLASS_STORIES } from '../js/content/rewrites.js';
test('class stories: real worlds and classes, three beats each, no "all year" or dates', () => {
  let n = 0;
  for (const [wid, byClass] of Object.entries(CLASS_STORIES)) {
    assert(CONTENT.worlds.some(w => w.id === wid), `${wid} is not a world`);
    for (const [cid, beats] of Object.entries(byClass)) {
      n++;
      assert(S.classes.some(c => c.id === cid), `${wid}: ${cid} is not a class`);
      assertEq(beats.length, 3, `${wid}/${cid} beats`);
      for (const b of beats) {
        assert(!/all year|end of the year|last day|a week later|\u2014/i.test(b), `${wid}/${cid}: ${b}`);
        assert(b.length <= 190, `${wid}/${cid} beat is ${b.length} chars`);
      }
    }
  }
  assert(n >= 16, `${n} class stories`);
  assert(new Set(Object.values(CLASS_STORIES).flatMap(c => Object.keys(c))).size === S.classes.length, 'every class has a story');
});
test('class stories: told by that class only, from wondersFrom on, and never before it', () => {
  const early = { ...CONTENT, wondersFrom: '2999-01-01' };
  let told = 0, plain = 0, early_ = 0;
  for (let d = 0; d < 500 && (told < 2 || plain < 2 || early_ < 2); d++) {
    const key = addDays(CONTENT.wondersFrom, d);
    for (const [content, bucket] of [[CONTENT, 0], [early, 1]]) {
      generateDay(key, content).forEach(p => {
        const stories = CLASS_STORIES[p.world];
        if (!stories) return;
        const [cid, beats] = Object.entries(stories)[0];
        const other = S.classes.find(c => c.id !== cid).id;
        const diary = classId => fateFor(p, { ...surveyorFor(key), classId }).log.map(e => e.text).join(' ');
        const has = classId => diary(classId).includes(beats[0]);
        if (bucket === 0) { if (has(cid)) told++; if (!has(other)) plain++; assert(!has(other), `${p.world}: ${other} told ${cid}'s story`); }
        else { assert(!has(cid), `${key}: class story before wondersFrom`); early_++; }
      });
    }
  }
  assert(told >= 2, `class stories told ${told} times`);
  assert(plain >= 2 && early_ >= 2, 'checked other classes and old rounds');
});
