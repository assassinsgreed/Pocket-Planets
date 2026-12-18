// Geometry for the pick screen's solar system map, free of the DOM so it can be tested.
// Four rings on a gently tilted plane around a sun. Seen from straight above, every orbit
// clears the sun; tilted, an inner planet may pass in front of it or partly behind it (the
// sun is drawn between the far planets and the near ones). They start a quarter-turn apart, and
// inner rings go round faster, so now and then one passes in front of another (the List
// view is there for a clear look at all four).
// Each day's system has its own look (systemShape): the orbits are ellipses with the sun at
// one focus, pointing their own ways, and the planets keep Kepler's time, quicker near the
// sun. The orbits never cross, and every point of every orbit stays between the innermost's
// clearance and the map's edge, so the old guarantees hold. The sun varies too.
import { hashString, createRng } from '../rng.js';

/** Seconds for one lap of each ring, innermost first. */
export const LAPS = [120, 165, 225, 300];
export const TILT = 0.5;   // ring height / width at the start: how far the plane leans toward you
/** How far a drag can tip the plane: from nearly edge-on (10°) to straight down on it (90°). */
export const ELEVATION_MIN = Math.PI / 18, ELEVATION_MAX = Math.PI / 2;
const PAD = 4;             // space between the outermost planet and the map's edge
const LABEL = 24;          // room under the lowest planet for its name (below the selection ring)

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const MIN_GAP = 0.4;       // orbits come no closer than this many planet radii, all the way round
const STEPS = 72;          // directions round the sun checked when fitting orbits

/** The kinds of sun, from common to rare: their bands (core to rim), glow and size. */
export const SUNS = [
  { kind: 'yellow', weight: 4, size: [0.9, 1.1], bands: ['#fff6c8', '#ffd25a', '#ff9a2a', '#c4501a'], glow: '255, 160, 40' },
  { kind: 'orange', weight: 3, size: [0.85, 1.05], bands: ['#ffe4a8', '#ffb048', '#e8661e', '#8a2c10'], glow: '255, 120, 30' },
  { kind: 'red', weight: 2, size: [0.7, 0.88], bands: ['#ffc8a8', '#ff7050', '#c42c2c', '#6a1024'], glow: '255, 70, 50' },
  { kind: 'white', weight: 1.5, size: [0.8, 1], bands: ['#ffffff', '#eef2ff', '#c4d0f0', '#8890c0'], glow: '220, 230, 255' },
  { kind: 'blue', weight: 1, size: [1.1, 1.3], bands: ['#f0faff', '#a8dcff', '#4a9cff', '#2a48a8'], glow: '120, 180, 255' },
];
/** Perfect circles round a plain yellow sun: the shape before a seed picks one. */
export const ROUND = { ecc: [0, 0, 0, 0], peri: [0, 0, 0, 0], sun: { ...SUNS[0], size: 1, spots: [] } };

/** A seed's system: how eccentric each orbit is (0 to 1 of what the room allows), which way
 *  each points, and its sun (a kind, a size, and sometimes a few dark spots). Cosmetic only:
 *  its own random stream, so it never shifts anything that must match between players. */
export function systemShape(seed) {
  const rng = createRng(`orbits:${seed}`);
  // ecc: each orbit's eccentricity. Some days are nearly round; most are clearly oval.
  // The orbits point roughly one way, give or take, so ovals nest instead of crossing.
  const round = rng.chance(0.15);
  const ecc = [0, 1, 2, 3].map(() => round ? rng.range(0, 0.06) : rng.range(0.3, 0.6));
  const facing = rng.range(0, Math.PI * 2);
  const peri = [0, 1, 2, 3].map(() => facing + rng.range(-0.45, 0.45));
  const kind = rng.weighted(SUNS, s => s.weight);
  const size = rng.range(kind.size[0], kind.size[1]);
  const spots = rng.chance(0.35) ? Array.from({ length: rng.int(1, 3) }, () => ({ x: rng.range(28, 72), y: rng.range(28, 72), r: rng.range(6, 11) })) : [];
  return { ecc, peri, sun: { ...kind, size, spots } };
}

/** Slot indices, hottest planet first (the innermost ring); ties keep slot order. */
export function orbitOrder(planets) {
  return planets.map((p, i) => i).sort((a, b) => planets[b].stats.tempC - planets[a].stats.tempC || a - b);
}

/** The map's size and orbits for a container this many CSS px wide, shaped as `shape` says.
 *  orbits[k]: semi-major axis a, eccentricity e, and peri, the way its nearest point lies.
 *  radii[k] is each orbit's a. Every orbit's nearest point is no nearer than the innermost's
 *  clearance, its farthest no farther than the edge allows, and each orbit's farthest point
 *  is inside the next one's nearest, so no two ever cross. */
export function orbitLayout(width, shape = ROUND) {
  const planetR = clamp(Math.round(width * 0.055), 24, 44);
  const sunR = clamp(Math.round(width * 0.05 * shape.sun.size), 12, 50);
  const inner = sunR + planetR + 8;           // the nearest any planet comes, in the plane
  const outer = Math.max(inner, Math.min(width / 2 - planetR - PAD, 480));
  const orbits = fitOrbits(shape.ecc, shape.peri, inner, outer, planetR * MIN_GAP);
  const w = Math.floor(2 * (outer + planetR + PAD));
  const cy = TILT * outer + planetR + PAD;
  // core and squeeze: a view draws a point r from the sun at core + (r - core) * squeeze.
  return { w, h: Math.ceil(2 * cy + LABEL), cx: w / 2, cy, sunR, planetR, tilt: TILT, orbits, radii: orbits.map(o => o.a), sun: shape.sun, core: inner, outer, squeeze: 1 };
}

/** Distance from the sun to an orbit (a, e, peri) in direction phi. */
const radiusAt = ({ a, e, peri }, phi) => a * (1 - e * e) / (1 + e * Math.cos(phi - peri));

/** Nests orbits of these eccentricities, innermost first, so the first's nearest point is
 *  at `inner`, each clears the last by at least `gap` in every direction, and the last's
 *  farthest point is within `outer`. Too eccentric to fit, all are made rounder until they
 *  do; room to spare is shared out as wider gaps. */
function fitOrbits(ecc, peri, inner, outer, gap) {
  const dirs = Array.from({ length: STEPS }, (_, i) => i / STEPS * Math.PI * 2);
  const nest = (scale, g) => {
    const orbits = [];
    ecc.forEach((e0, k) => {
      const e = e0 * scale, p = peri[k];
      // Smallest a whose orbit clears the last one by g everywhere (r is in proportion to a).
      const a = k === 0 ? inner / (1 - e)
        : Math.max(...dirs.map(phi => (radiusAt(orbits[k - 1], phi) + g) * (1 + e * Math.cos(phi - p)) / (1 - e * e)));
      orbits.push({ a, e, peri: p });
    });
    return orbits;
  };
  const far = os => { const o = os[os.length - 1]; return o.a * (1 + o.e); };
  let scale = 1;
  while (scale > 0.02 && far(nest(scale, gap)) > outer) scale *= 0.92;
  if (far(nest(scale, gap)) > outer) scale = 0;                // no room even so: circles
  let lo = 0, hi = Math.max(gap, outer - inner);                 // the widest gap that still fits
  for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (far(nest(scale, mid)) <= outer) lo = mid; else hi = mid; }
  return nest(scale, lo);
}

/** The layout seen from `elevation` radians above the plane (asin(TILT) is the start). The map
 *  keeps its size: looking down more steeply, the system shrinks so it still fits, but only
 *  outside the sun's clearance, so every orbit still clears the sun. Flatter, the planets pass in front of and behind it.
 *  perspective: how much smaller the back of the system looks than the front (0.15 at the start). */
export function tiltedLayout(layout, elevation) {
  const e = clamp(elevation, ELEVATION_MIN, ELEVATION_MAX);
  const tilt = Math.sin(e), s = Math.min(1, TILT / tilt);
  const perspective = 0.15 * Math.cos(e) / Math.sqrt(1 - TILT * TILT);
  const { core, outer } = layout;
  const squeeze = s >= 1 ? 1 : outer - core < 1 ? s : clamp((outer * s - core) / (outer - core), 0, 1);
  const view = { ...layout, tilt, squeeze, elevation: e, perspective };
  view.radii = layout.orbits.map(o => squeezed(view, o.a));
  return view;
}

const squeezed = (view, r) => view.squeeze === 1 ? r : view.core + (r - view.core) * view.squeeze;

/** Where the point (X, Y) of the plane, relative to the sun, is drawn in view. */
function project(view, X, Y) {
  const r = Math.hypot(X, Y), f = r ? squeezed(view, r) / r : 1;
  return { x: view.cx + X * f, y: view.cy + Y * f * view.tilt };
}

/** Carries a point of `layout` (the map at its starting tilt) to where `view` draws it. */
export function toView(layout, view, x, y) {
  return project(view, x - layout.cx, (y - layout.cy) / layout.tilt);
}

/** Where each ring's planet is, `seconds` into the orbit, with the system turned a0 radians.
 *  Planets start a quarter-turn apart in time round their orbits (exactly, on round ones),
 *  and sweep equal areas in equal times, so they hurry past the sun and dawdle far out.
 *  depth: 0 at the back, 1 at the front. */
export function orbitPositions(layout, a0, seconds) {
  return layout.orbits.map(({ a, e, peri }, k) => {
    const m = k * Math.PI / 2 - peri + seconds / LAPS[k] * Math.PI * 2;   // mean anomaly
    let E = m;                                                             // Kepler: E - e sin E = m
    for (let i = 0; i < 5; i++) E -= (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E));
    const u = a * (Math.cos(E) - e), v = a * Math.sqrt(1 - e * e) * Math.sin(E);   // sun at the origin
    const t = peri + a0, X = u * Math.cos(t) - v * Math.sin(t), Y = u * Math.sin(t) + v * Math.cos(t);
    const r = Math.hypot(X, Y) || 1;
    return { ...project(layout, X, Y), depth: (Y / r + 1) / 2 };
  });
}

/** An SVG path for orbit k as the view draws it, with the system turned a0. */
export function ringPath(layout, k, a0, steps = 96) {
  const { a, e, peri } = layout.orbits[k];
  const t = peri + a0, cos = Math.cos(t), sin = Math.sin(t), b = a * Math.sqrt(1 - e * e);
  let d = '';
  for (let i = 0; i < steps; i++) {
    const E = i / steps * Math.PI * 2, u = a * (Math.cos(E) - e), v = b * Math.sin(E);
    const p = project(layout, u * cos - v * sin, u * sin + v * cos);
    d += `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }
  return d + 'Z';
}

/** A seeded starting angle, so each round's map opens in its own arrangement. */
export function startAngle(seed) {
  return hashString(String(seed)) / 4294967296 * Math.PI * 2;
}
