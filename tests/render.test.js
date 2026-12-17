import { test, assert, assertEq } from './harness.js';
import { bodyScale, buildTextures, PATTERNS } from '../js/render/texture.js';
import { hashString } from '../js/rng.js';
import { CONTENT } from '../js/content/index.js';
import { FEATURES, PAINTED, PROPS, propParts, featureLevels } from '../js/render/features.js';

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

const allFrags = () => ['worlds', 'skies', 'quirks', 'life', 'twists'].flatMap(k => CONTENT[k]);
const feat = (name, secret = false) => ({ name, secret });
test('features: every story feature named by content is implemented', () => {
  let n = 0;
  for (const f of allFrags()) for (const name of (f.visual && f.visual.features) || []) { n++; assert(FEATURES.includes(name), `${f.id}: ${name}`); }
  assert(n >= 10, `only ${n} tagged fragments`);
});
test('features: a secret feature is a hint until revealed; any open source makes it full', () => {
  assertEq(featureLevels({ features: [feat('crack', true)] }), { crack: 'hint' });
  assertEq(featureLevels({ features: [feat('crack', true)] }, true), { crack: 'full' });
  assertEq(featureLevels({ features: [feat('crack', true), feat('crack')] }), { crack: 'full' });
});
test('features: painted features change the texture, and hint differs from full', () => {
  const base = buildTextures(vis()).surface.data;
  for (const name of PAINTED) {
    const hint = buildTextures(vis({ features: [feat(name, true)] })).surface.data;
    const full = buildTextures(vis({ features: [feat(name, true)] }), true).surface.data;
    const diff = (a, b) => { let k = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) k++; return k; };
    assert(diff(base, hint) > 0, `${name}: hint draws nothing`);
    if (name === 'webs') assert(diff(base, full) > 0 && diff(base, full) === diff(base, hint), 'webs: no hint version, so both draw in full');
    else assert(diff(base, full) > diff(base, hint), `${name}: full is not bigger than hint`);
  }
});
test('features: props stay near the surface and inside the frame, and moving ones move', () => {
  for (let seed = 1; seed < 60; seed++) for (const name of PROPS) {
    const v = vis({ seed, features: [feat(name), feat('crack')] });
    const parts = propParts(v, 3, true);
    assert(parts.length > 0, `${name}: no parts`);
    for (const { a, b } of parts) for (const p of [a, b]) {
      const r = Math.hypot(...p);
      // Drawn at 0.85 x up to 1.15 body scale; the view is 1.6 tall from the centre.
      assert(r > 0.85 && r * 0.85 * 1.15 < 1.5, `${name}: part at radius ${r.toFixed(2)}`);
    }
    if (name !== 'towers') assert(JSON.stringify(propParts(v, 0)) !== JSON.stringify(propParts(v, 5)), `${name} is still`);
  }
});
