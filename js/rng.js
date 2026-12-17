// Deterministic seeded randomness. Everything that must match between players
// flows from these functions.

/** FNV-1a 32-bit hash of a string. */
export function hashString(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function mulberry32(a) {
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** @param {number|string} seed */
export function createRng(seed) {
  const base = typeof seed === 'string' ? hashString(seed) : seed >>> 0;
  const next = mulberry32(base);
  const rng = {
    seed: base,
    next,
    int(min, max) { return min + Math.floor(next() * (max - min + 1)); },
    range(min, max) { return min + next() * (max - min); },
    pick(arr) { return arr[Math.floor(next() * arr.length)]; },
    chance(p) { return next() < p; },
    weighted(arr, weightFn) {
      let total = 0;
      for (const x of arr) total += Math.max(0, weightFn(x));
      if (total <= 0) return undefined;
      let r = next() * total;
      for (const x of arr) {
        r -= Math.max(0, weightFn(x));
        if (r < 0) return x;
      }
      return arr[arr.length - 1];
    },
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    fork(label) { return createRng((base ^ hashString(String(label))) >>> 0); },
  };
  return rng;
}
