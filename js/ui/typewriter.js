// Types text into elements character by character. A click or key press anywhere
// finishes all running typewriters at once. Instant when effects are off.
const running = new Set();
let enabled = true;

export function setTypewriter(on) { enabled = !!on; if (!on) skipAll(); }
// Called as each bit of text appears (the typing sound).
let onTick = null;
export function setTypeSound(fn) { onTick = fn; }
export function skipAll() { for (const r of [...running]) r.finish(); }

addEventListener('pointerdown', skipAll);
addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') skipAll(); });

export function typeInto(el, text, { cps = 70 } = {}) {
  return new Promise(resolve => {
    if (!enabled) { el.textContent = text; resolve(); return; }
    let i = 0, timer = 0;
    const r = {
      finish() { clearTimeout(timer); el.textContent = text; running.delete(r); resolve(); },
    };
    running.add(r);
    const step = () => {
      i = Math.min(text.length, i + 2);
      el.textContent = text.slice(0, i);
      if (onTick && text[i - 1] !== ' ') onTick();
      if (i >= text.length) { running.delete(r); resolve(); return; }
      timer = setTimeout(step, 2000 / cps);
    };
    step();
  });
}

/** Types a list of [element, text] pairs one after another. */
export async function typeSequence(pairs, opts) {
  for (const [el, text] of pairs) await typeInto(el, text, opts);
}
