// Calendar-day helpers. Keys are local dates 'YYYY-MM-DD'; arithmetic is done
// in UTC on the key itself so DST shifts never skip or repeat a day.

export const LAUNCH_KEY = '2026-12-16';
const pad = n => String(n).padStart(2, '0');

export function localDateKey(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function keyToUTC(key) {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function addDays(key, n) {
  const t = new Date(keyToUTC(key) + n * 86400000);
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

export function daysBetween(a, b) {
  return Math.round((keyToUTC(b) - keyToUTC(a)) / 86400000);
}

export function dayNumber(key) {
  return daysBetween(LAUNCH_KEY, key) + 1;
}

export function msUntilLocalMidnight(d = new Date()) {
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  return next - d;
}
