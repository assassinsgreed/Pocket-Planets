// Fallback renderer when WebGL is unavailable: per-pixel sphere with the same
// texture, lighting and ordered dithering (no mesh wobble).
import { buildTextures, bodyScale, hex, TEX_W, TEX_H } from './texture.js';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - 0.5);
const L = (() => { const v = [-0.62, 0.38, 0.68]; const l = Math.hypot(...v); return v.map(x => x / l); })();
const cache = new Map();

export function renderSoft(planet, t, ctx) {
  const size = ctx.canvas.width;
  let tx = cache.get(planet.key);
  if (!tx) { tx = buildTextures(planet.visual); cache.set(planet.key, tx); if (cache.size > 40) cache.delete(cache.keys().next().value); }
  const v = planet.visual;
  const atmo = v.atmo ? hex(v.atmo) : null;
  const img = ctx.createImageData(size, size);
  // 0.4 leaves room for the largest body (x1.15) plus its atmosphere halo.
  const R = size * 0.4 * bodyScale(v), cx = size / 2, cy = size / 2;
  const spin = ((v.seed >>> 0) % 6283) / 1000 + t * (v.spin || 0.2);
  const levels = 22;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const nx = (x + 0.5 - cx) / R, ny = (cy - y - 0.5) / R;
    const r2 = nx * nx + ny * ny;
    const i = (y * size + x) * 4;
    let col = null, a = 255;
    if (r2 <= 1) {
      const nz = Math.sqrt(1 - r2);
      const lon = Math.atan2(nz, nx) + spin, lat = Math.asin(ny);
      const u = (((lon / (Math.PI * 2)) % 1) + 1) % 1, vv = lat / Math.PI + 0.5;
      const tx_ = Math.min(TEX_W - 1, Math.floor(u * TEX_W)), ty = Math.min(TEX_H - 1, Math.floor(vv * TEX_H));
      const ti = (ty * TEX_W + tx_) * 4, s = tx.surface.data;
      const d = nx * L[0] + ny * L[1] + nz * L[2];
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
  ctx.putImageData(img, 0, 0);
}
