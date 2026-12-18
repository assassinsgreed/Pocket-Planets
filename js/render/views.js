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
      try { if (!r.gl.isContextLost()) img = r.draw(v.planet, t, v.revealed); } catch (e) { console.warn(e); }
      if (!img) useSoftRenderer('context lost');
    }
    if (img) {
      v.ctx.clearRect(0, 0, RENDER_SIZE, RENDER_SIZE);
      v.ctx.drawImage(img, 0, 0);
    } else {
      // The fallback runs at ~11fps (a timestamp from another clock, behind the last, doesn't hold it back).
      if (motion && v.lastSoft && now - v.lastSoft >= 0 && now - v.lastSoft < 90) continue;
      renderSoft(v.planet, t, v.ctx, v.revealed);
      v.lastSoft = now;
    }
    v.drawn = true;
  }
  if (views.size && motion && !raf) raf = requestAnimationFrame(frame);
}

function kick() { if (!raf) raf = requestAnimationFrame(frame); }

// revealed: show secret story features in full (after the year). The returned
// unmount function also has .reveal() to switch over on a live view.
export function mountPlanet(canvas, planet, { revealed = false } = {}) {
  canvas.width = canvas.height = RENDER_SIZE;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const v = { canvas, ctx, planet, revealed, drawn: false };
  views.add(v);
  kick();
  const unmount = () => views.delete(v);
  unmount.reveal = () => { v.revealed = true; v.drawn = false; kick(); };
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
