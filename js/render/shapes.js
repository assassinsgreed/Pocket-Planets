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

export const SHAPES = ['paper', 'mobius', 'railway', 'skyworld', 'cube', 'shell', 'ring', 'beetle', 'built', 'breathing', 'flat',
  'puzzle', 'hulk', 'topiary', 'compass', 'carcass', 'cheese', 'flesh'];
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

// A Möbius strip: one surface, one edge. A narrow band round a wide loop, so the hole stays
// open and the half twist reads even when the planet is small on the map. Its one edge is
// picked out in a bright stripe: follow it and it goes round twice before it meets itself.
// The texture runs along the band.
function mobius(v) {
  const list = [], flats = [], R = 0.74, W = 0.24, E = 0.045, N = 48, M = 2;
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

// ── The puzzle cube ──────────────────────────────────────────────────────────
// A cube puzzle the size of a moon: 26 pieces, six faces, each a biome in the toy's colours
// (white tundra, yellow desert, red lava, orange badlands, green jungle, blue ocean; opposite
// faces are white/yellow, red/orange, green/blue). One slice turns every PUZZLE_WEEK seconds,
// and the turns add up, so the faces scramble as the year goes. Your dome sits on one piece
// (`visual.face` and `visual.piece`: a centre, an edge or a corner) and rides it round.
const PUZZLE_DIRS = [[[0, 1, 0], 'tundra'], [[0, -1, 0], 'desert'], [[1, 0, 0], 'lava'], [[-1, 0, 0], 'badlands'], [[0, 0, 1], 'jungle'], [[0, 0, -1], 'ocean']];
const PUZZLE_COL = { tundra: '#eef4fa', desert: '#e8c030', lava: '#d83020', badlands: '#e0782a', jungle: '#30a048', ocean: '#2a70d0' };
export const PUZZLE_WEEK = 6, PUZZLE_TURN = 1.4;
const H = 0.66, CELL = (2 * H) / 3, PIECE = CELL * 0.48;
const dirOf = name => PUZZLE_DIRS.find(([, n]) => n === name) || PUZZLE_DIRS[0];
// A quarter turn about an axis (0 x, 1 y, 2 z), turning y toward z, z toward x, x toward y.
const rot90 = (p, ax, d) => (ax === 0 ? [p[0], -d * p[2], d * p[1]] : ax === 1 ? [d * p[2], p[1], -d * p[0]] : [-d * p[1], d * p[0], p[2]]);
const rotF = (p, ax, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ax === 0 ? [p[0], c * p[1] - s * p[2], s * p[1] + c * p[2]] : ax === 1 ? [c * p[0] + s * p[2], p[1], -s * p[0] + c * p[2]] : [c * p[0] - s * p[1], s * p[0] + c * p[1], p[2]];
};

function puzzle(v) {
  const [fd, fname] = dirOf(v.face), piece = v.piece || 'centre';
  // The piece your dome sits on: the centre, an edge or a corner of its face.
  const axis = fd.findIndex(x => x), others = [0, 1, 2].filter(i => i !== axis), q0 = [...fd];
  if (piece !== 'centre') q0[others[0]] = 1;
  if (piece === 'corner') q0[others[1]] = 1;
  const home = q0.join();
  const cubies = [];
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    if (!x && !y && !z) continue;
    const q = [x, y, z];
    cubies.push({ q, p: [...q], e: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], stickers: PUZZLE_DIRS.filter(([d]) => d[0] * x + d[1] * y + d[2] * z === 1), dome: q.join() === home ? fname : null });
  }
  return { tex: [], flat: [], cubies, body: (v.palette || [])[0] || '#1a1c20' };
}
// Where the pieces are after `k` whole turns. Each week's turn is drawn from its own key, so
// every planet scrambles its own way, and the same way each time you look.
const puzzleState = new Map();
function puzzleMove(seed, k) { const r = createRng(`puzzle:${seed}:${k}`); return { ax: r.int(0, 2), layer: r.int(-1, 1), d: r.chance(0.5) ? 1 : -1 }; }
function puzzleAfter(m, seed, k) {
  const key = `${seed}|${m.cubies.length}`;
  let st = puzzleState.get(key);
  if (!st || st.k > k) {
    st = { k: 0, c: m.cubies.map(c => ({ p: [...c.q], e: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] })) };
    puzzleState.set(key, st);
    if (puzzleState.size > 30) puzzleState.delete(puzzleState.keys().next().value);
  }
  while (st.k < k) {
    const { ax, layer, d } = puzzleMove(seed, st.k);
    for (const c of st.c) if (c.p[ax] === layer) { c.p = rot90(c.p, ax, d); c.e = c.e.map(e => rot90(e, ax, d)); }
    st.k++;
  }
  return st.c;
}
function puzzleFlats(m, v, t) {
  const seed = v.seed >>> 0;
  const k = Math.max(0, Math.floor(t / PUZZLE_WEEK)), into = t - k * PUZZLE_WEEK - (PUZZLE_WEEK - PUZZLE_TURN);
  const state = puzzleAfter(m, seed, k);
  // The turn in progress, in the last PUZZLE_TURN seconds of each week, eased in and out.
  const move = puzzleMove(seed, k);
  const f = Math.max(0, Math.min(1, into / PUZZLE_TURN)), ease = f * f * (3 - 2 * f), ang = move.d * ease * (Math.PI / 2);
  const out = [], body = rgb(m.body), bodyHi = rgb(m.body, 1.5);
  m.cubies.forEach((cb, i) => {
    const st = state[i], turning = f > 0 && st.p[move.ax] === move.layer;
    const place = l => {
      const w = add(mul(st.p, CELL), add(mul(st.e[0], l[0]), add(mul(st.e[1], l[1]), mul(st.e[2], l[2]))));
      return turning ? rotF(w, move.ax, ang) : w;
    };
    const P = (x, y, z) => place([x * PIECE, y * PIECE, z * PIECE]);
    const V = [P(-1, -1, -1), P(1, -1, -1), P(1, 1, -1), P(-1, 1, -1), P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)];
    for (const [a, b, c, d] of [[4, 5, 6, 7], [1, 0, 3, 2], [0, 4, 7, 3], [5, 1, 2, 6], [7, 6, 2, 3], [0, 1, 5, 4]]) {
      flat(out, V[a], V[b], V[c], body); flat(out, V[a], V[c], V[d], bodyHi);
    }
    for (const [d, name] of cb.stickers) {
      const u = d[0] ? [0, 1, 0] : [1, 0, 0], w = d[2] ? [0, 1, 0] : [0, 0, 1], col = rgb(PUZZLE_COL[name]);
      const S = (a, b) => place(add(mul(d, PIECE * 1.012), add(mul(u, a * PIECE * 0.8), mul(w, b * PIECE * 0.8))));
      flat(out, S(-1, -1), S(1, -1), S(1, 1), col); flat(out, S(-1, -1), S(1, 1), S(-1, 1), col);
    }
    if (cb.dome) {
      const d = dirOf(cb.dome)[0], white = rgb('#f4f4f4');
      for (const [a, b, c] of ball([0, 0, 0], 0.075, 6, 4)) {
        const q = p => place(add(mul(d, PIECE * 1.01), p));
        if ((a[0] * d[0] + a[1] * d[1] + a[2] * d[2]) > -0.01) flat(out, q(a), q(b), q(c), white);
      }
    }
  });
  return out;
}

// ── The wonders ──────────────────────────────────────────────────────────────
// Helpers: a point on a sphere by index (evenly spread), and a pair of tangent axes for a normal.
const fib = (i, n) => { const y = 1 - (2 * (i + 0.5)) / n, rr = Math.sqrt(1 - y * y), ph = i * 2.39996; return [Math.cos(ph) * rr, y, Math.sin(ph) * rr]; };
const tangents = n => { const u = norm(cross(n, Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); return [u, cross(n, u)]; };
// A cone standing on a surface point: base radius w, height h, along n.
function cone(list, c, n, w, h, color, sides = 5) {
  const [u, q] = tangents(n), tipP = add(c, mul(n, h));
  for (let s = 0; s < sides; s++) {
    const a1 = (s / sides) * Math.PI * 2, a2 = ((s + 1) / sides) * Math.PI * 2;
    const p1 = add(c, add(mul(u, Math.cos(a1) * w), mul(q, Math.sin(a1) * w))), p2 = add(c, add(mul(u, Math.cos(a2) * w), mul(q, Math.sin(a2) * w)));
    flat(list, p1, tipP, p2, color);
  }
}
// A blob (low-poly sphere) in one flat colour.
function blob(list, c, r, color, glow = false, lon = 7, lat = 4) { for (const [a, b, cc] of ball(c, r, lon, lat)) flat(list, a, b, cc, color, glow); }
// Your dome: a small pale cap standing on a surface point.
function domeOn(list, c, n, r = 0.07) { for (const [a, b, cc] of ball(c, r, 6, 4)) if (dot(sub(a, c), n) > -0.01 && dot(sub(b, c), n) > -0.01 && dot(sub(cc, c), n) > -0.01) flat(list, a, b, cc, rgb('#f2f2f2')); }
const smooth = x => { const f = Math.max(0, Math.min(1, x)); return f * f * (3 - 2 * f); };

// A derelict station: a wheel with a quarter torn away, a hub, a spindle and a broken panel,
// lit windows along the inside of the rim, and wreckage round it, all tipped toward you.
function hulk(v, r) {
  const flats = [], pal = v.palette || ['#2a2c30', '#6a6e78', '#c8ccd8'];
  const hull = rgb(pal[1]), dark = rgb(pal[0], 1.5), light = rgb(pal[2], 0.9), glow = rgb('#ffe8a0');
  const R = 0.98, W = 0.17, N = 30, gap0 = Math.floor(r() * N), gapN = 7;
  const inGap = i => ((i - gap0 + N) % N) < gapN;
  const P = (u, y, rad) => tip([rad * Math.cos(u), y, rad * Math.sin(u)], 0.85);
  for (let i = 0; i < N; i++) {
    if (inGap(i)) continue;
    const u0 = (i / N) * Math.PI * 2, u1 = ((i + 1) / N) * Math.PI * 2, shade = i % 2 ? hull : lerp(hull, light, 0.12);
    for (const [y0, y1, rad, col] of [[-W, W, R + 0.05, shade], [-W, W, R - 0.05, dark]]) {
      flat(flats, P(u0, y0, rad), P(u1, y0, rad), P(u1, y1, rad), col); flat(flats, P(u0, y0, rad), P(u1, y1, rad), P(u0, y1, rad), col);
    }
    for (const y of [-W, W]) {
      flat(flats, P(u0, y, R - 0.05), P(u1, y, R - 0.05), P(u1, y, R + 0.05), hull); flat(flats, P(u0, y, R - 0.05), P(u1, y, R + 0.05), P(u0, y, R + 0.05), hull);
    }
    // Windows along the inside of the rim; most are dark.
    if (i % 3 === 1 && r() < 0.55) {
      const um = (u0 + u1) / 2, e = 0.025;
      flat(flats, P(um - e, -0.03, R - 0.058), P(um + e, -0.03, R - 0.058), P(um + e, 0.04, R - 0.058), glow, true);
      flat(flats, P(um - e, -0.03, R - 0.058), P(um + e, 0.04, R - 0.058), P(um - e, 0.04, R - 0.058), glow, true);
    }
  }
  // Torn ends of the rim: jagged girders sticking out into nothing.
  for (const edge of [gap0, (gap0 + gapN) % N]) {
    const u = (edge / N) * Math.PI * 2;
    for (let k = 0; k < 4; k++) {
      const y = -W + (2 * W * (k + 0.5)) / 4, dir = edge === gap0 ? 1 : -1, len = 0.06 + r() * 0.12;
      const a = P(u, y, R), b = P(u + dir * len * (edge === gap0 ? -1 : 1), y + (r() - 0.5) * 0.12, R + (r() - 0.5) * 0.1);
      beam(flats, a, b, 0.012, dark);
    }
  }
  // Spokes to the hub; the ones that ran through the gap are snapped off short.
  const hub = [0, 0, 0];
  for (let k = 0; k < 4; k++) {
    const i = Math.round((k / 4) * N + 2) % N, u = ((i + 0.5) / N) * Math.PI * 2;
    const to = P(u, 0, R - 0.05), cut = inGap(i) ? 0.45 : 1;
    beam(flats, hub, add(hub, mul(sub(to, hub), cut)), 0.04, hull);
  }
  blob(flats, hub, 0.2, lerp(hull, light, 0.2), false, 8, 5);
  // The spindle through the hub, and a half-broken solar panel.
  const up = tip([0, 1, 0], 0.85), sp = mul(up, 0.62);
  beam(flats, mul(sp, -1), sp, 0.035, dark);
  const side = norm(cross(up, [0, 0, 1])), panel = rgb('#2a4a8a');
  for (let k = 0; k < 4; k++) {
    const base = add(mul(up, 0.55), mul(side, 0.06 + k * 0.1)), a = base, b = add(base, mul(side, 0.085)), c = add(b, mul(norm(cross(up, side)), 0.2)), d = add(a, mul(norm(cross(up, side)), 0.2));
    if (k === 2) continue;
    flat(flats, a, b, c, panel); flat(flats, a, c, d, panel);
  }
  // Wreckage: slabs and canisters drifting round it.
  for (let k = 0; k < 14; k++) {
    const d = fib(k, 14), c = mul(norm(add(d, [r() * 0.5 - 0.25, r() * 0.5 - 0.25, r() * 0.5 - 0.25])), 0.96 + r() * 0.15), [u, q] = tangents(d);
    box(flats, c, u, q, d, 0.015 + r() * 0.03, 0.01 + r() * 0.04, r() < 0.3 ? light : dark);
  }
  // Your wing: a pale dome on the rim, in the part that is left.
  const homeI = (gap0 + gapN + 4) % N, hu = ((homeI + 0.5) / N) * Math.PI * 2;
  domeOn(flats, P(hu, W, R), norm(tip([0, 1, 0], 0.85)), 0.055);
  return { tex: [], flat: flats };
}

// A garden: a lawn ball with clipped hedges in walls, cones, lollipop trees, a shed and a dome.
function topiary(v, r) {
  const list = [], flats = [], R = 0.8, pal = v.palette || ['#1c4a1c', '#4a9a3a', '#c8f0a0'];
  for (const [a, b, c, uv] of ball([0, 0, 0], R, 16, 10)) tex(list, a, b, c, uv);
  const hedge = rgb(pal[0], 1.3), leaf = rgb(pal[1], 1.1), pale = rgb(pal[2], 0.9), trunk = rgb('#5a4028');
  const N = 46;
  for (let k = 0; k < N; k++) {
    const n = norm(add(fib(k, N), [r() * 0.2 - 0.1, r() * 0.2 - 0.1, r() * 0.2 - 0.1])), c = mul(n, R * 0.99), [u, q] = tangents(n);
    const kind = k % 4;
    if (kind < 2) {   // a hedge wall, two blocks long
      const turn = r() * Math.PI, uu = add(mul(u, Math.cos(turn)), mul(q, Math.sin(turn))), qq = cross(n, uu);
      box(flats, c, uu, qq, n, 0.04, 0.07, hedge); box(flats, add(c, mul(uu, 0.09)), uu, qq, n, 0.04, 0.07, hedge);
    } else if (kind === 2) cone(flats, c, n, 0.05, 0.19, leaf, 5);   // clipped cone
    else { const top = add(c, mul(n, 0.11)); beam(flats, c, top, 0.01, trunk); blob(flats, add(top, mul(n, 0.045)), 0.06, pale, false, 5, 3); }   // lollipop tree
  }
  // The shed, with its roof, and your dome beside it.
  const sn = norm([0.3, 0.8, 0.55]), sc = mul(sn, R * 0.99), [su, sq] = tangents(sn);
  box(flats, sc, su, sq, sn, 0.06, 0.07, rgb('#a86a3a')); cone(flats, add(sc, mul(sn, 0.07)), sn, 0.085, 0.06, rgb('#6a3a28'), 4);
  const dn = norm(add(sn, mul(su, 0.28))); domeOn(flats, mul(dn, R * 0.99), dn, 0.06);
  return { tex: list, flat: flats };
}

// A world whose magnetic poles wander: a ball with a bright cap at each pole and glowing
// field lines between them, and every few seconds the axis swings to a new place (see
// shapeModel). Its polar caps and field lines are the moving part.
const COMPASS_BEAT = 9, COMPASS_SWING = 1.8;
function compass(v, r) {
  const list = [], flats = [];
  const jit = new Map();
  const jitter = d => { const key = d.map(x => x.toFixed(3)).join(); if (!jit.has(key)) jit.set(key, 0.985 + r() * 0.03); return jit.get(key); };
  for (const [a, b, c, uv] of ball([0, 0, 0], 0.7, 16, 10, { jitter })) tex(list, a, b, c, uv);
  // Your dome, and the iron needle beside it.
  const dn = norm([0.4, 0.5, 0.75]); domeOn(flats, mul(dn, 0.7), dn, 0.055);
  const [du, dq] = tangents(dn); beam(flats, add(mul(dn, 0.7), mul(du, 0.12)), add(mul(dn, 0.88), mul(du, 0.12)), 0.01, rgb('#c8c8d0'));
  void dq;
  return { tex: list, flat: flats };
}
function compassAxis(seed, t) {
  const k = Math.max(0, Math.floor(t / COMPASS_BEAT)), pick = i => { const q = createRng(`compass:${seed}:${i}`); return norm([q.range(-1, 1), q.range(-0.7, 0.7), q.range(-1, 1)]); };
  const a = pick(k - 1), b = pick(k), f = smooth((t - k * COMPASS_BEAT) / COMPASS_SWING);
  return norm(add(mul(a, 1 - f), mul(b, f)));
}
function compassFlats(v, t) {
  const out = [], ax = compassAxis(v.seed >>> 0, t), [u, w] = tangents(ax), col = rgb(v.auroraColor || '#60ffa0'), cap = rgb('#ffffff');
  const swinging = (t % COMPASS_BEAT) < COMPASS_SWING;
  const th0 = Math.asin(Math.sqrt(0.74 / 1.1));
  for (let j = 0; j < 7; j++) {
    const ph = (j / 7) * Math.PI * 2, dir = add(mul(u, Math.cos(ph)), mul(w, Math.sin(ph)));
    let prev = null;
    for (let s = 0; s <= 9; s++) {
      const th = th0 + ((Math.PI - 2 * th0) * s) / 9, rad = 1.1 * Math.sin(th) ** 2;
      const p = add(mul(ax, rad * Math.cos(th)), mul(dir, rad * Math.sin(th)));
      if (prev) beam(out, prev, p, swinging ? 0.016 : 0.011, col, true);
      prev = p;
    }
  }
  for (const s of [-1, 1]) blob(out, mul(ax, s * 0.74), 0.065, s > 0 ? col : cap, true, 6, 3);
  return out;
}

// The skeleton of something enormous: a long, soil-covered body with its ribs standing up out
// of it like the hoops of a tent, a spine of vertebrae, a great skull, and your dome on the back.
function carcass(v, r) {
  const list = [], flats = [], pal = v.palette || ['#6a5a3a', '#a89a6a', '#f0e8c8'];
  const SX = 0.92, SY = 0.5, SZ = 0.6;
  const bone = rgb(pal[2], 0.95), shade = rgb(pal[2], 0.6), dark = rgb('#1a1612');
  const jit = new Map();
  const jitter = d => { const key = d.map(x => x.toFixed(3)).join(); if (!jit.has(key)) jit.set(key, 0.95 + r() * 0.1); return jit.get(key); };
  for (const [a, b, c, uv] of ball([0, 0, 0], 1, 16, 9, { jitter })) tex(list, [a[0] * SX, a[1] * SY, a[2] * SZ], [b[0] * SX, b[1] * SY, b[2] * SZ], [c[0] * SX, c[1] * SY, c[2] * SZ], uv);
  const body = x => Math.sqrt(Math.max(0, 1 - (x / SX) ** 2));
  // Ribs: arches over the back, rising from the ground on each side.
  const ribs = 8;
  for (let k = 0; k < ribs; k++) {
    const x = -0.52 + (k * 0.95) / (ribs - 1), b = body(x), top = 1.2 + r() * 0.1;
    let prev = null;
    for (let s = 0; s <= 9; s++) {
      const a = -1.35 + (2.7 * s) / 9, p = [x, Math.cos(a) * SY * b * top + 0.02, Math.sin(a) * SZ * b * top];
      if (prev) beam(flats, prev, p, 0.022 * (1 - Math.abs(s / 9 - 0.5) * 0.5), k % 3 === 1 ? shade : bone);
      prev = p;
    }
  }
  // Spine: a row of vertebrae along the top, thinning toward the tail.
  for (let k = 0; k < 14; k++) {
    const x = -0.9 + k * 0.125, b = body(x), y = SY * b * 1.02 + 0.015, [u, q] = tangents([0, 1, 0]);
    box(flats, [x, y, 0], u, q, [0, 1, 0], 0.03 + 0.012 * (k > 3 ? 1 : 0), 0.035, bone);
  }
  // The skull at the front: a big block, eye sockets, a jaw of teeth.
  const hc = [SX * 0.85, 0.04, 0], X = [1, 0, 0], Y = [0, 1, 0], Zv = [0, 0, 1];
  box(flats, hc, Y, Zv, X, 0.28, 0.2, bone);
  for (const s of [-1, 1]) box(flats, add(hc, [0.12, 0.06, s * 0.1]), Y, Zv, X, 0.045, 0.06, dark);
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) cone(flats, add(hc, [0.16 + k * 0.03, -0.17, s * (0.04 + k * 0.025)]), [0, -1, 0], 0.012, 0.06, bone, 4);
  box(flats, add(hc, [0.1, -0.22, 0]), Y, Zv, X, 0.12, 0.12, shade);
  // Your dome, on the back between two ribs.
  domeOn(flats, [-0.05, SY * body(-0.05) * 1.0, 0.1], norm([0, 1, 0.1]), 0.065);
  return { tex: list, flat: flats };
}

// A moon of cheese: a ball with deep round holes and a rind, and your dome on a flat bit.
function cheese(v, r) {
  const list = [], flats = [];
  const holes = [];
  for (let k = 0; k < 14; k++) holes.push({ d: fib(k, 14), a: 0.26 + r() * 0.26 });
  const jitter = d => {
    let k = 1;
    for (const h of holes) { const ang = Math.acos(Math.max(-1, Math.min(1, dot(d, h.d)))); if (ang < h.a) k -= 0.07 * (1 - (ang / h.a) ** 2); }
    return k;
  };
  for (const [a, b, c, uv] of ball([0, 0, 0], 0.88, 24, 15, { jitter })) tex(list, a, b, c, uv);
  // The holes: round and dark, each with a paler lip.
  const inside = rgb((v.palette || [])[0] || '#c8941a', 0.55), lip = rgb((v.palette || [])[2] || '#fff0a8', 0.95);
  for (const h of holes) {
    const [u, q] = tangents(h.d), c = mul(h.d, 0.88 * (1 - 0.07)), rad = 0.88 * Math.sin(h.a * 0.8), N = 8;
    for (let i = 0; i < N; i++) {
      const a1 = (i / N) * Math.PI * 2, a2 = ((i + 1) / N) * Math.PI * 2;
      const p1 = add(c, add(mul(u, Math.cos(a1) * rad), mul(q, Math.sin(a1) * rad))), p2 = add(c, add(mul(u, Math.cos(a2) * rad), mul(q, Math.sin(a2) * rad)));
      const o1 = add(c, add(mul(u, Math.cos(a1) * rad * 1.18), mul(q, Math.sin(a1) * rad * 1.18))), o2 = add(c, add(mul(u, Math.cos(a2) * rad * 1.18), mul(q, Math.sin(a2) * rad * 1.18)));
      flat(flats, c, p1, p2, inside); flat(flats, p1, o1, o2, lip); flat(flats, p1, o2, p2, lip);
    }
  }
  const dn = norm([0.2, 0.8, 0.55]); domeOn(flats, mul(dn, 0.85), dn, 0.065);
  // A mouse, sitting at the lip of one hole, looking out.
  const h = holes[3], [u, q] = tangents(h.d), c = mul(h.d, 0.85 * (1 - 0.01));
  blob(flats, add(c, mul(u, h.a * 0.9)), 0.03, rgb('#9a8e84'), false, 5, 3);
  void q;
  return { tex: list, flat: flats };
}

// A living lump: a deeply lobed ball with stiff hairs, a few staring eyes and buds. The buds
// swell and shrink in turn (see shapeModel), and the whole planet pulses with its heart.
function flesh(v, r) {
  const list = [], flats = [], pal = v.palette || ['#7a2a30', '#d87880', '#f8d8d0'];
  const jit = new Map();
  const jitter = d => {
    const key = d.map(x => x.toFixed(3)).join();
    if (!jit.has(key)) jit.set(key, 0.82 + Math.abs(Math.sin(d[0] * 2.7 + d[1] * 1.9) * Math.cos(d[2] * 3.1 + d[0])) * 0.3 + r() * 0.05);
    return jit.get(key);
  };
  for (const [a, b, c, uv] of ball([0, 0, 0], 0.78, 18, 11, { jitter })) tex(list, a, b, c, uv);
  const hair = rgb(pal[0], 0.7), pink = rgb(pal[1], 1.05);
  const buds = [];
  for (let k = 0; k < 9; k++) buds.push({ d: norm(add(fib(k * 2 + 1, 20), [r() * 0.15, r() * 0.15, r() * 0.15])), size: 0.1 + r() * 0.09, period: 11 + r() * 8, phase: r(), eye: k === 2 || k === 6 });
  for (let k = 0; k < 16; k++) {
    const n = norm(add(fib(k * 3 + 2, 48), [r() * 0.1, 0, r() * 0.1])), c = mul(n, 0.8);
    beam(flats, c, add(c, mul(n, 0.12 + r() * 0.08)), 0.007, hair);
  }
  const dn = norm([0.1, 0.9, 0.3]); domeOn(flats, mul(dn, 0.8), dn, 0.07);
  return { tex: list, flat: flats, buds, pink, eyeCol: rgb(pal[2]), pupil: rgb('#101a40') };
}
function fleshMoving(m, t) {
  const out = [];
  for (const b of m.buds) {
    const ph = ((t / b.period) + b.phase) % 1, f = ph < 0.55 ? smooth(ph / 0.55) : ph < 0.8 ? 1 : 1 - smooth((ph - 0.8) / 0.2);
    const size = b.size * (0.1 + 0.9 * f), c = mul(b.d, 0.8 + size * 0.5);
    blob(out, c, size, b.eye ? m.eyeCol : m.pink, false, 7, 4);
    if (b.eye && f > 0.5) { const [u] = tangents(b.d); void u; blob(out, add(c, mul(b.d, size * 0.78)), size * 0.45, m.pupil, false, 5, 3); }
  }
  return out;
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

// A beetle the size of a county, pushing a small sun ahead of it through space, with a
// meadow on one of its wing cases and your dome on the meadow. What makes it read as a
// beetle from across a room: a domed shell split down the middle, shining, a horn, six
// jointed legs (walking: see shapeModel) and the glowing ball between its front feet. Head
// toward +x, back toward +y, then rolled toward you (BEETLE_ROLL) so its back shows.
function beetle(v, r) {
  const list = [], flats = [], K = 12, M = 14;
  const shell = rgb(v.shellColor || '#1e4a4a'), sheen = rgb(v.sheenColor || '#60c0a0'), dark = rgb(v.shellColor || '#1e4a4a', 0.55);
  // The wing cases: half an egg, domed on top and flat underneath.
  const L = 0.48, Wd = 0.38, Hup = 0.32, Hdn = 0.12, cx = -0.28;
  const onShell = (u, th) => {
    const q = Math.sqrt(Math.max(0, 1 - u * u)) ** 0.8, s = Math.sin(th);
    return [cx + L * u, q * s * (s > 0 ? Hup : Hdn), q * Math.cos(th) * Wd];
  };
  const at = (k, m) => onShell(-1 + (2 * k) / K, (m / M) * Math.PI * 2);
  for (let k = 0; k < K; k++) for (let m = 0; m < M; m++) {
    const a = at(k, m), b = at(k + 1, m), c = at(k + 1, m + 1), d = at(k, m + 1);
    const th = ((m + 0.5) / M) * Math.PI * 2, u = -1 + (2 * (k + 0.5)) / K;
    // The meadow: on the near wing case, short of the shell's ends.
    if (th > 0.4 && th < 1.45 && u > -0.75 && u < 0.65) {
      const uv = [[k / K * 0.5, m / M], [(k + 1) / K * 0.5, m / M], [(k + 1) / K * 0.5, (m + 1) / M], [k / K * 0.5, (m + 1) / M]];
      tex(list, a, b, c, [uv[0], uv[1], uv[2]]); tex(list, a, c, d, [uv[0], uv[2], uv[3]]);
    } else {
      // A shimmer: the shell runs from its own colour to its sheen along its length and
      // round its curve, so it shines like oil on water.
      const f = Math.max(0, Math.min(1, 0.5 + 0.5 * Math.sin(u * 2.4 + th * 1.3)));
      const col = Math.sin(th) < -0.05 ? dark : lerp(shell, sheen, f * 0.8);
      flat(flats, a, b, c, col); flat(flats, a, c, d, col);
    }
  }
  // The seam down the middle of the back, where the wing cases meet.
  const seam = rgb(v.shellColor || '#1e4a4a', 0.3);
  for (let k = 1; k < K - 1; k++) beam(flats, add(at(k, M / 4), [0, 0.01, 0]), add(at(k + 1, M / 4), [0, 0.01, 0]), 0.016, seam);
  // The shield behind the head, the head, and its horn.
  const blob = (c, rx, ry, rz, col, lon = 8, lat = 5) => {
    for (const [a, b, cc] of ball([0, 0, 0], 1, lon, lat)) flat(flats, ...[a, b, cc].map(p => [c[0] + p[0] * rx, c[1] + p[1] * ry, c[2] + p[2] * rz]), col);
  };
  blob([0.28, 0.03, 0], 0.15, 0.17, 0.28, lerp(shell, sheen, 0.4));
  blob([0.44, -0.01, 0], 0.1, 0.09, 0.12, dark, 6, 4);
  const horn = [[0.5, 0.04, 0], [0.58, 0.13, 0], [0.61, 0.24, 0], [0.57, 0.31, 0]];
  for (let i = 0; i < horn.length - 1; i++) beam(flats, horn[i], horn[i + 1], 0.04 - i * 0.01, dark);
  // Antennae, feeling the dark ahead.
  for (const s of [-1, 1]) beam(flats, [0.48, 0.05, s * 0.05], [0.6, 0.26, s * 0.2], 0.012, dark);
  // Your dome, and a few trees, on the meadow.
  const dome = rgb('#f0f0f0'), tree = rgb((v.palette || [])[0] || '#3a5a1a', 1.2);
  for (const [a, b, c] of ball(onShell(-0.05, 0.95), 0.075, 6, 4)) flat(flats, a, b, c, dome);
  for (let k = 0; k < 4; k++) {
    const base = onShell(-0.65 + r() * 1.15, 0.55 + r() * 0.75), tipP = add(base, [0, 0.1, 0.04]), w = 0.03;
    for (let s = 0; s < 3; s++) {
      const a1 = (s / 3) * Math.PI * 2, a2 = ((s + 1) / 3) * Math.PI * 2;
      flat(flats, add(base, [Math.cos(a1) * w, 0, Math.sin(a1) * w]), tipP, add(base, [Math.cos(a2) * w, 0, Math.sin(a2) * w]), tree);
    }
  }
  // The sun it pushes, held between its front feet.
  for (const [a, b, c] of ball([0.74, -0.06, 0], 0.21, 8, 5)) flat(flats, a, b, c, rgb(v.sunColor || '#ffc040'), true);
  for (const tr of [...list, ...flats]) placeBeetle(tr);
  return { tex: list, flat: flats, dark };
}
// The beetle and its sun are centred in the frame, scaled up to fill it, and rolled toward
// you about the long axis, so you see its back and not only its side.
const BEETLE_SHIFT = -0.095, BEETLE_SCALE = 1.2, BEETLE_ROLL = 0.55;
const beetlePt = p => tip(mul(add(p, [BEETLE_SHIFT, 0, 0]), BEETLE_SCALE), BEETLE_ROLL);
function placeBeetle(tr) { tr.a = beetlePt(tr.a); tr.b = beetlePt(tr.b); tr.c = beetlePt(tr.c); tr.n = tip(tr.n, BEETLE_ROLL); return tr; }
// Six legs, walking on nothing in two sets of three. The front pair push the sun.
function beetleLegs(list, m, t) {
  const from = list.length;
  for (const s of [-1, 1]) for (const [i, x] of [[0, 0.22], [1, -0.05], [2, -0.32]]) {
    const step = Math.sin(t * 2.2 + (i % 2 ? Math.PI : 0) + (s > 0 ? Math.PI : 0)) * 0.07;
    const hip = [x, -0.08, s * 0.24];
    let knee, foot;
    if (i === 0) { knee = [0.42, 0.0, s * 0.32]; foot = [0.6, -0.06 + step * 0.3, s * 0.15]; }
    else { knee = [x + step * 0.6 + (i === 2 ? -0.08 : 0), 0.06, s * 0.52]; foot = [x + step + (i === 2 ? -0.12 : 0), -0.3, s * 0.58]; }
    beam(list, hip, knee, 0.026, m.dark); beam(list, knee, foot, 0.02, m.dark);
  }
  for (let i = from; i < list.length; i++) placeBeetle(list[i]);
}

// A flat world: a disc of land, a few layers thick, with rivers running off its edge in
// long falls and a small sun that passes over it by day and under it by night. Tipped
// toward you, turning slowly about its own middle like a plate on a turntable (see
// shapeModel), so it is always seen from above, never edge-on.
const FLAT_TIP = 0.4;
function flatWorld(v, r) {
  const list = [], flats = [], R = 0.92, N = 28, RINGS = 4;
  const pal = v.palette || ['#2a4a20', '#5a8a3a', '#b8d890'];
  const P = (rr, a, y = 0) => [rr * Math.cos(a), y, rr * Math.sin(a)];
  // The map is laid flat on the top, as a map would be.
  const uvOf = p => [(p[0] / R + 1) * 0.25 + 0.25, (p[2] / R + 1) * 0.3 + 0.2];
  for (let k = 0; k < RINGS; k++) for (let i = 0; i < N; i++) {
    const r0 = (R * k) / RINGS, r1 = (R * (k + 1)) / RINGS, a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
    const A = P(r0, a0), B = P(r1, a0), C = P(r1, a1), D = P(r0, a1);
    if (k > 0) tex(list, A, D, C, [uvOf(A), uvOf(D), uvOf(C)]);
    tex(list, A, C, B, [uvOf(A), uvOf(C), uvOf(B)]);
  }
  // The edge: soil, rock, a seam of something blue, more rock, a mile thick like a cake.
  const rock = rgb(v.rockColor || '#6a5a4a');
  const layers = [[0, -0.05, rgb(pal[0], 0.9)], [-0.05, -0.13, rock], [-0.13, -0.155, rgb('#5a8ad0')], [-0.155, -0.24, rgb(v.rockColor || '#6a5a4a', 0.7)]];
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
    for (const [y0, y1, col] of layers) { flat(flats, P(R, a0, y0), P(R, a1, y1), P(R, a1, y0), col); flat(flats, P(R, a0, y0), P(R, a0, y1), P(R, a1, y1), col); }
    // The underside: bare rock, tapering a little to a rough point.
    flat(flats, P(R, a0, -0.24), [0, -0.4, 0], P(R, a1, -0.24), rgb(v.rockColor || '#6a5a4a', 0.5));
  }
  // Rivers running off the edge in long falls, turning to mist as they go.
  const water = rgb(v.waterColor || '#a8dcf8'), falls = [];
  for (let k = 0; k < 3; k++) falls.push((k / 3) * Math.PI * 2 + 0.6 + r() * 0.8);
  // Your dome near the middle, and a few trees.
  const dome = rgb('#f0f0f0'), tree = rgb(pal[0], 1.15);
  for (const [a, b, c] of ball([0.12, 0, 0.18], 0.07, 6, 4)) if (a[1] >= -0.001 && b[1] >= -0.001 && c[1] >= -0.001) flat(flats, a, b, c, dome);
  for (let k = 0; k < 6; k++) {
    const base = P(0.25 + r() * 0.55, r() * Math.PI * 2), tipP = add(base, [0, 0.11, 0]), w = 0.03;
    for (let s = 0; s < 3; s++) {
      const a1 = (s / 3) * Math.PI * 2, a2 = ((s + 1) / 3) * Math.PI * 2;
      flat(flats, add(base, [Math.cos(a1) * w, 0, Math.sin(a1) * w]), tipP, add(base, [Math.cos(a2) * w, 0, Math.sin(a2) * w]), tree);
    }
  }
  return { tex: list, flat: flats, R, falls, water };
}
// The falls (pouring and fading) and the sun (over and under), in the disc's own frame.
function flatMoving(list, sunList, m, v, t) {
  for (const a of m.falls) {
    const out = [Math.cos(a), 0, Math.sin(a)], side = [-Math.sin(a), 0, Math.cos(a)], w = 0.055;
    for (let j = 0; j < 4; j++) {
      const f0 = j / 4, f1 = (j + 1) / 4, sway = Math.sin(t * 3 + j + a) * 0.006;
      const p = f => add(mul(out, m.R + 0.01 + 0.06 * f * f), [0, -0.01 - 0.42 * f, 0]);
      const col = lerp(m.water, [1, 1, 1], f0 * 0.6).map(c => c * (1 - f0 * 0.35));
      const A = add(p(f0), mul(side, -w * (1 + f0))), B = add(p(f0), mul(side, w * (1 + f0))), C = add(p(f1), mul(side, w * (1 + f1) + sway)), D = add(p(f1), mul(side, -w * (1 + f1) + sway));
      flat(list, A, B, C, col, true); flat(list, A, C, D, col, true);
    }
  }
  const sa = t * 0.25 + 0.9, sun = [Math.cos(sa) * 1.0, Math.sin(sa) * 0.5, -0.25];
  for (const [a, b, c] of ball(sun, 0.09, 6, 4)) flat(sunList, a, b, c, rgb(v.sunColor || '#fff0b0'), true);
}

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

const BUILD = { paper, mobius, railway, skyworld, cube, shell, ring, beetle, built, breathing, flat: flatWorld, puzzle, hulk, topiary, compass, carcass, cheese, flesh };
const cache = new Map();
function base(visual) {
  const key = `${visual.shape}|${visual.seed >>> 0}|${visual.heat || ''}|${(visual.palette || []).join()}|${visual.face || ''}|${visual.piece || ''}`;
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
  } else if (visual.shape === 'beetle') {
    beetleLegs(moving, m, t);
  } else if (visual.shape === 'built') {
    // A maintenance light runs round the equator seam.
    const a = t * 0.7, p = [Math.cos(a) * m.R * 1.01, 0, Math.sin(a) * m.R * 1.01], q = [Math.cos(a + 0.12) * m.R * 1.01, 0, Math.sin(a + 0.12) * m.R * 1.01];
    beam(moving, p, q, 0.022, rgb(visual.lightColor || '#ffe080'), true);
  }
  if (visual.shape === 'puzzle') return { tex: [], flat: puzzleFlats(m, visual, t) };
  if (visual.shape === 'compass') return { tex: m.tex, flat: [...m.flat, ...compassFlats(visual, t)] };
  if (visual.shape === 'flesh') {
    // The heartbeat: a quick swell, and rest.
    const beat = Math.max(0, Math.sin(t * 2.2)) ** 3, k = 0.975 + 0.035 * beat, grow = tr => ({ ...tr, a: mul(tr.a, k), b: mul(tr.b, k), c: mul(tr.c, k) });
    return { tex: m.tex.map(grow), flat: [...m.flat.map(grow), ...fleshMoving(m, t).map(grow)] };
  }
  if (visual.birds) flock(moving, rgb(visual.birds), t, (visual.seed >>> 0) % 7);
  if (visual.shape === 'flat') {
    // The disc turns about its own middle, then is tipped toward you; the sun goes round it
    // on its own, over the top and under, so it does not turn with the land.
    const sp = ((visual.seed >>> 0) % 628) / 100 + t * 0.15, cs = Math.cos(sp), sn = Math.sin(sp);
    const turn = q => tip([q[0] * cs - q[2] * sn, q[1], q[0] * sn + q[2] * cs], FLAT_TIP);
    const place = tr => ({ ...tr, a: turn(tr.a), b: turn(tr.b), c: turn(tr.c), n: turn(tr.n) });
    const falls = [], sun = [];
    flatMoving(falls, sun, m, visual, t);
    const still = tr => ({ ...tr, a: tip(tr.a, FLAT_TIP), b: tip(tr.b, FLAT_TIP), c: tip(tr.c, FLAT_TIP), n: tip(tr.n, FLAT_TIP) });
    return { tex: m.tex.map(place), flat: [...m.flat.map(place), ...falls.map(place), ...sun.map(still), ...moving] };
  }
  if (visual.shape === 'breathing') {
    // The whole planet swells and shrinks; the birds keep their distance.
    const k = breath(t), grow = tr => ({ ...tr, a: mul(tr.a, k), b: mul(tr.b, k), c: mul(tr.c, k) });
    return { tex: m.tex.map(grow), flat: [...m.flat.map(grow), ...moving] };
  }
  return { tex: m.tex, flat: moving.length ? [...m.flat, ...moving] : m.flat };
}

// The same tilt, spin and phase the sphere renderer uses, so a shape turns like a planet.
const ROCK = { shell: { start: 0.05, amp: 0.35 }, ring: { start: 0.1, amp: 0.4 }, beetle: { start: 0.2, amp: 0.3 }, flat: { start: 0, amp: 0.1 } };
export function shapePose(visual, t) {
  const h = visual.seed >>> 0;
  // Shapes that only read from one side rock gently instead of turning right round: the
  // shell keeps its broken side toward you, the ring its inside, the beetle its back, the flat world its top.
  // Album thumbnails are drawn at t = 0, from the starting angle.
  const rock = ROCK[visual.shape];
  if (rock) return { tilt: ((h % 1000) / 1000 - 0.5) * 0.4, spin: rock.start + ((h % 100) / 100 - 0.5) * 0.3 + Math.sin(t * 0.12 + (h % 7)) * rock.amp - Math.sin(h % 7) * rock.amp };
  return { tilt: ((h % 1000) / 1000 - 0.5) * 0.7, spin: (h % 6283) / 1000 + t * (visual.spin || 0.2) };
}
export { dot };
