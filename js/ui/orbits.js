// Geometry for the pick screen's solar system map, free of the DOM so it can be tested.
// Four rings on a gently tilted plane around a sun. The innermost ring's near and far points
// clear the sun, so no planet ever passes behind it. They start a quarter-turn apart, and
// inner rings go round faster, so now and then one passes in front of another (the List
// view is there for a clear look at all four).
import { hashString } from '../rng.js';

/** Seconds for one lap of each ring, innermost first. */
export const LAPS = [120, 165, 225, 300];
const TILT = 0.5;          // ring height / width: how far the plane leans toward you
const PAD = 4;             // space between the outermost planet and the map's edge
const LABEL = 24;          // room under the lowest planet for its numeral (below the selection ring)

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Slot indices, hottest planet first (the innermost ring); ties keep slot order. */
export function orbitOrder(planets) {
  return planets.map((p, i) => i).sort((a, b) => planets[b].stats.tempC - planets[a].stats.tempC || a - b);
}

/** The map's size and rings for a container this many CSS px wide. */
export function orbitLayout(width) {
  const planetR = clamp(Math.round(width * 0.055), 24, 36);
  const sunR = clamp(Math.round(width * 0.05), 16, 34);
  const inner = (sunR + planetR + 8) / TILT;
  const outer = Math.max(inner, Math.min(width / 2 - planetR - PAD, 340));
  const radii = [0, 1, 2, 3].map(k => inner + (outer - inner) * k / 3);
  const w = Math.floor(2 * (outer + planetR + PAD));
  const cy = TILT * outer + planetR + PAD;
  return { w, h: Math.ceil(2 * cy + LABEL), cx: w / 2, cy, sunR, planetR, tilt: TILT, radii };
}

/** Where each ring's planet is, `seconds` into the orbit from start angle a0 (radians).
 *  depth: 0 at the back, 1 at the front. */
export function orbitPositions(layout, a0, seconds) {
  return layout.radii.map((r, k) => {
    const a = a0 + k * Math.PI / 2 + seconds / LAPS[k] * Math.PI * 2;
    return { x: layout.cx + r * Math.cos(a), y: layout.cy + r * layout.tilt * Math.sin(a), depth: (Math.sin(a) + 1) / 2 };
  });
}

/** A seeded starting angle, so each round's map opens in its own arrangement. */
export function startAngle(seed) {
  return hashString(String(seed)) / 4294967296 * Math.PI * 2;
}
