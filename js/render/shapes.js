// Abstract worlds' bodies. A planet whose visual names a `shape` is not drawn as a sphere:
// it is a list of low-poly triangles built here, the same for the WebGL renderer and the
// software one (album thumbnails), so both show the same thing.
//
// Triangles are in body space (y up, the reference sphere has radius 1; nothing goes past
// SHAPE_EXTENT): { a, b, c, n, uv } samples the planet's surface texture at each corner,
// { a, b, c, n, color, glow } is one flat colour (0..1), lit unless `glow`. `n` follows the
// winding (b - a) × (c - a); renderers light whichever side faces the viewer, so shapes may
// be seen from both sides (a Möbius strip has only one).
import { add, mul, cross, norm, dot } from './features.js';
import { hex } from './texture.js';
import { createRng } from '../rng.js';

export const SHAPES = ['paper', 'mobius', 'railway', 'skyworld', 'cube', 'shell', 'ring', 'whale', 'built', 'breathing'];
export const SHAPE_EXTENT = 1.15;
export const hasShape = visual => SHAPES.includes(visual && visual.shape);

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const lerp = (a, b, f) => add(a, mul(sub(b, a), f));
const faceN = (a, b, c) => norm(cross(sub(b, a), sub(c, a)));
const tex = (list, a, b, c, uv) => list.push({ a, b, c, n: faceN(a, b, c), uv });
const flat = (list, a, b, c, color, glow = false) => list.push({ a, b, c, n: faceN(a, b, c), color, glow });
// Tips a point forward about x, so a loop is seen open rather than edge-on.
const tip = (p, a) => [p[0], p[1] * Math.cos(a) - p[2] * Math.sin(a), p[1] * Math.sin(a) + p[2] * Math.cos(a)];
const rgb = (h, k = 1) => hex(h).map(x => Math.min(1, (x / 255) * k));

// Longitude/latitude of a direction, as texture coordinates.
const sphUv = p => { const q = norm(p); return [Math.atan2(q[2], q[0]) / (Math.PI * 2) + 0.5, Math.asin(Math.max(-1, Math.min(1, q[1]))) / Math.PI + 0.5]; };
// A triangle's corners' u never jump across the texture seam.
const unwrap = uvs => {
  const us = uvs.map(t => t[0]);
  if (Math.max(...us) - Math.min(...us) < 0.5) return uvs;
  return uvs.map(([u, v]) => [u < 0.5 ? u + 1 : u, v]);
};

// A low-poly sphere's triangles (lon × lat), centred on c with radius r. `uvAt` maps a unit
// direction to texture coordinates; `jitter(dir)` may push a vertex in or out.
function ball(c, r, lon, lat, { uvAt = sphUv, jitter = () => 1, rx = 1, ry = 1 } = {}) {
  const grid = [];
  for (let i = 0; i <= lat; i++) {
    const phi = (i / lat - 0.5) * Math.PI, row = [];
    for (let j = 0; j <= lon; j++) {
      const th = (j / lon) * Math.PI * 2;
      const d = [Math.cos(phi) * Math.cos(th), Math.sin(phi), Math.cos(phi) * Math.sin(th)];
      const k = r * jitter(d);
      row.push({ d, p: add(c, [d[0] * k * rx, d[1] * k * ry, d[2] * k * rx]) });
    }
    row[lon].p = row[0].p;   // close the seam on the jittered vertex
    if (i === 0 || i === lat) for (const q of row) q.p = row[0].p;   // one vertex per pole
    grid.push(row);
  }
  const out = [];
  for (let i = 0; i < lat; i++) for (let j = 0; j < lon; j++) {
    const A = grid[i][j], B = grid[i + 1][j], C = grid[i + 1][j + 1], D = grid[i][j + 1];
    const uv = (P, jj) => { const [u, v] = uvAt(P.d); return [jj === lon ? u + (u < 0.5 ? 1 : 0) : u, v]; };
    // A pole row has one real triangle per cell, not two.
    if (i > 0) out.push([A.p, B.p, D.p, unwrap([uv(A, j), uv(B, j), uv(D, j + 1)])]);
    if (i < lat - 1) out.push([B.p, C.p, D.p, unwrap([uv(B, j), uv(C, j + 1), uv(D, j + 1)])]);
  }
  return out;
}

// ── The shapes ────────────────────────────────────────────────────────────────

// Paper: a crumpled ball under loose sheets, each sheet bent round the world, stacked a
// little above the last, with one corner turned up. Some sheets are ruled. The crumpled ball
// shows in the gaps between them.
function paper(v, r) {
  const list = [], flats = [];
  const amt = new Map();
  const jitter = d => {
    const key = d.map(x => x.toFixed(3)).join();
    if (!amt.has(key)) amt.set(key, 0.9 + r() * 0.14);
    return amt.get(key);
  };
  for (const [a, b, c, uv] of ball([0, 0, 0], 0.8, 10, 7, { jitter })) tex(list, a, b, c, uv);
  const pal = v.palette || ['#a89c84', '#e2d8c0', '#fbf6ea'];
  const light = rgb(pal[2]), mid = rgb(pal[1]), ink = lerp(rgb(pal[0]), light, 0.35);
  const out = (a, b, c, col) => {   // wind each face outward, so it lights from the right side
    if (dot(faceN(a, b, c), add(add(a, b), c)) < 0) flat(flats, a, c, b, col); else flat(flats, a, b, c, col);
  };
  const N = 16, G = 3;
  for (let k = 0; k < N; k++) {
    const y = 1 - (2 * (k + 0.5)) / N, rr = Math.sqrt(1 - y * y), ph = k * 2.39996;
    const dir = norm(add([Math.cos(ph) * rr, y, Math.sin(ph) * rr], [r() * 0.3 - 0.15, r() * 0.3 - 0.15, r() * 0.3 - 0.15]));
    const u0 = norm(cross(dir, Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), w0 = cross(dir, u0), spin = r() * Math.PI;
    const u = add(mul(u0, Math.cos(spin)), mul(w0, Math.sin(spin))), w = cross(dir, u);
    const hs = 0.36 + r() * 0.1, hq = hs * 0.77, rad = 0.88 + k * 0.006, si = r() < 0.5 ? -1 : 1, sj = r() < 0.5 ? -1 : 1;
    const col = lerp(mid, light, 0.45 + r() * 0.55);
    const at = (s, q, up = 0) => {
      const f = ((s / hs) * si + (q / hq) * sj) / 2, curl = f > 0.35 ? 0.15 * ((f - 0.35) / 0.65) ** 2 : 0;
      return mul(norm(add(dir, add(mul(u, s), mul(w, q)))), rad + curl + up);
    };
    for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
      const s0 = -hs + (2 * hs * i) / G, s1 = -hs + (2 * hs * (i + 1)) / G, q0 = -hq + (2 * hq * j) / G, q1 = -hq + (2 * hq * (j + 1)) / G;
      out(at(s0, q0), at(s1, q0), at(s1, q1), col); out(at(s0, q0), at(s1, q1), at(s0, q1), col);
    }
    if (r() < 0.45) for (let l = 1; l <= 4; l++) {   // ruled lines, stopping short of the turned corner
      const q = -hq + (2 * hq * l) / 5, e = 0.012;
      for (let i = 0; i < G; i++) {
        const s0 = -hs * 0.85 + (1.7 * hs * i) / G, s1 = -hs * 0.85 + (1.7 * hs * (i + 1)) / G;
        out(at(s0, q - e, 0.01), at(s1, q - e, 0.01), at(s1, q + e, 0.01), ink);
        out(at(s0, q - e, 0.01), at(s1, q + e, 0.01), at(s0, q + e, 0.01), ink);
      }
    }
  }
  return { tex: list, flat: flats };
}

// A Möbius strip: one surface, one edge. A wide band, so the half twist shows, and its one
// edge is picked out in a bright stripe: follow it and it goes round twice before it meets
// itself. The texture runs along the band.
function mobius(v) {
  const list = [], flats = [], R = 0.68, W = 0.44, E = 0.06, N = 48, M = 3;
  const at = (s, w) => {
    const u = (s / N) * Math.PI * 2, k = R + w * Math.cos(u / 2);
    return tip([k * Math.cos(u), w * Math.sin(u / 2), k * Math.sin(u)], 0.55);
  };
  const edge = rgb(v.edgeColor || '#ffd070');
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < M; j++) {
      const w0 = -W + E + (2 * (W - E) * j) / M, w1 = -W + E + (2 * (W - E) * (j + 1)) / M;
      const a = at(i, w0), b = at(i + 1, w0), c = at(i + 1, w1), d = at(i, w1);
      const u0 = i / N, u1 = (i + 1) / N, v0 = 0.3 + (0.4 * j) / M, v1 = 0.3 + (0.4 * (j + 1)) / M;
      tex(list, a, b, c, [[u0, v0], [u1, v0], [u1, v1]]);
      tex(list, a, c, d, [[u0, v0], [u1, v1], [u0, v1]]);
    }
    for (const [w0, w1] of [[-W, -W + E], [W - E, W]]) {
      const a = at(i, w0), b = at(i + 1, w0), c = at(i + 1, w1), d = at(i, w1);
      flat(flats, a, b, c, edge); flat(flats, a, c, d, edge);
    }
  }
  return { tex: list, flat: flats, at, N };
}

// Railway moons: small moons round a loop, joined by rails.
function railway(v, r) {
  const n = 6, stations = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r() * 0.3;
    const rad = 0.7 + r() * 0.1;
    stations.push({ c: tip([Math.cos(a) * rad, Math.sin(a * 2 + r()) * 0.2, Math.sin(a) * rad], 0.95), r: 0.2 + r() * 0.1, off: r() });
  }
  const list = [], flats = [];
  for (const s of stations) for (const [a, b, c, uv] of ball(s.c, s.r, 8, 5, { uvAt: d => { const [u, vv] = sphUv(d); return [u * 0.5 + s.off, vv]; } })) tex(list, a, b, c, uv);
  const railCol = rgb(v.railColor || '#8a8478');
  for (let i = 0; i < n; i++) beam(flats, stations[i].c, stations[(i + 1) % n].c, 0.03, railCol);
  return { tex: list, flat: flats, stations };
}

// A square beam from p to q, w wide.
function beam(list, p, q, w, color, glow = false) {
  const ax = norm(sub(q, p)), side = norm(cross(ax, Math.abs(ax[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), up = cross(side, ax);
  const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => add(mul(side, x * w), mul(up, y * w)));
  for (let k = 0; k < 4; k++) {
    const c0 = corners[k], c1 = corners[(k + 1) % 4];
    const a = add(p, c0), b = add(q, c0), c = add(q, c1), d = add(p, c1);
    flat(list, a, b, c, color, glow); flat(list, a, c, d, color, glow);
  }
}

// Open sky: drifting cloud masses with no ground under them.
function skyworld(v, r) {
  // A loose swarm of small, flat-bottomed clouds round empty sky, each a few puffs, so they
  // read as clouds and the giants show between. One of them carries your dome.
  const list = [], flats = [], clouds = [], N = 8;
  // The sky itself: a ball of open air, darker below and pale at the top, that the clouds
  // sit half in and half out of.
  const [skyLow, skyHigh] = (v.skyColor || ['#3a5a9a', '#9ac8f0']).map(h => rgb(h));
  for (const [a, b, c] of ball([0, 0, 0], 0.6, 10, 6)) {
    const y = (a[1] + b[1] + c[1]) / 3 / 0.6;
    const col = lerp(skyLow, skyHigh, (y + 1) / 2);
    if (dot(faceN(a, b, c), add(add(a, b), c)) < 0) flat(flats, a, c, b, col); else flat(flats, a, b, c, col);
  }
  for (let k = 0; k < N; k++) {
    const y = 1 - (2 * (k + 0.5)) / N, rr = Math.sqrt(1 - y * y), ph = k * 2.39996;
    const c = mul(norm(add([Math.cos(ph) * rr, y * 0.8, Math.sin(ph) * rr], [r() * 0.3 - 0.15, r() * 0.2 - 0.1, r() * 0.3 - 0.15])), 0.66);
    const size = 0.14 + r() * 0.04, floor = c[1] - size * 0.35;
    clouds.push({ c, size });
    const side = norm(cross([0, 1, 0], c[0] || c[2] ? c : [1, 0, 0]));
    for (const [off, k2] of [[0, 1], [-1, 0.72], [1, 0.78]]) {
      const pc = add(add(c, mul(side, off * size * 0.95)), [0, k2 === 1 ? size * 0.15 : 0, 0]), bumps = new Map();
      const jitter = dd => { const key = dd.map(x => x.toFixed(3)).join(); if (!bumps.has(key)) bumps.set(key, 0.9 + r() * 0.18); return bumps.get(key); };
      for (const tri of ball(pc, size * k2, 6, 3, { jitter })) {
        const [a2, b, cc, uv] = tri.map((q, i) => (i < 3 ? [q[0], Math.max(q[1], floor), q[2]] : q));
        tex(list, a2, b, cc, uv);
      }
    }
  }
  // The dome on the top cloud: a small pale cap.
  const home = clouds.reduce((a, b) => (b.c[1] > a.c[1] ? b : a));
  const top = add(home.c, [0, home.size * 1.05, 0]), dome = rgb(v.domeColor || '#f0f4ff');
  for (let i = 0; i < 6; i++) {
    const a0 = (i / 6) * Math.PI * 2, a1 = ((i + 1) / 6) * Math.PI * 2, d = 0.05;
    flat(flats, add(top, [Math.cos(a0) * d, -0.01, Math.sin(a0) * d]), add(top, [0, 0.045, 0]), add(top, [Math.cos(a1) * d, -0.01, Math.sin(a1) * d]), dome);
  }
  return { tex: list, flat: flats, clouds };
}

// A giant flier: a long diamond body and two wide wings, flapping.
function giant(list, pos, fwd, t, scale, color) {
  // Banked into the turn, so the wings show from a level view.
  const r0 = norm(cross(fwd, [0, 1, 0])), u0 = cross(r0, fwd), bank = 0.7;
  const right = add(mul(r0, Math.cos(bank)), mul(u0, Math.sin(bank))), up = cross(right, fwd);
  const P = (x, y, z) => add(pos, add(add(mul(right, x * scale), mul(up, y * scale)), mul(fwd, z * scale)));
  const nose = P(0, 0, 0.6), tail = P(0, 0.02, -0.7), top = P(0, 0.15, 0), bot = P(0, -0.12, 0), l = P(-0.17, 0, 0), rr = P(0.17, 0, 0);
  for (const [a, b] of [[top, rr], [rr, bot], [bot, l], [l, top]]) { flat(list, nose, a, b, color); flat(list, tail, a, b, color); }
  const flap = Math.sin(t * 1.7) * 0.32;
  for (const s of [-1, 1]) {
    const root0 = P(s * 0.08, 0, 0.22), root1 = P(s * 0.08, 0, -0.25), tip = P(s * 0.85, flap, -0.18), mid = P(s * 0.45, flap * 0.5, 0.12);
    flat(list, root0, mid, root1, color); flat(list, mid, tip, root1, color);
  }
  const tailFin = P(0, 0.05, -0.95);
  flat(list, tail, P(-0.18, 0.02, -1), tailFin, color); flat(list, tail, tailFin, P(0.18, 0.02, -1), color);
}

// A box on a face: centre c, along axes (u, w) of the face, standing out along n.
function box(list, c, u, w, n, size, height, color, glow = false) {
  const P = (x, y, z) => add(c, add(add(mul(u, x * size), mul(w, y * size)), mul(n, z * height)));
  const v = [P(-1, -1, 0), P(1, -1, 0), P(1, 1, 0), P(-1, 1, 0), P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)];
  for (const [a, b, cc, d] of [[4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) {
    flat(list, v[a], v[b], v[cc], color, glow); flat(list, v[a], v[cc], v[d], color, glow);
  }
}

// A perfect cube, each face a 3 × 3 grid (so it wobbles like the rest), each its own slice of
// the texture. Your dome sits on top; a few square blocks stand about; hot tiles glow.
function cube(v, r) {
  const list = [], flats = [], h = 0.62, G = 3;
  const faces = [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]],
    [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
  faces.forEach(([nrm, U, V], f) => {
    const pt = (i, j) => add(mul(nrm, h), add(mul(U, h * (-1 + (2 * i) / G)), mul(V, h * (-1 + (2 * j) / G))));
    const uv = (i, j) => [(f + 0.08 + (0.84 * i) / G) / 6, 0.2 + (0.6 * j) / G];
    for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
      tex(list, pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), [uv(i, j), uv(i + 1, j), uv(i + 1, j + 1)]);
      tex(list, pt(i, j), pt(i + 1, j + 1), pt(i, j + 1), [uv(i, j), uv(i + 1, j + 1), uv(i, j + 1)]);
      // Hot tiles, when the cube is baking: about a third of them glow.
      if (v.heat && r() < 0.35) {
        const lift = (a, b) => add(pt(a, b), mul(nrm, 0.006));
        const hot = rgb(v.heat);
        flat(flats, lift(i + 0.1, j + 0.1), lift(i + 0.9, j + 0.1), lift(i + 0.9, j + 0.9), hot, true);
        flat(flats, lift(i + 0.1, j + 0.1), lift(i + 0.9, j + 0.9), lift(i + 0.1, j + 0.9), hot, true);
      }
    }
    // A few square blocks: rooms, hatches, the vending machine.
    for (let k = 0; k < 2; k++) {
      const c = add(mul(nrm, h), add(mul(U, h * (r() * 1.4 - 0.7)), mul(V, h * (r() * 1.4 - 0.7))));
      box(flats, c, U, V, nrm, 0.05 + r() * 0.04, 0.05 + r() * 0.1, rgb((v.palette || [])[2] || '#b8f0a0', 0.9));
    }
  });
  // Your dome, on the top face.
  const dome = rgb('#f0f0f0');
  for (const [a, b, c] of ball([0.18, h, 0.12], 0.09, 6, 4)) if (a[1] >= h - 0.01 || b[1] >= h - 0.01 || c[1] >= h - 0.01) flat(flats, a, b, c, dome);
  return { tex: list, flat: flats };
}

// A shell: a hollow sphere broken open, with a small sun hanging inside.
function shell(v, r) {
  const list = [], flats = [];
  const lon = 16, lat = 9, open = 1.15;
  const axis = norm([0.55, 0.3, 0.78]), side = norm(cross(axis, [1, 0, 0])), fwd = cross(side, axis);
  const rim = Array.from({ length: lon }, () => open + r() * 0.3);
  const dir = (i, j) => {
    const th = (j % lon) / lon * Math.PI * 2, a = rim[j % lon] + (i / lat) * (Math.PI - rim[j % lon]);
    return add(mul(axis, Math.cos(a)), add(mul(side, Math.sin(a) * Math.cos(th)), mul(fwd, Math.sin(a) * Math.sin(th))));
  };
  // The inside is lit by the little sun: bright at the back of the bowl, in shadow under the
  // rim, each facet a little different, so it reads as a hollow and not a disc.
  const inside = rgb((v.palette || [])[1] || '#a06030');
  const rimCol = rgb((v.palette || [])[2] || '#f0c080', 0.9);
  for (let i = 0; i < lat; i++) for (let j = 0; j < lon; j++) {
    const ds = [dir(i, j), dir(i + 1, j), dir(i + 1, j + 1), dir(i, j + 1)];
    const uv = unwrap(ds.map(sphUv));
    tex(list, ds[0], ds[1], ds[2], [uv[0], uv[1], uv[2]]); tex(list, ds[0], ds[2], ds[3], [uv[0], uv[2], uv[3]]);
    const inn = ds.map(d => mul(d, 0.94));
    const k = (0.22 + 0.78 * Math.pow((i + 0.5) / lat, 0.9)) * (0.88 + r() * 0.24);
    const col = inside.map(x => Math.min(1, x * k));
    flat(flats, inn[0], inn[1], inn[2], col, true); flat(flats, inn[0], inn[2], inn[3], col, true);
    // The broken edge: the thickness of the shell, catching the light.
    if (i === 0) { flat(flats, ds[0], ds[3], inn[3], rimCol); flat(flats, ds[0], inn[3], inn[0], rimCol); }
  }
  const sun = rgb(v.sunColor || '#ffd070');
  for (const [a, b, c] of ball(mul(axis, -0.05), 0.22, 6, 4)) flat(flats, a, b, c, sun, true);
  return { tex: list, flat: flats };
}

// A ring world: a band round a small sun, land on the inside, walls at both edges to hold
// the air in. Tipped well over, so you look into the far side of it.
function ring(v, r) {
  const list = [], flats = [], R = 0.98, W = 0.27, N = 40;
  const P = (u, y, rad) => tip([rad * Math.cos(u), y, rad * Math.sin(u)], 0.72);
  const metal = rgb(v.metalColor || '#6a6e78'), wall = rgb(v.metalColor || '#6a6e78', 1.35);
  for (let i = 0; i < N; i++) {
    const u0 = (i / N) * Math.PI * 2, u1 = ((i + 1) / N) * Math.PI * 2, s0 = i / N, s1 = (i + 1) / N;
    tex(list, P(u0, -W, R), P(u1, -W, R), P(u1, W, R), [[s0, 0.3], [s1, 0.3], [s1, 0.7]]);
    tex(list, P(u0, -W, R), P(u1, W, R), P(u0, W, R), [[s0, 0.3], [s1, 0.7], [s0, 0.7]]);
    // The outside of the band: bare metal.
    flat(flats, P(u0, -W, R + 0.03), P(u1, -W, R + 0.03), P(u1, W, R + 0.03), metal);
    flat(flats, P(u0, -W, R + 0.03), P(u1, W, R + 0.03), P(u0, W, R + 0.03), metal);
    // The walls, standing in from both edges.
    for (const y of [-W, W]) {
      flat(flats, P(u0, y, R + 0.03), P(u1, y, R + 0.03), P(u1, y, R - 0.08), wall);
      flat(flats, P(u0, y, R + 0.03), P(u1, y, R - 0.08), P(u0, y, R - 0.08), wall);
    }
  }
  const sun = rgb(v.sunColor || '#fff0c0');
  for (const [a, b, c] of ball([0, 0, 0], 0.13, 6, 4)) flat(flats, a, b, c, sun, true);
  return { tex: list, flat: flats };
}

// A whale that swims between the stars, with a patch of land on its back and your dome on
// the land. Drawn smaller than the other shapes, with what makes a whale read as a whale
// from across a room: a long body tapering to a tail that sweeps up, flukes raised in a V,
// long flippers, a pale belly and a spout. The flukes beat, the flippers paddle, the spout
// rises and falls (see shapeModel).
function whale(v, r) {
  const list = [], flats = [], K = 14, M = 10, S = 0.86;
  const skin = rgb(v.skinColor || '#4a5a78'), belly = rgb(v.bellyColor || '#a8b4c8');
  // Tail (t = 0) to head (t = 1): position along the body, half-thickness, and how far the
  // tail sweeps up.
  const z = t => S * (-0.82 + 1.74 * t);
  // Slim at the tail, thickest two-thirds along, with a big blunt head.
  const rad = t => S * (0.04 + 0.42 * (t < 0.65 ? Math.pow(Math.sin((Math.PI / 2) * (t / 0.65)), 1.4) : Math.cos((Math.PI / 2) * ((t - 0.65) / 0.35) * 0.8)));
  const lift = t => t < 0.45 ? S * 1.6 * (0.45 - t) ** 2 : 0;
  const at = (k, m) => {
    const t = k / K, th = (m / M) * Math.PI * 2, q = rad(t);
    return [q * Math.cos(th), q * 0.82 * Math.sin(th) + lift(t), z(t)];
  };
  for (let k = 0; k < K; k++) for (let m = 0; m < M; m++) {
    const a = at(k, m), b = at(k + 1, m), c = at(k + 1, m + 1), d = at(k, m + 1);
    const th = ((m + 0.5) / M) * Math.PI * 2, t = (k + 0.5) / K;
    // The land: along the top of the back, the middle of the body.
    if (Math.sin(th) > 0.55 && t > 0.38 && t < 0.78) {
      const uv = [[k / K, m / M], [(k + 1) / K, m / M], [(k + 1) / K, (m + 1) / M], [k / K, (m + 1) / M]];
      tex(list, a, b, c, [uv[0], uv[1], uv[2]]); tex(list, a, c, d, [uv[0], uv[2], uv[3]]);
    } else {
      const col = Math.sin(th) < -0.35 && t > 0.3 ? belly : skin;
      flat(flats, a, b, c, col); flat(flats, a, c, d, col);
    }
  }
  // Snout and tail stock closed off.
  const nose = [0, 0, z(1) + S * 0.04], stock = [0, lift(0), z(0) - S * 0.02];
  for (let m = 0; m < M; m++) { flat(flats, at(K, m), nose, at(K, m + 1), skin); flat(flats, at(0, m + 1), stock, at(0, m), skin); }
  // Your dome, and a few trees, on its back.
  const back = t => rad(t) * 0.82;
  const dome = rgb('#f0f0f0'), tree = rgb((v.palette || [])[0] || '#1c4a28', 1.2);
  for (const [a, b, c] of ball([0, back(0.58) + 0.01, z(0.58)], S * 0.08, 6, 4)) flat(flats, a, b, c, dome);
  for (let k = 0; k < 4; k++) {
    const t = 0.42 + r() * 0.32, x = (r() - 0.5) * 0.2, y = Math.sqrt(Math.max(0, back(t) ** 2 - x * x * 0.7));
    const base = [x, y, z(t)], tipP = [x, y + S * 0.12, z(t)], w = S * 0.035;
    for (let s = 0; s < 3; s++) {
      const a1 = (s / 3) * Math.PI * 2, a2 = ((s + 1) / 3) * Math.PI * 2;
      flat(flats, add(base, [Math.cos(a1) * w, 0, Math.sin(a1) * w]), tipP, add(base, [Math.cos(a2) * w, 0, Math.sin(a2) * w]), tree);
    }
  }
  // Eyes: small and pale, low on the head.
  const eye = rgb(v.eyeColor || '#e8f0ff');
  for (const s of [-1, 1]) {
    const c = [s * rad(0.88) * 0.97, -S * 0.06, z(0.88)], e = S * 0.04;
    flat(flats, add(c, [0, e, 0]), add(c, [0, -e * 0.6, e]), add(c, [0, -e * 0.6, -e]), eye, true);
  }
  for (const tr of [...list, ...flats]) rollWhale(tr);
  return { tex: list, flat: flats, z, rad, lift, back, S, skin };
}
// The whale is rolled a little onto its side, toward you (it rocks side-on: see ROCK), so
// its back, its meadow and its flukes show rather than its edge.
const WHALE_ROLL = 0.5;
const rollPt = p => [p[0] * Math.cos(WHALE_ROLL) - p[1] * Math.sin(WHALE_ROLL), p[0] * Math.sin(WHALE_ROLL) + p[1] * Math.cos(WHALE_ROLL), p[2]];
function rollWhale(tr) { tr.a = rollPt(tr.a); tr.b = rollPt(tr.b); tr.c = rollPt(tr.c); tr.n = rollPt(tr.n); return tr; }

// A built planet: a ball of panels with glowing seams, lit windows, aerials, and a crown of
// blocks round one pole. A maintenance light runs round the equator (see shapeModel).
function built(v, r) {
  const list = [], flats = [], R = 0.9;
  for (const [a, b, c, uv] of ball([0, 0, 0], R, 16, 10)) tex(list, a, b, c, uv);
  const seam = rgb(v.seamColor || '#60d0ff'), lights = rgb(v.lightColor || '#ffe080'), metal = rgb(v.metalColor || '#8a8e98');
  // Seams: the equator and two meridians, a thin glowing strip each.
  const strip = (f, n) => {
    for (let i = 0; i < n; i++) {
      const [a0, b0] = f(i / n), [a1, b1] = f((i + 1) / n);
      flat(flats, a0, a1, b1, seam, true); flat(flats, a0, b1, b0, seam, true);
    }
  };
  const ringAt = (t, k) => { const u = t * Math.PI * 2; return [[Math.cos(u) * R * 1.005, -0.012, Math.sin(u) * R * 1.005], [Math.cos(u) * R * 1.005, 0.012, Math.sin(u) * R * 1.005]].map(p => k(p)); };
  strip(t => ringAt(t, p => p), 24);
  strip(t => ringAt(t, p => [p[1], p[0], p[2]]), 24);
  strip(t => ringAt(t, p => [p[2], p[0], p[1]]).map(q => [q[0], q[1], q[2]]), 24);
  // Lit windows.
  for (let k = 0; k < 18; k++) {
    const d = norm([r() * 2 - 1, r() * 2 - 1, r() * 2 - 1]), u = norm(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), w = cross(d, u);
    const c = mul(d, R * 1.006), s = 0.025;
    const q = (x, y) => add(c, add(mul(u, x * s), mul(w, y * s * 0.6)));
    flat(flats, q(-1, -1), q(1, -1), q(1, 1), lights, true); flat(flats, q(-1, -1), q(1, 1), q(-1, 1), lights, true);
  }
  // Aerials, with a light on top.
  for (let k = 0; k < 4; k++) {
    const d = norm([r() * 2 - 1, (r() * 2 - 1) * 0.8, r() * 2 - 1]);
    beam(flats, mul(d, R * 0.98), mul(d, 1.07), 0.014, metal);
    beam(flats, mul(d, 1.07), mul(d, 1.1), 0.022, lights, true);
  }
  // A crown of blocks round the north pole.
  const up = [0, 1, 0];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2, d = norm([Math.cos(a) * 0.45, 0.89, Math.sin(a) * 0.45]);
    const u = norm(cross(d, [Math.cos(a + 1.57), 0, Math.sin(a + 1.57)])), w = cross(d, u);
    box(flats, mul(d, R * 0.99), u, w, d, 0.045, 0.08, metal);
  }
  return { tex: list, flat: flats, R, up };
}

// A living planet: a soft, lumpy ball that breathes (see breath and shapeModel).
function breathing(v, r) {
  const list = [], amt = new Map();
  const jitter = d => { const key = d.map(x => x.toFixed(3)).join(); if (!amt.has(key)) amt.set(key, 0.96 + r() * 0.07); return amt.get(key); };
  for (const [a, b, c, uv] of ball([0, 0, 0], 1, 16, 10, { jitter })) tex(list, a, b, c, uv);
  return { tex: list, flat: [] };
}
// How big a breathing planet is at time t: from 75% to 100%, one breath every ~12 seconds,
// a little longer at the top and bottom, as breathing is.
export const breath = t => 0.875 + 0.125 * Math.sin(Math.sin(t * 0.5) * Math.PI / 2);

// A small flock (cranes, gulls, square-winged birds) circling the world, wings beating.
function flock(list, color, t, seed) {
  for (let k = 0; k < 5; k++) {
    const a = t * 0.35 + k * 0.28 + seed, y = 0.6 + Math.sin(t * 0.5 + k) * 0.04 + (k % 2) * 0.05;
    const rad = 0.78 - (k % 2) * 0.05;
    const pos = [Math.cos(a) * rad, y, Math.sin(a) * rad], fwd = norm([-Math.sin(a), 0, Math.cos(a)]);
    const side = norm(cross(fwd, [0, 1, 0])), flap = Math.sin(t * 6 + k * 1.3) * 0.035;
    const tipL = add(add(pos, mul(side, 0.06)), [0, flap, 0]), tipR = add(add(pos, mul(side, -0.06)), [0, flap, 0]);
    const nose = add(pos, mul(fwd, 0.03)), tail = add(pos, mul(fwd, -0.02));
    flat(list, nose, tipL, tail, color); flat(list, nose, tail, tipR, color);
  }
}

const BUILD = { paper, mobius, railway, skyworld, cube, shell, ring, whale, built, breathing };
const cache = new Map();
function base(visual) {
  const key = `${visual.shape}|${visual.seed >>> 0}|${visual.heat || ''}|${(visual.palette || []).join()}`;
  let m = cache.get(key);
  if (!m) {
    m = BUILD[visual.shape](visual, createRng(`shape:${key}`).next);
    cache.set(key, m);
    if (cache.size > 40) cache.delete(cache.keys().next().value);
  }
  return m;
}

/**
 * A shaped planet at time t: { tex, flat } triangle lists in body space (see the top of
 * this file). Fixed parts are built once per planet; moving parts (the train, the giants,
 * the light that runs along the Möbius strip) are added per frame.
 */
export function shapeModel(visual, t = 0) {
  const m = base(visual);
  const moving = [];
  if (visual.shape === 'mobius') {
    // Your dome's light, running round the only side there is.
    const s = (t * 1.2) % m.N, p = m.at(s, 0), q = m.at(s + 0.6, 0), up = norm(cross(sub(q, p), sub(m.at(s, 0.1), p)));
    const lamp = rgb(visual.lampColor || '#fff0a0');
    beam(moving, add(p, mul(up, 0.03)), add(q, mul(up, 0.03)), 0.03, lamp, true);
  } else if (visual.shape === 'railway') {
    // A three-carriage train, round and round, through every moon.
    const st = m.stations, n = st.length, cars = rgb(visual.trainColor || '#d84a3a'), lamp = rgb('#fff0a0');
    for (let k = 0; k < 3; k++) {
      const pos = ((t * 0.18 - k * 0.11) % n + n) % n, i = Math.floor(pos), f = pos - i;
      const a = st[i].c, b = st[(i + 1) % n].c, dirn = norm(sub(b, a));
      const at = lerp(a, b, f), lift = mul(norm(cross(dirn, cross([0, 1, 0], dirn))), 0.03);
      beam(moving, add(sub(at, mul(dirn, 0.05)), lift), add(add(at, mul(dirn, 0.05)), lift), 0.045, k === 0 ? lamp : cars, k === 0);
    }
  } else if (visual.shape === 'skyworld') {
    const col = rgb(visual.giantColor || '#8a7aa8');
    for (let k = 0; k < 2; k++) {
      const a = t * (0.13 + k * 0.05) + k * 2.6, rad = 0.72 + k * 0.04, hgt = 0.2 - k * 0.4 + Math.sin(t * 0.3 + k) * 0.05;
      const pos = [Math.cos(a) * rad, hgt, Math.sin(a) * rad], fwd = norm([-Math.sin(a), 0, Math.cos(a)]);
      giant(moving, pos, fwd, t + k * 1.3, 0.36 - k * 0.04, col);
    }
  } else if (visual.shape === 'whale') {
    // Flukes swept back and up in a V, beating slowly; long flippers paddling; a spout.
    const from = moving.length;
    const S = m.S, skin = m.skin, z0 = m.z(0) - S * 0.02, y0 = m.lift(0), beat = Math.sin(t * 1.1) * S * 0.16;
    const stock = [0, y0, z0], notch = [0, y0 + beat * 0.7, z0 - S * 0.12];
    for (const sd of [-1, 1]) {
      const tipF = [sd * S * 0.4, y0 + S * 0.12 + beat, z0 - S * 0.2], root = [sd * S * 0.06, y0, z0 + S * 0.04];
      flat(moving, stock, tipF, notch, skin); flat(moving, root, tipF, stock, skin);
    }
    const paddle = Math.sin(t * 1.1 + 1) * S * 0.12;
    for (const sd of [-1, 1]) {
      const root0 = [sd * m.rad(0.7) * 0.85, -S * 0.16, m.z(0.72)], root1 = [sd * m.rad(0.64) * 0.85, -S * 0.18, m.z(0.64)];
      flat(moving, root0, [sd * S * 0.62, -S * 0.42 + paddle, m.z(0.5)], root1, skin);
    }
    // The spout: a few puffs rising from the blowhole and spreading, over and over.
    const spray = rgb('#e8f4ff'), hole = [0, m.back(0.86) + S * 0.02, m.z(0.86)];
    for (let k = 0; k < 6; k++) {
      const f = ((t * 0.5 + k / 6) % 1), h = S * 0.5 * f, sp = S * 0.16 * f * (k % 2 ? 1 : -1), sz = S * 0.075 * (1 - f * 0.5);
      const c = add(hole, [sp * 0.6, h, sp * 0.4]);
      flat(moving, add(c, [-sz, 0, 0]), add(c, [sz, 0, 0]), add(c, [0, sz * 1.6, 0]), spray, true);
    }
    for (let i = from; i < moving.length; i++) rollWhale(moving[i]);
  } else if (visual.shape === 'built') {
    // A maintenance light runs round the equator seam.
    const a = t * 0.7, p = [Math.cos(a) * m.R * 1.01, 0, Math.sin(a) * m.R * 1.01], q = [Math.cos(a + 0.12) * m.R * 1.01, 0, Math.sin(a + 0.12) * m.R * 1.01];
    beam(moving, p, q, 0.022, rgb(visual.lightColor || '#ffe080'), true);
  }
  if (visual.birds) flock(moving, rgb(visual.birds), t, (visual.seed >>> 0) % 7);
  if (visual.shape === 'breathing') {
    // The whole planet swells and shrinks; the birds keep their distance.
    const k = breath(t), grow = tr => ({ ...tr, a: mul(tr.a, k), b: mul(tr.b, k), c: mul(tr.c, k) });
    return { tex: m.tex.map(grow), flat: [...m.flat.map(grow), ...moving] };
  }
  return { tex: m.tex, flat: moving.length ? [...m.flat, ...moving] : m.flat };
}

// The same tilt, spin and phase the sphere renderer uses, so a shape turns like a planet.
const ROCK = { shell: { start: 0.05, amp: 0.35 }, ring: { start: 0.1, amp: 0.4 }, whale: { start: 1.4, amp: 0.3 } };
export function shapePose(visual, t) {
  const h = visual.seed >>> 0;
  // Shapes that only read from one side rock gently instead of turning right round: the
  // shell keeps its broken side toward you, the ring its inside, the whale its flank.
  // Album thumbnails are drawn at t = 0, from the starting angle.
  const rock = ROCK[visual.shape];
  if (rock) return { tilt: ((h % 1000) / 1000 - 0.5) * 0.4, spin: rock.start + ((h % 100) / 100 - 0.5) * 0.3 + Math.sin(t * 0.12 + (h % 7)) * rock.amp - Math.sin(h % 7) * rock.amp };
  return { tilt: ((h % 1000) / 1000 - 0.5) * 0.7, spin: (h % 6283) / 1000 + t * (visual.spin || 0.2) };
}
export { dot };
