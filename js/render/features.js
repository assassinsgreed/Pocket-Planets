// Story features: things drawn on a planet because its story is about them.
// Content names them in visual.features; the generator turns that into
// [{ name, secret }]. A secret feature (from the twist or a hidden quirk) shows
// its faint hint version until the planet is revealed after the year.
//
// Painted features go into the surface texture (texture.js). Props are built
// here as segments with a square cross-section, in planet-local space with the
// surface at radius 1; the GL renderer draws each as a box, the fallback as dots.
import { hashString } from '../rng.js';

export const PAINTED = ['crack', 'sinkhole', 'lights', 'webs'];
export const PROPS = ['towers', 'spider', 'walker', 'flyer'];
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

// A local frame standing on the surface at `up`, facing `fwd`.
function placer(up, fwd, k = 1) {
  const f = norm(add(fwd, mul(up, -dot(fwd, up))));
  const r = cross(up, f);
  return ([x, y, z]) => add(add(mul(r, x * k), mul(up, 1 + y * k)), mul(f, z * k));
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

const seg = (P, a, b, w) => ({ a: P(a), b: P(b), w: w * (P.k || 1) });
const scaled = (up, fwd, k) => Object.assign(placer(up, fwd, k), { k });

function spider(visual, t) {
  const { start, heading, phase } = pathFor(visual, 'spider');
  const { up, fwd } = walk(start, heading, phase + t * 0.04);
  const P = scaled(up, fwd, 1.8);
  const H = 0.11, parts = [];
  parts.push(seg(P, [0, H, -0.1], [0, H + 0.01, 0.0], 0.04)); // abdomen
  parts.push(seg(P, [0, H, 0.0], [0, H, 0.05], 0.024));        // head
  for (let i = 0; i < 4; i++) for (const side of [-1, 1]) {
    const z0 = 0.03 - i * 0.025;
    const ph = t * 4 + (i % 2 === (side > 0 ? 1 : 0) ? Math.PI : 0);
    const footZ = z0 * 2.2 + 0.02 + Math.sin(ph) * 0.03;
    const lift = Math.max(0, Math.cos(ph)) * 0.03;
    const hip = [side * 0.025, H, z0], knee = [side * 0.12, H + 0.1, z0 * 1.6], foot = [side * 0.2, lift, footZ];
    parts.push(seg(P, hip, knee, 0.011), seg(P, knee, foot, 0.011));
  }
  return parts;
}

function walker(visual, t) {
  const { start, heading, phase } = pathFor(visual, 'walker');
  const { up, fwd } = walk(start, heading, phase + t * 0.02);
  const P = scaled(up, fwd, 1.4);
  const s = Math.sin(t * 1.6) * 0.035, parts = [];
  parts.push(seg(P, [-0.03, 0.13, 0], [-0.035, 0, s], 0.018), seg(P, [0.03, 0.13, 0], [0.035, 0, -s], 0.018)); // legs
  parts.push(seg(P, [0, 0.12, 0], [0, 0.25, 0.01], 0.045));                                                     // body
  parts.push(seg(P, [0, 0.26, 0.015], [0, 0.31, 0.03], 0.028));                                                 // head
  parts.push(seg(P, [-0.055, 0.23, 0], [-0.07, 0.11, -s], 0.013), seg(P, [0.055, 0.23, 0], [0.07, 0.11, s], 0.013)); // arms
  return parts;
}

function flyer(visual, t) {
  const { start, heading, phase } = pathFor(visual, 'flyer');
  const { up, fwd } = walk(start, heading, phase + t * 0.06);
  const P = scaled(up, fwd, 1.5);
  const h = 0.2 + Math.sin(t * 0.7) * 0.015, flap = Math.sin(t * 1.8) * 0.04, parts = [];
  parts.push(seg(P, [0, h, -0.13], [0, h, 0.13], 0.035));             // body
  parts.push(seg(P, [0, h, -0.13], [0, h + 0.03 + flap * 0.4, -0.21], 0.018)); // tail
  parts.push(seg(P, [-0.02, h, 0.03], [-0.13, h + flap, -0.02], 0.012), seg(P, [0.02, h, 0.03], [0.13, h + flap, -0.02], 0.012)); // fins
  return parts;
}

function towers(visual, level) {
  const r = featureRng(visual, 'towers');
  const centre = randomDir(r, 0.55);
  const P = placer(centre, perp(centre));
  const n = level === 'hint' ? 3 : 8, spread = level === 'hint' ? 0.07 : 0.2, parts = [];
  for (let i = 0; i < n; i++) {
    const x = (r() * 2 - 1) * spread, z = (r() * 2 - 1) * spread;
    const hgt = level === 'hint' ? 0.06 + r() * 0.05 : 0.1 + r() * r() * 0.28;
    parts.push(seg(P, [x, -0.02, z], [x, hgt, z], 0.03 + r() * 0.015));
  }
  return parts;
}

// Every prop segment for this planet at time t, in planet-local space.
export function propParts(visual, t, revealed = false, { split = true } = {}) {
  const lv = featureLevels(visual, revealed);
  const parts = [];
  if (lv.towers) parts.push(...towers(visual, lv.towers));
  if (lv.spider) parts.push(...spider(visual, t));
  if (lv.walker) parts.push(...walker(visual, t));
  if (lv.flyer) parts.push(...flyer(visual, t));
  if (split && lv.crack === 'full' && parts.length) {
    const N = crackNormal(visual);
    for (const p of parts) {
      const side = dot(add(p.a, p.b), N) >= 0 ? 1 : -1;
      p.a = add(p.a, mul(N, side * SPLIT_GAP)); p.b = add(p.b, mul(N, side * SPLIT_GAP));
    }
  }
  return parts;
}
