// The share card: a pixel-art PNG of today's result. It's drawn at a quarter of its
// size and scaled up without smoothing, so every pixel is a chunky 4x4 block.
// It never shows the planet (not even a silhouette): everyone gets the same four, so
// the card is just the verdict, the year, the streak and the link.
import { createRng } from './rng.js';
import { yearRow } from './share.js';

const W = 216, SCALE = 4;
const C = { bg: '#07061a', panel: '#151033', hi: '#6b5bd6', lo: '#04030d', gold: '#ffd25a', text: '#ece6ff', dim: '#9a90c8', good: '#7dff9b', bad: '#ff6b7a', pink: '#ff8ad8', none: '#2a2350' };
/** Where the month blocks sit, in card pixels before scaling: 12 blocks, `step` apart. */
export const CARD_ROW = { x: 20, y: 74, w: 12, h: 10, step: 15 };

/**
 * @param {{ dayNo: number, survived: boolean, deathDay: number|null, streak: number,
 *   modifier?: string|null, site?: string }} r
 * @returns {Promise<HTMLCanvasElement>}
 */
export async function drawShareCard(r) {
  try { await document.fonts.load('8px PressStart'); } catch { /* falls back to monospace */ }
  // rows below the month blocks; the card is only as tall as what it has to say
  const rows = [[`STREAK ${r.streak}`, C.text]];
  if (r.modifier) rows.push([`* ${r.modifier.toUpperCase()}`, C.pink]);
  if (r.site) rows.push([r.site, C.dim]);
  const firstRow = CARD_ROW.y + CARD_ROW.h + 10, rowGap = 14;
  const H = firstRow + rows.length * rowGap + 10;

  const lo = document.createElement('canvas');
  lo.width = W; lo.height = H;
  const g = lo.getContext('2d');
  g.imageSmoothingEnabled = false;

  // night sky with seeded stars
  g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
  const rng = createRng(`card:${r.dayNo}`);
  for (let i = 0; i < Math.round(W * H / 500); i++) {
    g.fillStyle = rng.pick(['#ffffff', '#9ab0ff', '#ffe6a0', '#6a62a0', '#6a62a0']);
    g.fillRect(rng.int(0, W - 1), rng.int(0, H - 1), 1, 1);
  }
  // bevelled panel
  const px = 6, py = 6, pw = W - 12, ph = H - 12;
  g.fillStyle = '#000'; g.fillRect(px - 1, py - 1, pw + 2, ph + 2);
  g.fillStyle = C.lo; g.fillRect(px, py, pw, ph);
  g.fillStyle = C.hi; g.fillRect(px, py, pw - 1, ph - 1);
  g.fillStyle = C.panel; g.fillRect(px + 1, py + 1, pw - 2, ph - 2);

  // x of null centres the line on the card
  const text = (s, x, y, color, size = 8, maxW = W - 28) => {
    let sz = size;
    g.font = `${sz}px PressStart, monospace`;
    while (sz > 8 && g.measureText(s).width > maxW) { sz -= 8; g.font = `${sz}px PressStart, monospace`; }
    while (g.measureText(s).width > maxW && s.length > 4) s = s.slice(0, -2) + '…';
    const tx = x ?? Math.round((W - g.measureText(s).width) / 2);
    g.fillStyle = '#000'; g.fillText(s, tx + 1, y + 1);
    g.fillStyle = color; g.fillText(s, tx, y);
  };
  g.textBaseline = 'top';
  text('POCKET PLANETS', 14, 14, C.gold);
  const day = `#${r.dayNo}`;
  g.font = '8px PressStart, monospace';
  text(day, W - 14 - g.measureText(day).width, 14, C.dim);
  const verdict = r.survived ? C.good : C.bad;
  text(r.survived ? 'SURVIVED' : 'DIED ON', null, 32, verdict, 16);
  text(r.survived ? '365 DAYS' : `DAY ${r.deathDay}`, null, 52, verdict, 16);
  yearRow(r.survived, r.deathDay).forEach((cell, i) => {
    g.fillStyle = C[cell === 'live' ? 'good' : cell === 'dead' ? 'bad' : 'none'];
    g.fillRect(CARD_ROW.x + i * CARD_ROW.step, CARD_ROW.y, CARD_ROW.w, CARD_ROW.h);
  });
  rows.forEach(([s, color], i) => text(s, null, firstRow + i * rowGap, color));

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
