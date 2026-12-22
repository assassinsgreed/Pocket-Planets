import { test, assert, assertEq } from './harness.js';
import { startDaily, startEndless, nextEndlessRound, commitPick, endlessBest } from '../js/game.js';
import { createStore } from '../js/storage.js';
import { generateDay } from '../js/generator.js';
import { killers, groupRegister } from '../js/register.js';
import { albumEntry } from '../js/album.js';
import { CONTENT } from '../js/content/index.js';

const mem = () => { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; };

test('daily: round uses the date as the seed', () => {
  const r = startDaily('2026-12-20', createStore(mem()));
  assertEq(r.mode, 'daily'); assertEq(r.seedKey, '2026-12-20');
  assertEq(JSON.stringify(r.planets), JSON.stringify(generateDay('2026-12-20')));
  assertEq(r.picked, null);
});
test('daily: committing records history once and returns the fate', () => {
  const store = createStore(mem());
  const r = startDaily('2026-12-20', store);
  const out = commitPick(r, 2, store);
  assertEq(out.fate, r.planets[2].fate);
  assertEq(store.history()['2026-12-20'].slot, 2);
  assertEq(r.picked, 2);
});
test('daily: reloading after a pick restores the pick and cannot change it', () => {
  const store = createStore(mem());
  commitPick(startDaily('2026-12-20', store), 1, store);
  const again = startDaily('2026-12-20', store);
  assertEq(again.picked, 1);
  const out = commitPick(again, 3, store);
  assertEq(again.picked, 1); assertEq(out.fate, again.planets[1].fate);
  assertEq(store.history()['2026-12-20'].slot, 1);
});
test('daily: only the picked planet\'s lore unlocks', () => {
  let others = 0;
  for (let d = 10; d < 40; d++) {
    const store = createStore(mem());
    const key = `2027-01-${d < 32 ? String(d).padStart(2, '0') : '01'}`;
    const r = startDaily(key, store);
    const slot = d % 4;
    others += r.planets.filter((_, i) => i !== slot).flatMap(p => p.loreIds).length;
    const out = commitPick(r, slot, store);
    assertEq(out.newLore.length, r.planets[slot].loreIds.length, key);
  }
  assert(others > 0, 'some unpicked planet carried lore, so the test means something');
});
test('codex: entries already unlocked stay unlocked', () => {
  const b = mem();
  b.setItem('pp.codex', '["pip-1","tenants-1"]');
  const store = createStore(b);
  commitPick(startDaily('2027-01-12', store), 2, store);
  const have = store.codex();
  assert(have.includes('pip-1') && have.includes('tenants-1'));
});
test('endless: never writes history, does unlock codex, rounds differ', () => {
  const store = createStore(mem());
  const run = startEndless('abc', store);
  assertEq(run.mode, 'endless');
  const seen = new Set();
  let unlocked = 0;
  for (let i = 0; i < 12; i++) {
    const r = i === 0 ? run : nextEndlessRound(run, store);
    seen.add(r.seedKey);
    unlocked += commitPick(r, i % 4, store).newLore.length;
  }
  assertEq(Object.keys(store.history()).length, 0);
  assertEq(seen.size, 12);
  assertEq(store.codex().length, unlocked);
  assertEq(run.tally.played, 12);
  assert(run.tally.survived >= 0 && run.tally.survived <= 12);
});
test('endless: same day gives every player the same sequence; another day differs', () => {
  const a = startEndless('2026-12-16', createStore(mem()));
  const b = startEndless('2026-12-16', createStore(mem()));
  const c = startEndless('2026-12-17', createStore(mem()));
  const daily = startDaily('2026-12-16', createStore(mem()));
  const sig = r => JSON.stringify(r.planets.map(p => p.name));
  for (let i = 0; i < 5; i++) {
    if (i) { nextEndlessRound(a); nextEndlessRound(b); nextEndlessRound(c); }
    assertEq(a.seedKey, b.seedKey);
    assertEq(sig(a), sig(b));
    assert(sig(a) !== sig(c), `round ${i} matches another day`);
    assert(sig(a) !== sig(daily), `round ${i} matches the daily`);
  }
});
test('endless: commit twice on one round counts once', () => {
  const store = createStore(mem());
  const run = startEndless('x', store);
  commitPick(run, 0, store); commitPick(run, 1, store);
  assertEq(run.tally.played, 1); assertEq(run.picked, 0);
});
test('daily: a pick made in another tab wins over a stale round', () => {
  const store = createStore(mem());
  const tabA = startDaily('2026-12-21', store), tabB = startDaily('2026-12-21', store);
  commitPick(tabA, 0, store);
  const out = commitPick(tabB, 2, store);
  assertEq(tabB.picked, 0);
  assertEq(out.fate, tabB.planets[0].fate);
  assertEq(store.history()['2026-12-21'].slot, 0);
});
test('endless: a reload resumes the same day\'s run where it left off', () => {
  const backend = mem();
  const run = startEndless('2026-12-16', createStore(backend));
  const store = createStore(backend);
  for (let i = 0; i < 3; i++) { commitPick(run, i % 4, store); nextEndlessRound(run, store); }
  commitPick(run, 1, store);
  const back = startEndless('2026-12-16', createStore(backend));   // fresh store = a page reload
  assertEq(back.round, 3);
  assertEq(back.seedKey, run.seedKey);
  assertEq(back.picked, 1);
  assertEq(JSON.stringify(back.tally), JSON.stringify(run.tally));
  assertEq(JSON.stringify(back.planets.map(p => p.name)), JSON.stringify(run.planets.map(p => p.name)));
});
test('endless: a resumed round that was already picked cannot be picked again', () => {
  const backend = mem();
  const store = createStore(backend);
  commitPick(startEndless('2026-12-16', store), 2, store);
  const back = startEndless('2026-12-16', createStore(backend));
  commitPick(back, 0, store);
  assertEq(back.picked, 2); assertEq(back.tally.played, 1);
});
test('endless: a saved run from another day is not resumed', () => {
  const backend = mem();
  const store = createStore(backend);
  const old = startEndless('2026-12-16', store);
  commitPick(old, 0, store); nextEndlessRound(old, store);
  const fresh = startEndless('2026-12-17', createStore(backend));
  assertEq(fresh.round, 0); assertEq(fresh.tally.played, 0); assertEq(fresh.picked, null);
});
test('endless: each round\'s outcome is kept, and a reload resumes it', () => {
  const backend = mem();
  const store = createStore(backend);
  const run = startEndless('2026-12-16', store);
  const outcomes = [];
  for (let i = 0; i < 4; i++) { if (i) nextEndlessRound(run, store); outcomes.push(commitPick(run, i % 4, store).fate.survived); }
  assertEq(run.results, outcomes);
  assertEq(run.tally.survived, outcomes.filter(Boolean).length);
  assertEq(startEndless('2026-12-16', createStore(backend)).results, outcomes);
});
test('endless: a run saved before results were kept still loads', () => {
  const backend = mem();
  backend.setItem('pp.endless', JSON.stringify({ runId: '2026-12-16', round: 2, tally: { played: 2, survived: 1 }, picked: null }));
  const store = createStore(backend);
  const run = startEndless('2026-12-16', store);
  assertEq([run.round, run.tally.played, run.results.length], [2, 2, 0]);
  commitPick(run, 0, store);
  assertEq(run.results.length, 1);
  assertEq(run.tally.played, 3);
});
test('endless: the best run is the most rounds survived in one day, all time', () => {
  const store = createStore(mem());
  assertEq(endlessBest(store), 0);
  const run = startEndless('2026-12-16', store);
  for (let i = 0; i < 8; i++) { if (i) nextEndlessRound(run, store); commitPick(run, i % 4, store); }
  assertEq(endlessBest(store), run.tally.survived);
  const best = run.tally.survived;
  const next = startEndless('2026-12-17', store);   // a new day: a new run, the best stays
  commitPick(next, 0, store);
  assertEq(endlessBest(store), Math.max(best, next.tally.survived));
});
test('endless: a corrupt saved run starts a new one', () => {
  const backend = mem();
  backend.setItem('pp.endless', '{"runId":"2026-12-16","round":"x"}');
  const run = startEndless('2026-12-16', createStore(backend));
  assertEq(run.round, 0); assertEq(run.tally.played, 0);
});
test('game: commitPick reports fresh only for a new pick', () => {
  const store = createStore(mem());
  const r = startDaily('2026-12-21', store);
  assertEq(commitPick(r, 1, store).fresh, true);
  assertEq(commitPick(r, 1, store).fresh, false);                                  // same round again
  assertEq(commitPick(startDaily('2026-12-21', store), 2, store).fresh, false);    // reload
  const other = startDaily('2026-12-22', store);                                   // another tab picks first
  commitPick(startDaily('2026-12-22', store), 0, store);
  assertEq(commitPick(other, 3, store).fresh, false);
});

// A day where one slot dies and another lives, found by search so content changes don't break it.
function mixedDay() {
  for (let d = 1; d < 400; d++) {
    const key = `2027-${String(1 + Math.floor((d - 1) / 28)).padStart(2, '0')}-${String(1 + ((d - 1) % 28)).padStart(2, '0')}`;
    const planets = generateDay(key);
    const dies = planets.findIndex(p => !p.fate.survived);
    const lives = planets.findIndex(p => p.fate.survived);
    if (dies >= 0 && lives >= 0) return { key, dies, lives, planets };
  }
  throw new Error('no mixed day');
}
test('register: a death on your pick records once; a reload does not count it again', () => {
  const { key, dies, planets } = mixedDay();
  const store = createStore(mem());
  const out = commitPick(startDaily(key, store), dies, store);
  const cause = planets[dies].fate.causeId;
  assertEq(out.newIncident, cause);
  const e = store.register()[cause];
  assertEq(e.count, 1); assertEq(e.date, key); assertEq(e.mode, 'daily');
  assertEq(e.name, planets[dies].name); assertEq(e.day, planets[dies].fate.day);
  assert(!/^Day \d+: /.test(e.text) && planets[dies].fate.line.endsWith(e.text), e.text);
  const again = commitPick(startDaily(key, store), dies, store);
  assertEq(again.newIncident, null);
  assertEq(store.register()[cause].count, 1);
});
test('register: a survived pick and other planets\' deaths record nothing', () => {
  const { key, lives } = mixedDay();
  const store = createStore(mem());
  assertEq(commitPick(startDaily(key, store), lives, store).newIncident, null);
  assertEq(store.register(), {});
});
test('register: endless deaths count, repeats bump count', () => {
  const backend = mem();
  const store = createStore(backend);
  const run = startEndless('2026-12-16', store);
  let cause = null;
  for (let i = 0; i < 100 && !cause; i++) {
    if (i) nextEndlessRound(run, store);
    const slot = run.planets.findIndex(p => !p.fate.survived);
    cause = commitPick(run, slot, store).newIncident;
  }
  assert(cause, 'found an endless death');
  const e = createStore(backend).register()[cause];
  assertEq(e.mode, 'endless'); assertEq(e.date, '2026-12-16'); assertEq(e.count, 1);
  assertEq(store.recordDeath(cause, { text: 'x', name: 'y', date: '2026-12-17', day: 3, mode: 'endless' }), false);
  assertEq(store.register()[cause].count, 2);
  assertEq(store.register()[cause].name, e.name);
});
test('register: catalogue covers every killing fragment, once', () => {
  const ids = killers().map(k => k.id);
  assertEq(new Set(ids).size, ids.length);
  assertEq(killers().map(k => k.num), ids.map((_, i) => i + 1));
  const known = new Set(ids);
  for (let d = 0; d < 200; d++) {
    for (const p of generateDay(`2028-${String(1 + (d % 12)).padStart(2, '0')}-${String(1 + (d % 28)).padStart(2, '0')}#${d}`)) {
      if (!p.fate.survived) assert(known.has(p.fate.causeId), p.fate.causeId);
    }
  }
});
test('register: groupRegister counts per kind and skips unknown ids', () => {
  const all = killers();
  const twist = all.find(k => k.kind === 'twist');
  const quirk = all.find(k => k.kind === 'quirk');
  const rec = {
    [twist.id]: { text: 'a', name: 'A', date: '2026-12-01', day: 5, mode: 'daily', count: 2, seq: 1 },
    [quirk.id]: { text: 'b', name: 'B', date: '2026-12-02', day: 9, mode: 'endless', count: 1, seq: 2 },
    'gone-fragment': { text: 'c', name: 'C', date: '2026-12-03', day: 1, mode: 'daily', count: 1, seq: 3 },
  };
  const g = groupRegister(rec);
  assertEq(g.found, 2); assertEq(g.total, all.length);
  assertEq(g.groups.map(x => x.kind), ['world', 'sky', 'quirk', 'life', 'twist']);
  const tw = g.groups.find(x => x.kind === 'twist');
  assertEq(tw.found, 1); assertEq(tw.total, all.filter(k => k.kind === 'twist').length);
  assertEq(tw.entries[0].id, twist.id); assertEq(tw.entries[0].num, twist.num); assertEq(tw.entries[0].count, 2);
  assertEq(g.groups.reduce((n, x) => n + x.total, 0), all.length);
});

// A daily round with a rare world forced into slot 1.
const rareRound = (key, store) => {
  const r = startDaily(key, store);
  r.planets = generateDay(key, CONTENT, { rare: { id: 'rare-ark', slot: 1 } });
  return r;
};
test('rares: picking a rare world collects it once, lived or died', () => {
  const store = createStore(mem());
  const out = commitPick(rareRound('2027-02-01', store), 1, store);
  assertEq(out.newRare, 'rare-ark');
  const got = store.rares()['rare-ark'];
  assertEq(got.date, '2027-02-01'); assertEq(got.name, 'Arkhold');
  assertEq(commitPick(rareRound('2027-02-02', store), 1, store).newRare, null);
});
test('rares: a rare world you did not pick is not collected', () => {
  const store = createStore(mem());
  assertEq(commitPick(rareRound('2027-02-03', store), 0, store).newRare, null);
  assertEq(store.rares(), {});
});
test('rares: the album snapshot keeps the rare title', () => {
  const r = rareRound('2027-02-04', createStore(mem()));
  r.picked = 1;
  assertEq(albumEntry(r, '2027-02-04').rare, { id: 'rare-ark', title: 'The Ark That Never Left' });
  r.picked = 0;
  assertEq(albumEntry(r, '2027-02-04').rare, null);
});
test('register: rare-world killers are numbered after every normal one, so new rares never shift old numbers', () => {
  const deadly = id => ({ id, danger: 'lethal' });
  const content = {
    worlds: [deadly('w1')], skies: [deadly('s1')], quirks: [deadly('q1')], life: [deadly('l1')], twists: [deadly('t1')],
    rares: [{ world: deadly('r-w'), sky: { id: 'r-s' }, twist: deadly('r-t') }],
  };
  assertEq(killers(content).map(k => k.id), ['w1', 's1', 'q1', 'l1', 't1', 'r-w', 'r-t']);
  assertEq(killers(content).find(k => k.id === 'r-w').kind, 'world');
});

// ── Surveyors ───────────────────────────────────────────────────────────────────────
import { dailySurveyor, crewSurveyor } from '../js/surveyor.js';
const FROM = CONTENT.charactersFrom;
const slotWhere = (run, lived) => run.planets.findIndex(p => p.fate.survived === lived);

test('surveyor: the daily round has the day\'s surveyor, and its fates are theirs', () => {
  const r = startDaily(FROM, createStore(mem()));
  assertEq(r.surveyor, dailySurveyor(FROM));
  assertEq(JSON.stringify(r.planets), JSON.stringify(generateDay(FROM, CONTENT, { surveyor: dailySurveyor(FROM) })));
  assertEq(startDaily('2026-12-20', createStore(mem())).surveyor, null);
});
test('surveyor: history and the register record which class played', () => {
  const store = createStore(mem());
  const r = startDaily(FROM, store);
  const slot = slotWhere(r, false);
  commitPick(r, slot, store);
  assertEq(store.history()[FROM].as, r.surveyor.classId);
  const cause = r.planets[slot].fate.causeId;
  assertEq(store.register()[cause].as, r.surveyor.classId);
  const old = createStore(mem());
  const o = startDaily('2026-12-20', old);
  commitPick(o, 0, old);
  assert(!('as' in old.history()['2026-12-20']), 'no class before surveyors');
});
test('surveyor: an endless run starts with crew member 0', () => {
  const store = createStore(mem());
  const run = startEndless(FROM, store);
  assertEq(run.crew, { n: 0, rounds: 0, survived: 0, known: [], lost: false });
  assertEq(run.surveyor, crewSurveyor(FROM, 0));
  assertEq(JSON.stringify(run.planets), JSON.stringify(generateDay(`endless:${FROM}:0`, CONTENT, { surveyor: crewSurveyor(FROM, 0) })));
  assertEq(store.endless().crew.n, 0);
});
test('surveyor: a death in endless sends the next surveyor; a reload never revives the dead one', () => {
  const store = createStore(mem());
  let run = startEndless(FROM, store);
  while (slotWhere(run, true) >= 0 && run.round < 3) { commitPick(run, slotWhere(run, true), store); nextEndlessRound(run, store); }
  const before = run.surveyor;
  const out = commitPick(run, slotWhere(run, false), store);
  assert(out.surveyorChanged, 'surveyorChanged on a death');
  assertEq(run.crew.lost, true);
  assertEq(store.crew()[0].name, before.name, 'the fallen go to the memorial');
  // Reload before the next round: the dead surveyor is still shown on their reveal.
  run = startEndless(FROM, store);
  assertEq(run.surveyor, before); assertEq(run.picked != null, true);
  nextEndlessRound(run, store);
  assertEq(run.crew.n, 1); assertEq(run.crew.rounds, 0); assertEq(run.crew.lost, false);
  assertEq(run.surveyor, crewSurveyor(FROM, 1));
  assert(run.surveyor.classId !== before.classId, 'not the same class twice running');
  const again = startEndless(FROM, store);
  assertEq(again.surveyor, crewSurveyor(FROM, 1), 'reload keeps the new surveyor');
  assertEq(again.crew.n, 1);
  assertEq(store.crew().length, 1, 'the memorial has one entry, not two');
});
test('surveyor: the crew tally is the surveyor\'s own; the run tally carries on', () => {
  const store = createStore(mem());
  const run = startEndless(FROM, store);
  commitPick(run, slotWhere(run, true), store); nextEndlessRound(run, store);
  assertEq(run.crew.rounds, 1); assertEq(run.crew.survived, 1);
  if (slotWhere(run, false) >= 0) {
    commitPick(run, slotWhere(run, false), store); nextEndlessRound(run, store);
    assertEq(run.crew.rounds, 0); assertEq(run.tally.played, 2);
    assertEq(store.crew()[0].years, 1);
  }
});
test('surveyor: a run saved before surveyors existed resumes with crew member 0', () => {
  const b = mem();
  b.setItem('pp.endless', JSON.stringify({ runId: FROM, round: 2, tally: { played: 2, survived: 1 }, results: [true, false], picked: null }));
  const run = startEndless(FROM, createStore(b));
  assertEq(run.round, 2); assertEq(run.crew.n, 0); assertEq(run.surveyor, crewSurveyor(FROM, 0));
  const bad = mem();
  bad.setItem('pp.endless', JSON.stringify({ runId: FROM, round: 1, tally: { played: 1, survived: 1 }, picked: null, crew: { n: 'x', known: 7 } }));
  assertEq(startEndless(FROM, createStore(bad)).crew.n, 0, 'a corrupt crew reads as crew member 0');
});
test('surveyor: at midnight the crew resets with the run; the memorial stays', () => {
  const store = createStore(mem());
  const run = startEndless(FROM, store);
  commitPick(run, slotWhere(run, false), store);
  const next = startEndless(addDaysKey(FROM, 1), store);
  assertEq(next.crew.n, 0); assertEq(next.surveyor, crewSurveyor(addDaysKey(FROM, 1), 0));
  assertEq(store.crew().length, 1);
});
test('surveyor: endless traits are learned only from your own pick, and stay learned', () => {
  const store = createStore(mem());
  const run = startEndless(FROM, store);
  const slot = slotWhere(run, true);
  const fixed = run.surveyor.traits[0];
  const mattered = (run.planets[slot].fate.explain.traits || []).map(t => t.id).filter(id => id !== fixed);
  const out = commitPick(run, slot, store);
  assertEq(out.newTraits, [...new Set(mattered)]);
  assertEq(run.crew.known, out.newTraits);
  assertEq(startEndless(FROM, store).crew.known, out.newTraits, 'kept after a reload');
  const d = createStore(mem());
  const r = startDaily(FROM, d);
  assertEq(commitPick(r, 0, d).newTraits, [], 'the daily never hides traits');
});
test('surveyor: the album snapshot keeps the surveyor as they were', () => {
  const r = startDaily(FROM, createStore(mem()));
  r.picked = 0;
  const e = albumEntry(r, FROM);
  assertEq(e.surveyor.name, r.surveyor.name);
  assertEq(e.surveyor.className, CONTENT.surveyors.classes.find(c => c.id === r.surveyor.classId).name);
  assertEq(e.surveyor.traits.map(t => t.id), r.surveyor.traits);
  assert(e.surveyor.traits.every(t => t.name && t.blurb), 'trait names and blurbs are copied, never looked up again');
  assertEq(e.surveyor.look, r.surveyor.look);
});
function addDaysKey(k, n) { const d = new Date(`${k}T12:00:00`); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
