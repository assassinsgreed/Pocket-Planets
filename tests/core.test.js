import { test, assert, assertEq } from './harness.js';
import { createRng, hashString } from '../js/rng.js';
import { localDateKey, addDays, daysBetween, dayNumber, msUntilLocalMidnight } from '../js/date.js';

test('rng: same seed gives same sequence', () => {
  const a = createRng('2026-12-16'), b = createRng('2026-12-16');
  for (let i = 0; i < 10; i++) assertEq(a.next(), b.next());
});
test('rng: different seeds differ', () => {
  assert(createRng('x').next() !== createRng('y').next());
});
test('rng: fork labels give independent streams', () => {
  const r = createRng(42);
  assert(r.fork('a').next() !== r.fork('b').next());
  assertEq(createRng(42).fork('a').next(), createRng(42).fork('a').next());
});
test('rng: int is inclusive and in range', () => {
  const r = createRng(1); const seen = new Set();
  for (let i = 0; i < 500; i++) { const v = r.int(2, 4); assert(v >= 2 && v <= 4); seen.add(v); }
  assertEq([...seen].sort(), [2, 3, 4]);
});
test('rng: weighted respects zero weights', () => {
  const r = createRng(7);
  for (let i = 0; i < 200; i++) assertEq(r.weighted([{ w: 0, v: 'a' }, { w: 1, v: 'b' }], x => x.w).v, 'b');
});
test('rng: shuffle returns a permutation copy', () => {
  const arr = [1, 2, 3, 4, 5]; const s = createRng(3).shuffle(arr);
  assertEq(arr, [1, 2, 3, 4, 5]); assertEq([...s].sort(), [1, 2, 3, 4, 5]);
});
test('hashString is a stable uint32', () => {
  assertEq(hashString('abc'), hashString('abc'));
  assert(hashString('abc') >>> 0 === hashString('abc'));
});
test('date: localDateKey uses local fields late at night', () => {
  assertEq(localDateKey(new Date(2026, 11, 16, 23, 30)), '2026-12-16');
  assertEq(localDateKey(new Date(2026, 0, 5, 0, 10)), '2026-01-05');
});
test('date: addDays across year and DST boundaries', () => {
  assertEq(addDays('2026-12-31', 1), '2027-01-01');
  assertEq(addDays('2027-03-14', -1), '2027-03-13');
  assertEq(addDays('2027-03-13', 2), '2027-03-15');
  assertEq(addDays('2024-02-28', 1), '2024-02-29');
});
test('date: daysBetween', () => {
  assertEq(daysBetween('2026-12-30', '2027-01-02'), 3);
  assertEq(daysBetween('2027-01-02', '2026-12-30'), -3);
});
test('date: dayNumber counts from launch', () => {
  assertEq(dayNumber('2026-12-16'), 1);
  assertEq(dayNumber('2027-01-15'), 31);
});
test('date: msUntilLocalMidnight', () => {
  assertEq(msUntilLocalMidnight(new Date(2026, 11, 16, 23, 59, 0)), 60000);
});
