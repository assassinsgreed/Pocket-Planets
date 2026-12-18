// The pick screen's solar system map: the day's planets circling a sun, hottest
// innermost, with a details panel beside it (a sheet from the bottom on phones).
// Geometry lives in orbits.js; this file only builds and moves the DOM.
import { h, clear } from './dom.js';
import { orbitOrder, orbitLayout, orbitPositions, startAngle } from './orbits.js';
import { sparkles } from './rare.js';
import { mountShips } from '../render/ships.js';

const ROMAN = ['I', 'II', 'III', 'IV'];
const HINT = 'Select a planet to see it up close.';

/**
 * container: emptied and filled with the map and panel.
 * opts.details(i): the panel's contents for planet i (all four built up front).
 * opts.mount(canvas, planet): starts drawing a planet; returns its unmount.
 * opts.seed: picks the starting arrangement. opts.moving(): whether to orbit now.
 * opts.onSelect(i): told when a planet is chosen (not when one is only hovered).
 */
export function mountSolarMap(container, planets, { details, mount, seed = '', moving = () => true, onSelect = () => {} }) {
  clear(container);
  const order = orbitOrder(planets);              // ring k holds slot order[k]
  const ringOf = new Map(order.map((slot, k) => [slot, k]));
  const unmounts = [];
  let selected = null;
  let previewing = null;

  const sun = h('div', { class: 'sun', 'aria-hidden': 'true' });
  const rings = order.map(() => h('div', { class: 'ring', 'aria-hidden': 'true' }));
  const buttons = planets.map((p, i) => {
    const canvas = h('canvas', { class: 'planet', 'aria-hidden': 'true' });
    unmounts.push(mount(canvas, p));
    // A rare world sparkles, and its name is gold.
    const b = h('button', { type: 'button', class: `orbit-planet${p.rare ? ' rare' : ''}`, 'aria-label': `Planet ${ROMAN[i]}: ${p.name}${p.rare ? ', a rare world' : ''}`, 'aria-pressed': 'false' },
      canvas, p.rare ? sparkles() : null, h('span', { class: 'orbit-name', 'aria-hidden': 'true' }, p.name));
    b.addEventListener('click', () => select(i));
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') preview(i); });
    b.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') preview(null); });
    return b;
  });
  const map = h('div', { class: 'solar-map', role: 'group', 'aria-label': 'The planets, hottest nearest the sun' }, ...rings, sun, ...buttons);
  const close = h('button', { type: 'button', class: 'sheet-close', 'aria-label': 'Close' }, '✕');
  close.addEventListener('click', () => closeSheet());
  // The hint and all four cards share one grid cell, only one showing: the panel is always
  // as tall as the tallest, so hovering from planet to planet never moves the page below it.
  const slots = [...planets.map((p, i) => h('div', { class: 'slot' }, details(i))), h('div', { class: 'slot' }, h('p', { class: 'hint' }, HINT))];
  const body = h('div', { class: 'solar-body' }, ...slots);
  const panel = h('aside', { class: 'solar-panel panel planet-card', 'aria-live': 'polite' }, close, body);
  container.append(h('div', { class: 'solar' }, h('div', { class: 'solar-stage' }, map), panel));

  function show(i) {
    const at = i ?? planets.length;
    slots.forEach((s, j) => s.classList.toggle('shown', j === at));
    fitPanel();
  }
  // On wide screens the panel ends where the stats bar and footer begin, so the page fits the
  // screen; a long card's facts scroll inside it. (Not below 320px: then the page scrolls.)
  function fitPanel() {
    if (getComputedStyle(panel).position === 'fixed') { panel.style.maxHeight = ''; return; }
    const main = container.closest('main');
    const wrap = main && main.parentElement;
    if (!wrap) return;
    const after = [...wrap.children].slice([...wrap.children].indexOf(main) + 1).filter(e => e.offsetParent);
    const below = after.length
      ? wrap.getBoundingClientRect().bottom - Math.min(...after.map(e => e.getBoundingClientRect().top))
      : parseFloat(getComputedStyle(wrap).paddingBottom) || 0;
    const top = panel.getBoundingClientRect().top + scrollY;
    const room = innerHeight - top - below - (parseFloat(getComputedStyle(main).marginBottom) || 0);
    panel.style.maxHeight = `${Math.max(320, Math.floor(room))}px`;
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
    const opening = !panel.classList.contains('open');
    show(i);
    if (opening) sizeSheet();
    body.scrollTop = 0;
    panel.classList.add('open');
    if (focus) {
      const live = body.querySelector('.shown button.gold');
      if (live) live.focus({ preventScroll: true });
    }
    onSelect(i);
  }
  // On phones the panel is a sheet fixed to the bottom of the screen. It never moves the page:
  // its height is set as it opens, to the space below the map (at least 30% of the screen,
  // at most 75%), and stays put while it is open, whatever card it holds. Cards scroll inside.
  function sizeSheet() {
    if (getComputedStyle(panel).position !== 'fixed') { panel.style.height = ''; return; }
    const vh = innerHeight;
    const below = vh - map.getBoundingClientRect().bottom - 8;
    panel.style.height = `${Math.round(Math.min(vh * 0.75, Math.max(vh * 0.3, below)))}px`;
  }
  function closeSheet() { panel.classList.remove('open'); }

  // ── layout and motion ──
  let layout = null;
  function relayout() {
    const width = container.clientWidth;
    if (!width) return;
    // Beside the panel on wide screens: the map gets the stage's width, not the whole row.
    layout = orbitLayout(map.parentElement.clientWidth || width);
    map.style.width = `${layout.w}px`;
    map.style.height = `${layout.h}px`;
    sun.style.cssText = `width:${layout.sunR * 2}px;height:${layout.sunR * 2}px;left:${layout.cx - layout.sunR}px;top:${layout.cy - layout.sunR}px`;
    layout.radii.forEach((r, k) => {
      rings[k].style.cssText = `width:${r * 2}px;height:${r * 2 * layout.tilt}px;left:${layout.cx - r}px;top:${layout.cy - r * layout.tilt}px`;
    });
    for (const b of buttons) b.style.width = b.style.height = `${layout.planetR * 2}px`;
    if (!panel.classList.contains('open')) sizeSheet();
    fitPanel();
    place();
  }
  // A few tiny ships drift between the planets: flavor only, and only while things move.
  const ships = mountShips(map, seed);
  function obstacles() {
    const ps = orbitPositions(layout, a0, elapsed);
    return [{ x: layout.cx, y: layout.cy, r: layout.sunR + 6 }, ...ps.map(p => ({ x: p.x, y: p.y, r: layout.planetR * 1.15 }))];
  }
  const a0 = startAngle(seed);
  let elapsed = 0;
  let last = performance.now();
  function place() {
    if (!layout) return;
    const ps = orbitPositions(layout, a0, elapsed);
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
    if (moving()) { elapsed += dt; place(); if (layout) ships.update(dt, layout, obstacles()); } else ships.hide();
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(relayout) : null;
  if (ro) ro.observe(container); else addEventListener('resize', relayout);
  addEventListener('resize', fitPanel);         // a shorter window, same width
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
      removeEventListener('resize', fitPanel);
      unmounts.forEach(u => u());
      clear(container);
    },
  };
}
