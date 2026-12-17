// Crunchy PS1-ish sound effects, synthesised (no audio files): square, triangle and
// noise voices rendered at a low sample rate and bit-crushed to 4 bits.
// Sound follows the FX toggle, and the audio context only starts after a user gesture.

export const RATE = 11025;
const BITS = 4;
const LEVELS = (1 << (BITS - 1)) - 1;   // 7 steps each side of zero

const midi = n => 440 * Math.pow(2, (n - 69) / 12);
// A note: [start s, length s, wave, from Hz, to Hz, volume]. Noise ignores pitch.
const SOUNDS = {
  select: [[0, 0.035, 'sq', 988, 988, 0.5], [0.035, 0.04, 'sq', 1319, 1319, 0.45]],
  blip: [[0, 0.014, 'sq', 1760, 1760, 0.35]],
  land: [[0, 0.32, 'sq', 420, 70, 0.55], [0.22, 0.2, 'noise', 0, 0, 0.5]],
  survive: [[0, 0.09, 'sq', midi(72), midi(72), 0.5], [0.09, 0.09, 'sq', midi(76), midi(76), 0.5],
    [0.18, 0.09, 'sq', midi(79), midi(79), 0.5], [0.27, 0.32, 'tri', midi(84), midi(84), 0.8]],
  death: [[0, 0.14, 'sq', midi(67), midi(66), 0.5], [0.14, 0.14, 'sq', midi(63), midi(62), 0.5],
    [0.28, 0.5, 'sq', midi(55), midi(43), 0.55], [0.3, 0.35, 'noise', 0, 0, 0.3]],
  codex: [[0, 0.06, 'tri', midi(84), midi(84), 0.7], [0.06, 0.06, 'tri', midi(91), midi(91), 0.7], [0.12, 0.18, 'tri', midi(96), midi(96), 0.7]],
  modifier: [[0, 0.1, 'sq', 660, 660, 0.4], [0.12, 0.1, 'sq', 880, 880, 0.4], [0.24, 0.1, 'sq', 660, 660, 0.4], [0.36, 0.1, 'sq', 880, 880, 0.4]],
};
const GAIN = { select: 0.16, blip: 0.05, land: 0.22, survive: 0.2, death: 0.22, codex: 0.18, modifier: 0.14 };
export const SOUND_NAMES = Object.keys(SOUNDS);

/** Renders a sound's samples at RATE, bit-crushed. Deterministic (seeded noise). */
export function synth(name) {
  const notes = SOUNDS[name];
  if (!notes) return null;
  const len = Math.ceil(Math.max(...notes.map(n => n[0] + n[1])) * RATE) + 1;
  const out = new Float32Array(len);
  let seed = 7;
  const noise = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return (seed / 0x3fffffff) - 1; };
  for (const [t0, dur, wave, f0, f1, vol] of notes) {
    const a = Math.floor(t0 * RATE), n = Math.floor(dur * RATE);
    let phase = 0, held = 0;
    for (let i = 0; i < n && a + i < len; i++) {
      const k = i / n;
      phase += (f0 + (f1 - f0) * k) / RATE;
      let v;
      if (wave === 'noise') { if (i % 3 === 0) held = noise(); v = held; }     // sample-and-hold grit
      else if (wave === 'tri') v = 1 - 4 * Math.abs((phase % 1) - 0.5);
      else v = (phase % 1) < 0.5 ? 1 : -1;
      const env = Math.min(1, i / 40) * (1 - k);                            // click-free attack, linear decay
      out[a + i] += v * vol * env;
    }
  }
  for (let i = 0; i < len; i++) out[i] = Math.round(Math.max(-1, Math.min(1, out[i])) * LEVELS) / LEVELS;
  return out;
}

let ctx = null;
let enabled = false;
const buffers = new Map();
let lastBlip = 0;

function unlock() {
  if (ctx) return;
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return;
  try { ctx = new AC(); } catch { ctx = null; return; }
  if (!enabled) ctx.suspend().catch(() => {});
}
// The first press or key anywhere starts audio (browsers refuse it before a gesture).
for (const type of ['pointerdown', 'keydown']) addEventListener(type, unlock, { capture: true, passive: true });

/** Sound on or off (it follows FX). */
export function setSound(on) {
  enabled = !!on;
  if (!ctx) return;
  (enabled ? ctx.resume() : ctx.suspend()).catch(() => {});
}

/** Plays a sound by name, if sound is on and audio has started. Returns whether it played. */
export function play(name) {
  if (!enabled || !ctx || ctx.state === 'closed' || !SOUNDS[name]) return false;
  if (name === 'blip') {   // the typewriter's tick: quiet and throttled
    const now = performance.now();
    if (now - lastBlip < 60) return false;
    lastBlip = now;
  }
  try {
    let buf = buffers.get(name);
    if (!buf) {
      const data = synth(name);
      buf = ctx.createBuffer(1, data.length, RATE);
      buf.getChannelData(0).set(data);
      buffers.set(name, buf);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    gain.gain.value = GAIN[name];
    src.connect(gain).connect(ctx.destination);
    src.start();
    return true;
  } catch { return false; /* audio is a garnish: never let it break the game */ }
}
