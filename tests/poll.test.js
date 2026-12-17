import { test, assert, assertEq } from './harness.js';
import { percentages, parsePollDoc, sendPick, fetchPoll, pollConfigured } from '../js/poll.js';

const CFG = { projectId: 'proj', databaseId: 'db-x', apiKey: 'KEY' };
const BASE = 'https://firestore.googleapis.com/v1/projects/proj/databases/db-x/documents';
const res = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

test('poll: percentages sum to 100 (largest remainder)', () => {
  assertEq(percentages([1, 1, 1, 0]), [34, 33, 33, 0]);
  assertEq(percentages([491, 144, 362, 207]), [41, 12, 30, 17]);
  assertEq(percentages([0, 0, 5, 0]), [0, 0, 100, 0]);
  assertEq(percentages([0, 0, 0, 0]), [0, 0, 0, 0]);
});
test('poll: parsePollDoc reads integerValue strings, junk is 0', () => {
  assertEq(parsePollDoc({ fields: { p0: { integerValue: '12' }, p2: { integerValue: '3' } } }), [12, 0, 3, 0]);
  assertEq(parsePollDoc({ fields: { p0: { integerValue: 'abc' }, p1: { integerValue: '-4' }, p3: { stringValue: '9' } } }), [0, 0, 0, 0]);
  assertEq(parsePollDoc(null), [0, 0, 0, 0]);
  assertEq(parsePollDoc({}), [0, 0, 0, 0]);
});
test('poll: parsePollDoc also reads whole-number doubleValue counts', () => {
  assertEq(parsePollDoc({ fields: { p0: { doubleValue: 3 }, p1: { doubleValue: 2.5 }, p2: { doubleValue: -1 }, p3: { integerValue: '4' } } }), [3, 0, 0, 4]);
});
test('poll: pollConfigured needs projectId and apiKey', () => {
  assert(pollConfigured(CFG));
  assert(!pollConfigured({ ...CFG, apiKey: '' }));
  assert(!pollConfigured({ ...CFG, projectId: '' }));
});
test('poll: sendPick posts one increment transform', async () => {
  const calls = [];
  await sendPick('2026-12-17', 2, { config: CFG, fetch: async (url, init) => { calls.push({ url, init }); return res(200, {}); } });
  assertEq(calls.length, 1);
  assertEq(calls[0].url, `${BASE}:commit?key=KEY`);
  assertEq(calls[0].init.method, 'POST');
  // The SDK's set-with-merge shape: creates the day's document if it doesn't exist yet.
  assertEq(JSON.parse(calls[0].init.body), { writes: [{
    update: { name: 'projects/proj/databases/db-x/documents/polls/2026-12-17', fields: {} },
    updateMask: { fieldPaths: [] },
    updateTransforms: [{ fieldPath: 'p2', increment: { integerValue: '1' } }] }] });
});
test('poll: sendPick swallows failures and skips when unconfigured', async () => {
  await sendPick('2026-12-17', 0, { config: CFG, fetch: async () => { throw new Error('offline'); } });
  await sendPick('2026-12-17', 0, { config: CFG, fetch: async () => res(429, {}) });
  let called = false;
  await sendPick('2026-12-17', 0, { config: { ...CFG, apiKey: '' }, fetch: async () => { called = true; return res(200, {}); } });
  assert(!called);
});
test('poll: fetchPoll reads the day doc; 404 is zeros', async () => {
  let url;
  const got = await fetchPoll('2026-12-17', { config: CFG, fetch: async u => { url = u; return res(200, { fields: { p1: { integerValue: '5' } } }); } });
  assertEq(url, `${BASE}/polls/2026-12-17?key=KEY`);
  assertEq(got, [0, 5, 0, 0]);
  assertEq(await fetchPoll('2026-12-17', { config: CFG, fetch: async () => res(404, {}) }), [0, 0, 0, 0]);
});
test('poll: fetchPoll rejects on 429, network error, timeout, unconfigured', async () => {
  const rejects = async p => { try { await p; return false; } catch { return true; } };
  assert(await rejects(fetchPoll('d', { config: CFG, fetch: async () => res(429, {}) })), '429');
  assert(await rejects(fetchPoll('d', { config: CFG, fetch: async () => { throw new Error('x'); } })), 'network');
  assert(await rejects(fetchPoll('d', { config: CFG, timeoutMs: 20,
    fetch: (u, init) => new Promise((_, rej) => init.signal.addEventListener('abort', () => rej(new Error('aborted')))) })), 'timeout');
  assert(await rejects(fetchPoll('d', { config: { ...CFG, apiKey: '' }, fetch: async () => res(200, {}) })), 'unconfigured');
});
