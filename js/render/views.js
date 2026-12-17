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

function getRenderer() {
  if (renderer === undefined) {
    try { renderer = createGLRenderer(RENDER_SIZE); } catch (e) { console.warn('WebGL renderer failed, using fallback', e); renderer = null; }
  }
  return renderer;
}

function frame(now) {
  raf = 0;
  const t = motion ? (now - start) / 1000 : 0;
  const r = getRenderer();
  for (const v of views) {
    if (!v.canvas.isConnected) { views.delete(v); continue; }
    if (!motion && v.drawn) continue;
    if (r) {
      v.ctx.clearRect(0, 0, RENDER_SIZE, RENDER_SIZE);
      v.ctx.drawImage(r.draw(v.planet, t, v.revealed), 0, 0);
    } else {
      if (motion && v.lastSoft && now - v.lastSoft < 90) continue; // fallback runs at ~11fps
      renderSoft(v.planet, t, v.ctx, v.revealed);
      v.lastSoft = now;
    }
    v.drawn = true;
  }
  if (views.size && motion) raf = requestAnimationFrame(frame);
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
