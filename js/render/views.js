// Mounts planets into small 2D canvases. One shared GL renderer draws each planet
// in turn and the result is copied (nearest-neighbour) into each view.
import { createGLRenderer } from './gl.js';
import { renderSoft } from './soft.js';

export const RENDER_SIZE = 128;
const views = new Set();
let renderer;          // undefined = not tried yet, null = no WebGL
let motion = true;
let raf = 0;
const start = performance.now();

function redrawAll() { for (const v of views) v.drawn = false; kick(); }

// A lost WebGL context (phones drop them in the background, GPUs reset) switches to the
// software renderer at once; when the browser gives the context back, a new one is made.
function useSoftRenderer(why) {
  console.warn('WebGL renderer lost, using fallback', why);
  renderer = null;
  redrawAll();
}

function getRenderer() {
  if (renderer === undefined) {
    try { renderer = createGLRenderer(RENDER_SIZE); } catch (e) { console.warn('WebGL renderer failed, using fallback', e); renderer = null; }
    if (renderer) {
      renderer.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (renderer && renderer.canvas === e.target) useSoftRenderer('context lost'); });
      renderer.canvas.addEventListener('webglcontextrestored', () => { if (renderer === null) { renderer = undefined; redrawAll(); } });
    }
  }
  return renderer;
}

// While planets move, one the page isn't showing (a hidden card on the map) isn't drawn.
// With motion off each view is drawn once anyway, so all of them are, ready to be shown.
const onScreen = c => (c.checkVisibility ? c.checkVisibility({ visibilityProperty: true }) : c.offsetParent !== null);

function frame(now) {
  raf = 0;
  const t = motion ? (now - start) / 1000 : 0;
  getRenderer();
  for (const v of views) {
    if (!v.canvas.isConnected) { views.delete(v); continue; }
    if (!motion && v.drawn) continue;
    if (motion && v.drawn && !onScreen(v.canvas)) continue;
    const r = renderer;   // read each time: a lost context switches to software mid-frame
    let img = null;
    if (r) {
      try { if (!r.gl.isContextLost()) img = r.draw(v.planet, t, v.revealed, v.turn); } catch (e) { console.warn(e); }
      if (!img) useSoftRenderer('context lost');
    }
    if (img) {
      v.ctx.clearRect(0, 0, RENDER_SIZE, RENDER_SIZE);
      v.ctx.drawImage(img, 0, 0);
    } else {
      // The fallback runs at ~11fps (a timestamp from another clock, behind the last, doesn't hold it back).
      if (motion && v.lastSoft && now - v.lastSoft >= 0 && now - v.lastSoft < 90) continue;
      renderSoft(v.planet, t, v.ctx, v.revealed, v.turn);
      v.lastSoft = now;
    }
    v.drawn = true;
  }
  if (views.size && motion && !raf) raf = requestAnimationFrame(frame);
}

function kick() { if (!raf) raf = requestAnimationFrame(frame); }

// Click (or tap) and drag a planet to turn it: across its width is half a turn. Up and down
// tips it at most a quarter-turn either way. It stays where it is let go; with motion on,
// a flick keeps it turning a moment. A drag never counts as a click on what holds the planet.
const PITCH_MAX = Math.PI / 2;
// The largest planet's radius is 0.46 of the canvas; a touch a little past its edge still holds.
const GRAB_RADIUS = 0.48;
function makeTurnable(v) {
  const { canvas } = v;
  canvas.classList.add('turnable');
  let drag = null;
  const turnBy = (dx, dy) => {
    const k = Math.PI / (canvas.clientWidth || RENDER_SIZE);
    v.turn.yaw += dx * k;
    v.turn.pitch = Math.max(-PITCH_MAX, Math.min(PITCH_MAX, v.turn.pitch + dy * k));
    v.drawn = false;
    kick();
  };
  const coast = () => {
    if (!v.fling || !motion || !canvas.isConnected) { v.fling = null; return; }
    const f = v.fling, now = performance.now(), dt = Math.min(50, now - f.at);
    f.at = now;
    f.vx *= Math.pow(0.994, dt); f.vy *= Math.pow(0.994, dt);
    if (Math.hypot(f.vx, f.vy) < 0.02) { v.fling = null; return; }
    turnBy(f.vx * dt, f.vy * dt);
    requestAnimationFrame(coast);
  };
  // A touch only takes hold on the planet itself: a finger in the empty corners of the canvas
  // scrolls the page. One on the planet must keep the page still, and only cancelling its
  // touchstart does that everywhere (pointerdown comes first, so drag is already set). That
  // also cancels the tap's click, so end() gives the click back.
  canvas.addEventListener('touchstart', e => {
    if (drag && drag.touch && e.touches.length === 1) { e.preventDefault(); drag.held = true; }
  }, { passive: false });
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0 || drag) return;
    const touch = e.pointerType !== 'mouse';
    if (touch) {
      const r = canvas.getBoundingClientRect();
      const nx = (e.clientX - r.left) / (r.width || 1) - 0.5, ny = (e.clientY - r.top) / (r.height || 1) - 0.5;
      if (Math.hypot(nx, ny) > GRAB_RADIUS) return;
    }
    // Not the diary's "tap to read on", nor the typewriter's skip: those come with the click.
    e.stopPropagation();
    drag = { id: e.pointerId, touch, x: e.clientX, y: e.clientY, moved: false, vx: 0, vy: 0, at: performance.now() };
    v.fling = null;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* not a live pointer */ }
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, now = performance.now();
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    const dt = Math.max(1, now - drag.at);
    drag.vx = drag.vx * 0.5 + (dx / dt) * 0.5; drag.vy = drag.vy * 0.5 + (dy / dt) * 0.5;
    drag.x = e.clientX; drag.y = e.clientY; drag.at = now;
    turnBy(dx, dy);
  });
  const end = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    if (!d.moved) {
      if (d.held && e.type === 'pointerup') {
        // The tap's own click was cancelled with its touchstart: send one, and drop any
        // browser click that turns up anyway so a tap never counts twice.
        const drop = ev => { if (ev.isTrusted && ev.target === canvas) { ev.stopPropagation(); ev.preventDefault(); } };
        canvas.click();
        addEventListener('click', drop, { capture: true });
        setTimeout(() => removeEventListener('click', drop, { capture: true }), 400);
      }
      return;
    }
    // Swallow the click this drag would otherwise end in.
    const swallow = ev => { ev.stopPropagation(); ev.preventDefault(); };
    addEventListener('click', swallow, { capture: true, once: true });
    setTimeout(() => removeEventListener('click', swallow, { capture: true }), 0);
    if (e.type === 'pointerup' && motion && performance.now() - d.at < 80) {
      v.fling = { vx: d.vx, vy: d.vy, at: performance.now() };
      requestAnimationFrame(coast);
    }
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
}

// revealed: show secret story features in full (after the year). turnable: the planet can be
// dragged round. The returned unmount function also has .reveal() to switch over on a live view,
// and .turnTo(yaw, pitch) to set how the planet is turned (the solar map turns them all with it).
export function mountPlanet(canvas, planet, { revealed = false, turnable = false } = {}) {
  canvas.width = canvas.height = RENDER_SIZE;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const v = { canvas, ctx, planet, revealed, drawn: false, turn: { yaw: 0, pitch: 0 } };
  if (turnable) makeTurnable(v);
  views.add(v);
  kick();
  const unmount = () => { v.fling = null; views.delete(v); };
  unmount.reveal = () => { v.revealed = true; v.drawn = false; kick(); };
  unmount.turnTo = (yaw, pitch) => {
    if (v.turn.yaw === yaw && v.turn.pitch === pitch) return;
    v.turn.yaw = yaw; v.turn.pitch = pitch; v.drawn = false; kick();
  };
  return unmount;
}

export function setMotion(on) {
  motion = !!on;
  for (const v of views) v.drawn = false;
  kick();
}

export function usingWebGL() { return !!getRenderer(); }
/** For the tests: the shared WebGL renderer (null when drawing in software), and one frame drawn now. */
export function rendererForTests() { return getRenderer(); }
export function drawFrameForTests() { frame(performance.now()); }
