// The pick screen's solar system map: the day's planets circling a sun, hottest innermost,
// each marked by its numeral. The chosen planet's card is the pick screen's (the card row and
// brochure, js/ui/cards.js); the map only says which one is chosen.
// Geometry lives in orbits.js; this file only builds and moves the DOM.
import { h, clear } from './dom.js';
import { orbitOrder, orbitLayout, tiltedLayout, orbitPositions, ringPath, startAngle, systemShape, TILT } from './orbits.js';
import { sparkles } from './rare.js';
import { mountShips } from '../render/ships.js';
import { mountComet } from '../render/comet.js';

const ROMAN = ['I', 'II', 'III', 'IV'];

/**
 * container: emptied and filled with the map.
 * opts.mount(canvas, planet): starts drawing a planet; returns its unmount.
 * opts.seed: picks the starting arrangement. opts.moving(): whether to orbit now.
 * opts.onSelect(i): told when a planet is tapped or clicked (select() from outside doesn't tell it).
 */
export function mountSolarMap(container, planets, { mount, seed = '', moving = () => true, onSelect = () => {} }) {
  clear(container);
  const order = orbitOrder(planets);              // ring k holds slot order[k]
  const ringOf = new Map(order.map((slot, k) => [slot, k]));
  const unmounts = [];
  const globes = [];                              // each planet's unmount, which can also turn it
  let selected = null;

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
    // A rare world sparkles, and its plate is gold. The plate is the numeral alone, like the
    // cards' (keys 1–4 choose by it): names would overlap each other and the sun.
    const b = h('button', { type: 'button', class: `orbit-planet${p.rare ? ' rare' : ''}`, 'aria-label': `Planet ${ROMAN[i]}: ${p.name}${p.rare ? ', a rare world' : ''}`, 'aria-pressed': 'false' },
      canvas, p.rare ? sparkles() : null, h('span', { class: 'orbit-name', 'aria-hidden': 'true' }, ROMAN[i]));
    b.addEventListener('click', () => { select(i); onSelect(i); });
    return b;
  });
  const map = h('div', { class: 'solar-map', role: 'group', 'aria-label': 'The planets, hottest nearest the sun' }, orbitsSvg, sun, ...buttons);
  container.append(h('div', { class: 'solar' }, h('div', { class: 'solar-stage' }, map)));

  function select(i) {
    selected = i;
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    rings.forEach((r, k) => r.classList.toggle('chosen', order[k] === i));
  }

  // ── layout and motion ──
  let layout = null;             // the map's box, at the starting tilt
  let view = null;               // the same, tipped to the elevation a drag has set
  let elevation = Math.asin(TILT);
  function relayout() {
    const width = container.clientWidth;
    if (!width) return;
    // Beside the cards on wide screens: the map gets the stage's width, not the whole row.
    layout = orbitLayout(map.parentElement.clientWidth || width, shape);
    map.style.width = `${layout.w}px`;
    map.style.height = `${layout.h}px`;
    orbitsSvg.setAttribute('width', layout.w);
    orbitsSvg.setAttribute('height', layout.h);
    Object.assign(sun.style, { width: `${layout.sunR * 2}px`, height: `${layout.sunR * 2}px`, left: `${layout.cx - layout.sunR}px`, top: `${layout.cy - layout.sunR}px` });
    for (const b of buttons) b.style.width = b.style.height = `${layout.planetR * 2}px`;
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
  relayout();

  return {
    select,
    get selected() { return selected; },
    destroy() {
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect(); else removeEventListener('resize', relayout);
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
