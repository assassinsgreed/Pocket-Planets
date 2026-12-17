import { test, assert, assertEq } from './harness.js';
import { bodyScale, buildTextures, PATTERNS } from '../js/render/texture.js';
import { hashString } from '../js/rng.js';
import { CONTENT } from '../js/content/index.js';

const vis = (o = {}) => ({ seed: 1234, palette: ['#102030', '#405060', '#a0b0c0'], pattern: 'continents', ...o });

test('texture: 64x32 RGBA and deterministic', () => {
  const a = buildTextures(vis()), b = buildTextures(vis());
  assertEq([a.surface.width, a.surface.height, a.surface.data.length], [64, 32, 64 * 32 * 4]);
  assertEq(Array.from(a.surface.data.slice(0, 400)), Array.from(b.surface.data.slice(0, 400)));
});
test('texture: different seeds differ', () => {
  const a = buildTextures(vis()).surface.data, b = buildTextures(vis({ seed: 99 })).surface.data;
  assert(a.some((v, i) => v !== b[i]));
});
test('body scale: 85–115%, fixed per seed, and actually varies', () => {
  const s = Array.from({ length: 500 }, (_, i) => bodyScale({ seed: hashString('planet-' + i) }));
  assert(s.every(x => x >= 0.85 && x <= 1.15), 'out of range');
  assert(Math.min(...s) < 0.88 && Math.max(...s) > 1.12, 'spread too narrow');
  assertEq(bodyScale({ seed: 1234 }), bodyScale({ seed: 1234 }));
});
test('texture: every pattern used by content is implemented', () => {
  for (const w of CONTENT.worlds) assert(PATTERNS.includes(w.visual.pattern), `${w.id}: ${w.visual.pattern}`);
});
test('texture: glow sets emissive alpha on some texels, none without glow', () => {
  const lit = buildTextures(vis({ pattern: 'cracks', glow: '#ff6000' })).surface.data;
  const dark = buildTextures(vis({ pattern: 'cracks' })).surface.data;
  let litCount = 0, darkCount = 0;
  for (let i = 3; i < lit.length; i += 4) { if (lit[i] > 0) litCount++; if (dark[i] > 0) darkCount++; }
  assert(litCount > 20, `only ${litCount} emissive texels`); assertEq(darkCount, 0);
});
test('texture: clouds only when requested', () => {
  assertEq(buildTextures(vis()).clouds, null);
  const c = buildTextures(vis({ clouds: 0.6 })).clouds;
  assert(c && c.width === 64);
  let covered = 0; for (let i = 3; i < c.data.length; i += 4) if (c.data[i] > 0) covered++;
  assert(covered > 300 && covered < 64 * 32, `cloud cover ${covered}`);
});
test('texture: every pattern produces visible variation', () => {
  for (const pattern of PATTERNS) {
    const d = buildTextures(vis({ pattern })).surface.data;
    const colours = new Set(); for (let i = 0; i < d.length; i += 4) colours.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]);
    assert(colours.size >= 3, `${pattern} has ${colours.size} colours`);
  }
});
