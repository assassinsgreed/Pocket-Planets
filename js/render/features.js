// Story features: things drawn on a planet because its story is about them.
// Content names them in visual.features; the generator turns that into
// [{ name, secret }]. A secret feature (from the twist or a hidden quirk) shows
// its faint hint version until the planet is revealed after the year.
//
// Painted features go into the surface texture (texture.js). Props are built
// here as low-poly meshes (see propModels), in planet-local space with the
// surface at radius 1. Both renderers draw their triangles.
import { hashString } from '../rng.js';

export const PAINTED = ['crack', 'sinkhole', 'lights', 'webs'];
export const PROPS = ['towers', 'spider', 'walker', 'flyer', 'wreck'];
// Props that stand still: everything else moves along its path.
export const STILL = ['towers', 'wreck'];
export const FEATURES = [...PAINTED, ...PROPS];

// name -> 'hint' | 'full'. Any non-secret source makes it full.
export function featureLevels(visual, revealed = false) {
  const out = {};
  for (const f of visual.features || []) {
    const lvl = f.secret && !revealed ? 'hint' : 'full';
    if (out[f.name] !== 'full') out[f.name] = lvl;
  }
  return out;
}

export const hasProps = (visual) => (visual.features || []).some(f => PROPS.includes(f.name));

// The planet comes apart along its crack once the split is fully shown.
export const isSplit = (visual, revealed) => featureLevels(visual, revealed).crack === 'full';
export const SPLIT_GAP = 0.07;

// ── small vector helpers ───────────────────────────────────────────────────
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// A seeded stream per planet and feature, so a feature always sits in the same place.
export function featureRng(visual, name) {
  let s = (hashString(`${visual.seed >>> 0}:${name}`) >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// A direction kept away from the poles, so it is usually in view as the planet turns.
export function randomDir(r, maxLat = 0.6) {
  const y = (r() * 2 - 1) * maxLat, a = r() * Math.PI * 2, k = Math.sqrt(1 - y * y);
  return [k * Math.cos(a), y, k * Math.sin(a)];
}
// Any unit vector perpendicular to n.
export const perp = n => norm(cross(n, Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));

export function crackNormal(visual) {
  const r = featureRng(visual, 'crack');
  // Tilted toward vertical so the crack runs pole to pole and is easy to spot.
  return norm([r() * 2 - 1, (r() * 2 - 1) * 0.35, r() * 2 - 1]);
}

// Props get a light outline, so they show against space and on the night side.
export function propOutline(visual) {
  const c = propColor(visual), lum = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  return lum < 0.5 ? [0.92, 0.9, 0.82] : [0.08, 0.07, 0.12];
}
export const OUTLINE = 0.016;

// One prop colour per planet: dark on a bright planet, light on a dark one.
export function propColor(visual) {
  const pal = (visual.palette || ['#303030', '#808080', '#d0d0d0']).map(h => {
    const n = parseInt(h.replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(c => c / 255);
  });
  const lum = c => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  const avg = pal.reduce((s, c) => s + lum(c), 0) / pal.length;
  if (avg > 0.38) return pal[0].map(c => c * 0.35);
  return pal[2].map(c => Math.min(1, c * 0.5 + 0.5));
}

// ── low-poly models ────────────────────────────────────────────────────────
// Each prop is a small mesh of at most MAX_TRIS triangles, built in a local frame
// standing on the surface at `up` and facing `fwd`, scaled by k: x right, y up,
// z forward. A triangle is { a, b, c, n } in planet space, n its outward face
// normal. A model also has an outline: the same shapes built a little fatter,
// drawn behind it in one flat colour.
export const MAX_TRIS = 100;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const lerp = (a, b, f) => add(a, mul(sub(b, a), f));

function frame(up, fwd, k = 1) {
  const f = norm(add(fwd, mul(up, -dot(fwd, up)))), r = cross(up, f);
  const dir = ([x, y, z]) => add(add(mul(r, x), mul(up, y)), mul(f, z));
  const at = v => add(up, mul(dir(v), k));
  const o = OUTLINE / k;
  const m = { up, tris: [], outline: [] };
  // One triangle, its normal turned away from `inside`.
  const put = (list, a, b, c, inside) => {
    let n = norm(cross(sub(b, a), sub(c, a)));
    if (dot(n, sub(mul(add(add(a, b), c), 1 / 3), inside)) < 0) n = mul(n, -1);
    list.push({ a: at(a), b: at(b), c: at(c), n: dir(n) });
  };
  const shape = (list, a, b, prof, n, roll, open) => {
    const ax = norm(sub(b, a)), px = perp(ax), py = cross(ax, px), mid = lerp(a, b, 0.5);
    const onAxis = p => add(a, mul(ax, dot(sub(p, a), ax)));
    const side = (p, q, s) => put(list, p, q, s, onAxis(mul(add(add(p, q), s), 1 / 3)));
    const rings = prof.map(([t, rad]) => {
      const c = lerp(a, b, t);
      if (rad === 0) return [c];
      return Array.from({ length: n }, (_, i) => {
        const th = roll + (i * Math.PI * 2) / n;
        return add(c, add(mul(px, Math.cos(th) * rad), mul(py, Math.sin(th) * rad)));
      });
    });
    for (let j = 0; j + 1 < rings.length; j++) {
      const A = rings[j], B = rings[j + 1];
      for (let i = 0; i < n; i++) {
        const i2 = (i + 1) % n;
        if (A.length === 1) side(A[0], B[i], B[i2]);
        else if (B.length === 1) side(A[i], A[i2], B[0]);
        else { side(A[i], A[i2], B[i2]); side(A[i], B[i2], B[i]); }
      }
    }
    const cap = R => { for (let i = 1; i + 1 < R.length; i++) put(list, R[0], R[i], R[i + 1], mid); };
    if (open !== true && open !== 'a') cap(rings[0]);
    if (open !== true && open !== 'b') cap(rings[rings.length - 1]);
  };
  // A solid of revolution along a→b with n sides. prof is [[t, radius], ...] from
  // a (t = 0) to b (t = 1); a zero radius closes to a point. Flat ends are capped
  // unless open is true, 'a' or 'b' (an end hidden inside another part or the ground).
  m.lathe = (a, b, prof, n, { roll = 0, open = false } = {}) => {
    shape(m.tris, a, b, prof, n, roll, open);
    const ax = norm(sub(b, a));
    shape(m.outline, sub(a, mul(ax, o)), add(b, mul(ax, o)), prof.map(([t, rad]) => [t, rad && rad + o]), n, roll, open);
  };
  // A flat fin (a fan of triangles), lit as if facing the local direction `face`.
  m.fin = (pts, face) => {
    const c = mul(pts.reduce(add), 1 / pts.length), inside = sub(c, face);
    const fan = (list, ps) => { for (let i = 1; i + 1 < ps.length; i++) put(list, ps[0], ps[i], ps[i + 1], inside); };
    fan(m.tris, pts);
    fan(m.outline, pts.map(p => add(p, mul(norm(sub(p, c)), o * 1.8))));
  };
  return m;
}

// Position and heading along a great circle through `start`.
function walk(start, heading, angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return { up: add(mul(start, c), mul(heading, s)), fwd: add(mul(heading, c), mul(start, -s)) };
}
function pathFor(visual, name) {
  const r = featureRng(visual, name);
  const start = randomDir(r, 0.5);
  const heading = norm(cross(start, randomDir(r, 1)));
  return { start, heading, phase: r() * Math.PI * 2, r };
}

// 92 triangles: a pointed abdomen, a head, and eight two-part legs.
function spider(visual, t) {
  const { start, heading, phase } = pathFor(visual, 'spider');
  const { up, fwd } = walk(start, heading, phase + t * 0.04);
  const m = frame(up, fwd, 1.8), H = 0.11;
  m.lathe([0, H + 0.01, -0.02], [0, H + 0.045, -0.18], [[0, 0], [0.4, 0.075], [1, 0]], 6); // abdomen
  m.lathe([0, H - 0.005, -0.035], [0, H, 0.06], [[0, 0], [0.45, 0.045], [1, 0]], 4);        // head
  for (let i = 0; i < 4; i++) for (const side of [-1, 1]) {
    const z0 = 0.03 - i * 0.025;
    const ph = t * 4 + (i % 2 === (side > 0 ? 1 : 0) ? Math.PI : 0);
    const footZ = z0 * 2.2 + 0.02 + Math.sin(ph) * 0.03;
    const lift = Math.max(0, Math.cos(ph)) * 0.03;
    const hip = [side * 0.02, H, z0], knee = [side * 0.12, H + 0.1, z0 * 1.6], foot = [side * 0.2, lift, footZ];
    m.lathe(hip, knee, [[0, 0.017], [1, 0.015]], 3, { open: true });
    m.lathe(knee, foot, [[0, 0.015], [1, 0]], 3, { open: 'a' });
  }
  return m;
}

// 82 triangles: two legs, a barrel body, a blunt head and two arms.
function walker(visual, t) {
  const { start, heading, phase } = pathFor(visual, 'walker');
  const { up, fwd } = walk(start, heading, phase + t * 0.02);
  const m = frame(up, fwd, 1.4);
  const s = Math.sin(t * 1.6) * 0.035;
  for (const side of [-1, 1]) {
    m.lathe([side * 0.03, 0.14, 0], [side * 0.035, 0, side * s], [[0, 0.026], [1, 0.02]], 4, { open: 'a', roll: Math.PI / 4 });  // leg
    m.lathe([side * 0.05, 0.235, 0], [side * 0.075, 0.11, -side * s], [[0, 0.02], [1, 0.013]], 3, { open: 'a' });             // arm
  }
  m.lathe([0, 0.11, 0], [0, 0.27, 0.01], [[0, 0.035], [0.3, 0.062], [0.75, 0.058], [1, 0.035]], 5);  // body
  m.lathe([0, 0.25, 0.012], [0, 0.31, 0.03], [[0, 0.028], [0.55, 0.036], [1, 0]], 4, { open: 'a', roll: Math.PI / 4 }); // head
  return m;
}

// 33 triangles: a tapered body with tail flukes, side fins and a dorsal fin.
function flyer(visual, t) {
  const { start, heading, phase } = pathFor(visual, 'flyer');
  const { up, fwd } = walk(start, heading, phase + t * 0.06);
  const m = frame(up, fwd, 1.5);
  const h = 0.18 + Math.sin(t * 0.7) * 0.015, flap = Math.sin(t * 1.8) * 0.04, UP = [0, 1, 0];
  m.lathe([0, h, -0.15], [0, h, 0.14], [[0, 0], [0.3, 0.04], [0.7, 0.05], [1, 0.03]], 5, { roll: Math.PI / 2 }); // body
  const tail = h + flap * 0.4;
  for (const side of [-1, 1]) {
    m.fin([[0, h, -0.13], [side * 0.075, tail + 0.015, -0.22], [0, tail + 0.005, -0.18]], UP);            // fluke
    m.fin([[side * 0.03, h, 0.06], [side * 0.15, h + flap, -0.01], [side * 0.03, h, -0.04]], UP);        // side fin
  }
  m.fin([[0, h + 0.04, 0.02], [0, h + 0.07, -0.06], [0, h + 0.035, -0.08]], [1, 0, 0]);                 // dorsal fin
  return m;
}

// Up to 96 triangles: a cluster of square spires, 12 triangles each.
function towers(visual, level) {
  const r = featureRng(visual, 'towers');
  const centre = randomDir(r, 0.55);
  const m = frame(centre, perp(centre));
  const n = level === 'hint' ? 3 : 8, spread = level === 'hint' ? 0.07 : 0.2;
  for (let i = 0; i < n; i++) {
    const x = (r() * 2 - 1) * spread, z = (r() * 2 - 1) * spread;
    const hgt = level === 'hint' ? 0.06 + r() * 0.05 : 0.1 + r() * r() * 0.28;
    const w = (0.03 + r() * 0.015) * 1.4;
    m.lathe([x, -0.02, z], [x, hgt, z], [[0, w], [0.8, w * 0.75], [1, 0]], 4, { open: 'a', roll: r() * Math.PI });
  }
  return m;
}

// A crashed ship, nose down in the ground. The hint is its tail fin and a stub of hull
// sticking out of the dust. Full: about 50 triangles; hint: about 14.
function wreck(visual, level) {
  const r = featureRng(visual, 'wreck');
  const centre = randomDir(r, 0.55), side = perp(centre), a = r() * Math.PI * 2;
  const m = frame(centre, add(mul(side, Math.cos(a)), mul(cross(centre, side), Math.sin(a))), 1.6);
  if (level === 'hint') {
    m.lathe([0, -0.01, 0.03], [0, 0.07, -0.05], [[0, 0.035], [1, 0.028]], 4, { open: 'a', roll: Math.PI / 4 });
    m.fin([[0, 0.05, -0.03], [0, 0.13, -0.08], [0, 0.07, -0.075]], [1, 0, 0]);
    return m;
  }
  // Hull: tail up off the ground, nose buried.
  m.lathe([0, 0.13, -0.17], [0, -0.02, 0.13], [[0, 0.035], [0.2, 0.055], [0.7, 0.05], [1, 0]], 5);
  m.fin([[0, 0.15, -0.13], [0, 0.24, -0.2], [0, 0.16, -0.19]], [1, 0, 0]);                 // tail fin
  m.fin([[0.04, 0.09, -0.06], [0.2, 0.05, -0.13], [0.05, 0.1, -0.14]], [0, 1, 0]);        // wing
  m.fin([[-0.04, 0.09, -0.06], [-0.09, 0.08, -0.09], [-0.05, 0.1, -0.13]], [0, 1, 0]);    // snapped wing
  m.lathe([-0.13, -0.005, 0.07], [-0.13, 0.035, 0.08], [[0, 0.022], [1, 0.017]], 4, { open: 'a' }); // debris
  m.lathe([0.1, -0.005, 0.1], [0.1, 0.025, 0.1], [[0, 0.018], [1, 0.012]], 4, { open: 'a' });       // debris
  return m;
}

// Every prop model for this planet at time t, in planet-local space:
// [{ name, tris, outline }], tris as { a, b, c, n }.
export function propModels(visual, t, revealed = false, { split = true } = {}) {
  const lv = featureLevels(visual, revealed);
  const out = [];
  const addModel = (name, m) => out.push({ name, up: m.up, tris: m.tris, outline: m.outline });
  if (lv.towers) addModel('towers', towers(visual, lv.towers));
  if (lv.spider) addModel('spider', spider(visual, t));
  if (lv.walker) addModel('walker', walker(visual, t));
  if (lv.flyer) addModel('flyer', flyer(visual, t));
  if (lv.wreck) addModel('wreck', wreck(visual, lv.wreck));
  // On a split planet each model moves with the half it stands on.
  if (split && lv.crack === 'full' && out.length) {
    const N = crackNormal(visual);
    for (const m of out) {
      const d = mul(N, (dot(m.up, N) >= 0 ? 1 : -1) * SPLIT_GAP);
      for (const tr of [...m.tris, ...m.outline]) { tr.a = add(tr.a, d); tr.b = add(tr.b, d); tr.c = add(tr.c, d); }
    }
  }
  return out;
}
