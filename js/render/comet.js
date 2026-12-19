// Now and then a comet shoots across the solar system map: flavor only, never clickable.
// Its icy nucleus is a jittered low-poly rock, drawn like the ships are (ships.js): its own
// tiny canvas, flat-shaded with ordered dithering, lit from the sun. Its coma and tail are
// dithered pixels on one overlay canvas, the tail streaming away from the sun. It flies on
// the map as it is at the starting tilt and is drawn tipped as the view is. Off when motion is off.
import { createRng } from '../rng.js';
import { toView } from '../ui/orbits.js';
import { BAYER, put, fillTri } from './ships.js';

const SCALE = 2;                  // CSS px per drawn pixel, as the ships
const BOX = 22;                   // the nucleus's own canvas, drawn pixels square
const ROCK_PX = 3;                // the nucleus's radius in drawn pixels
export const COMET_GAP = [45, 120];   // seconds between comets
const SPEED = [160, 220];         // CSS px per second
const CLEAR = 28;                 // the least gap a comet's path keeps from the sun, CSS px
const PUFFS = 150;                // tail puffs shed per second
const TAIL = ['rgb(236,248,255)', 'rgb(130,214,255)', 'rgb(70,120,220)'];   // fresh to faded
const ICE = [[0xb4, 0xc4, 0xd4], [0x8c, 0x9c, 0xb0], [0xc8, 0xd8, 0xe0]];

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };

// ── the nucleus: an icosahedron with each corner pushed in or out a little ──
const PHI = (1 + Math.sqrt(5)) / 2;
const ICO_V = [[-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0], [0, -1, PHI], [0, 1, PHI],
  [0, -1, -PHI], [0, 1, -PHI], [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1]].map(norm);
const ICO_F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2],
  [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11],
  [6, 2, 10], [8, 6, 7], [9, 8, 1]];

/** A lumpy rock about one unit across: 20 triangles, wound outward, each with an ice shade. */
export function cometRock(rng) {
  const v = ICO_V.map(p => p.map(x => x * rng.range(0.72, 1.12)));
  v.forEach(p => { p[0] *= 1.25; });              // a little longer than it is wide
  return ICO_F.map(f => {
    let [a, b, c] = f.map(i => v[i]);
    if (dot(cross(sub(b, a), sub(c, a)), a) < 0) [b, c] = [c, b];
    return { v: [a, b, c], color: rng.int(0, ICE.length - 1) };
  });
}

// ── flight ──
const bez = (c, t) => {
  const u = 1 - t;
  return { x: u * u * c.p0.x + 2 * u * t * c.p1.x + t * t * c.p2.x, y: u * u * c.p0.y + 2 * u * t * c.p1.y + t * t * c.p2.y };
};

/** A comet's path across a w×h map: in off one edge, out off the far side, bent a little
 *  toward the sun ({x, y, r}) but never into it. */
export function createComet(rng, w, h, sun) {
  const cx = w / 2, cy = h / 2, R = Math.hypot(w, h) / 2 + 24;
  let c = null;
  for (let k = 0; k < 16; k++) {
    const a = rng.range(-Math.PI, Math.PI), b = a + Math.PI + rng.range(-0.7, 0.7);
    const p0 = { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) };
    const p2 = { x: cx + R * Math.cos(b), y: cy + R * Math.sin(b) };
    const m = { x: (p0.x + p2.x) / 2, y: (p0.y + p2.y) / 2 };
    const pull = rng.range(0.1, 0.4);             // the sun's tug on it
    const p1 = { x: m.x + (sun.x - m.x) * pull, y: m.y + (sun.y - m.y) * pull };
    c = { p0, p1, p2 };
    if (closest(c, sun) >= sun.r + CLEAR) break;
    c = null;
  }
  if (!c) {                                      // no luck: straight across, along the top
    c = { p0: { x: -24, y: h * 0.12 }, p1: { x: cx, y: h * 0.12 }, p2: { x: w + 24, y: h * 0.12 } };
  }
  let len = 0, prev = c.p0;
  for (let i = 1; i <= 32; i++) { const p = bez(c, i / 32); len += Math.hypot(p.x - prev.x, p.y - prev.y); prev = p; }
  return Object.assign(c, {
    t: 0, dur: len / rng.range(...SPEED), x: c.p0.x, y: c.p0.y, heading: 0,
    rock: cometRock(rng), axis: norm([rng.range(-1, 1), rng.range(-1, 1), rng.range(-1, 1)]),
    spin: rng.range(0, 6), spinRate: rng.range(1.5, 3.5) * (rng.chance(0.5) ? 1 : -1),
    puffs: [], shed: 0, rng,
  });
}

/** How near a comet's path comes to the sun's centre. */
export function closest(c, sun) {
  let d = Infinity;
  for (let i = 0; i <= 64; i++) { const p = bez(c, i / 64); d = Math.min(d, Math.hypot(p.x - sun.x, p.y - sun.y)); }
  return d;
}

/** Moves a comet on by dt seconds. Returns false once it and its tail have left. */
export function stepComet(c, dt, sun) {
  c.spin += c.spinRate * dt;
  for (const p of c.puffs) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  c.puffs = c.puffs.filter(p => p.age < p.life);
  if (c.t < 1) {
    c.t = Math.min(1, c.t + dt / c.dur);
    const p = bez(c, c.t), q = bez(c, Math.min(1, c.t + 0.01));
    if (q.x !== p.x || q.y !== p.y) c.heading = Math.atan2(q.y - p.y, q.x - p.x);
    c.x = p.x; c.y = p.y;
    // Shed puffs: they drift away from the sun, faster and longer-lived the nearer it is.
    const ax = c.x - sun.x, ay = c.y - sun.y, d = Math.hypot(ax, ay) || 1;
    const heat = Math.min(1, (sun.r * 4) / d);
    c.shed += dt * PUFFS;
    for (; c.shed >= 1; c.shed--) {
      const r = c.rng, push = r.range(7, 20) * (0.6 + heat), fan = r.range(-1, 1) * 8;
      const hx = Math.cos(c.heading), hy = Math.sin(c.heading);
      c.puffs.push({
        x: c.x + r.range(-1.5, 1.5), y: c.y + r.range(-1.5, 1.5), age: 0, life: r.range(0.6, 1.4) * (0.7 + heat * 0.6),
        vx: ax / d * push - hx * 15 - hy * fan,
        vy: ay / d * push - hy * 15 + hx * fan,
      });
    }
  }
  return c.t < 1 || c.puffs.length > 0;
}

// ── drawing ──
/** Rasterizes the nucleus into img (BOX×BOX ImageData), centred, lit from (lx, ly). */
export function drawRock(img, c, lx, ly) {
  const data = img.data, W = img.width;
  data.fill(0);
  const [ux, uy, uz] = c.axis, cs = Math.cos(c.spin), sn = Math.sin(c.spin);
  const turn = v => {                             // Rodrigues: spin v about the axis
    const k = dot(c.axis, v), cr = cross(c.axis, v);
    return [0, 1, 2].map(i => v[i] * cs + cr[i] * sn + [ux, uy, uz][i] * k * (1 - cs));
  };
  // Screen x right, y down, so +z runs into the screen: the viewer and the light's lift are at -z.
  const d = Math.hypot(lx, ly) || 1, L = norm([lx / d, ly / d, -0.6]);
  const tris = c.rock.map(t => {
    const wv = t.v.map(turn);
    const n = norm(cross(sub(wv[1], wv[0]), sub(wv[2], wv[0])));
    const p = wv.map(([x, y]) => [Math.round(W / 2 + x * ROCK_PX), Math.round(W / 2 + y * ROCK_PX)]);
    return { p, n, color: t.color };
  }).filter(t => t.n[2] < 0.05);                    // facing the viewer
  for (const t of tris) {
    const lit = 0.3 + 0.8 * Math.max(0, dot(t.n, L));
    const base = ICE[t.color];
    fillTri(data, W, t.p, (x, y) => {
      const level = Math.min(3, Math.floor(lit * 3 + BAYER[(y & 3) * 4 + (x & 3)]));
      const k = 0.5 + level * 0.2;
      return [base[0] * k, base[1] * k, base[2] * k];
    });
  }
}

/** Draws a comet's tail and coma into ctx (in drawn pixels), and returns where its nucleus is. */
function drawTail(ctx, c, layout, view) {
  for (const p of c.puffs) {
    const { x, y } = toView(layout, view, p.x, p.y);
    const f = 1 - p.age / p.life;                    // fresh puffs bright and white, old ones blue and thin
    const px = Math.round(x / SCALE), py = Math.round(y / SCALE);
    if (f < BAYER[(py & 3) * 4 + (px & 3)]) continue;
    ctx.fillStyle = TAIL[f > 0.7 ? 0 : f > 0.4 ? 1 : 2];
    const size = f > 0.55 ? 2 : 1;
    ctx.fillRect(px, py, size, size);
  }
  const { x, y } = toView(layout, view, c.x, c.y);
  if (c.t < 1) {                                   // the coma: a dithered haze round the rock, not over it
    const ox = Math.round(x / SCALE), oy = Math.round(y / SCALE);
    ctx.fillStyle = 'rgb(200,235,255)';
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const f = 1 - Math.hypot(dx, dy) / 4.5;
      const px = ox + dx, py = oy + dy;
      ctx.fillStyle = f > 0.5 ? TAIL[0] : TAIL[1];
      if (f > 0 && f < 0.62 && f * 0.6 > BAYER[(py & 3) * 4 + (px & 3)]) ctx.fillRect(px, py, 1, 1);
    }
  }
  return { x, y };
}

/**
 * Adds the comet's overlay canvas to map. update(dt, layout, view, sun) counts down to the
 * next comet and moves and draws one while it is crossing; sun is {x, y, r} in layout px.
 * hide() clears it away while motion is off. rng: for tests; by default every visit differs.
 */
export function mountComet(map, rng = createRng((Math.random() * 2 ** 32) >>> 0)) {
  const canvas = document.createElement('canvas');
  canvas.className = 'comet';
  canvas.setAttribute('aria-hidden', 'true');
  map.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = BOX;
  const sctx = sprite.getContext('2d');
  const img = sctx.createImageData(BOX, BOX);
  let comet = null, w = 0, h = 0, acc = 0, wait = rng.range(...COMET_GAP);

  function clearAway() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    canvas.hidden = true;
  }
  function update(dt, layout, view, sun) {
    if (!layout || !view) return;
    if (layout.w !== w || layout.h !== h) {
      w = layout.w; h = layout.h;
      canvas.width = Math.ceil(w / SCALE); canvas.height = Math.ceil(h / SCALE);
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
      comet = null; clearAway();                  // its path was for the old size
    }
    if (!comet) {
      wait -= dt;
      if (wait > 0) return;
      wait = rng.range(...COMET_GAP);
      comet = createComet(rng, w, h, sun);
      canvas.hidden = false;
    }
    if (!stepComet(comet, dt, sun)) { comet = null; clearAway(); return; }
    acc += dt;
    if (acc < 1 / 30) return;                     // redraw at a chunky 30 fps, as the ships
    acc = 0;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const { x, y } = drawTail(ctx, comet, layout, view);
    if (comet.t < 1) {
      drawRock(img, comet, view.cx - x, view.cy - y);
      sctx.putImageData(img, 0, 0);
      ctx.drawImage(sprite, Math.round(x / SCALE - BOX / 2), Math.round(y / SCALE - BOX / 2));
    }
  }
  function hide() { if (!canvas.hidden) clearAway(); }
  canvas.hidden = true;
  return { update, hide, get active() { return !!comet; } };
}
