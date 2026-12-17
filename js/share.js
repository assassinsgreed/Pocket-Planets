export const ROMAN = ['I', 'II', 'III', 'IV'];

/** The result as text. `name` (the planet) and `modifier` (the day's, a title) are optional. */
export function shareText({ dayNo, slot, survived, deathDay, streak, rate, url, name = null, modifier = null, rare = null }) {
  const outcome = survived ? '✅ survived 365 days' : `❌ died on day ${deathDay}`;
  const picked = name ? `Picked ${ROMAN[slot]} (${name})` : `Picked ${ROMAN[slot]}`;
  const mod = modifier ? `\n★ ${modifier}` : '';
  const rareLine = rare ? `\n🌟 Rare world: ${rare}` : '';
  return `Pocket Planets #${dayNo} 🪐\n${picked} → ${outcome}${rareLine}${mod}\nStreak ${streak} · ${rate}% overall\n${url}`;
}
