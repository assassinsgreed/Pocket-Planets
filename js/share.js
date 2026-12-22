// Sharing never says which planet you picked: everyone gets the same four each day,
// so a share is only how far into the year you got.
export const ROMAN = ['I', 'II', 'III', 'IV'];

/** The year as 12 months: 'live' for each month lived, 'dead' for the month you died in, then 'none'. */
export function yearRow(survived, deathDay) {
  if (survived) return Array(12).fill('live');
  const dead = Math.min(11, Math.floor((deathDay - 1) / 365 * 12));
  return Array.from({ length: 12 }, (_, i) => (i < dead ? 'live' : i === dead ? 'dead' : 'none'));
}

const EMOJI = { live: '🟩', dead: '🟥', none: '⬛' };

/** The result as text. `modifier` (the day's, a title) and `as` (the day's surveyor class, the same for everyone) are optional. */
export function shareText({ dayNo, survived, deathDay, streak, rate, url, modifier = null, as = null }) {
  const row = yearRow(survived, deathDay).map(c => EMOJI[c]).join('');
  const outcome = `${survived ? 'survived 365 days' : `died on day ${deathDay}`}${as ? ` as the ${as}` : ''}`;
  const mod = modifier ? `\n★ ${modifier}` : '';
  return `Pocket Planets #${dayNo} 🪐\n${row} ${outcome}${mod}\nStreak ${streak} · ${rate}% overall\n${url}`;
}
