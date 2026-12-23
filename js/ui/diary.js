// The diary stage's pure part: the year track.
// The track shows how far you have come, never how far there is to go: a tick for each entry
// read so far, and none for one still to come (the last tick of a fatal year is its death day).

/**
 * Ticks for the entries read so far, `seen` of them.
 * @param {{ day: number }[]} log
 * @param {number} seen
 * @returns {{ day: number, pct: number, at: boolean }[]} pct: where on the track (0–100); at: the latest
 */
export function trackTicks(log, seen) {
  const n = Math.max(0, Math.min(seen, log.length));
  return log.slice(0, n).map((e, i) => ({ day: e.day, pct: Math.max(0, Math.min(100, ((e.day - 1) / 364) * 100)), at: i === n - 1 }));
}
