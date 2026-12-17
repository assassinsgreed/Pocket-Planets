// Low-res, dithered starfield behind everything. Twinkles slowly when motion is on.
import { createRng } from '../rng.js';

export function startStarfield(canvas, { motion = () => true } = {}) {
  const ctx = canvas.getContext('2d');
  let stars = [];
  const SCALE = 3;
  function resize() {
    // Sized from the CSS box (100lvh), which stays put when a phone's address
    // bar slides in and out; rebuilding on those resizes made the stars jump.
    const w = Math.ceil((canvas.clientWidth || innerWidth) / SCALE);
    const h = Math.ceil((canvas.clientHeight || innerHeight) / SCALE);
    if (w === canvas.width && h === canvas.height && stars.length) return;
    canvas.width = w;
    canvas.height = h;
    const rng = createRng('stars');
    const n = Math.floor((canvas.width * canvas.height) / 90);
    stars = Array.from({ length: n }, () => ({
      x: rng.int(0, canvas.width), y: rng.int(0, canvas.height),
      b: rng.pick([60, 90, 130, 200, 255]), tw: rng.range(0, 6.28), c: rng.pick(['w', 'w', 'w', 'b', 'y', 'r']),
    }));
    paint(0);
  }
  function paint(t) {
    const w = canvas.width, h = canvas.height;
    const g = ctx.createImageData(w, h);
    // dithered vertical nebula gradient
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const bay = ((x & 1) ^ (y & 1)) ? 1 : 0;
      const v = (y / h) * 3 + bay;
      g.data[i] = 6 + (v > 2.5 ? 4 : 0); g.data[i + 1] = 4 + (v > 2.5 ? 2 : 0); g.data[i + 2] = 18 + Math.floor(v) * 3; g.data[i + 3] = 255;
    }
    for (const s of stars) {
      const k = motion() ? 0.65 + 0.35 * Math.sin(t * 1.3 + s.tw) : 1;
      const b = Math.round(s.b * k);
      const col = s.c === 'b' ? [b * 0.7, b * 0.8, b] : s.c === 'y' ? [b, b * 0.9, b * 0.6] : s.c === 'r' ? [b, b * 0.6, b * 0.5] : [b, b, b];
      const i = (s.y * w + s.x) * 4;
      if (i >= 0 && i < g.data.length) { g.data[i] = col[0]; g.data[i + 1] = col[1]; g.data[i + 2] = col[2]; }
    }
    ctx.putImageData(g, 0, 0);
  }
  resize();
  addEventListener('resize', resize);
  setInterval(() => { if (motion()) paint(performance.now() / 1000); }, 250);
}
