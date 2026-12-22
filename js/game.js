// Game flow rules, kept free of DOM so they can be tested.
// A "round" is one group of four planets: the daily one, or one endless round.
import { generateDay } from './generator.js';
import { resolveLoreUnlocks } from './lore.js';
import { CONTENT } from './content/index.js';
import { dailySurveyor, crewSurveyor, classOf, traitsOf, traitSign } from './surveyor.js';

/** The daily round: the day's four planets, played by the day's surveyor (null before charactersFrom). */
export function startDaily(todayKey, store) {
  const prior = store.history()[todayKey];
  const surveyor = dailySurveyor(todayKey);
  return { mode: 'daily', seedKey: todayKey, surveyor, planets: generateDay(todayKey, CONTENT, { surveyor }), picked: prior ? prior.slot : null };
}

// The endless crew: which surveyor of the day's run is playing (n, from 0), their own tally,
// the random traits learned so far, and whether they were just lost (the next round sends the
// next one). A missing or corrupt crew reads as the run's first surveyor.
const freshCrew = () => ({ n: 0, rounds: 0, survived: 0, known: [], lost: false });
function readCrew(c) {
  const ok = c && typeof c === 'object' && Number.isInteger(c.n) && c.n >= 0 && Number.isInteger(c.rounds) && c.rounds >= 0
    && Number.isInteger(c.survived) && c.survived >= 0 && Array.isArray(c.known);
  return ok ? { n: c.n, rounds: c.rounds, survived: c.survived, known: c.known.filter(t => typeof t === 'string'), lost: c.lost === true } : freshCrew();
}

/**
 * Starts an endless run, or resumes the one saved today. runId is the date key, so a
 * day's sequence of rounds is shared by all players; a run saved on another day is dropped.
 * run.results holds each picked round's outcome (true = survived), oldest first; a run saved
 * before results were kept resumes with only the rounds played since.
 */
export function startEndless(runId, store) {
  const saved = store.endless();
  if (saved && saved.runId === runId) {
    const results = Array.isArray(saved.results) ? saved.results.filter(x => typeof x === 'boolean') : [];
    const run = { mode: 'endless', runId, round: saved.round, tally: { ...saved.tally }, results, crew: readCrew(saved.crew) };
    return Object.assign(run, endlessRound(run), { picked: saved.picked });
  }
  const run = { mode: 'endless', runId, round: 0, tally: { played: 0, survived: 0 }, results: [], crew: freshCrew() };
  Object.assign(run, endlessRound(run));
  store.saveEndless(run);
  return run;
}

function endlessRound(run) {
  const seedKey = `endless:${run.runId}:${run.round}`;
  const surveyor = crewSurveyor(run.runId, run.crew.n);
  return { seedKey, surveyor, planets: generateDay(seedKey, CONTENT, { surveyor }), picked: null };
}

/** Advances an endless run in place to its next round and returns it. After a death, Brightwell sends the next surveyor. */
export function nextEndlessRound(run, store) {
  run.round++;
  if (!run.crew) run.crew = freshCrew();
  if (run.crew.lost) run.crew = { ...freshCrew(), n: run.crew.n + 1 };
  Object.assign(run, endlessRound(run));
  store?.saveEndless(run);
  return run;
}

/** The most rounds survived in one day's endless run, all time (setting `endlessBest`). */
export const endlessBest = store => {
  const b = store.getSetting('endlessBest', 0);
  return Number.isInteger(b) && b > 0 ? b : 0;
};

/**
 * Commits a pick. Daily picks are written to history exactly once; endless picks
 * update the run tally and results (and the best run), which are saved so a reload resumes the run. Lore from the
 * picked planet unlocks, whether you lived or died; the other three unlock nothing.
 * A death on the picked planet goes in the Incident Register; a picked rare world is collected.
 * Returns { fate, newLore, newIncident, newRare, fresh, surveyorChanged, newTraits }: fresh is true only when
 * this call recorded a new pick; newIncident is the killer's id when this pick recorded a first-time death,
 * else null. In endless, a death puts the surveyor in the crew memorial and the next round sends a new one
 * (surveyorChanged); newTraits are the random traits this pick taught you (the daily shows them all).
 */
export function commitPick(round, slot, store, content = CONTENT) {
  if (round.mode === 'daily' && round.picked == null) {
    const prior = store.history()[round.seedKey];   // picked in another tab meanwhile
    if (prior) round.picked = prior.slot;
  }
  if (round.picked != null) return { fate: round.planets[round.picked].fate, newLore: [], newIncident: null, newRare: null, fresh: false, surveyorChanged: false, newTraits: [] };
  round.picked = slot;
  const fate = round.planets[slot].fate;
  const as = round.surveyor ? round.surveyor.classId : null;
  let newTraits = [], surveyorChanged = false;
  if (round.mode === 'daily') {
    store.recordPlay(round.seedKey, { slot, survived: fate.survived, deathDay: fate.survived ? null : fate.day, as });
  } else {
    round.tally.played++;
    if (fate.survived) round.tally.survived++;
    (round.results || (round.results = [])).push(!!fate.survived);
    if (!round.crew) round.crew = freshCrew();
    const crew = round.crew;
    crew.rounds++;
    if (fate.survived) crew.survived++;
    if (round.surveyor) {
      // A random trait is learned the first time it matters on your own pick.
      const fixed = round.surveyor.traits[0];
      newTraits = [...new Set((fate.explain.traits || []).map(t => t.id))].filter(id => id !== fixed && round.surveyor.traits.includes(id) && !crew.known.includes(id));
      crew.known.push(...newTraits);
      if (!fate.survived) {
        crew.lost = true;
        surveyorChanged = true;
        store.addCrew(memorialEntry(round, fate));
      }
    }
    store.saveEndless(round);
    if (round.tally.survived > endlessBest(store)) store.setSetting('endlessBest', round.tally.survived);
  }
  const newLore = store.unlock(resolveLoreUnlocks([round.planets[slot]], store.codex(), content.codex));
  const p = round.planets[slot];
  const date = round.mode === 'daily' ? round.seedKey : round.runId;
  let newIncident = null;
  if (!fate.survived && fate.causeId) {
    const text = fate.line.replace(/^Day \d+: /, '');
    if (store.recordDeath(fate.causeId, { text, name: p.name, date, day: fate.day, mode: round.mode, as })) newIncident = fate.causeId;
  }
  const newRare = p.rare && store.recordRare(p.rare.id, { date, name: p.name, survived: fate.survived }) ? p.rare.id : null;
  return { fate, newLore, newIncident, newRare, fresh: true, surveyorChanged, newTraits };
}

/**
 * What the crew memorial keeps of a fallen endless surveyor: a snapshot (names and blurbs are
 * copied, so new content never rewrites them), with the random traits never learned left unnamed.
 */
export function memorialEntry(run, fate) {
  const s = run.surveyor;
  const known = new Set([s.traits[0], ...run.crew.known]);
  const cls = classOf(s);
  return {
    key: `${run.runId}#${run.crew.n}`, date: run.runId, n: run.crew.n, name: s.name, classId: s.classId,
    className: cls ? cls.name : s.classId, look: s.look, years: run.crew.survived,
    traits: traitsOf(s).map(t => (known.has(t.id) ? { id: t.id, name: t.name, blurb: t.blurb, sign: traitSign(t) } : { id: null, name: null, blurb: null })),
    line: fate.line, planet: run.planets[run.picked].name,
  };
}
