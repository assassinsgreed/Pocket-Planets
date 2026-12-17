// The crew poll: how many players picked each of a day's four planets, counted in
// Firestore through its REST API (no SDK). Fun statistics: a pick that fails to send is
// simply not counted, and nothing here retries. fetch is injectable for the tests.
import { POLL_CONFIG } from './poll-config.js';

export const pollConfigured = (config = POLL_CONFIG) => !!(config.projectId && config.apiKey);

const docsPath = c => `projects/${c.projectId}/databases/${c.databaseId}/documents`;
const API = 'https://firestore.googleapis.com/v1';

/** Whole-number percentages summing to exactly 100 (largest remainder; ties to the lower slot). */
export function percentages(counts) {
  const total = counts.reduce((a, b) => a + b, 0);
  if (!total) return counts.map(() => 0);
  const exact = counts.map(n => (n * 100) / total);
  const out = exact.map(Math.floor);
  let left = 100 - out.reduce((a, b) => a + b, 0);
  const order = exact.map((x, i) => i).sort((a, b) => (exact[b] - out[b]) - (exact[a] - out[a]) || a - b);
  for (const i of order) { if (left <= 0) break; out[i]++; left--; }
  return out;
}

/** A Firestore document ({ fields: { p0: { integerValue: "12" } } }) to [n0, n1, n2, n3]. */
export function parsePollDoc(json) {
  const fields = json && typeof json === 'object' && json.fields && typeof json.fields === 'object' ? json.fields : {};
  return [0, 1, 2, 3].map(i => {
    const f = fields[`p${i}`] || {};
    const raw = f.integerValue;
    // The rules only allow whole numbers, but a decimal that slipped in (1.0) still counts.
    const n = typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : f.doubleValue;
    return Number.isSafeInteger(n) && n >= 0 ? n : 0;
  });
}

/** Adds one to the day's count for this slot. Never rejects. */
export async function sendPick(day, slot, { fetch = globalThis.fetch, config = POLL_CONFIG } = {}) {
  if (!pollConfigured(config)) return;
  // Set-with-merge, as the SDK sends it: an empty update plus the increment, which also
  // creates the day's document when this is its first pick.
  const body = { writes: [{
    update: { name: `${docsPath(config)}/polls/${day}`, fields: {} },
    updateMask: { fieldPaths: [] },
    updateTransforms: [{ fieldPath: `p${slot}`, increment: { integerValue: '1' } }],
  }] };
  try {
    const res = await fetch(`${API}/${docsPath(config)}:commit?key=${encodeURIComponent(config.apiKey)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  } catch (e) { console.warn('poll: pick not sent', e); }
}

/** The day's counts, [n0..n3]. A day nobody has picked yet (404) is all zeros; any other failure rejects. */
export async function fetchPoll(day, { fetch = globalThis.fetch, config = POLL_CONFIG, timeoutMs = 8000 } = {}) {
  if (!pollConfigured(config)) throw new Error('poll: not configured');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${API}/${docsPath(config)}/polls/${day}?key=${encodeURIComponent(config.apiKey)}`, { signal: ctrl.signal });
    if (res.status === 404) return [0, 0, 0, 0];
    if (!res.ok) throw new Error(`poll: HTTP ${res.status}`);
    return parsePollDoc(await res.json());
  } finally { clearTimeout(timer); }
}
