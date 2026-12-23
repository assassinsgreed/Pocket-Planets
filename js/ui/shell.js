// The game's frame: the pixel icons of the thumb bar (phones) and the OPTIONS panel (FX, sound,
// install), shared by the phone's thumb bar and the desktop header.
import { h } from './dom.js';

/** A 12×12 pixel icon from rows of '.' and 'X', as crisp SVG rects. */
export function pixels(rows) {
  const out = [];
  rows.forEach((r, y) => {
    let x = 0;
    while (x < r.length) {
      if (r[x] !== 'X') { x++; continue; }
      let w = 0;
      while (r[x + w] === 'X') w++;
      out.push(`<rect x="${x}" y="${y}" width="${w}" height="1"/>`);
      x += w;
    }
  });
  return out.join('');
}

// PLANETS: a planet with a ring round it (the user's ask). RECORDS: a ledger. HELP: a question
// mark. OPTIONS: three sliders.
export const PLANET_RING = pixels([
  '............',
  '....XXXX....',
  '...XXXXXX...',
  '..XXXXXXXX..',
  'XXXXXXXXXXXX',
  'X..........X',
  'XXXXXXXXXXXX',
  '..XXXXXXXX..',
  '...XXXXXX...',
  '....XXXX....',
]);
export const LEDGER = pixels([
  '.XXXXXXXXXX.',
  '.X........X.',
  '.X.XXXXXX.X.',
  '.X........X.',
  '.X.XXXXXX.X.',
  '.X........X.',
  '.X.XXXX...X.',
  '.X........X.',
  '.X.XXXXX..X.',
  '.X........X.',
  '.XXXXXXXXXX.',
]);
export const QUESTION = pixels([
  '...XXXXXX...',
  '..XX....XX..',
  '..XX....XX..',
  '........XX..',
  '.......XX...',
  '.....XX.....',
  '.....XX.....',
  '............',
  '.....XX.....',
  '.....XX.....',
]);
export const SLIDERS = pixels([
  '...XX.......',
  'XXXXXXXXXXXX',
  '...XX.......',
  '............',
  '........XX..',
  'XXXXXXXXXXXX',
  '........XX..',
  '............',
  '.....XX.....',
  'XXXXXXXXXXXX',
  '.....XX.....',
]);

/** An SVG pixel icon (12×12 drawn at `size`), in the button's colour. */
export const iconSvg = (shape, size = 18) =>
  `<svg viewBox="0 0 12 12" width="${size}" height="${size}" shape-rendering="crispEdges" aria-hidden="true"><g fill="currentColor">${shape}</g></svg>`;

/**
 * The OPTIONS panel: FX and sound as ON | OFF toggles, and Install app while the browser offers it.
 * @param {{ fx: boolean, sound: boolean, canInstall: boolean, onFx: (on: boolean) => void,
 *           onSound: (on: boolean) => void, onInstall: () => void }} o
 */
export function optionsPanel({ fx, sound, canInstall, onFx, onSound, onInstall }) {
  const toggle = (label, on, set, note = null) => h('div', { class: 'opt-row' },
    h('span', { class: 'opt-label' }, label, note ? h('span', { class: 'opt-note' }, note) : null),
    h('div', { class: 'seg', role: 'group', 'aria-label': label },
      h('button', { type: 'button', 'aria-pressed': String(on), onclick: () => set(true) }, 'On'),
      h('button', { type: 'button', 'aria-pressed': String(!on), onclick: () => set(false) }, 'Off')));
  return h('div', { class: 'options-panel panel', role: 'dialog', 'aria-label': 'Options' },
    h('h2', {}, 'OPTIONS'),
    toggle('CRT fuzz (FX)', fx, onFx),
    toggle('Sound', sound, onSound, fx ? null : 'Needs FX on'),
    canInstall ? h('button', { type: 'button', class: 'gold opt-install', onclick: onInstall }, 'Install app') : null);
}
