// The reveal's first panel: a pixel skull (or tick) stamped beside YOU DIED / YOU SURVIVED, the
// day and planet, why, then SHARE and the countdown side by side, and four stat boxes that count
// up to the new numbers. Also: the one fact that decided a planet's year, for the phone's ending.
import { h } from './dom.js';
import { factItems } from './detail.js';
import { explainChips } from './explain.js';

/**
 * @param {{ survived: boolean, dayLine: string, why?: string[], line?: HTMLElement|null, modifier?: Node|null,
 *           actions: Node[], stats: Array<[string|number, string]>, pips?: Node|null, extra?: Node[] }} o
 *   why: the first line says what did it; the rest (trait, luck) are in PIP's blue.
 *   line: the year's closing line (typed out on desktop; phones hide it, as the ending under the cards tells it).
 * @returns {{ el: HTMLElement, boxes: HTMLElement[] }}
 */
export function outcomePanel({ survived, dayLine, why = [], line = null, modifier = null, actions, stats, pips = null, extra = [] }) {
  const boxes = stats.map(([v, label]) => h('div', { class: 'stat-box' }, h('b', {}, String(v)), h('span', {}, label)));
  const el = h('section', { class: `outcome panel ${survived ? 'alive' : 'dead'}` },
    h('div', { class: 'o-head' },
      h('span', { class: `o-stamp px ${survived ? 'px-check' : 'px-skull'}`, role: 'img', 'aria-label': survived ? 'survived' : 'died' }),
      h('div', { class: 'o-words' },
        h('div', { class: 'big' }, survived ? 'YOU SURVIVED' : 'YOU DIED'),
        h('div', { class: 'o-day' }, dayLine),
        line,
        ...why.map((t, i) => h('div', { class: i ? 'o-why more' : 'o-why' }, t)))),
    modifier,
    ...extra,
    h('div', { class: 'o-actions' }, ...actions),
    h('div', { class: 'o-stats', role: 'group', 'aria-label': 'Your stats' }, h('div', { class: 'o-boxes' }, ...boxes), pips));
  return { el, boxes };
}

// "63%" → [63, '%']
const parse = v => { const m = /^(-?\d+)(.*)$/.exec(String(v)); return m ? [+m[1], m[2]] : [null, String(v)]; };

/**
 * Counts each box's number up from `from[i]` to `to[i]` (about a second, a tick per step), then
 * flashes the boxes in `flash` whose number went up. Without `animate` it shows the new numbers at once.
 * @returns {() => void} stops the count (the screen was left)
 */
export function rollUp(boxes, from, to, { animate = true, tick = () => {}, flash = [], steps = 24, ms = 40 } = {}) {
  const set = (i, v) => { boxes[i].querySelector('b').textContent = String(v); };
  if (!animate) { to.forEach((v, i) => set(i, v)); return () => {}; }
  let n = 0, timer = 0;
  const step = () => {
    n++;
    const k = Math.min(1, n / steps);
    to.forEach((v, i) => {
      const [a] = parse(from[i]), [b, suffix] = parse(v);
      set(i, a == null || b == null ? v : `${Math.round(a + (b - a) * k)}${suffix}`);
    });
    if (n % 3 === 0 && n < steps) tick();
    if (n < steps) { timer = setTimeout(step, ms); return; }
    for (const i of flash) if ((parse(to[i])[0] ?? 0) > (parse(from[i])[0] ?? 0)) boxes[i].classList.add('up');
  };
  step();
  return () => clearTimeout(timer);
}

const ORDER = ['killed', 'saved', 'friend', 'countered'];
/**
 * The fact that decided a planet's year, with its chip: what killed you (or would), else what
 * saved you (or would). Null when nothing decided it.
 * @returns {{ chip: string, kind: string, text: string } | null}
 */
export function decider(planet, isPick, opts = {}) {
  const items = factItems(planet, { chips: explainChips(planet, isPick, opts) });
  const wanted = planet.fate && planet.fate.survived ? ORDER.slice(1) : ['killed'];
  for (const kind of wanted) {
    for (const f of items) {
      const c = f.chips.find(x => x.kind === kind);
      if (c) return { chip: c.text, kind, text: f.text };
    }
  }
  return null;
}
