import { test, assert, assertEq } from './harness.js';
import { generateDay, dayModifier } from '../js/generator.js';
import { CONTENT } from '../js/content/index.js';
import { addDays } from '../js/date.js';

const N = 3000;
const planets = [];
for (let i = 0; i < N; i++) planets.push(...generateDay(addDays('2026-12-16', i)));
const pct = (n) => (100 * n) / planets.length;
const daysOf = ps => Array.from({ length: ps.length / 4 }, (_, i) => ps.slice(4 * i, 4 * i + 4));
const survival = ps => (100 * ps.filter(p => p.fate.survived).length) / ps.length;
// Always trusting PIP: pick its top-rated planet, ties going to the lowest slot.
const pipPick = day => day.reduce((best, p) => (p.pip.stars > best.pip.stars ? p : best));
const pipWin = ds => (100 * ds.filter(d => pipPick(d).fate.survived).length) / ds.length;
const modDays = daysOf(planets).filter(d => d[0].modifier);
// Every modifier forced on its own run of days, to check each one's balance.
const MOD_DAYS = 200;
const byMod = new Map(CONTENT.modifiers.map(m => [m.id,
  Array.from({ length: MOD_DAYS }, (_, i) => generateDay(addDays('2030-01-01', i), CONTENT, { modifier: m.id }))]));

test(`survival rate per planet is 35–50%`, () => {
  const s = pct(planets.filter(p => p.fate.survived).length);
  assert(s >= 35 && s <= 50, `survival ${s.toFixed(1)}%`);
});
test("always picking PIP's top-rated planet survives 52–62% of days", () => {
  const w = pipWin(daysOf(planets));
  assert(w >= 52 && w <= 62, `PIP top pick ${w.toFixed(1)}%`);
});
test('modifier days are about a third of days', () => {
  const share = (100 * modDays.length) / (N);
  assert(share >= 30 && share <= 40, `${share.toFixed(1)}% modifier days`);
  assertEq(modDays.length, Array.from({ length: N }, (_, i) => dayModifier(addDays('2026-12-16', i))).filter(Boolean).length);
});
test('every modifier keeps 1–3 survivors a day and 25–60% survival', () => {
  const bad = [];
  for (const [id, ds] of byMod) {
    for (const d of ds) {
      const n = d.filter(p => p.fate.survived).length;
      if (n < 1 || n > 3) bad.push(`${id} ${d[0].key}: ${n} survivors`);
    }
    const s = survival(ds.flat());
    if (s < 25 || s > 60) bad.push(`${id}: survival ${s.toFixed(1)}%`);
  }
  assert(!bad.length, bad.slice(0, 8).join('; '));
});
test('25–45% of planets carry lore', () => {
  const l = pct(planets.filter(p => p.loreIds.length).length);
  assert(l >= 25 && l <= 45, `lore ${l.toFixed(1)}%`);
});
test('no quirk appears on more than 6% of planets', () => {
  const counts = new Map();
  for (const p of planets) for (const q of p.quirks) counts.set(q, (counts.get(q) || 0) + 1);
  const [worst, n] = [...counts].sort((a, b) => b[1] - a[1])[0];
  assert(pct(n) <= 6, `${worst} on ${pct(n).toFixed(1)}%`);
});
test('every quirk is reachable', () => {
  const seen = new Set(planets.flatMap(p => p.quirks));
  const missing = CONTENT.quirks.filter(q => !q.retired && !seen.has(q.id)).map(q => q.id);
  assert(!missing.length, `never generated: ${missing.join(', ')}`);
});
test('library meets size targets', () => {
  const c = CONTENT;
  const sizes = { worlds: [c.worlds.length, 39], skies: [c.skies.length, 39], quirks: [c.quirks.length, 326], life: [c.life.length, 159], twists: [c.twists.length, 130], codex: [c.codex.length, 40] };
  const short = Object.entries(sizes).filter(([, [have, want]]) => have < want).map(([k, [h, w]]) => `${k} ${h}/${w}`);
  assert(!short.length, short.join(', '));
});
test('every lore link resolves to a codex entry or thread', () => {
  const ids = new Set(CONTENT.codex.map(e => e.id)), threads = new Set(CONTENT.threads.map(t => t.id));
  for (const cat of ['worlds', 'skies', 'quirks', 'life', 'twists']) for (const f of CONTENT[cat]) {
    if (!f.lore) continue;
    assert(f.lore.startsWith('#') ? threads.has(f.lore.slice(1)) : ids.has(f.lore), `${f.id} -> ${f.lore}`);
  }
});
test('every codex entry is reachable from some fragment', () => {
  const links = [];
  for (const cat of ['worlds', 'skies', 'quirks', 'life', 'twists']) for (const f of CONTENT[cat]) if (f.lore) links.push(f.lore);
  for (const e of CONTENT.codex) assert(links.includes(e.id) || links.includes('#' + e.thread), `unreachable ${e.id}`);
});
test('every fragment id is unique', () => {
  const all = ['worlds', 'skies', 'quirks', 'life', 'twists'].flatMap(c => CONTENT[c].map(f => f.id));
  const dup = all.filter((id, i) => all.indexOf(id) !== i);
  assert(!dup.length, `duplicates: ${dup.join(', ')}`);
});
test('story fragments are harmless and have 2–3 beats', () => {
  for (const cat of ['worlds', 'skies', 'quirks', 'life', 'twists']) for (const f of CONTENT[cat]) {
    if (f.story === undefined) continue;
    assert(!f.danger && !f.dooms, `${f.id}: a hazard cannot carry a story`);
    assert(Array.isArray(f.story) && f.story.length >= 2 && f.story.length <= 3, `${f.id}: story needs 2–3 beats`);
    assert(f.story.every(b => typeof b === 'string' && b.trim()), `${f.id}: empty beat`);
    assert((typeof f.log === 'string' && f.log) || (Array.isArray(f.log) && f.log.length && f.log.every(l => typeof l === 'string' && l.trim())), `${f.id}: story fragments keep a log line`);
    for (const st of f.stories || []) assert(Array.isArray(st) && st.length >= 2 && st.length <= 3 && st.every(b => typeof b === 'string' && b.trim()), `${f.id}: an alternative story needs 2–3 beats`);
  }
});
const ALL = () => ['worlds', 'skies', 'quirks', 'life', 'twists'].flatMap(c => CONTENT[c]);
const line = s => typeof s === 'string' && s.trim().length > 0;
test('bond fragments are complete: a line for every liked and disliked fact, a friend and a harsh foe', () => {
  for (const f of ALL()) {
    if (!f.bond) continue;
    const b = f.bond;
    assert(!f.danger && !f.dooms && !f.story && !f.log, `${f.id}: a bond fragment carries its story in bond`);
    assert(b.likes.length >= 2 && b.dislikes.length >= 2, `${f.id}: needs 2+ likes and dislikes`);
    assert(!b.likes.some(t => b.dislikes.includes(t)), `${f.id}: a tag both liked and disliked`);
    for (const t of b.likes) assert(line(b.won[t]), `${f.id}: no won line for ${t}`);
    for (const t of b.dislikes) assert(line(b.lost[t]), `${f.id}: no lost line for ${t}`);
    assert(line(b.meet) && line(b.tie.won) && line(b.tie.lost), `${f.id}: meet and tie lines`);
    const fr = b.friend, foe = b.foe;
    assert(fr.tags.length && line(fr.log) && line(fr.rescue) && line(fr.survive), `${f.id}: friend needs tags, log, rescue, survive`);
    assert(foe.danger === 'harsh' && foe.counters.length && foe.omens.length >= 2, `${f.id}: foe is harsh, countered, with 2+ omens`);
    for (const k of ['death', 'survive', 'escape', 'aftermath']) assert(line(foe[k]), `${f.id}: foe needs ${k}`);
  }
});
test('allies that step in have both a meeting and a rescue', () => {
  for (const f of ALL()) if (f.meet || f.rescue) assert(line(f.meet) && line(f.rescue), `${f.id}: meet and rescue go together`);
});
test('bonds: most turn on the facts, every one turns both ways, and the deciding facts stay on the card', () => {
  const bonded = planets.filter(p => p.fate.explain.bonds);
  const all = bonded.flatMap(p => p.fate.explain.bonds);
  const ties = (100 * all.filter(b => !b.by).length) / all.length;
  assert(ties < 30, `${ties.toFixed(1)}% of bonds were coin flips`);
  const ways = new Map();
  for (const b of all) ways.set(b.creature, (ways.get(b.creature) || new Set()).add(b.way));
  const oneWay = ALL().filter(f => f.bond && (ways.get(f.id) || new Set()).size < 2).map(f => f.id);
  assert(!oneWay.length, `only ever one way (or never seen): ${oneWay.join(', ')}`);
  for (const p of bonded) for (const b of p.fate.explain.bonds) {
    const l = p.lines.find(x => x.id === b.by);
    if (b.by) assert(l && !l.hidden && l.kind !== 'twist', `${p.key}: ${b.creature} tipped by ${b.by}, which is not on the card`);
  }
});
test('dangerous fragments have death text', () => {
  for (const cat of ['worlds', 'skies', 'quirks', 'life', 'twists']) for (const f of CONTENT[cat]) {
    if (f.danger === 'lethal' || f.danger === 'harsh' || f.dooms) assert(f.death, `${f.id} has no death line`);
  }
});

// Informational: prints the live balance numbers in the test name.
{
  const surv = pct(planets.filter(p => p.fate.survived).length).toFixed(1);
  const lore = pct(planets.filter(p => p.loreIds.length).length).toFixed(1);
  const twist = pct(planets.filter(p => p.twist).length).toFixed(1);
  const story = pct(planets.filter(p => p.fate.log.some(e => e.tone === 'story')).length).toFixed(1);
  const causes = new Map();
  for (const p of planets) if (!p.fate.survived) causes.set(p.fate.causeId, (causes.get(p.fate.causeId) || 0) + 1);
  const top = [...causes].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, n]) => `${id} ${(100 * n / planets.length).toFixed(1)}%`).join(', ');
  const daysByCount = [0, 0, 0, 0, 0];
  for (let i = 0; i < planets.length; i += 4) daysByCount[planets.slice(i, i + 4).filter(p => p.fate.survived).length]++;
  const pip = pipWin(daysOf(planets)).toFixed(1);
  const mods = modDays.flat();
  test(`metrics on modifier days: ${modDays.length}/${N} days · survive ${survival(mods).toFixed(1)}% · PIP top pick ${pipWin(modDays).toFixed(1)}%`, () => {});
  const perMod = [...byMod].map(([id, ds]) => `${id.replace(/^m-/, '')} ${survival(ds.flat()).toFixed(0)}%/${pipWin(ds).toFixed(0)}%`).join(', ');
  test(`metrics per modifier (survive/PIP pick): ${perMod}`, () => {});
  const bonds = planets.flatMap(p => p.fate.explain.bonds || []);
  const bondPct = pct(planets.filter(p => p.fate.explain.bonds).length).toFixed(1);
  const friends = bonds.length ? ((100 * bonds.filter(b => b.way === 'friend').length) / bonds.length).toFixed(0) : '-';
  const ties = bonds.length ? ((100 * bonds.filter(b => !b.by).length) / bonds.length).toFixed(0) : '-';
  const rescues = pct(planets.filter(p => p.fate.log.some(e => e.tone === 'rescue')).length).toFixed(1);
  test(`metrics: bonds on ${bondPct}% (${friends}% friends, ${ties}% coin flips) · ally rescues ${rescues}%`, () => {});
  test(`metrics: survive ${surv}% · PIP top pick ${pip}% · lore ${lore}% · twist ${twist}% · story ${story}% · survivors/day ${daysByCount.join('/')} · top causes: ${top}`, () => {});
}

// ── Surveyors ───────────────────────────────────────────────────────────────────────
// Each class's surveyors (its fixed trait with each pool trait in turn) over 600 days from
// charactersFrom, with the round check, against the same planets without a surveyor.
import { fateFor, checkRound } from '../js/generator.js';
const SV = CONTENT.surveyors;
const SV_DAYS = Array.from({ length: 600 }, (_, i) => generateDay(addDays(CONTENT.charactersFrom, i)));
const SV_PLANETS = SV_DAYS.flat();
const SV_BASE = SV_PLANETS.map(p => p.fate.survived);
const keep = (p, fate) => Object.defineProperty({ ...p, fate }, 'fateInput', { value: p.fateInput });
const byClass = new Map(SV.classes.map(c => {
  const surv = new Float64Array(SV_PLANETS.length);
  let checks = 0;
  for (const t of c.pool) {
    const s = { classId: c.id, traits: [c.fixed, t] };
    SV_DAYS.forEach((d, di) => {
      const fs = d.map(p => keep(p, fateFor(p, s)));
      const r = checkRound(fs, d.map(p => p.fate.survived), (p, luck) => fateFor(p, s, { forceLuck: luck }));
      if (r !== fs) checks++;
      r.forEach((p, i) => { if (p.fate.survived) surv[di * 4 + i] += 1 / c.pool.length; });
    });
  }
  return [c.id, { surv, checks: (100 * checks) / (c.pool.length * SV_DAYS.length) }];
}));
const mean = a => (100 * a.reduce((x, y) => x + y, 0)) / a.length;
// A class's home worlds: planets with an uncountered harsh danger its fixed trait guards against.
const homeOf = (t, p) => {
  const tags = [...new Set([...p.fateInput.tags, ...p.fateInput.told.flatMap(f => f.tags || [])])];
  return p.fateInput.told.some(f => f.danger === 'harsh' && (f.kind || []).some(k => t.guards.includes(k)) && !(f.counters || []).some(x => tags.includes(x)));
};
const flipRate = id => (100 * SV_PLANETS.filter((p, i) => fateFor(p, { traits: [id] }).survived !== SV_BASE[i]).length) / SV_PLANETS.length;

test('surveyors: survival stays 35–50% over all surveyors and for each class', () => {
  const all = mean([...byClass.values()].flatMap(c => [...c.surv]));
  assert(all >= 35 && all <= 50, `all surveyors ${all.toFixed(1)}%`);
  for (const [id, c] of byClass) { const s = mean([...c.surv]); assert(s >= 35 && s <= 50, `${id} ${s.toFixed(1)}%`); }
});
test('surveyors: each trait changes how the year goes on 3–15% of planets', () => {
  const bad = Object.keys(SV.traits).map(id => [id, flipRate(id)]).filter(([, f]) => f < 3 || f > 15);
  assert(!bad.length, bad.map(([id, f]) => `${id} ${f.toFixed(1)}%`).join(', '));
});
// The user: a class on its own sort of world does "slightly better, so it feels like an informed
// choice, but not so much that it becomes an easy win button".
const homeLift = c => {
  const home = SV_PLANETS.map((p, i) => (homeOf(SV.traits[c.fixed], p) ? i : -1)).filter(i => i >= 0);
  const mine = mean(home.map(i => byClass.get(c.id).surv[i]));
  const others = mean(home.map(i => SV.classes.filter(d => d !== c).reduce((s, d) => s + byClass.get(d.id).surv[i], 0) / (SV.classes.length - 1)));
  return { mine, others, lift: mine - others };
};
// Home worlds are hard worlds, so the test is two-sided: the class clearly does better there than
// other surveyors would (the trait matters), and only a little better than on an average planet
// (picking a home world is not a win button).
test('surveyors: a class beats others on its home worlds by 8+ points, and lives there at most 8 points more than anywhere', () => {
  for (const c of SV.classes) {
    const { mine, others, lift } = homeLift(c);
    const anywhere = mean([...byClass.get(c.id).surv]);
    assert(lift >= 8, `${c.id}: ${mine.toFixed(1)}% at home vs ${others.toFixed(1)}% for others`);
    assert(mine - anywhere <= 8, `${c.id}: ${mine.toFixed(1)}% at home vs ${anywhere.toFixed(1)}% anywhere`);
  }
});
test(`metrics: surveyors at home (lives %/others %) ${SV.classes.map(c => { const h = homeLift(c); return `${c.id} ${h.mine.toFixed(0)}/${h.others.toFixed(0)}`; }).join(' · ')}`, () => {});
test('surveyors: the round check fires on 5% of rounds or fewer, for every class', () => {
  for (const [id, c] of byClass) assert(c.checks <= 5, `${id}: ${c.checks.toFixed(1)}%`);
});
{
  const per = [...byClass].map(([id, c]) => `${id} ${mean([...c.surv]).toFixed(1)}/${c.checks.toFixed(1)}`).join(' · ');
  test(`metrics: surveyors survive (%/round check %) ${per} · no surveyor ${mean(SV_BASE.map(Number)).toFixed(1)}%`, () => {});
}
