// Tiny low-poly ships that drift around the solar system map: flavor only, never clickable.
// Simulation is in the map's CSS pixels; each ship is drawn by a little software rasterizer
// into its own low-res canvas (hard pixel edges, flat shading, ordered dithering, lit from the
// sun), then copied to one overlay canvas behind the planets. Off when motion is off.
import { createRng } from '../rng.js';
import { toView } from '../ui/orbits.js';

const SCALE = 2;                  // CSS px per drawn pixel
const SHIP_PX = 9;                // a ship's length in drawn pixels
const BOX = 24;                   // each ship's own canvas, drawn pixels square
const SPEED = [34, 52];           // CSS px per second
const TURN = 2.4;                 // radians per second
const LOOK = 44;                  // how far ahead a ship watches for planets, CSS px
const CLEAR = 16;                 // the gap a ship keeps from a planet or the sun, CSS px

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };

// ── models ── local axes: x forward, y left, z up; about one unit long.
// Each part is convex, so its triangles are wound outward from the part's centre.
function part(verts, faces, color) {
  const c = verts.reduce((a, v) => a.map((s, i) => s + v[i] / verts.length), [0, 0, 0]);
  const tris = [];
  for (const f of faces) for (let i = 1; i + 1 < f.length; i++) {
    let [a, b, d] = [verts[f[0]], verts[f[i]], verts[f[i + 1]]];
    const n = cross(sub(b, a), sub(d, a));
    if (dot(n, sub(a, c)) < 0) [b, d] = [d, b];
    tris.push({ v: [a, b, d], color });
  }
  return tris;
}
function box([x0, x1], [y0, y1], [z0, z1], color) {
  const v = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
  return part(v, [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], color);
}
function ring(n, r, z0, z1, color, x = 0) {
  const v = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; v.push([x + r * Math.cos(a), r * Math.sin(a), z0]); }
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; v.push([x + r * Math.cos(a), r * Math.sin(a), z1]); }
  const faces = [[...Array(n).keys()], [...Array(n).keys()].map(i => i + n)];
  for (let i = 0; i < n; i++) faces.push([i, (i + 1) % n, (i + 1) % n + n, i + n]);
  return part(v, faces, color);
}

/** The ship designs. Colors index a ship's palette: 0 hull, 1 trim, 2 canopy. */
export const SHIP_MODELS = [
  { name: 'dart', tail: [-0.55, 0, 0.02], tris: [
    ...part([[0.6, 0, 0], [-0.45, 0.42, -0.02], [-0.45, -0.42, -0.02], [-0.5, 0, 0.18], [-0.45, 0, -0.1]],
      [[0, 1, 3], [0, 3, 2], [0, 4, 1], [0, 2, 4], [1, 4, 3], [2, 3, 4]], 0),
    ...part([[0.25, 0, 0.06], [-0.05, 0.08, 0.06], [-0.05, -0.08, 0.06], [0, 0, 0.16]], [[0, 1, 3], [0, 3, 2], [1, 2, 3], [0, 2, 1]], 2),
  ] },
  { name: 'hauler', tail: [-0.55, 0, 0], tris: [
    ...box([-0.5, 0.2], [-0.2, 0.2], [-0.14, 0.14], 0),
    ...box([0.2, 0.5], [-0.12, 0.12], [-0.08, 0.12], 1),
    ...box([0.32, 0.46], [-0.08, 0.08], [0.12, 0.18], 2),
    ...box([-0.4, -0.1], [0.2, 0.34], [-0.1, 0.06], 1),
    ...box([-0.4, -0.1], [-0.34, -0.2], [-0.1, 0.06], 1),
  ] },
  { name: 'saucer', tail: [-0.38, 0, 0], tris: [
    ...ring(8, 0.42, -0.05, 0.04, 0),
    ...ring(6, 0.18, 0.04, 0.16, 2, 0.04),
    ...box([-0.45, -0.3], [-0.06, 0.06], [-0.04, 0.03], 1),
  ] },
];
export const MAX_SHIP_TRIS = 200;

const PALETTES = [
  [[0xb8, 0xb4, 0xa8], [0xc8, 0x3a, 0x2a], [0x5a, 0xd0, 0xe0]],
  [[0x9a, 0xa8, 0xb8], [0xe0, 0xb0, 0x30], [0xf0, 0x80, 0x40]],
  [[0xd8, 0xcc, 0xb0], [0x3a, 0x8a, 0x5a], [0x80, 0xe0, 0x9a]],
  [[0x88, 0x7c, 0x9c], [0x4a, 0x6a, 0xd0], [0xff, 0xe0, 0x8a]],
];

// ── simulation ──
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/** A fleet of n ships inside a w×h map, clear of the obstacles ({x, y, r}). */
export function createShips(seed, n, w, h, obstacles = []) {
  const rng = createRng(`ships:${seed}`);
  return Array.from({ length: n }, (_, i) => {
    const s = {
      model: SHIP_MODELS[i % SHIP_MODELS.length], palette: rng.pick(PALETTES),
      x: 0, y: 0, heading: rng.range(-Math.PI, Math.PI), bank: 0,
      speed: rng.range(...SPEED), target: null, legs: rng.int(2, 5), leg: 0, away: 0, flicker: rng.range(0, 6),
      rng: createRng(`ship:${seed}:${i}`),
    };
    const p = freeSpot(s.rng, w, h, obstacles);
    s.x = p.x; s.y = p.y;
    s.target = freeSpot(s.rng, w, h, obstacles);
    return s;
  });
}

function freeSpot(rng, w, h, obstacles) {
  const m = Math.min(30, w / 6, h / 6);
  let best = null, bestGap = -Infinity;
  for (let k = 0; k < 24; k++) {
    const p = { x: rng.range(m, w - m), y: rng.range(m, h - m) };
    const gap = Math.min(Infinity, ...obstacles.map(o => Math.hypot(p.x - o.x, p.y - o.y) - o.r - CLEAR * 2));
    if (gap > 0) return p;
    if (gap > bestGap) { best = p; bestGap = gap; }
  }
  return best;
}

// A point just off one edge, and a heading back into the map.
function edgeSpot(rng, w, h) {
  const side = rng.int(0, 3), off = 14;
  const t = rng.range(0.15, 0.85);
  return [{ x: t * w, y: -off }, { x: w + off, y: t * h }, { x: t * w, y: h + off }, { x: -off, y: t * h }][side];
}

/** Moves every ship on by dt seconds. obstacles: the sun and planets, {x, y, r} in map px. */
export function stepShips(ships, dt, w, h, obstacles) {
  for (const s of ships) {
    if (s.away > 0) {                              // off the map, waiting to fly back in
      s.away -= dt;
      if (s.away <= 0) {
        const p = edgeSpot(s.rng, w, h);
        s.x = p.x; s.y = p.y;
        s.target = freeSpot(s.rng, w, h, obstacles);
        s.heading = Math.atan2(s.target.y - s.y, s.target.x - s.x);
        s.legs = s.rng.int(2, 5); s.leg = 0;
      }
      continue;
    }
    s.leg += dt;
    const leaving = s.legs <= 0;
    const tx = s.target.x - s.x, ty = s.target.y - s.y;
    const dist = Math.hypot(tx, ty);
    const blocked = !leaving && obstacles.some(o => Math.hypot(s.target.x - o.x, s.target.y - o.y) < o.r + CLEAR * 2);
    if (leaving && (s.x < -12 || s.y < -12 || s.x > w + 12 || s.y > h + 12)) {
      s.away = s.rng.range(2, 9);
      continue;
    }
    if (!leaving && (dist < 18 || blocked || s.leg > 14)) {
      s.legs--; s.leg = 0;
      s.target = s.legs > 0 ? freeSpot(s.rng, w, h, obstacles) : edgeSpot(s.rng, w, h);
      continue;
    }
    // Steer for the target, pushed off anything in the way and slid round its side.
    let dx = tx / (dist || 1), dy = ty / (dist || 1);
    const hx = Math.cos(s.heading), hy = Math.sin(s.heading);
    for (const o of obstacles) {
      const ox = s.x - o.x, oy = s.y - o.y, d = Math.hypot(ox, oy) || 1;
      const reach = o.r + CLEAR + LOOK;
      if (d > reach) continue;
      const k = 3 * ((reach - d) / LOOK) ** 2;
      const side = (hx * -oy + hy * ox) >= 0 ? 1 : -1;     // pass on the side already facing
      dx += (ox / d) * k + (-oy / d) * side * k * 0.8;
      dy += (oy / d) * k + (ox / d) * side * k * 0.8;
    }
    const turn = clamp(wrap(Math.atan2(dy, dx) - s.heading), -TURN * dt, TURN * dt);
    s.heading = wrap(s.heading + turn);
    s.bank += (clamp(turn / (dt || 1) / TURN, -1, 1) * 0.4 - s.bank) * Math.min(1, dt * 4);
    s.x += Math.cos(s.heading) * s.speed * dt;
    s.y += Math.sin(s.heading) * s.speed * dt;
    // A planet can catch a ship up from behind: never let one sit inside it.
    for (const o of obstacles) {
      const ox = s.x - o.x, oy = s.y - o.y, d = Math.hypot(ox, oy) || 1, min = o.r + 4;
      if (d < min) { s.x = o.x + ox / d * min; s.y = o.y + oy / d * min; }
    }
  }
}

// ── drawing ──
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);

/** Rasterizes one ship into img (BOX×BOX ImageData), centred, lit from the direction (lx, ly),
 *  seen from above the map's plane as steeply as its tilt (ring height / width) says. */
export function drawShip(img, s, lx, ly, tilt = 0.5, heading = s.heading) {
  const data = img.data, W = img.width;
  const SIN_E = tilt, COS_E = Math.sqrt(Math.max(0, 1 - tilt * tilt));
  data.fill(0);
  // Heading is on screen; the plane is squashed by the tilt, so undo that for the yaw.
  const yaw = Math.atan2(Math.sin(heading) / SIN_E, Math.cos(heading));
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cb = Math.cos(s.bank), sb = Math.sin(s.bank);
  const L = norm([lx, ly / SIN_E, 0.7]);
  const toWorld = ([x, y, z]) => {
    const y1 = y * cb - z * sb, z1 = y * sb + z * cb;            // roll
    return [x * cy - y1 * sy, x * sy + y1 * cy, z1];               // yaw on the plane
  };
  const project = ([X, Y, Z]) => [
    Math.round(W / 2 + X * SHIP_PX), Math.round(W / 2 + (Y * SIN_E - Z * COS_E) * SHIP_PX), Y * COS_E + Z * SIN_E,
  ];
  // Engine glow first, so the hull covers it when the ship flies toward you.
  const [ex, ey] = project(toWorld(s.model.tail));
  const glow = (s.flicker += 0.9) % 2 < 1 ? [255, 200, 80] : [255, 120, 40];
  put(data, W, ex, ey, glow);
  const tris = s.model.tris.map(t => {
    const wv = t.v.map(toWorld);
    const n = norm(cross(sub(wv[1], wv[0]), sub(wv[2], wv[0])));
    const p = wv.map(project);
    return { p, n, color: t.color, depth: (p[0][2] + p[1][2] + p[2][2]) / 3 };
  }).filter(t => t.n[1] * COS_E + t.n[2] * SIN_E > -0.05)          // facing the viewer
    .sort((a, b) => a.depth - b.depth);
  for (const t of tris) {
    const lit = 0.35 + 0.75 * Math.max(0, dot(t.n, L));
    const base = s.palette[t.color];
    fillTri(data, W, t.p, (x, y) => {
      const level = Math.min(3, Math.floor(lit * 3 + BAYER[(y & 3) * 4 + (x & 3)]));
      const k = 0.5 + level * 0.2;
      return [base[0] * k, base[1] * k, base[2] * k];
    });
  }
}

export function put(data, W, x, y, c) {
  if (x < 0 || y < 0 || x >= W || y >= W) return;
  const i = (y * W + x) * 4;
  data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
}
export function fillTri(data, W, [a, b, c], shade) {
  const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  if (area === 0) return;
  const x0 = Math.max(0, Math.min(a[0], b[0], c[0])), x1 = Math.min(W - 1, Math.max(a[0], b[0], c[0]));
  const y0 = Math.max(0, Math.min(a[1], b[1], c[1])), y1 = Math.min(W - 1, Math.max(a[1], b[1], c[1]));
  const sgn = Math.sign(area);
  const edge = (p, q, x, y) => ((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])) * sgn;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const px = x + 0.5, py = y + 0.5;
    if (edge(a, b, px, py) >= 0 && edge(b, c, px, py) >= 0 && edge(c, a, px, py) >= 0) put(data, W, x, y, shade(x, y));
  }
}

/**
 * Adds the ships' overlay canvas to map. update(dt, layout, view, obstacles) moves and draws
 * them: they fly in layout (the map at its starting tilt, where obstacles are too) and are
 * drawn on the plane as view (the same map, tipped by a drag) shows it, so they stay on it.
 * hide() clears them away while motion is off.
 */
export function mountShips(map, seed) {
  const canvas = document.createElement('canvas');
  canvas.className = 'ships';
  canvas.setAttribute('aria-hidden', 'true');
  map.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = BOX;
  const sctx = sprite.getContext('2d');
  const img = sctx.createImageData(BOX, BOX);
  let ships = null, w = 0, h = 0, shown = false, acc = 0;

  function update(dt, layout, view, obstacles) {
    if (!layout || !view) return;
    if (layout.w !== w || layout.h !== h) {
      w = layout.w; h = layout.h;
      canvas.width = Math.ceil(w / SCALE); canvas.height = Math.ceil(h / SCALE);
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
      ships = createShips(seed, w < 420 ? 2 : 3, w, h, obstacles);
    }
    if (!shown) { canvas.hidden = false; shown = true; }
    stepShips(ships, dt, w, h, obstacles);
    acc += dt;
    if (acc < 1 / 30) return;                     // redraw at a chunky 30 fps
    acc = 0;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // From the starting tilt to the view's, as the planets go (orbits.js toView): the plane
    // shrinks outside the sun's clearance, and its depth axis stretches or squashes with the tilt.
    for (const s of [...ships].sort((a, b) => a.y - b.y)) {
      if (s.away > 0) continue;
      const { x, y } = toView(layout, view, s.x, s.y);
      const ahead = toView(layout, view, s.x + Math.cos(s.heading), s.y + Math.sin(s.heading));
      const heading = Math.atan2(ahead.y - y, ahead.x - x);
      drawShip(img, s, view.cx - x, view.cy - y, view.tilt, heading);
      sctx.putImageData(img, 0, 0);
      ctx.drawImage(sprite, Math.round(x / SCALE - BOX / 2), Math.round(y / SCALE - BOX / 2));
    }
  }
  function hide() {
    if (!shown) return;
    canvas.hidden = true; shown = false;
  }
  canvas.hidden = true;
  return { update, hide };
}
