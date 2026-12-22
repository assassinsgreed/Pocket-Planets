// The Records: a grid of your last 20 picked planets (ALBUM_CAP; survived or died), and each one's page,
// drawn like the reveal (js/ui/detail.js); then the Incidents and Codex tabs. Thumbnails are drawn once, still, by the software renderer (no WebGL contexts),
// only as they scroll into view.
import { h, clear, closeX } from './dom.js';
import { renderSoft } from '../render/soft.js';
import { entryWhen } from '../album.js';
import { renderRegister } from './register.js';
import { planetDetail, entryView } from './detail.js';
import { surveyorCard } from './surveyor.js';

const PAGE = 24;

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
 * Fills `modal` with the Records (the album of picked planets, the Incident Register, the Codex) and opens it, on its Planets, Incidents or Codex tab.
 * The tab row and the ✕ sit in a header bar that never scrolls; only the body under it does.
 * @param {HTMLDialogElement} modal
 * @param {object[]} entries newest first
 * @param {object} grouped the Incident Register, from groupRegister (js/register.js)
 * @param {{total?: number, tab?: 'planets'|'incidents'|'codex'|'crew', highlight?: string, rares?: {found: number, total: number}, codex?: () => Node[], crew?: () => Node[]}} [opts]
 *   total: every planet ever picked (the grid only shows the last 20);
 *   highlight: a new incident to star and scroll to; rares: the rare-world collection count;
 *   codex: builds the Codex tab's contents (no tab without it); crew: the Crew memorial's (likewise)
 */
export function openAlbum(modal, entries, grouped, { tab = 'planets', highlight = null, rares = null, codex = null, crew = null, total = entries.length } = {}) {
  clear(modal);
  const paint = painter();
  // The header bar sits outside the scroller, so nothing ever shows above or between the tabs.
  const bar = h('div', { class: 'modal-head' });
  const panel = h('div', { class: 'album-body' });
  modal.append(h('div', { class: 'panel album' }, bar, panel));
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
    h('span', { class: 'v' }, h('span', { class: `px ${e.survived ? 'px-check' : 'px-skull'}` }), e.survived ? ' SURVIVED' : ` DIED DAY ${e.day}`));
  };
  const addPage = () => {
    grid.append(...entries.slice(shown, shown + PAGE).map(tile));
    shown = Math.min(entries.length, shown + PAGE);
    more.hidden = shown >= entries.length;
  };

  // The pinned header: the tabs (or, on one planet's page, a way back) and the ✕.
  const head = (...left) => { clear(bar).append(...left, closeX(modal)); };
  const tabs = current => h('div', { class: 'tabs album-tabs', role: 'tablist', 'aria-label': 'Records' },
    ...[['planets', 'Planets', () => showGrid()], ['incidents', 'Incidents', () => showIncidents()], codex && ['codex', 'Codex', () => showCodex()], crew && ['crew', 'Crew', () => showCrew()]].filter(Boolean).map(([id, label, go]) =>
      h('button', { type: 'button', role: 'tab', 'aria-selected': String(id === current), onclick: () => { if (id !== current) { go(); bar.querySelector('[aria-selected="true"]')?.focus(); } } }, label)));

  const showIncidents = () => {
    gridScroll = 0;
    head(tabs('incidents'));
    clear(panel).append(renderRegister(grouped, { highlight }));
    panel.scrollTop = 0;
    panel.querySelector('.incident.new')?.scrollIntoView({ block: 'center' });
  };

  const showCodex = () => {
    gridScroll = 0;
    head(tabs('codex'));
    clear(panel).append(...codex());
    panel.scrollTop = 0;
    panel.querySelector('details[open] .codex-entry.new')?.scrollIntoView({ block: 'center' });
  };

  const showCrew = () => {
    gridScroll = 0;
    head(tabs('crew'));
    clear(panel).append(...crew());
    panel.scrollTop = 0;
  };

  const showGrid = () => {
    head(tabs('planets'));
    clear(panel).append(
      h('h2', {}, `PLANETS PLAYED · ${Math.max(total, entries.length)}`),
      rares ? h('div', { class: 'rare-count' }, `RARE WORLDS · ${rares.found}/${rares.total}`) : null,
      h('p', {}, entries.length ? 'Your last 20 picked planets, survived or died, newest first. Pick one to read its year again.'
        : 'Your last 20 picks, daily or endless, are kept here with their diaries. Go and pick one!'),
      grid, h('div', { class: 'actions' }, more));
    panel.scrollTop = gridScroll;
  };

  // One planet's page: as the reveal showed it, with when it was, the verdict and why.
  const showEntry = e => {
    gridScroll = panel.scrollTop;
    const back = h('button', { type: 'button', onclick: () => { showGrid(); grid.querySelector(`[data-key="${CSS.escape(e.key)}"]`)?.focus(); } }, '\u25C0\uFE0E Planets');
    const why = e.why || [];
    head(back);
    clear(panel).append(
      planetDetail(entryView(e), {
        canvas: () => { const big = h('canvas', { class: 'planet', role: 'img', 'aria-label': e.name }); drawEntry(big, e, 112); return big; },
        extra: [
          h('div', { class: 'when' }, entryWhen(e)),
          e.modifier ? h('div', { class: 'mod' }, `★ ${e.modifier}`) : null,
          h('div', { class: `verdict-small ${e.survived ? 'alive' : 'dead'}` }, e.survived ? 'YOU SURVIVED' : 'YOU DIED'),
          h('div', { class: 'line' }, e.line),
          why.length ? h('div', { class: 'why-sum' }, ...why.map(t => h('div', {}, t))) : null,
          ...(e.surveyor ? [h('h3', { class: 'sv-head' }, 'SURVEYOR'), surveyorCard(e.surveyor, { className: 'block' }).el] : []),
        ],
      }));
    panel.scrollTop = 0;
    back.focus({ preventScroll: true });
  };

  addPage();
  modal.addEventListener('close', () => io && io.disconnect(), { once: true });
  modal.showModal();
  if (tab === 'incidents') showIncidents(); else if (tab === 'codex' && codex) showCodex(); else if (tab === 'crew' && crew) showCrew(); else showGrid();
  bar.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
}
