// The share card: a pixel-art PNG of today's result. It's drawn at a quarter of its
// size and scaled up without smoothing, so every pixel is a chunky 4x4 block.
import { renderSoft } from './render/soft.js';
import { createRng } from './rng.js';

const W = 300, H = 158, SCALE = 4;   // 1200 x 632: a link-preview shape
const C = { bg: '#07061a', panel: '#151033', hi: '#6b5bd6', lo: '#04030d', gold: '#ffd25a', text: '#ece6ff', dim: '#9a90c8', good: '#7dff9b', bad: '#ff6b7a', pink: '#ff8ad8' };

/**
 * @param {{ planet: {key: string, visual: object}, name: string, dayNo: number, survived: boolean,
 *   deathDay: number|null, streak: number, modifier?: string|null, site?: string }} r
 * @returns {Promise<HTMLCanvasElement>}
 */
export async function drawShareCard(r) {
  try { await document.fonts.load('8px PressStart'); } catch { /* falls back to monospace */ }
  const lo = document.createElement('canvas');
  lo.width = W; lo.height = H;
  const g = lo.getContext('2d');
  g.imageSmoothingEnabled = false;

  // night sky with seeded stars
  g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
  const rng = createRng(`card:${r.dayNo}`);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = rng.pick(['#ffffff', '#9ab0ff', '#ffe6a0', '#6a62a0', '#6a62a0']);
    g.fillRect(rng.int(0, W - 1), rng.int(0, H - 1), 1, 1);
  }
  // bevelled panel
  const px = 6, py = 6, pw = W - 12, ph = H - 12;
  g.fillStyle = '#000'; g.fillRect(px - 1, py - 1, pw + 2, ph + 2);
  g.fillStyle = C.lo; g.fillRect(px, py, pw, ph);
  g.fillStyle = C.hi; g.fillRect(px, py, pw - 1, ph - 1);
  g.fillStyle = C.panel; g.fillRect(px + 1, py + 1, pw - 2, ph - 2);

  // the planet, as the year left it
  const pc = document.createElement('canvas');
  pc.width = pc.height = 128;
  try { renderSoft({ key: `card:${r.planet.key}`, visual: r.planet.visual }, 0, pc.getContext('2d'), true); } catch { /* card without a planet */ }
  g.drawImage(pc, 12, 22, 112, 112);

  const text = (s, x, y, color, size = 8, maxW = W - x - 12) => {
    let sz = size;
    g.font = `${sz}px PressStart, monospace`;
    while (sz > 8 && g.measureText(s).width > maxW) { sz -= 8; g.font = `${sz}px PressStart, monospace`; }
    while (g.measureText(s).width > maxW && s.length > 4) s = s.slice(0, -2) + '…';
    g.fillStyle = '#000'; g.fillText(s, x + 1, y + 1);
    g.fillStyle = color; g.fillText(s, x, y);
  };
  g.textBaseline = 'top';
  const x = 132;
  text('POCKET PLANETS', 14, 12, C.gold);
  text(`#${r.dayNo}`, W - 14 - 8 * String(`#${r.dayNo}`).length, 12, C.dim);
  text(r.name.toUpperCase(), x, 34, C.gold);
  text(r.survived ? 'SURVIVED' : 'DIED ON', x, 54, r.survived ? C.good : C.bad, 16);
  text(r.survived ? '365 DAYS' : `DAY ${r.deathDay}`, x, 74, r.survived ? C.good : C.bad, 16);
  text(`STREAK ${r.streak}`, x, 100, C.text);
  if (r.modifier) text(`* ${r.modifier.toUpperCase()}`, x, 114, C.pink);
  if (r.site) text(r.site, x, 134, C.dim);

  const out = document.createElement('canvas');
  out.width = W * SCALE; out.height = H * SCALE;
  const o = out.getContext('2d');
  o.imageSmoothingEnabled = false;
  o.drawImage(lo, 0, 0, out.width, out.height);
  return out;
}

/** The card as a PNG blob. */
export async function shareCardBlob(r) {
  const canvas = await drawShareCard(r);
  return new Promise((res, rej) => canvas.toBlob(b => (b ? res(b) : rej(new Error('no PNG'))), 'image/png'));
}
