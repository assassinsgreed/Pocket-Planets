// The surveyor's portrait: a low-poly bust in the ships' look (js/render/ships.js). Convex
// parts, flat shading, ordered dithering, drawn by a tiny software rasterizer into a low-res
// canvas that CSS scales up with hard pixel edges. No WebGL and no game randomness: the look
// (js/surveyor.js) picks the colours and hair, the class picks the prop.
import { BAYER } from './ships.js';

export const PORTRAIT_W = 40, PORTRAIT_H = 44;
const S = 15;                          // drawn pixels per model unit
const CY = 15;                         // with the +12 in proj: the screen row of the model's y = 0
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };

// Colours. Index into these from the look.
export const SKINS = [[0xf2, 0xc9, 0xa8], [0xe0, 0xac, 0x84], [0xc6, 0x8c, 0x62], [0x9c, 0x66, 0x44], [0x70, 0x48, 0x30], [0x50, 0x34, 0x24]];
export const SUITS = [[0xe0, 0x80, 0x30], [0xd8, 0xd0, 0xc0], [0x50, 0x70, 0xb0], [0x5a, 0x8a, 0x50], [0xb0, 0x40, 0x40], [0x80, 0x78, 0x90]];
export const HAIRS = [[0x20, 0x18, 0x14], [0x5a, 0x3a, 0x22], [0xa0, 0x6a, 0x30], [0xe0, 0xc0, 0x70], [0xc0, 0xc0, 0xc0], [0xb0, 0x40, 0x28]];
export const PROPS = [[0xe0, 0xb0, 0x30], [0x5a, 0xd0, 0xe0], [0xd0, 0x50, 0x50], [0x80, 0xe0, 0x9a]];
const DARK = [0x24, 0x20, 0x28], STEEL = [0xa0, 0xa8, 0xb0], WHITE = [0xf0, 0xf0, 0xe8], RED = [0xd8, 0x30, 0x30], GREEN = [0x40, 0xb0, 0x50], GLASS = [0xb0, 0xe8, 0xff];

// ── parts ── x right, y up, z toward the viewer. Each part is convex, wound outward.
function part(verts, faces, color, glass = false) {
  const c = verts.reduce((a, v) => a.map((s, i) => s + v[i] / verts.length), [0, 0, 0]);
  const tris = [];
  for (const f of faces) for (let i = 1; i + 1 < f.length; i++) {
    let [a, b, d] = [verts[f[0]], verts[f[i]], verts[f[i + 1]]];
    if (dot(cross(sub(b, a), sub(d, a)), sub(a, c)) < 0) [b, d] = [d, b];
    tris.push({ v: [a, b, d], color, glass });
  }
  return tris;
}
// A box, optionally turned by `rz` radians about z (round its own centre).
function box([x0, x1], [y0, y1], [z0, z1], color, rz = 0) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, c = Math.cos(rz), s = Math.sin(rz);
  const turn = ([x, y, z]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c, z];
  const v = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]].map(turn);
  return part(v, [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], color);
}
// A flat plate facing the viewer at depth z (two triangles): eyes, badges, lenses.
function plate([x0, x1], [y0, y1], z, color, rz = 0) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, c = Math.cos(rz), s = Math.sin(rz);
  const p = ([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c, z];
  const [a, b, d, e] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(p);
  return [{ v: [a, b, d], color, glass: false, decal: true }, { v: [a, d, e], color, glass: false, decal: true }];
}
// A solid of revolution about the vertical axis through (cx, cz): `rings` are [radius, y] from
// the bottom up (a convex profile), `n` sides; `sz` squashes it front to back.
function lathe(rings, n, color, { cx = 0, cz = 0, sz = 1, glass = false } = {}) {
  const v = [];
  for (const [r, y] of rings) for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.PI / n;
    v.push([cx + r * Math.sin(a), y, cz + r * Math.cos(a) * sz]);
  }
  const faces = [];
  const at = (k, i) => k * n + (i % n);
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < n; i++) faces.push([at(k, i), at(k, i + 1), at(k + 1, i + 1), at(k + 1, i)]);
  if (rings[0][0] > 0) faces.push([...Array(n).keys()]);
  if (rings[rings.length - 1][0] > 0) faces.push([...Array(n).keys()].map(i => at(rings.length - 1, i)));
  // Degenerate faces at a point (radius 0) drop out in fillTri.
  return part(v, faces, color, glass);
}
const HEAD = [[0.14, 0.42], [0.42, 0.62], [0.44, 0.98], [0.3, 1.26], [0.06, 1.34]];

/** The bust's triangles for a class and look. Colours are resolved here. */
export function bustModel(classId, look = {}) {
  const skin = SKINS[look.skin ?? 1] || SKINS[1], suit = SUITS[look.suit ?? 0] || SUITS[0];
  const hair = HAIRS[look.hairColour ?? 0] || HAIRS[0], prop = PROPS[look.propColour ?? 0] || PROPS[0];
  const t = [];
  // Shoulders and chest, a collar ring, the neck and head.
  t.push(...lathe([[1.0, -1.6], [1.05, -0.8], [0.45, 0.05]], 8, suit, { sz: 0.55 }));
  t.push(...lathe([[0.4, 0.02], [0.32, 0.2]], 6, STEEL, { sz: 0.8 }));
  t.push(...lathe([[0.17, 0.15], [0.17, 0.5]], 5, skin));
  t.push(...lathe(HEAD, 7, skin, { sz: 0.92 }));
  // Eyes, and a mouth (a big grin for the Rep).
  t.push(...plate([-0.21, -0.1], [0.86, 0.95], 0.42, DARK), ...plate([0.1, 0.21], [0.86, 0.95], 0.42, DARK));
  if (classId === 'rep') t.push(...plate([-0.2, 0.2], [0.62, 0.7], 0.42, WHITE));
  else t.push(...plate([-0.1, 0.1], [0.64, 0.69], 0.42, DARK));
  // Hair, under any hat.
  const style = look.hair || 'short';
  const hatted = ['planetcracker', 'explorer', 'diver'].includes(classId);
  if (style !== 'none') {
    const cap = style === 'crop' ? [[0.43, 1.02], [0.35, 1.24], [0.08, 1.36]] : style === 'curly' ? [[0.5, 0.96], [0.42, 1.3], [0.12, 1.44]] : [[0.46, 0.98], [0.36, 1.28], [0.08, 1.4]];
    if (!hatted) t.push(...lathe(cap, 6, hair, { cz: -0.04, sz: 0.95 }));
    if (style === 'long') t.push(...box([-0.38, 0.38], [0.3, 0.95], [-0.42, -0.16], hair));
    if (style === 'bun') t.push(...lathe([[0.1, 1.05], [0.18, 1.15], [0.1, 1.27]], 6, hair, { cz: -0.42 }));
  }
  // The class prop.
  switch (classId) {
    case 'botanist': // a seedling in a jar, hung on a strap
      t.push(...box([-0.65, 0.65], [-0.55, -0.42], [0.5, 0.56], DARK, -0.55));
      t.push(...lathe([[0.16, -0.95], [0.18, -0.6], [0.12, -0.55]], 6, GLASS, { cx: 0.35, cz: 0.55 }));
      t.push(...plate([0.32, 0.38], [-0.75, -0.45], 0.58, GREEN), ...plate([0.36, 0.5], [-0.5, -0.43], 0.58, GREEN));
      break;
    case 'scientist': // goggles on the forehead, a clipboard
      t.push(...plate([-0.44, 0.44], [1.08, 1.16], 0.44, DARK));
      t.push(...plate([-0.3, -0.06], [1.04, 1.22], 0.47, prop), ...plate([0.06, 0.3], [1.04, 1.22], 0.47, prop));
      t.push(...box([-0.7, -0.15], [-1.3, -0.55], [0.52, 0.58], [0xc8, 0xa0, 0x68], 0.15), ...plate([-0.62, -0.22], [-1.2, -0.62], 0.6, WHITE, 0.15));
      break;
    case 'planetcracker': // a hard hat with a lamp, a pickaxe over the shoulder
      t.push(...lathe([[0.55, 1.08], [0.5, 1.16], [0.44, 1.36], [0.26, 1.5], [0.0, 1.54]], 8, prop));
      t.push(...plate([-0.09, 0.09], [1.2, 1.36], 0.56, WHITE));
      t.push(...box([0.55, 0.66], [-0.5, 0.95], [-0.3, -0.18], [0x8a, 0x60, 0x3a], -0.5));
      t.push(...box([0.55, 1.2], [0.72, 0.84], [-0.3, -0.18], STEEL, -0.5));
      break;
    case 'explorer': // a wide-brimmed hat
      t.push(...lathe([[0.88, 1.04], [0.86, 1.12], [0.4, 1.2]], 10, prop, { sz: 0.9 }));
      t.push(...lathe([[0.44, 1.1], [0.42, 1.46], [0.28, 1.56]], 8, prop));
      t.push(...lathe([[0.45, 1.14], [0.45, 1.24]], 8, DARK));
      break;
    case 'rep': // a tie and a company badge
      t.push(...plate([-0.08, 0.08], [-1.1, -0.1], 0.56, prop));
      t.push(...plate([0.38, 0.6], [-0.55, -0.38], 0.56, [0xe0, 0xc0, 0x40]));
      break;
    case 'engineer': // a welding visor pushed up, a wrench on the shoulder
      t.push(...box([-0.42, 0.42], [1.12, 1.4], [0.2, 0.5], [0x40, 0x48, 0x50], -0.0));
      t.push(...plate([-0.3, 0.3], [1.2, 1.32], 0.52, GLASS));
      t.push(...box([-0.95, -0.82], [-0.5, 0.1], [0.3, 0.42], STEEL, 0.4), ...box([-1.0, -0.72], [0.05, 0.22], [0.3, 0.42], STEEL, 0.4));
      break;
    case 'medic': // an armband with a red cross
      t.push(...box([-0.98, -0.5], [-0.82, -0.5], [-0.2, 0.5], WHITE));
      t.push(...plate([-0.86, -0.62], [-0.7, -0.62], 0.52, RED), ...plate([-0.78, -0.7], [-0.78, -0.54], 0.52, RED));
      break;
    case 'diver': // a round glass helmet on a brass collar
      t.push(...lathe([[0.55, 0.05], [0.58, 0.2], [0.5, 0.3]], 8, prop));
      t.push(...lathe([[0.5, 0.28], [0.7, 0.6], [0.74, 0.92], [0.66, 1.25], [0.4, 1.5], [0.0, 1.58]], 8, GLASS, { glass: true }));
      break;
    default: break;
  }
  return t;
}

/** Draws the bust into img (PORTRAIT_W × PORTRAIT_H ImageData), turned `yaw` radians. */
export function drawBust(img, tris, yaw = 0) {
  const data = img.data, W = img.width, H = img.height;
  data.fill(0);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const L = norm([-0.55, 0.6, 0.75]);
  const turn = ([x, y, z]) => [x * c + z * s, y, -x * s + z * c];
  const proj = ([x, y, z]) => [Math.round(W / 2 + x * S), Math.round(CY + 12 - y * S), z];
  const faces = tris.map(t => {
    const w = t.v.map(turn);
    const n = norm(cross(sub(w[1], w[0]), sub(w[2], w[0])));
    return { p: w.map(proj), n, t, depth: (w[0][2] + w[1][2] + w[2][2]) / 3 };
  }).filter(f => f.n[2] > -0.02)
    // Solids back to front, then flat details (decals) on top of them, then glass over all.
    .sort((a, b) => (a.t.glass - b.t.glass) || (!!a.t.decal - !!b.t.decal) || (a.depth - b.depth));
  for (const f of faces) {
    const lit = 0.35 + 0.75 * Math.max(0, dot(f.n, L));
    const base = f.t.color;
    fill(data, W, H, f.p, (x, y) => {
      if (f.t.glass && ((x + y) & 1)) return null;            // glass: every other pixel, the bust shows through
      const level = Math.min(3, Math.floor(lit * 3 + BAYER[(y & 3) * 4 + (x & 3)]));
      const k = 0.5 + level * 0.2;
      return [base[0] * k, base[1] * k, base[2] * k];
    });
  }
}
function fill(data, W, H, [a, b, c], shade) {
  const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  if (area === 0) return;
  const x0 = Math.max(0, Math.min(a[0], b[0], c[0])), x1 = Math.min(W - 1, Math.max(a[0], b[0], c[0]));
  const y0 = Math.max(0, Math.min(a[1], b[1], c[1])), y1 = Math.min(H - 1, Math.max(a[1], b[1], c[1]));
  const sgn = Math.sign(area);
  const edge = (p, q, x, y) => ((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])) * sgn;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const px = x + 0.5, py = y + 0.5;
    if (edge(a, b, px, py) < 0 || edge(b, c, px, py) < 0 || edge(c, a, px, py) < 0) continue;
    const col = shade(x, y);
    if (!col) continue;
    const i = (y * W + x) * 4;
    data[i] = col[0]; data[i + 1] = col[1]; data[i + 2] = col[2]; data[i + 3] = 255;
  }
}

/**
 * A portrait canvas for a surveyor (or a snapshot of one: { classId, look }). `turning`: a slow
 * turn to and fro while motion is on (`motion()` says whether it is, each frame). Returns
 * { canvas, unmount }.
 */
export function mountPortrait(surveyor, { turning = false, motion = () => true, className = 'portrait' } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = PORTRAIT_W; canvas.height = PORTRAIT_H;
  canvas.className = className;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(PORTRAIT_W, PORTRAIT_H);
  const tris = bustModel(surveyor.classId, surveyor.look);
  const still = -0.35;
  const draw = yaw => { drawBust(img, tris, yaw); ctx.putImageData(img, 0, 0); };
  draw(still);
  let raf = 0, t0 = null, last = still;
  if (turning && typeof requestAnimationFrame === 'function') {
    const frame = t => {
      if (!canvas.isConnected && t0 != null) { raf = 0; return; }
      if (t0 == null) t0 = t;
      const yaw = motion() ? still + Math.sin((t - t0) / 2400) * 0.75 : still;
      // Turned in steps, so it reads as low-poly and costs little.
      const stepped = Math.round(yaw * 24) / 24;
      if (stepped !== last) { last = stepped; draw(stepped); }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }
  return { canvas, unmount() { if (raf) cancelAnimationFrame(raf); raf = 0; } };
}
