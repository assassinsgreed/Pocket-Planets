import { test, assert, assertEq } from './harness.js';
import { bodyScale, buildTextures, PATTERNS } from '../js/render/texture.js';
import { hashString } from '../js/rng.js';
import { CONTENT } from '../js/content/index.js';
import { FEATURES, PAINTED, PROPS, STILL, MAX_TRIS, propModels, featureLevels } from '../js/render/features.js';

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
    const models = propModels(v, 3, true);
    assertEq(models.map(m => m.name), [name]);
    for (const { a, b, c } of [...models[0].tris, ...models[0].outline]) for (const p of [a, b, c]) {
      const r = Math.hypot(...p);
      // Drawn at 0.85 x up to 1.15 body scale; the view is 1.6 tall from the centre.
      assert(r > 0.85 && r * 0.85 * 1.15 < 1.5, `${name}: vertex at radius ${r.toFixed(2)}`);
    }
    if (!STILL.includes(name)) assert(JSON.stringify(propModels(v, 0)) !== JSON.stringify(propModels(v, 5)), `${name} is still`);
  }
});
test('features: every prop is a low-poly model of at most MAX_TRIS triangles, with unit face normals', () => {
  for (let seed = 1; seed < 20; seed++) for (const name of PROPS) for (const t of [0, 2.5]) {
    const [m] = propModels(vis({ seed, features: [feat(name)] }), t, true);
    assert(m.tris.length > 8 && m.tris.length <= MAX_TRIS, `${name}: ${m.tris.length} triangles`);
    assert(m.outline.length > 0, `${name}: no outline`);
    for (const { n } of m.tris) assert(Math.abs(Math.hypot(...n) - 1) < 1e-6, `${name}: bad normal`);
  }
});
test('features: prop face normals are perpendicular to their faces', () => {
  const d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => a.map((v, j) => v - b[j]);
  for (const name of PROPS) for (const { a, b, c, n } of propModels(vis({ features: [feat(name)] }), 1, true)[0].tris) {
    assert(Math.abs(d(n, sub(b, a))) < 1e-9 && Math.abs(d(n, sub(c, a))) < 1e-9, `${name}: normal not perpendicular`);
  }
});

import { SHIP_MODELS, MAX_SHIP_TRIS, createShips, stepShips, drawShip } from '../js/render/ships.js';
import { orbitLayout, orbitPositions } from '../js/ui/orbits.js';

test('ships: every model stays within the triangle budget', () => {
  for (const m of SHIP_MODELS) assert(m.tris.length > 0 && m.tris.length <= MAX_SHIP_TRIS, `${m.name}: ${m.tris.length} tris`);
});
test('ships: fly for minutes without entering the sun or a planet, and keep moving', () => {
  for (const width of [360, 900]) {
    const layout = orbitLayout(width);
    const obs = t => [{ x: layout.cx, y: layout.cy, r: layout.sunR + 6 },
      ...orbitPositions(layout, 1, t).map(p => ({ x: p.x, y: p.y, r: layout.planetR * 1.15 }))];
    const ships = createShips('test', 3, layout.w, layout.h, obs(0));
    const start = ships.map(s => [s.x, s.y]);
    let worst = Infinity, t = 0, seen = 0;
    for (let i = 0; i < 60 * 240; i++) {
      t += 1 / 60;
      const o = obs(t);
      stepShips(ships, 1 / 60, layout.w, layout.h, o);
      for (const s of ships) if (!(s.away > 0)) {
        seen++;
        for (const b of o) worst = Math.min(worst, Math.hypot(s.x - b.x, s.y - b.y) - b.r);
      }
    }
    assert(seen > 0, 'ships were never on the map');
    assert(worst >= 0, `a ship went ${(-worst).toFixed(1)}px inside an obstacle at width ${width}`);
    assert(ships.some((s, i) => Math.hypot(s.x - start[i][0], s.y - start[i][1]) > 20), 'ships did not move');
  }
});
test('ships: draw some opaque pixels in every heading', () => {
  const img = { width: 24, height: 24, data: new Uint8ClampedArray(24 * 24 * 4) };
  const [ship] = createShips('draw', 3, 600, 400);
  for (const m of SHIP_MODELS) for (let a = -3; a <= 3; a += 0.5) {
    Object.assign(ship, { model: m, heading: a, bank: 0.3 });
    drawShip(img, ship, 1, 0);
    let n = 0;
    for (let i = 3; i < img.data.length; i += 4) n += img.data[i] ? 1 : 0;
    assert(n >= 4, `${m.name} at ${a}: only ${n} pixels`);
  }
});

import { cometRock, createComet, stepComet, drawRock, closest, COMET_GAP } from '../js/render/comet.js';
import { createRng } from '../js/rng.js';

test('comet: crosses the map clear of the sun, then its tail fades and it is gone', () => {
  for (const width of [360, 900]) {
    const layout = orbitLayout(width);
    const sun = { x: layout.cx, y: layout.cy, r: layout.sunR };
    const rng = createRng(`comet-test:${width}`);
    for (let n = 0; n < 40; n++) {
      const c = createComet(rng, layout.w, layout.h, sun);
      assert(closest(c, sun) >= sun.r + 20, `comet ${n} grazes the sun at width ${width}`);
      let on = 0, t = 0;
      while (stepComet(c, 1 / 60, sun)) {
        t += 1 / 60;
        if (c.x >= 0 && c.y >= 0 && c.x <= layout.w && c.y <= layout.h) on++;
        assert(t < 12, `comet ${n} never left`);
      }
      assert(on > 20, `comet ${n} hardly crossed the map (${on} frames)`);
      assert(t > 1 && t < 8, `comet ${n} took ${t.toFixed(1)}s`);
    }
  }
  assert(COMET_GAP[0] === 45 && COMET_GAP[1] === 120);
});
test('comet: the rock is low-poly and draws opaque pixels as it tumbles', () => {
  const rng = createRng('rock');
  const rock = cometRock(rng);
  assert(rock.length === 20, `${rock.length} tris`);
  const c = { rock, axis: [0.3, 0.8, 0.5].map(v => v / Math.hypot(0.3, 0.8, 0.5)), spin: 0 };
  const img = { width: 16, height: 16, data: new Uint8ClampedArray(16 * 16 * 4) };
  for (let a = 0; a < 6.3; a += 0.7) {
    c.spin = a;
    drawRock(img, c, 1, 0);
    let n = 0;
    for (let i = 3; i < img.data.length; i += 4) n += img.data[i] ? 1 : 0;
    assert(n >= 12, `spin ${a}: only ${n} pixels`);
  }
});

// ── Abstract world shapes ────────────────────────────────────────────────────
import { SHAPES, SHAPE_EXTENT, shapeModel } from '../js/render/shapes.js';
import { renderSoft } from '../js/render/soft.js';
import { createGLRenderer } from '../js/render/gl.js';

const finite = v => v.every(Number.isFinite);
test('shapes: every shape is finite triangles inside the frame, at any time', () => {
  for (const shape of SHAPES) for (const t of [0, 7.3, 120]) {
    const m = shapeModel(vis({ shape, seed: 99 }), t);
    // The puzzle cube and the wreck are all flat-coloured pieces; the rest wear the planet's texture.
    if (['puzzle', 'hulk'].includes(shape)) assert(m.flat.length >= 100, `${shape}: ${m.flat.length} flat triangles`);
    else assert(m.tex.length >= 20, `${shape}: ${m.tex.length} textured triangles`);
    assert(m.tex.length + m.flat.length <= 1400, `${shape}: ${m.tex.length + m.flat.length} triangles`);
    for (const tr of [...m.tex, ...m.flat]) {
      for (const p of [tr.a, tr.b, tr.c]) assert(finite(p) && Math.hypot(...p) <= SHAPE_EXTENT, `${shape}: point ${p} out of bounds`);
      assert(finite(tr.n), `${shape}: bad normal`);
    }
    for (const tr of m.tex) assert(tr.uv.length === 3 && tr.uv.every(finite), `${shape}: bad uv`);
    for (const tr of m.flat) assert(tr.color.length === 3 && tr.color.every(c => c >= 0 && c <= 1), `${shape}: bad colour`);
  }
});

test('shapes: moving parts move', () => {
  for (const shape of ['mobius', 'railway', 'skyworld', 'beetle', 'flat', 'compass', 'flesh']) {
    const a = shapeModel(vis({ shape }), 0).flat, b = shapeModel(vis({ shape }), 3).flat;
    assert(JSON.stringify(a) !== JSON.stringify(b), `${shape} is still`);
  }
});

test('shapes: the puzzle cube turns one slice a week, and the turns add up', () => {
  const v = vis({ shape: 'puzzle', seed: 7, face: 'jungle', piece: 'corner' });
  const at = t => JSON.stringify(shapeModel(v, t).flat);
  assert(at(0) === at(3), 'the cube moves between turns');
  assert(at(5.5) !== at(3), 'no turn at the end of the week');
  assert(at(6.1) !== at(0), 'a finished turn leaves the cube as it was');
  assert(at(6.1) === at(10), 'a finished turn moves on its own');
  assert(at(12.1) !== at(6.1), 'the second turn undoes the first');
});

const softPixels = visual => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const ctx = c.getContext('2d');
  renderSoft({ key: `t:${visual.shape}:${visual.seed}`, visual }, 0, ctx, true);
  const d = ctx.getImageData(0, 0, 64, 64).data;
  let n = 0, edge = 0;
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (d[(y * 64 + x) * 4 + 3]) { n++; if (x === 0 || y === 0 || x === 63 || y === 63) edge++; }
  return { n, edge };
};
test('shapes: the software renderer draws each shape, inside the canvas', () => {
  for (const shape of SHAPES) {
    const { n, edge } = softPixels(vis({ shape }));
    assert(n > 300, `${shape}: only ${n} pixels`);
    assertEq(edge, 0, `${shape} touches the canvas edge`);
  }
});

test('shapes: the WebGL renderer draws each shape without error', () => {
  const r = createGLRenderer(64);
  if (!r) return;   // no WebGL here: the software path is what runs
  for (const shape of SHAPES) {
    const canvas = r.draw({ key: `gl:${shape}`, visual: vis({ shape }) }, 1.5, true);
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.canvas.width = ctx.canvas.height = 64; ctx.drawImage(canvas, 0, 0);
    const d = ctx.getImageData(0, 0, 64, 64).data;
    let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] ? 1 : 0;
    assert(n > 200, `${shape}: only ${n} pixels in WebGL`);
  }
});

test('shapes: a breathing planet swells and shrinks between 75% and 100% of its size', () => {
  const size = t => Math.max(...shapeModel(vis({ shape: 'breathing', seed: 5 }), t).tex.flatMap(tr => [tr.a, tr.b, tr.c].map(p => Math.hypot(...p))));
  const sizes = Array.from({ length: 60 }, (_, i) => size(i * 0.4));
  const lo = Math.min(...sizes), hi = Math.max(...sizes);
  assert(lo / hi > 0.72 && lo / hi < 0.78, `smallest is ${(100 * lo / hi).toFixed(0)}% of largest`);
});

import { mountPlanet, setMotion, usingWebGL, rendererForTests, drawFrameForTests } from '../js/render/views.js';
// Headless test runs may never fire animation frames, so frames are drawn by hand, with a
// pause after each for events (a lost context is reported as a task). The pause waits for
// the clock itself to move on, as the software renderer draws at most every 90 ms by it.
const pause = async ms => { const t0 = performance.now(); do await new Promise(r => setTimeout(r, 10)); while (performance.now() - t0 < ms); };
const frames = async n => { for (let i = 0; i < n; i++) { drawFrameForTests(); await pause(40); } };
const inked = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] ? 1 : 0; return n; };
const viewPlanet = { key: 'views:test', visual: vis() };

test('views: a lost WebGL context falls back to software, and comes back when restored', async () => {
  const r = rendererForTests();
  if (!r) return;   // no WebGL here
  const ext = r.gl.getExtension('WEBGL_lose_context');
  if (!ext) return;
  setMotion(true);
  const c = document.createElement('canvas');
  document.body.append(c);
  const un = mountPlanet(c, viewPlanet);
  try {
    await frames(3);
    assert(usingWebGL(), 'starts on WebGL');
    ext.loseContext();
    await frames(4);
    c.getContext('2d').clearRect(0, 0, c.width, c.height);
    await frames(10);
    assert(!usingWebGL(), 'switched to software');
    assert(inked(c) > 200, `still drawn after the loss (${inked(c)} pixels)`);
    ext.restoreContext();
    await frames(6);
    assert(usingWebGL(), 'back on WebGL once restored');
    assert(inked(c) > 200, 'drawn after the restore');
  } finally { un(); c.remove(); }
});

test('views: while moving, a hidden planet is drawn once and then left alone', async () => {
  setMotion(true);
  const shown = document.createElement('canvas'), hidden = document.createElement('canvas');
  const box = document.createElement('div');
  box.style.visibility = 'hidden';
  box.append(hidden);
  document.body.append(shown, box);
  const uns = [mountPlanet(shown, viewPlanet), mountPlanet(hidden, viewPlanet)];
  try {
    await frames(3);
    assert(inked(hidden) > 200, 'drawn once, ready to show');
    for (const c of [shown, hidden]) c.getContext('2d').clearRect(0, 0, c.width, c.height);
    await frames(6);
    assert(inked(shown) > 200, 'the shown planet keeps drawing');
    assertEq(inked(hidden), 0, 'the hidden planet is not redrawn');
    box.style.visibility = '';
    await frames(3);
    assert(inked(hidden) > 200, 'drawn again once shown');
  } finally { uns.forEach(u => u()); shown.remove(); box.remove(); }
});

// Dragging a planet in a card turns it: { yaw, pitch } changes the picture, and no turn is
// drawn exactly as before. Both renderers, a round world (with props) and an abstract one.
test('turning: a dragged planet is drawn turned, an unturned one as before', () => {
  const pixels = draw => { const ctx = document.createElement('canvas').getContext('2d'); ctx.canvas.width = ctx.canvas.height = 64; draw(ctx); return ctx.getImageData(0, 0, 64, 64).data; };
  const differ = (a, b) => { let k = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) k++; return k; };
  const round = { key: 'turn:round', visual: vis({ features: [{ name: 'towers' }] }) };
  const shape = { key: 'turn:shape', visual: vis({ shape: SHAPES[0] }) };
  const gl = createGLRenderer(64);
  for (const planet of [round, shape]) {
    const soft = turn => pixels(ctx => renderSoft(planet, 1, ctx, true, turn));
    assertEq(differ(soft(null), soft({ yaw: 0, pitch: 0 })), 0, `${planet.key}: no turn changes nothing (software)`);
    assert(differ(soft(null), soft({ yaw: 1, pitch: 0 })) > 100, `${planet.key}: yaw turns it (software)`);
    assert(differ(soft(null), soft({ yaw: 0, pitch: 0.8 })) > 100, `${planet.key}: pitch tips it (software)`);
    if (!gl) continue;
    const viaGL = turn => pixels(ctx => ctx.drawImage(gl.draw(planet, 1, true, turn), 0, 0));
    assertEq(differ(viaGL(null), viaGL({ yaw: 0, pitch: 0 })), 0, `${planet.key}: no turn changes nothing (WebGL)`);
    assert(differ(viaGL(null), viaGL({ yaw: 1, pitch: 0.8 })) > 100, `${planet.key}: a turn turns it (WebGL)`);
  }
});

// ── Surveyor portraits ──
import { bustModel, drawBust, PORTRAIT_W, PORTRAIT_H } from '../js/render/surveyor.js';
const BUST_CLASSES = CONTENT.surveyors.classes.map(c => c.id);
const LOOK = { skin: 2, suit: 3, hair: 'long', hairColour: 1, propColour: 2 };
test('portrait: every class is a bust of 60–320 triangles', () => {
  for (const c of BUST_CLASSES) for (const hair of ['none', 'short', 'long', 'bun', 'curly', 'crop']) {
    const n = bustModel(c, { ...LOOK, hair }).length;
    assert(n >= 60 && n <= 320, `${c} ${hair}: ${n} triangles`);
  }
});
test('portrait: the same look draws the same pixels, in software, with no game randomness', () => {
  for (const c of BUST_CLASSES) {
    const a = new ImageData(PORTRAIT_W, PORTRAIT_H), b = new ImageData(PORTRAIT_W, PORTRAIT_H);
    drawBust(a, bustModel(c, LOOK), -0.35); drawBust(b, bustModel(c, LOOK), -0.35);
    assertEq(hashString(String(Array.from(a.data))), hashString(String(Array.from(b.data))), c);
    let opaque = 0;
    for (let i = 3; i < a.data.length; i += 4) if (a.data[i]) opaque++;
    assert(opaque > PORTRAIT_W * PORTRAIT_H * 0.3, `${c}: only ${opaque} pixels drawn`);
  }
  const x = new ImageData(PORTRAIT_W, PORTRAIT_H), y = new ImageData(PORTRAIT_W, PORTRAIT_H);
  drawBust(x, bustModel('rep', LOOK)); drawBust(y, bustModel('rep', { ...LOOK, skin: 5 }));
  assert(x.data.some((v, i) => v !== y.data[i]), 'the look changes the picture');
});
