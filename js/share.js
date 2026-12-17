export const ROMAN = ['I', 'II', 'III', 'IV'];

export function shareText({ dayNo, slot, survived, deathDay, streak, rate, url }) {
  const outcome = survived ? '✅ survived 365 days' : `❌ died on day ${deathDay}`;
  return `Pocket Planets #${dayNo} 🪐\nPicked ${ROMAN[slot]} → ${outcome}\nStreak ${streak} · ${rate}% overall\n${url}`;
}
