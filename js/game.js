// Game flow rules, kept free of DOM so they can be tested.
// A "round" is one group of four planets: the daily one, or one endless round.
import { generateDay } from './generator.js';
import { resolveLoreUnlocks } from './lore.js';
import { CONTENT } from './content/index.js';

export function startDaily(todayKey, store) {
  const prior = store.history()[todayKey];
  return { mode: 'daily', seedKey: todayKey, planets: generateDay(todayKey), picked: prior ? prior.slot : null };
}

/** Starts an endless run. runId is the date key, so a day's sequence of rounds is shared by all players. */
export function startEndless(runId, store) {
  const run = { mode: 'endless', runId, round: 0, tally: { played: 0, survived: 0 } };
  return Object.assign(run, endlessRound(run));
}

function endlessRound(run) {
  const seedKey = `endless:${run.runId}:${run.round}`;
  return { seedKey, planets: generateDay(seedKey), picked: null };
}

/** Advances an endless run in place to its next round and returns it. */
export function nextEndlessRound(run) {
  run.round++;
  return Object.assign(run, endlessRound(run));
}

/**
 * Commits a pick. Daily picks are written to history exactly once; endless picks
 * only update the run tally. Lore from all four revealed planets unlocks either way.
 * Returns { fate, newLore }.
 */
export function commitPick(round, slot, store, content = CONTENT) {
  if (round.mode === 'daily' && round.picked == null) {
    const prior = store.history()[round.seedKey];   // picked in another tab meanwhile
    if (prior) round.picked = prior.slot;
  }
  if (round.picked != null) return { fate: round.planets[round.picked].fate, newLore: [] };
  round.picked = slot;
  const fate = round.planets[slot].fate;
  if (round.mode === 'daily') {
    store.recordPlay(round.seedKey, { slot, survived: fate.survived, deathDay: fate.survived ? null : fate.day });
  } else {
    round.tally.played++;
    if (fate.survived) round.tally.survived++;
  }
  const newLore = store.unlock(resolveLoreUnlocks(round.planets, store.codex(), content.codex));
  return { fate, newLore };
}
