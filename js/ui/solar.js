// The pick screen's solar system map: the day's planets circling a sun, hottest
// innermost, with a details panel beside it (a sheet from the bottom on phones).
// Geometry lives in orbits.js; this file only builds and moves the DOM.
import { h, clear } from './dom.js';
import { orbitOrder, orbitLayout, orbitPositions, LAP_SECONDS, startAngle } from './orbits.js';

const ROMAN = ['I', 'II', 'III', 'IV'];
const HINT = 'Tap a planet to see it up close.';

/**
 * container: emptied and filled with the map and panel.
 * opts.details(i): the panel's contents for planet i (built once, then reused).
 * opts.mount(canvas, planet): starts drawing a planet; returns its unmount.
 * opts.seed: picks the starting arrangement. opts.moving(): whether to orbit now.
 * opts.onSelect(i): told when a planet is chosen (not when one is only hovered).
 */
export function mountSolarMap(container, planets, { details, mount, seed = '', moving = () => true, onSelect = () => {} }) {
  clear(container);
  const order = orbitOrder(planets);              // ring k holds slot order[k]
  const ringOf = new Map(order.map((slot, k) => [slot, k]));
  const unmounts = [];
  const bodies = new Map();
  let selected = null;
  let previewing = null;

  const sun = h('div', { class: 'sun', 'aria-hidden': 'true' });
  const rings = order.map(() => h('div', { class: 'ring', 'aria-hidden': 'true' }));
  const buttons = planets.map((p, i) => {
    const canvas = h('canvas', { class: 'planet', 'aria-hidden': 'true' });
    unmounts.push(mount(canvas, p));
    const b = h('button', { type: 'button', class: 'orbit-planet', 'aria-label': `Planet ${ROMAN[i]}: ${p.name}`, 'aria-pressed': 'false' },
      canvas, h('span', { class: 'num' }, ROMAN[i]));
    b.addEventListener('click', () => select(i));
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') preview(i); });
    b.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') preview(null); });
    return b;
  });
  const map = h('div', { class: 'solar-map', role: 'group', 'aria-label': 'The planets, hottest nearest the sun' }, ...rings, sun, ...buttons);
  const close = h('button', { type: 'button', class: 'sheet-close', 'aria-label': 'Close' }, '✕');
  close.addEventListener('click', () => closeSheet());
  const body = h('div', { class: 'solar-body' });
  const panel = h('aside', { class: 'solar-panel panel planet-card', 'aria-live': 'polite' }, close, body);
  container.append(h('div', { class: 'solar' }, h('div', { class: 'solar-stage' }, map), panel));

  function show(i) {
    clear(body);
    if (i == null) { body.append(h('p', { class: 'hint' }, HINT)); return; }
    if (!bodies.has(i)) bodies.set(i, details(i));
    body.append(bodies.get(i));
  }
  function preview(i) {
    previewing = i;
    show(i ?? selected);
  }
  function select(i, { focus = false } = {}) {
    selected = i;
    previewing = null;
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    rings.forEach((r, k) => r.classList.toggle('chosen', order[k] === i));
    show(i);
    panel.classList.add('open');
    makeRoom();
    if (focus) {
      const live = body.querySelector('button.gold');
      if (live) live.focus({ preventScroll: true });
    }
    onSelect(i);
  }
  // On phones the panel is a sheet fixed to the bottom of the screen. Room under the map as
  // tall as the sheet lets the page scroll the map clear of it, however short the page is.
  function makeRoom() {
    const sheet = getComputedStyle(panel).position === 'fixed' && panel.classList.contains('open');
    container.style.paddingBottom = sheet ? `${panel.offsetHeight}px` : '';
  }
  function closeSheet() { panel.classList.remove('open'); makeRoom(); }

  // ── layout and motion ──
  let layout = null;
  function relayout() {
    const width = container.clientWidth;
    if (!width) return;
    // Beside the panel on wide screens: the map gets the stage's width, not the whole row.
    layout = orbitLayout(map.parentElement.clientWidth || width);
    map.style.width = `${layout.w}px`;
    map.style.height = `${layout.h}px`;
    container.style.setProperty('--map-h', `${layout.h}px`);
    sun.style.cssText = `width:${layout.sunR * 2}px;height:${layout.sunR * 2}px;left:${layout.cx - layout.sunR}px;top:${layout.cy - layout.sunR}px`;
    layout.radii.forEach((r, k) => {
      rings[k].style.cssText = `width:${r * 2}px;height:${r * 2 * layout.tilt}px;left:${layout.cx - r}px;top:${layout.cy - r * layout.tilt}px`;
    });
    for (const b of buttons) b.style.width = b.style.height = `${layout.planetR * 2}px`;
    makeRoom();
    place();
  }
  const a0 = startAngle(seed);
  let elapsed = 0;
  let last = performance.now();
  function place() {
    if (!layout) return;
    const ps = orbitPositions(layout, a0 + elapsed / LAP_SECONDS * Math.PI * 2);
    buttons.forEach((b, i) => {
      const p = ps[ringOf.get(i)];
      b.style.transform = `translate(${(p.x - layout.planetR).toFixed(1)}px, ${(p.y - layout.planetR).toFixed(1)}px)`;
      b.style.zIndex = String(2 + Math.round(p.depth * 10));
      b.style.setProperty('--scale', (0.85 + 0.15 * p.depth).toFixed(3));
    });
  }
  let raf = 0;
  function frame(now) {
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (moving()) { elapsed += dt; place(); }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(relayout) : null;
  if (ro) ro.observe(container); else addEventListener('resize', relayout);
  relayout();
  show(null);

  return {
    select,
    closeSheet,
    get selected() { return selected; },
    get previewing() { return previewing; },
    destroy() {
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect(); else removeEventListener('resize', relayout);
      unmounts.forEach(u => u());
      clear(container);
    },
  };
}
