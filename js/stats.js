// Personal stats: computeStats from the daily history (endless never writes there), and
// endlessStats from the endless run in progress.
import { addDays, daysBetween } from './date.js';

export function computeStats(history, todayKey) {
  const keys = Object.keys(history).sort();
  const played = keys.length;
  const wins = keys.filter(k => history[k].survived).length;
  const rate = played ? Math.round((100 * wins) / played) : 0;

  let streak = 0;
  let k = history[todayKey] ? todayKey : addDays(todayKey, -1);
  while (history[k] && history[k].survived) { streak++; k = addDays(k, -1); }

  let best = 0, run = 0, prev = null;
  for (const key of keys) {
    const consecutive = prev && daysBetween(prev, key) === 1;
    run = history[key].survived ? (consecutive ? run + 1 : 1) : 0;
    if (!history[key].survived) run = 0;
    best = Math.max(best, run);
    prev = key;
  }

  const strip = [];
  for (let i = 0; i < 14; i++) { // newest first: today sits at the left of the strip
    const d = history[addDays(todayKey, -i)];
    strip.push(d ? !!d.survived : null);
  }
  return { played, wins, rate, streak, best, strip };
}

/**
 * The endless run's stats, for the same bar as the daily ones: rounds played, survived, the
 * survival rate, the best run (most rounds survived in one day's run, all time) and a strip of
 * the last 14 rounds, newest first. hideCurrent leaves out the round just picked (its diary is
 * being read), so nothing gives the result away.
 * @param {{tally: {played: number, survived: number}, results?: boolean[]}} run
 * @param {number} best the stored best run, from before this pick when hideCurrent is set
 */
export function endlessStats(run, best = 0, { hideCurrent = false } = {}) {
  let { played, survived } = run.tally;
  const results = Array.isArray(run.results) ? run.results.slice() : [];
  if (hideCurrent && played > 0) {
    played--;
    if (results.length && results.pop()) survived--;
  }
  const rate = played ? Math.round((100 * survived) / played) : 0;
  const strip = [];
  for (let i = 0; i < 14; i++) strip.push(i < results.length ? results[results.length - 1 - i] : null);
  return { played, survived, rate, best: Math.max(best, survived), strip };
}
