// Game flow rules, kept free of DOM so they can be tested.
// A "round" is one group of four planets: the daily one, or one endless round.
import { generateDay } from './generator.js';
import { resolveLoreUnlocks } from './lore.js';
import { CONTENT } from './content/index.js';

export function startDaily(todayKey, store) {
  const prior = store.history()[todayKey];
  return { mode: 'daily', seedKey: todayKey, planets: generateDay(todayKey), picked: prior ? prior.slot : null };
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
    const run = { mode: 'endless', runId, round: saved.round, tally: { ...saved.tally }, results };
    return Object.assign(run, endlessRound(run), { picked: saved.picked });
  }
  const run = { mode: 'endless', runId, round: 0, tally: { played: 0, survived: 0 }, results: [] };
  Object.assign(run, endlessRound(run));
  store.saveEndless(run);
  return run;
}

function endlessRound(run) {
  const seedKey = `endless:${run.runId}:${run.round}`;
  return { seedKey, planets: generateDay(seedKey), picked: null };
}

/** Advances an endless run in place to its next round and returns it. */
export function nextEndlessRound(run, store) {
  run.round++;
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
 * Returns { fate, newLore, newIncident, newRare, fresh }: fresh is true only when this call recorded a
 * new pick; newIncident is the killer's id when this pick recorded a first-time death, else null.
 */
export function commitPick(round, slot, store, content = CONTENT) {
  if (round.mode === 'daily' && round.picked == null) {
    const prior = store.history()[round.seedKey];   // picked in another tab meanwhile
    if (prior) round.picked = prior.slot;
  }
  if (round.picked != null) return { fate: round.planets[round.picked].fate, newLore: [], newIncident: null, newRare: null, fresh: false };
  round.picked = slot;
  const fate = round.planets[slot].fate;
  if (round.mode === 'daily') {
    store.recordPlay(round.seedKey, { slot, survived: fate.survived, deathDay: fate.survived ? null : fate.day });
  } else {
    round.tally.played++;
    if (fate.survived) round.tally.survived++;
    (round.results || (round.results = [])).push(!!fate.survived);
    store.saveEndless(round);
    if (round.tally.survived > endlessBest(store)) store.setSetting('endlessBest', round.tally.survived);
  }
  const newLore = store.unlock(resolveLoreUnlocks([round.planets[slot]], store.codex(), content.codex));
  const p = round.planets[slot];
  const date = round.mode === 'daily' ? round.seedKey : round.runId;
  let newIncident = null;
  if (!fate.survived && fate.causeId) {
    const text = fate.line.replace(/^Day \d+: /, '');
    if (store.recordDeath(fate.causeId, { text, name: p.name, date, day: fate.day, mode: round.mode })) newIncident = fate.causeId;
  }
  const newRare = p.rare && store.recordRare(p.rare.id, { date, name: p.name, survived: fate.survived }) ? p.rare.id : null;
  return { fate, newLore, newIncident, newRare, fresh: true };
}
