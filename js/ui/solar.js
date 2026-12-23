// The pick screen's solar system map: the day's planets circling a sun, hottest
// innermost, with a details panel beside it (a sheet from the bottom on phones).
// Geometry lives in orbits.js; this file only builds and moves the DOM.
import { h, clear, scroller } from './dom.js';
import { orbitOrder, orbitLayout, tiltedLayout, orbitPositions, ringPath, startAngle, systemShape, TILT } from './orbits.js';
import { sparkles } from './rare.js';
import { mountShips } from '../render/ships.js';
import { mountComet } from '../render/comet.js';

const ROMAN = ['I', 'II', 'III', 'IV'];
const HINT = 'Tap or click a planet to see its card.';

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
  const globes = [];                              // each planet's unmount, which can also turn it
  let selected = null;
  let previewing = null;

  const shape = systemShape(seed);               // the day's orbits and sun
  const sun = h('div', { class: `sun ${shape.sun.kind}`, 'aria-hidden': 'true' });
  paintSun(sun, shape.sun);
  // The orbits are drawn as paths in one SVG over the whole map.
  const SVG = 'http://www.w3.org/2000/svg';
  const orbitsSvg = document.createElementNS(SVG, 'svg');
  orbitsSvg.setAttribute('class', 'orbits');
  orbitsSvg.setAttribute('aria-hidden', 'true');
  const rings = order.map(() => {
    const el = document.createElementNS(SVG, 'path');
    el.setAttribute('class', 'ring');
    orbitsSvg.append(el);
    return el;
  });
  const buttons = planets.map((p, i) => {
    const canvas = h('canvas', { class: 'planet', 'aria-hidden': 'true' });
    const un = mount(canvas, p);
    unmounts.push(un);
    globes.push(un);
    // A rare world sparkles, and its name is gold. The label carries the numeral, like the
    // cards, since keys 1–4 choose by it; a long name loses its end, never the numeral.
    const b = h('button', { type: 'button', class: `orbit-planet${p.rare ? ' rare' : ''}`, 'aria-label': `Planet ${ROMAN[i]}: ${p.name}${p.rare ? ', a rare world' : ''}`, 'aria-pressed': 'false' },
      canvas, p.rare ? sparkles() : null, h('span', { class: 'orbit-name', 'aria-hidden': 'true' }, `${ROMAN[i]} · ${p.name}`));
    b.addEventListener('click', () => select(i));
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') preview(i); });
    b.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') preview(null); });
    return b;
  });
  const map = h('div', { class: 'solar-map', role: 'group', 'aria-label': 'The planets, hottest nearest the sun' }, orbitsSvg, sun, ...buttons);
  const close = h('button', { type: 'button', class: 'sheet-close', 'aria-label': 'Close' }, '✕');
  close.addEventListener('click', () => closeSheet());
  // The hint and all four cards share one grid cell, only one showing: the panel is always
  // as tall as the tallest, so hovering from planet to planet never moves the page below it.
  const slots = [...planets.map((p, i) => h('div', { class: 'slot' }, details(i))), h('div', { class: 'slot' }, h('p', { class: 'hint' }, HINT))];
  const body = h('div', { class: 'solar-body' }, ...slots);
  // On phones the ✕ sits in the sheet's own header bar, above the scrolling card, never over it.
  const panel = h('aside', { class: 'solar-panel panel planet-card', 'aria-live': 'polite' }, h('div', { class: 'sheet-head' }, close), body);
  container.append(h('div', { class: 'solar' }, h('div', { class: 'solar-stage' }, map), panel));

  function show(i) {
    const at = i ?? planets.length;
    slots.forEach((s, j) => s.classList.toggle('shown', j === at));
    fitPanel();
  }
  // On wide screens the panel ends where the footer begins, so the page fits the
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
    // measured in the page's own coordinates: the scroller's, under the frozen header
    const sc = scroller();
    const top = sc ? panel.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop : panel.getBoundingClientRect().top + scrollY;
    const room = (sc ? sc.clientHeight : innerHeight) - top - below - (parseFloat(getComputedStyle(main).marginBottom) || 0);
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
  // its height is set as it opens, reaching up to the status strip (or the header, if the
  // strip has scrolled away), so the card has room to read; the ✕ brings the map back.
  // It stays put while it is open, whatever card it holds. Cards scroll inside.
  function sizeSheet() {
    if (getComputedStyle(panel).position !== 'fixed') { panel.style.height = ''; return; }
    const vh = innerHeight;
    const brief = document.querySelector('#stats');
    const header = document.querySelector('header');
    const top = Math.max(brief ? brief.getBoundingClientRect().bottom : 0, header ? header.getBoundingClientRect().bottom : 0) + 6;
    panel.style.height = `${Math.round(Math.max(vh * 0.4, vh - top))}px`;
  }
  function closeSheet() { panel.classList.remove('open'); }

  // ── layout and motion ──
  let layout = null;             // the map's box, at the starting tilt
  let view = null;               // the same, tipped to the elevation a drag has set
  let elevation = Math.asin(TILT);
  function relayout() {
    const width = container.clientWidth;
    if (!width) return;
    // Beside the panel on wide screens: the map gets the stage's width, not the whole row.
    layout = orbitLayout(map.parentElement.clientWidth || width, shape);
    map.style.width = `${layout.w}px`;
    map.style.height = `${layout.h}px`;
    orbitsSvg.setAttribute('width', layout.w);
    orbitsSvg.setAttribute('height', layout.h);
    Object.assign(sun.style, { width: `${layout.sunR * 2}px`, height: `${layout.sunR * 2}px`, left: `${layout.cx - layout.sunR}px`, top: `${layout.cy - layout.sunR}px` });
    for (const b of buttons) b.style.width = b.style.height = `${layout.planetR * 2}px`;
    if (!panel.classList.contains('open')) sizeSheet();
    fitPanel();
    retilt();
  }
  function retilt() {
    view = tiltedLayout(layout, elevation);
    elevation = view.elevation;
    drawRings();
    place();
    turnGlobes();
  }
  // Turning or tipping the system turns each planet with it, as if they were fixed to it:
  // a turn sideways spins them the same way round, and looking down more steeply shows
  // more of their tops.
  function turnGlobes() {
    const yaw = start0 - a0, pitch = view.elevation - Math.asin(TILT);
    for (const g of globes) if (g && g.turnTo) g.turnTo(yaw, pitch);
  }
  function drawRings() {
    rings.forEach((el, k) => el.setAttribute('d', ringPath(view, k, a0)));
  }
  // A few tiny ships drift between the planets: flavor only, and only while things move.
  const ships = mountShips(map, seed);
  // And every minute or two, a comet shoots across.
  const comet = mountComet(map);
  // Ships fly in the map as it is at the starting tilt, and are drawn tipped as the view is.
  function obstacles() {
    const ps = orbitPositions(layout, a0, elapsed);
    return [{ x: layout.cx, y: layout.cy, r: layout.sunR + 6 }, ...ps.map(p => ({ x: p.x, y: p.y, r: layout.planetR * 1.15 }))];
  }
  const start0 = startAngle(seed);
  let a0 = start0;                 // a drag turns the system by changing where it started
  let elapsed = 0;
  let last = performance.now();
  function place() {
    if (!view) return;
    const ps = orbitPositions(view, a0, elapsed);
    buttons.forEach((b, i) => {
      const p = ps[ringOf.get(i)];
      b.style.transform = `translate(${(p.x - view.planetR).toFixed(1)}px, ${(p.y - view.planetR).toFixed(1)}px)`;
      // The sun sits at 7: tipped flat, the far planets pass behind it and the near ones in front.
      b.style.zIndex = String(2 + Math.round(p.depth * 10));
      b.style.setProperty('--scale', (1 - view.perspective * (1 - p.depth)).toFixed(3));
    });
  }
  // ── turning and tipping the system by hand ──
  // Click (or tap) and drag anywhere on the map, planets included, as with a planet: sideways
  // turns the system about the sun, up and down tips it, from nearly edge-on to straight down
  // on it. Like a turntable, the side you hold follows the pointer: grab the far side and
  // the drag works the other way round. A drag never chooses a planet.
  let drag = null;
  map.addEventListener('pointerdown', e => {
    if (e.button !== 0 || drag || !layout) return;
    const far = e.clientY - map.getBoundingClientRect().top < view.cy - view.sunR;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, side: far ? -1 : 1, moved: false };
  });
  map.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      drag.moved = true;
      map.classList.add('turning');
      try { map.setPointerCapture(e.pointerId); } catch { /* not a live pointer */ }
    }
    const k = Math.PI / layout.w, dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    a0 -= drag.side * dx * k;
    elevation += drag.side * dy * k;
    retilt();
  });
  const endDrag = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const moved = drag.moved;
    drag = null;
    map.classList.remove('turning');
    if (!moved) return;
    const swallow = ev => { ev.stopPropagation(); ev.preventDefault(); };
    addEventListener('click', swallow, { capture: true, once: true });
    setTimeout(() => removeEventListener('click', swallow, { capture: true }), 0);
  };
  map.addEventListener('pointerup', endDrag);
  map.addEventListener('pointercancel', endDrag);

  let raf = 0;
  function frame(now) {
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (moving()) {
      elapsed += dt; place();
      if (view) {
        ships.update(dt, layout, view, obstacles());
        comet.update(dt, layout, view, { x: layout.cx, y: layout.cy, r: layout.sunR });
      }
    } else { ships.hide(); comet.hide(); }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(relayout) : null;
  if (ro) ro.observe(container); else addEventListener('resize', relayout);
  addEventListener('resize', fitPanel);         // a shorter window, same width
  // the status strip above the map grows and shrinks (a trait's or the modifier's text opening),
  // which moves the panel's top: fit it again
  document.addEventListener('statuschange', fitPanel);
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
      document.removeEventListener('statuschange', fitPanel);
      unmounts.forEach(u => u());
      clear(container);
    },
  };
}

// The sun's bands and glow, from its kind; a few sunspots on some days.
function paintSun(el, { bands: [b0, b1, b2, b3], glow, spots }) {
  const disc = `radial-gradient(circle, ${b0} 0 30%, ${b1} 30% 55%, ${b2} 55% 78%, ${b3} 78% 100%)`;
  const marks = spots.map(p => `radial-gradient(circle at ${p.x.toFixed(0)}% ${p.y.toFixed(0)}%, rgba(40, 10, 0, 0.55) 0 ${p.r.toFixed(0)}%, transparent ${p.r.toFixed(0)}%)`);
  el.style.setProperty('--sun-disc', [...marks, disc].join(', '));
  el.style.setProperty('--sun-glow', glow);
}
