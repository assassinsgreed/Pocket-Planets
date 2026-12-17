// Personal stats from the daily history. Only daily plays count; endless never writes here.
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
