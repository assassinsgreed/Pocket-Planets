// Tiny in-browser test runner. Tests register with test(); run() executes them.
const tests = [];
export function test(name, fn) { tests.push({ name, fn }); }
export function assert(cond, msg = 'assertion failed') { if (!cond) throw new Error(msg); }
export function assertEq(a, b, msg = '') {
  const sa = JSON.stringify(a), sb = JSON.stringify(b);
  if (sa !== sb) throw new Error(`${msg} expected ${sb} got ${sa}`);
}
export async function run() {
  const out = document.getElementById('results');
  let passed = 0, failed = 0;
  const lines = [];
  for (const t of tests) {
    try { await t.fn(); passed++; lines.push(`PASS ${t.name}`); }
    catch (e) { failed++; lines.push(`FAIL ${t.name}\n     ${e && e.message}`); }
  }
  lines.push(failed ? `SUMMARY FAIL ${failed} failed, ${passed} passed` : `SUMMARY ALL PASS ${passed}`);
  out.textContent = lines.join('\n');
  document.title = failed ? `FAIL ${failed}` : `PASS ${passed}`;
  return { passed, failed };
}
