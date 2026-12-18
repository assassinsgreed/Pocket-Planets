// Builds tiny equirectangular textures (64×32) for a planet from its seed and visual
// hints. Noise is sampled on the unit sphere, so there is no seam and no pole pinch.
// Surface alpha channel = emissive strength (glowing lava, sea glow...).

import { featureLevels, featureRng, randomDir, crackNormal, perp, cross, dot } from './features.js';

export const TEX_W = 64, TEX_H = 32;
export const PATTERNS = ['continents', 'ocean', 'bands', 'cracks', 'craters', 'facets', 'spots', 'swirl', 'veins', 'ice', 'eye', 'dunes', 'terraces', 'storms', 'canyons', 'scales', 'paper', 'grid', 'puffs', 'quilt', 'ripples'];

function hex(h, fallback = [128, 128, 128]) {
  if (!h || typeof h !== 'string') return fallback;
  let s = h.replace('#', '');
  if (s.length === 3) s = s.split('').map(c => c + c).join('');
  const n = parseInt(s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp01 = x => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (e0, e1, x) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };

// Seeded 3D value noise.
function makeNoise(seed) {
  const h = (x, y, z) => {
    let n = (x * 374761393 + y * 668265263 + z * 2147483647 + seed * 1013904223) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const fade = t => t * t * (3 - 2 * t);
  const noise = (x, y, z) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const xf = fade(x - xi), yf = fade(y - yi), zf = fade(z - zi);
    const l = (a, b, t) => a + (b - a) * t;
    return l(
      l(l(h(xi, yi, zi), h(xi + 1, yi, zi), xf), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), xf), yf),
      l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), xf), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), xf), yf),
      zf);
  };
  const fbm = (x, y, z, oct = 4) => {
    let a = 0.5, f = 1, s = 0, norm = 0;
    for (let i = 0; i < oct; i++) { s += a * noise(x * f, y * f, z * f); norm += a; a *= 0.5; f *= 2; }
    return s / norm;
  };
  // Cellular (Worley) distance + cell hash for facets/craters.
  const cell = (x, y, z) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    let best = 9, id = 0, second = 9;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
      const cx = xi + dx, cy = yi + dy, cz = zi + dz;
      const px = cx + h(cx, cy, cz), py = cy + h(cy, cz, cx), pz = cz + h(cz, cx, cy);
      const d = Math.hypot(px - x, py - y, pz - z);
      if (d < best) { second = best; best = d; id = h(cx * 7, cy * 13, cz * 17); } else if (d < second) second = d;
    }
    return { d: best, edge: second - best, id };
  };
  return { noise, fbm, cell };
}

function sphere(u, v) {
  const lon = u * Math.PI * 2, lat = (v - 0.5) * Math.PI;
  return [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon), lat];
}

// Painted story features, applied over the base pattern. Returns [colour, emissive].
function paintFeatures(visual, revealed, pal) {
  const lv = featureLevels(visual, revealed);
  const painters = [];
  const dark = c => [c[0] * 0.25, c[1] * 0.25, c[2] * 0.25];
  const tex = (x, y) => { let n = Math.imul(x * 73856093 ^ y * 19349663, 0x5bd1e995); n ^= n >>> 13; return ((Math.imul(n, 0x27d4eb2d) ^ (n >>> 15)) >>> 0) / 4294967296; };
  if (lv.crack) {
    const N = crackNormal(visual), A = perp(N), full = lv.crack === 'full';
    painters.push((p, c, e, n2) => {
      const d = Math.abs(dot(p, N) + (n2 - 0.5) * 0.12);
      if (full) {
        if (d < 0.075) return [[255, 110, 30], 1];
        if (d < 0.14) return [dark(c), e];
      } else if (d < 0.055 && dot(p, A) > -0.5) return [dark(c), 0];
      return null;
    });
  }
  if (lv.sinkhole) {
    const r = featureRng(visual, 'sinkhole'), full = lv.sinkhole === 'full';
    const holes = (full ? [0.24, 0.17, 0.13] : [0.14]).map(size => ({ C: randomDir(r, 0.6), size }));
    painters.push((p, c, e) => {
      for (const { C, size } of holes) {
        const ang = Math.acos(Math.max(-1, Math.min(1, dot(p, C))));
        if (ang < size) return [[8, 6, 10], 0];
        if (full && ang < size + 0.07) return [pal[2], e];
      }
      return null;
    });
  }
  if (lv.lights) {
    const r = featureRng(visual, 'lights'), full = lv.lights === 'full';
    const spots = Array.from({ length: full ? 4 : 1 }, () => ({ C: randomDir(r, 0.6), size: full ? 0.3 + r() * 0.2 : 0.24 }));
    painters.push((p, c, e, n2, x, y) => {
      for (const { C, size } of spots) {
        const ang = Math.acos(Math.max(-1, Math.min(1, dot(p, C))));
        if (ang < size && tex(x, y) < (full ? 0.6 : 0.45) * (1 - ang / size * 0.5)) return [[255, 216, 140], 1];
      }
      return null;
    });
  }
  if (lv.webs) {
    const r = featureRng(visual, 'webs');
    const C = randomDir(r, 0.5), A = perp(C), B = cross(C, A);
    painters.push((p, c, e) => {
      const ang = Math.acos(Math.max(-1, Math.min(1, dot(p, C))));
      if (ang > 0.75) return null;
      const th = Math.atan2(dot(p, B), dot(p, A)) / (Math.PI * 2) * 6;
      const spoke = Math.abs(th - Math.round(th)) < 0.09 / Math.max(ang, 0.15);
      const ring = Math.abs(ang / 0.22 - Math.round(ang / 0.22)) < 0.16;
      return spoke || ring ? [[232, 240, 255], e] : null;
    });
  }
  return painters;
}

export function buildTextures(visual, revealed = false) {
  const seed = (visual.seed >>> 0) || 1;
  const { fbm, cell } = makeNoise(seed % 100000);
  const pal = (visual.palette || ['#303030', '#808080', '#d0d0d0']).map(c => hex(c));
  const glow = visual.glow ? hex(visual.glow) : null;
  const pattern = PATTERNS.includes(visual.pattern) ? visual.pattern : 'continents';
  const off = (seed % 997) * 0.37;
  const painters = paintFeatures(visual, revealed, pal);

  const surface = { width: TEX_W, height: TEX_H, data: new Uint8ClampedArray(TEX_W * TEX_H * 4) };
  for (let y = 0; y < TEX_H; y++) for (let x = 0; x < TEX_W; x++) {
    const [px, py, pz, lat] = sphere((x + 0.5) / TEX_W, (y + 0.5) / TEX_H);
    const n = fbm(px * 2 + off, py * 2 + off, pz * 2 + off);
    const n2 = fbm(px * 5 - off, py * 5 + off, pz * 5 - off, 3);
    let c, e = 0;
    switch (pattern) {
      case 'continents': {
        c = n < 0.5 ? mix(pal[0], mix(pal[0], pal[1], 0.4), smooth(0.3, 0.5, n))
          : n < 0.62 ? pal[1] : mix(pal[1], pal[2], smooth(0.62, 0.75, n));
        if (Math.abs(lat) > 1.25) c = mix(c, pal[2], 0.8);
        if (glow && n > 0.5 && n2 > 0.62) e = 1;
        break;
      }
      case 'ocean': {
        c = mix(pal[0], pal[1], smooth(0.35, 0.65, n + (n2 - 0.5) * 0.4));
        if (n > 0.66) c = pal[2];
        if (glow && n2 > 0.6) e = 0.8;
        break;
      }
      case 'bands': {
        const b = Math.sin(lat * 7 + n * 6 + n2 * 2) * 0.5 + 0.5;
        c = b < 0.33 ? mix(pal[0], pal[1], b * 3) : b < 0.66 ? mix(pal[1], pal[2], (b - 0.33) * 3) : mix(pal[2], pal[1], (b - 0.66) * 3);
        if (glow && b > 0.92) e = 0.7;
        break;
      }
      case 'cracks': {
        c = mix(pal[0], pal[1], smooth(0.35, 0.7, n));
        const crack = cell(px * 4 + off, py * 4, pz * 4).edge;
        if (crack < 0.08) { c = glow || pal[2]; if (glow) e = 1; }
        break;
      }
      case 'craters': {
        c = mix(pal[1], pal[2], smooth(0.4, 0.7, n));
        // Big sparse craters (only some cells hold one) so they survive 64x32.
        const k = cell(px * 2 + off, py * 2, pz * 2);
        if (k.id < 0.6) {
          if (k.d < 0.32) c = mix(pal[0], pal[1], smooth(0, 0.32, k.d));
          else if (k.d < 0.42) c = pal[2];
          if (glow && k.d < 0.14) { c = glow; e = 1; }
        }
        break;
      }
      case 'facets': {
        const k = cell(px * 3 + off, py * 3, pz * 3);
        c = k.id < 0.33 ? pal[0] : k.id < 0.66 ? pal[1] : pal[2];
        c = mix(c, pal[2], smooth(0.02, 0, k.edge) * 0.6);
        if (glow && k.id > 0.85) e = 0.8;
        break;
      }
      case 'spots': {
        c = pal[1];
        if (n2 > 0.6) c = mix(pal[1], pal[2], smooth(0.6, 0.7, n2));
        if (n2 < 0.38) c = mix(pal[1], pal[0], smooth(0.38, 0.28, n2));
        c = mix(c, pal[0], (0.5 - n) * 0.4);
        if (glow && n2 > 0.66) e = 1;
        break;
      }
      case 'swirl': {
        const w = fbm(px * 2 + n * 3, py * 2 + n2 * 3, pz * 2 + off);
        const b = Math.sin(lat * 5 + w * 10) * 0.5 + 0.5;
        c = mix(mix(pal[0], pal[1], b), pal[2], smooth(0.6, 0.8, w));
        if (glow && w > 0.7) e = 0.6;
        break;
      }
      case 'veins': {
        const r = 1 - Math.abs(2 * fbm(px * 3 + off, py * 3, pz * 3) - 1);
        c = mix(pal[0], pal[1], smooth(0.3, 0.7, n));
        if (r > 0.86) { c = glow || pal[2]; if (glow) e = 1; }
        break;
      }
      case 'ice': {
        c = mix(pal[1], pal[2], smooth(0.4, 0.6, n));
        if (n2 < 0.33) c = pal[0];
        if (Math.abs(lat) > 1.0) c = pal[2];
        const crack = cell(px * 6, py * 6 + off, pz * 6).edge;
        if (crack < 0.05) c = mix(c, pal[0], 0.6);
        if (glow && crack < 0.04) e = 0.8;
        break;
      }
      case 'eye': {
        // Tidally locked: fixed day side (x>0) and night side, twilight ring between.
        const t = px + (n - 0.5) * 0.5;
        c = t > 0.35 ? pal[2] : t > -0.15 ? mix(pal[0], pal[1], smooth(-0.15, 0.35, t)) : pal[0];
        if (t > -0.15 && t < 0.1) c = mix(c, [60, 140, 70], 0.5);
        if (glow && t < -0.5 && n2 > 0.6) e = 0.8;
        break;
      }
      case 'dunes': {
        // Wind-combed ripples crossing the latitude lines, bent by noise; bright crests.
        const lon = Math.atan2(pz, px);
        const w = Math.sin(lon * 10 + lat * 4 + n * 9) * 0.5 + 0.5;
        c = mix(pal[0], pal[1], smooth(0.1, 0.55, w));
        c = mix(c, pal[2], smooth(0.75, 1, w) * (0.5 + n2 * 0.5));
        if (glow && w > 0.95) e = 0.6;
        break;
      }
      case 'terraces': {
        // Height quantised into steps, with a dark lip at each step edge.
        const hgt = clamp01((n - 0.25) * 2);
        const steps = 6, s = Math.floor(hgt * steps), f = hgt * steps - s;
        c = mix(pal[0], pal[2], s / (steps - 1));
        if (s > 0 && f < 0.15) c = mix(c, pal[0], 0.45);
        else if (s >= 1 && s <= 3) c = mix(c, pal[1], 0.5);
        if (glow && s === 0 && n2 > 0.55) e = 0.8;
        break;
      }
      case 'storms': {
        // Gas giant: soft bands plus a few oval storms stretched along the bands.
        const b = Math.sin(lat * 9 + n * 3) * 0.5 + 0.5;
        c = mix(mix(pal[0], pal[1], b), pal[2], smooth(0.55, 0.8, n2) * 0.5);
        const k = cell(px * 1.6 + off, py * 4, pz * 1.6);
        if (k.id > 0.5 && k.d < 0.5) {
          const r = k.d / 0.5;
          c = mix(r < 0.5 ? pal[2] : pal[0], c, smooth(0.6, 1, r));
          if (glow && r < 0.3) e = 0.8;
        }
        break;
      }
      case 'canyons': {
        // Ridged noise cut wide: dark canyon floors with bright rims on a plateau.
        const r = 1 - Math.abs(2 * fbm(px * 1.6 + off, py * 1.6, pz * 1.6) - 1);
        c = mix(pal[1], pal[2], smooth(0.3, 0.7, n) * 0.5);
        if (r > 0.94) { c = glow || pal[0]; if (glow) e = 1; }
        else if (r > 0.89) c = mix(pal[0], pal[1], 0.5);
        else if (r > 0.85) c = pal[2];
        break;
      }
      case 'scales': {
        // Overlapping plates: each cell lit at its centre and shaded toward its rim.
        const k = cell(px * 2.8 + off, py * 2.8, pz * 2.8);
        c = mix(pal[2], pal[1], smooth(0.05, 0.7, k.d));
        if (k.edge < 0.1) c = pal[0];
        c = mix(c, pal[0], clamp01((0.5 - n) * 0.8));
        if (glow && k.edge < 0.05) e = 0.9;
        break;
      }
      case 'paper': {
        // Lined paper: faint ruled lines, a margin, the odd ink blot. Drawn in texture space.
        c = mix(pal[2], pal[1], clamp01((0.5 - n) * 0.6));
        if (y % 4 === 1) c = mix(c, [90, 120, 210], 0.45);
        if (x % 32 === 6) c = mix(c, [210, 70, 70], 0.55);
        if (n2 > 0.7) c = mix(c, pal[0], 0.7);
        if (glow && n2 > 0.74) e = 0.8;
        break;
      }
      case 'grid': {
        // Square tiles with dark grout, a few tiles lighter or darker than the rest.
        const k = ((x >> 2) * 7 + (y >> 2) * 13 + (seed % 17)) % 5;
        c = k === 0 ? pal[2] : k === 1 ? mix(pal[1], pal[0], 0.4) : pal[1];
        if (x % 4 === 0 || y % 4 === 0) c = pal[0];
        if (glow && k === 0) e = 0.7;
        break;
      }
      case 'puffs': {
        // Cloud: soft bright billows with shadowed folds.
        const w = fbm(px * 4 + off, py * 4, pz * 4);
        c = mix(pal[1], pal[2], smooth(0.4, 0.65, w));
        if (n2 < 0.36) c = mix(c, pal[0], 0.5);
        if (glow && w > 0.7) e = 0.6;
        break;
      }
      case 'quilt': {
        // Patchwork: squares in the palette's colours, with stitched seams.
        const qx = x >> 3, qy = y >> 3, h = ((qx * 73 + qy * 151 + (seed % 97)) * 2654435761) >>> 0;
        c = pal[h % 3];
        if (h % 7 === 0) c = mix(c, pal[2], 0.5);
        if ((x % 8 === 0 && y % 2 === 0) || (y % 8 === 0 && x % 2 === 0)) c = mix(c, [245, 240, 225], 0.6);
        if (glow && h % 5 === 0) e = 0.6;
        break;
      }
      case 'ripples': {
        // Rings spreading from a few points, like rain on a pond.
        const k = cell(px * 1.8 + off, py * 1.8, pz * 1.8);
        const r = Math.sin(k.d * 26 - n * 4) * 0.5 + 0.5;
        c = mix(pal[0], pal[1], smooth(0.2, 0.8, r));
        if (r > 0.9) c = pal[2];
        if (glow && r > 0.93) e = 0.7;
        break;
      }
    }
    for (const paint of painters) { const hit = paint([px, py, pz], c, e, n2, x, y); if (hit) { [c, e] = hit; break; } }
    const i = (y * TEX_W + x) * 4;
    surface.data[i] = c[0]; surface.data[i + 1] = c[1]; surface.data[i + 2] = c[2];
    surface.data[i + 3] = Math.round(e * 255);
  }

  let clouds = null;
  if (visual.clouds && visual.clouds > 0) {
    const cc = hex(visual.cloudColor || '#ffffff');
    clouds = { width: TEX_W, height: TEX_H, data: new Uint8ClampedArray(TEX_W * TEX_H * 4) };
    const thr = 1 - visual.clouds * 0.85 - 0.08;
    for (let y = 0; y < TEX_H; y++) for (let x = 0; x < TEX_W; x++) {
      const [px, py, pz, lat] = sphere((x + 0.5) / TEX_W, (y + 0.5) / TEX_H);
      const n = fbm(px * 3 + 11 + off, py * 6 + 7, pz * 3 - off, 4) + Math.sin(lat * 9) * 0.05;
      const a = smooth(thr, thr + 0.12, n);
      const i = (y * TEX_W + x) * 4;
      clouds.data[i] = cc[0]; clouds.data[i + 1] = cc[1]; clouds.data[i + 2] = cc[2];
      clouds.data[i + 3] = Math.round(a * 230);
    }
  }
  return { surface, clouds };
}

export { hex };

// Each planet's body is 85–115% of the standard size, fixed by its seed.
// Uses the top bits of the seed; tilt, ring tilt and phase use the low ones.
export function bodyScale(visual) {
  return 0.85 + 0.3 * (((visual.seed >>> 0) >>> 22) / 1023);
}
