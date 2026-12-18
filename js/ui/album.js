// The planet album: a grid of every planet you picked (lived or died), and each one's year.
// Thumbnails are drawn once, still, by the software renderer (no WebGL contexts),
// only as they scroll into view.
import { h, clear, closeX } from './dom.js';
import { renderSoft } from '../render/soft.js';
import { entryWhen } from '../album.js';
import { renderRegister } from './register.js';
import { rareBadge, rareTitle } from './rare.js';

const PAGE = 24;
const KIND = { world: 'WORLD', sky: 'SKY', quirk: 'QUIRK', life: 'LIFE', twist: 'TWIST', found: 'FOUND', clue: 'SIGN' };

/** Draws an album entry's planet, still and fully revealed, into a canvas of `size` px. */
export function drawEntry(canvas, entry, size) {
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  try { renderSoft({ key: `album:${entry.key}:${size}`, visual: entry.visual }, 0, ctx, true); }
  catch (e) { console.warn('album: could not draw', entry.key, e); }
}

// Draw queued thumbnails one per frame, so a long album doesn't stall the page.
function painter() {
  const queue = [];
  let raf = 0;
  const run = () => {
    raf = 0;
    const job = queue.shift();
    if (job && job.canvas.isConnected) drawEntry(job.canvas, job.entry, 64);
    if (queue.length) raf = requestAnimationFrame(run);
  };
  return job => { queue.push(job); if (!raf) raf = requestAnimationFrame(run); };
}

/**
 * Fills `modal` with the album and opens it, on its Planets, Incidents or Codex tab.
 * The tab row and the ✕ stay pinned at the top of the panel as it scrolls.
 * @param {HTMLDialogElement} modal
 * @param {object[]} entries newest first
 * @param {object} grouped the Incident Register, from groupRegister (js/register.js)
 * @param {{tab?: 'planets'|'incidents'|'codex', highlight?: string, rares?: {found: number, total: number}, codex?: () => Node[]}} [opts]
 *   highlight: a new incident to star and scroll to; rares: the rare-world collection count;
 *   codex: builds the Codex tab's contents (no tab without it)
 */
export function openAlbum(modal, entries, grouped, { tab = 'planets', highlight = null, rares = null, codex = null } = {}) {
  clear(modal);
  const paint = painter();
  const panel = h('div', { class: 'panel album' });
  modal.append(panel);
  let shown = 0;
  let gridScroll = 0;
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(items => {
    for (const it of items) if (it.isIntersecting) { io.unobserve(it.target); paint({ canvas: it.target, entry: it.target.entry }); }
  }, { root: panel, rootMargin: '200px' }) : null;

  const grid = h('div', { class: 'album-grid' });
  const more = h('button', { type: 'button', onclick: () => addPage() }, 'Show more');

  const tile = (e) => {
    const c = h('canvas', { class: 'planet', 'aria-hidden': 'true' });
    c.entry = e;
    if (io) io.observe(c); else paint({ canvas: c, entry: e });
    return h('button', { type: 'button', class: `album-tile ${e.survived ? 'alive' : 'dead'}${e.rare ? ' rare' : ''}`, 'data-key': e.key, onclick: () => showEntry(e),
      'aria-label': `${e.name}, ${entryWhen(e)}: ${e.survived ? 'survived' : `died on day ${e.day}`}` },
    c, h('span', { class: 'n' }, e.name), h('span', { class: 'w' }, entryWhen(e)),
    h('span', { class: 'v' }, h('span', { class: `px ${e.survived ? 'px-check' : 'px-skull'}` }), e.survived ? ' LIVED' : ` DAY ${e.day}`));
  };
  const addPage = () => {
    grid.append(...entries.slice(shown, shown + PAGE).map(tile));
    shown = Math.min(entries.length, shown + PAGE);
    more.hidden = shown >= entries.length;
  };

  // The pinned header: the tabs (or, on one planet's page, a way back) and the ✕.
  const head = (...left) => h('div', { class: 'modal-head' }, ...left, closeX(modal));
  const tabs = current => h('div', { class: 'tabs album-tabs', role: 'tablist', 'aria-label': 'Album' },
    ...[['planets', 'Planets', () => showGrid()], ['incidents', 'Incidents', () => showIncidents()], codex && ['codex', 'Codex', () => showCodex()]].filter(Boolean).map(([id, label, go]) =>
      h('button', { type: 'button', role: 'tab', 'aria-selected': String(id === current), onclick: () => { if (id !== current) { go(); panel.querySelector('[aria-selected="true"]')?.focus(); } } }, label)));

  const showIncidents = () => {
    gridScroll = 0;
    clear(panel).append(head(tabs('incidents')), renderRegister(grouped, { highlight }));
    panel.scrollTop = 0;
    panel.querySelector('.incident.new')?.scrollIntoView({ block: 'center' });
  };

  const showCodex = () => {
    gridScroll = 0;
    clear(panel).append(head(tabs('codex')), ...codex());
    panel.scrollTop = 0;
    panel.querySelector('details[open] .codex-entry.new')?.scrollIntoView({ block: 'center' });
  };

  const showGrid = () => {
    clear(panel).append(head(tabs('planets')),
      h('h2', {}, `ALBUM · ${entries.length}`),
      rares ? h('div', { class: 'rare-count' }, `RARE WORLDS ${rares.found}/${rares.total}`) : null,
      h('p', {}, entries.length ? 'Every planet you have picked, lived or died, newest first. Pick one to read its year again.'
        : 'Every planet you pick, daily or endless, ends up here with its diary. Go and pick one!'),
      grid, h('div', { class: 'actions' }, more));
    panel.scrollTop = gridScroll;
  };

  const showEntry = e => {
    gridScroll = panel.scrollTop;
    const big = h('canvas', { class: 'planet', role: 'img', 'aria-label': e.name });
    drawEntry(big, e, 128);
    const back = h('button', { type: 'button', onclick: () => { showGrid(); grid.querySelector(`[data-key="${CSS.escape(e.key)}"]`)?.focus(); } }, '◀ Album');
    clear(panel).append(head(back),
      h('div', { class: 'album-entry' },
        h('div', {}, big),
        h('div', {},
          e.rare ? rareBadge() : null,
          h('div', { class: 'name' }, e.name),
          e.rare ? rareTitle(e.rare) : null,
          h('div', { class: 'when' }, entryWhen(e)),
          e.modifier ? h('div', { class: 'mod' }, `★ ${e.modifier}`) : null,
          h('div', { class: `verdict-small ${e.survived ? 'alive' : 'dead'}` }, e.survived ? 'YOU SURVIVED' : 'YOU DIED'),
          h('div', { class: 'line' }, e.line))),
      h('ul', { class: 'facts' }, e.facts.map(f => h('li', { class: `${f.kind} ${f.danger ? `danger-${f.danger}` : ''}`.trim() },
        h('span', { class: 'kind' }, KIND[f.kind] || String(f.kind).toUpperCase()), h('span', { class: 'ft' }, f.text)))),
      h('h3', { class: `log-head ${e.survived ? 'alive' : 'dead'}` }, 'YOUR YEAR'),
      h('ol', { class: 'log' }, e.log.map(l => h('li', { class: l.tone }, h('span', { class: 'day' }, `DAY ${l.day}`), h('span', { class: 'text' }, l.text)))));
    panel.scrollTop = 0;
    back.focus({ preventScroll: true });
  };

  addPage();
  modal.addEventListener('close', () => io && io.disconnect(), { once: true });
  modal.showModal();
  if (tab === 'incidents') showIncidents(); else if (tab === 'codex' && codex) showCodex(); else showGrid();
  panel.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
}
