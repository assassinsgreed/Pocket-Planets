// Fallback renderer when WebGL is unavailable: per-pixel sphere with the same
// texture, lighting and ordered dithering (no mesh wobble).
import { buildTextures, bodyScale, hex, TEX_W, TEX_H } from './texture.js';
import { propModels, propColor, propOutline, hasProps } from './features.js';
import { hasShape, shapeModel, shapePose } from './shapes.js';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - 0.5);
const L = (() => { const v = [-0.62, 0.38, 0.68]; const l = Math.hypot(...v); return v.map(x => x / l); })();
// Tidally locked worlds are lit from the side, day side (u = 0) to the light, without spin.
const SIDE_L = (() => { const v = [-0.95, 0.15, 0.3]; const l = Math.hypot(...v); return v.map(x => x / l); })();
const LOCKED_FACE = -Math.atan2(SIDE_L[2], SIDE_L[0]);
const cache = new Map();
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm3 = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
// A drag's turn, as the WebGL renderer applies it: about the screen's vertical axis (yaw), then
// its horizontal one (pitch). turnFns gives that rotation and its inverse, or null for none.
function turnFns(turn) {
  if (!turn || (!turn.yaw && !turn.pitch)) return null;
  const cy = Math.cos(turn.yaw), sy = Math.sin(turn.yaw), cp = Math.cos(turn.pitch), sp = Math.sin(turn.pitch);
  const fwd = q => { const x = cy * q[0] + sy * q[2], z = -sy * q[0] + cy * q[2]; return [x, cp * q[1] - sp * z, sp * q[1] + cp * z]; };
  const back = q => { const y = cp * q[1] + sp * q[2], z = -sp * q[1] + cp * q[2]; return [cy * q[0] - sy * z, y, sy * q[0] + cy * z]; };
  return { fwd, back };
}

export function renderSoft(planet, t, ctx, revealed = false, turn = null) {
  const size = ctx.canvas.width;
  const ck = `${planet.key}|${revealed ? 1 : 0}`;
  let tx = cache.get(ck);
  if (!tx) { tx = buildTextures(planet.visual, revealed); cache.set(ck, tx); if (cache.size > 40) cache.delete(cache.keys().next().value); }
  const v = planet.visual;
  const T = turnFns(turn);
  if (hasShape(v)) { renderShape(planet, t, ctx, tx, T); return; }
  const atmo = v.atmo ? hex(v.atmo) : null;
  const img = ctx.createImageData(size, size);
  // 0.4 leaves room for the largest body (x1.15) plus its atmosphere halo.
  const props = hasProps(v);
  const R = size * 0.4 * bodyScale(v) * (props ? 0.85 : 1), cx = size / 2, cy = size / 2;
  const light = v.locked ? SIDE_L : L;
  const spin = v.locked ? LOCKED_FACE : ((v.seed >>> 0) % 6283) / 1000 + t * (v.spin || 0.2);
  const levels = 22;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const nx = (x + 0.5 - cx) / R, ny = (cy - y - 0.5) / R;
    const r2 = nx * nx + ny * ny;
    const i = (y * size + x) * 4;
    let col = null, a = 255;
    if (r2 <= 1) {
      const nz = Math.sqrt(1 - r2);
      const q = T ? T.back([nx, ny, nz]) : [nx, ny, nz];
      const lon = Math.atan2(q[2], q[0]) + spin, lat = Math.asin(Math.max(-1, Math.min(1, q[1])));
      const u = (((lon / (Math.PI * 2)) % 1) + 1) % 1, vv = lat / Math.PI + 0.5;
      const tx_ = Math.min(TEX_W - 1, Math.floor(u * TEX_W)), ty = Math.min(TEX_H - 1, Math.floor(vv * TEX_H));
      const ti = (ty * TEX_W + tx_) * 4, s = tx.surface.data;
      const d = nx * light[0] + ny * light[1] + nz * light[2];
      const lit = Math.min(1, Math.max(0, (d + 0.08) / 0.3) * 0.92 + 0.08);
      const k = Math.max(lit, (s[ti + 3] / 255) * 1.1);
      col = [s[ti] * k, s[ti + 1] * k, s[ti + 2] * k];
      if (tx.clouds) {
        const c = tx.clouds.data, ca = c[ti + 3] / 255;
        col = col.map((cv, j) => cv * (1 - ca) + c[ti + j] * lit * ca);
      }
      if (atmo) { const rim = Math.pow(Math.sqrt(r2), 6) * 0.7; col = col.map((cv, j) => cv + atmo[j] * rim); }
    } else if (atmo && r2 < 1.15) {
      const f = (1.15 - r2) / 0.15;
      col = atmo.map(c => c * f * 0.6); a = Math.round(255 * f * 0.8);
    }
    if (!col) continue;
    const dth = BAYER[(y % 4) * 4 + (x % 4)];
    img.data[i] = Math.floor((col[0] / 255) * levels + 0.5 + dth) / levels * 255;
    img.data[i + 1] = Math.floor((col[1] / 255) * levels + 0.5 + dth) / levels * 255;
    img.data[i + 2] = Math.floor((col[2] / 255) * levels + 0.5 + dth) / levels * 255;
    img.data[i + 3] = a;
  }
  // Story props: their triangles, flat shaded and drawn back to front, over an
  // outline; a triangle the planet stands in front of is left out.
  // (The fallback does not draw a split planet apart; the painted fissure shows.)
  if (props) {
    const cs = Math.cos(spin), sn = Math.sin(spin);
    const spun = p => [p[0] * cs + p[2] * sn, p[1], p[2] * cs - p[0] * sn];
    const view = T ? p => T.fwd(spun(p)) : spun;
    const fill = (A, B, C, rgb) => {
      const P = [A, B, C].map(q => [cx + q[0] * R, cy - q[1] * R]);
      const area = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1]);
      if (Math.abs(area) < 1e-6) return;
      const x0 = Math.max(0, Math.floor(Math.min(P[0][0], P[1][0], P[2][0]))), x1 = Math.min(size - 1, Math.ceil(Math.max(P[0][0], P[1][0], P[2][0])));
      const y0 = Math.max(0, Math.floor(Math.min(P[0][1], P[1][1], P[2][1]))), y1 = Math.min(size - 1, Math.ceil(Math.max(P[0][1], P[1][1], P[2][1])));
      const edge = (a, b, x, y) => ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / area;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5;
        if (edge(P[1], P[2], px, py) < 0 || edge(P[2], P[0], px, py) < 0 || edge(P[0], P[1], px, py) < 0) continue;
        const i = (y * size + x) * 4;
        img.data[i] = rgb[0]; img.data[i + 1] = rgb[1]; img.data[i + 2] = rgb[2]; img.data[i + 3] = 255;
      }
    };
    const visible = tris => tris.map(tr => ({ ...tr, A: view(tr.a), B: view(tr.b), C: view(tr.c) }))
      .map(tr => ({ ...tr, z: (tr.A[2] + tr.B[2] + tr.C[2]) / 3, mx: (tr.A[0] + tr.B[0] + tr.C[0]) / 3, my: (tr.A[1] + tr.B[1] + tr.C[1]) / 3 }))
      .filter(tr => !(tr.z < 0 && tr.mx * tr.mx + tr.my * tr.my < 1))
      .sort((a, b) => a.z - b.z);
    const models = propModels(v, t, revealed, { split: false });
    const oc = propOutline(v).map(c => c * 255), pc = propColor(v).map(c => c * 255);
    for (const tr of visible(models.flatMap(m => m.outline))) fill(tr.A, tr.B, tr.C, oc);
    for (const tr of visible(models.flatMap(m => m.tris))) {
      const c = norm3(tr.a.map((q, j) => q + tr.b[j] + tr.c[j])), n = view(tr.n);
      const day = Math.min(1, Math.max(0, (dot3(view(c), light) + 0.08) / 0.3) * 0.92 + 0.08);
      const face = 0.45 + 0.55 * Math.min(1, Math.max(0, dot3(n, light) * 0.5 + 0.5));
      fill(tr.A, tr.B, tr.C, pc.map(q => q * day * face));
    }
  }
  ctx.putImageData(img, 0, 0);
}

// An abstract world's triangles, z-buffered, with the same dithering. Turned like the WebGL
// view (spin, then a slight tip forward, then the planet's tilt) and drawn flat (no perspective).
function renderShape(planet, t, ctx, tx, T = null) {
  const size = ctx.canvas.width, v = planet.visual;
  const { tilt, spin } = shapePose(v, t);
  const rotY = p => [p[0] * Math.cos(spin) + p[2] * Math.sin(spin), p[1], -p[0] * Math.sin(spin) + p[2] * Math.cos(spin)];
  const X = 0.18, rotX = p => [p[0], p[1] * Math.cos(X) - p[2] * Math.sin(X), p[1] * Math.sin(X) + p[2] * Math.cos(X)];
  const rotZ = p => [p[0] * Math.cos(tilt) - p[1] * Math.sin(tilt), p[0] * Math.sin(tilt) + p[1] * Math.cos(tilt), p[2]];
  const turn = T ? p => T.fwd(rotZ(rotX(rotY(p)))) : p => rotZ(rotX(rotY(p)));
  const S = size * 0.4 * bodyScale(v) * 0.86, cx = size / 2, cy = size / 2;
  const img = ctx.createImageData(size, size);
  const col = new Float32Array(size * size * 3), zbuf = new Float32Array(size * size).fill(-Infinity), hit = new Uint8Array(size * size);
  const surf = tx.surface.data;
  const shade = n => { const k = n[2] < 0 ? -1 : 1; const f = (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) * k; const s = Math.min(1, Math.max(0, (f + 0.3) / 0.7)); return Math.min(1, s * s * (3 - 2 * s) * 0.85 + 0.15); };
  const draw = (tr, colour) => {
    const P = [tr.a, tr.b, tr.c].map(turn), n = turn(tr.n);
    const Q = P.map(q => [cx + q[0] * S, cy - q[1] * S, q[2]]);
    const area = (Q[1][0] - Q[0][0]) * (Q[2][1] - Q[0][1]) - (Q[2][0] - Q[0][0]) * (Q[1][1] - Q[0][1]);
    if (Math.abs(area) < 1e-6) return;
    const fl = tr.glow ? 1 : shade(n);
    const x0 = Math.max(0, Math.floor(Math.min(Q[0][0], Q[1][0], Q[2][0]))), x1 = Math.min(size - 1, Math.ceil(Math.max(Q[0][0], Q[1][0], Q[2][0])));
    const y0 = Math.max(0, Math.floor(Math.min(Q[0][1], Q[1][1], Q[2][1]))), y1 = Math.min(size - 1, Math.ceil(Math.max(Q[0][1], Q[1][1], Q[2][1])));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5;
      const w0 = ((Q[2][0] - Q[1][0]) * (py - Q[1][1]) - (px - Q[1][0]) * (Q[2][1] - Q[1][1])) / area;
      const w1 = ((Q[0][0] - Q[2][0]) * (py - Q[2][1]) - (px - Q[2][0]) * (Q[0][1] - Q[2][1])) / area;
      const w2 = 1 - w0 - w1;
      if (w0 < 0 || w1 < 0 || w2 < 0) continue;
      const z = w0 * Q[0][2] + w1 * Q[1][2] + w2 * Q[2][2], i = y * size + x;
      if (z <= zbuf[i]) continue;
      zbuf[i] = z; hit[i] = 1;
      let c;
      if (colour) c = colour.map(q => q * 255 * fl);
      else {
        const u = w0 * tr.uv[0][0] + w1 * tr.uv[1][0] + w2 * tr.uv[2][0], vv = w0 * tr.uv[0][1] + w1 * tr.uv[1][1] + w2 * tr.uv[2][1];
        const tx_ = ((Math.floor(u * TEX_W) % TEX_W) + TEX_W) % TEX_W, ty = Math.min(TEX_H - 1, Math.max(0, Math.floor(vv * TEX_H)));
        const ti = (ty * TEX_W + tx_) * 4, k = Math.max(fl, (surf[ti + 3] / 255) * 1.1);
        c = [surf[ti] * k, surf[ti + 1] * k, surf[ti + 2] * k];
      }
      col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
    }
  };
  const m = shapeModel(v, t);
  for (const tr of m.tex) draw(tr, null);
  for (const tr of m.flat) draw(tr, tr.color);
  const levels = 22;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x;
    if (!hit[i]) continue;
    const d = BAYER[(y % 4) * 4 + (x % 4)];
    for (let j = 0; j < 3; j++) img.data[i * 4 + j] = Math.floor((col[i * 3 + j] / 255) * levels + 0.5 + d) / levels * 255;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}
