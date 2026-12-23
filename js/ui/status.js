// The status strip under the header, on every screen. The pick screen's holds who is going down
// (portrait, NAME · CLASS, the endless line, trait chips), the round's modifier tag and the
// stats; the diary and the reveal hold the stats alone. A tap on a trait or the modifier opens
// its text in one detail row under the strip (one at a time). On a phone the surveyor's row comes
// first, then the stats, then the modifier as a band.
import { h } from './dom.js';
import { mountPortrait } from '../render/surveyor.js';
import { traitChips } from './surveyor.js';

/**
 * The stats: numbers with labels, then the pips (true survived, false died, null not played).
 * @param {{ label: string, nums: Array<[string|number, string]>, pips: Array<boolean|null>, pipsLabel: string, none: string }} s
 */
export function statsBlock({ label, nums, pips, pipsLabel, none }) {
  return h('div', { class: 'stats-block', role: 'group', 'aria-label': label },
    h('div', { class: 'nums' }, ...nums.map(([v, l]) => h('div', { class: 'num' }, h('b', {}, String(v)), ' ', h('span', {}, l)))),
    h('div', { class: 'strip', 'aria-label': pipsLabel },
      ...pips.map(x => h('i', { class: x === true ? 'w' : x === false ? 'l' : '', title: x === true ? 'survived' : x === false ? 'died' : none }))));
}

/**
 * @param {{ who?: { v: object, sub?: string|null, motion?: () => boolean } | null,
 *           modifier?: { title: string, text: string } | null, stats: HTMLElement }} o
 * @returns {{ el: HTMLElement, unmount: () => void }}
 */
export function statusStrip({ who = null, modifier = null, stats }) {
  const detail = h('p', { class: 'status-detail', 'aria-live': 'polite', hidden: true });
  let unmount = () => {};
  let whoEl = null;
  if (who) {
    const p = mountPortrait(who.v, { turning: !!who.motion, motion: who.motion || (() => false) });
    unmount = p.unmount;
    whoEl = h('div', { class: 'status-who surveyor' },
      h('div', { class: 'portrait-frame' }, p.canvas),
      h('div', { class: 'who' },
        h('div', { class: 'sv-name' }, `${who.v.name} \u00b7 ${who.v.className}`),
        who.sub ? h('div', { class: 'sv-sub' }, who.sub) : null,
        traitChips(who.v.traits || [], { blurb: detail })));
  }
  let mod = null;
  if (modifier) {
    mod = h('button', { type: 'button', class: 'status-mod', 'aria-expanded': 'false', onclick: () => {
      const opening = detail.dataset.open !== 'mod';
      if (opening) detail.dataset.open = 'mod'; else delete detail.dataset.open;
      detail.hidden = !opening;
      if (opening) detail.textContent = modifier.text;
      detail.dispatchEvent(new Event('detailchange'));
    } }, h('span', { class: 'sr' }, 'Modifier: '), `\u2605 ${modifier.title}`);
    detail.addEventListener('detailchange', () => mod.setAttribute('aria-expanded', String(detail.dataset.open === 'mod')));
  }
  const el = h('div', { class: `status${who ? ' has-who' : ''}` }, whoEl, mod, stats, detail);
  // the strip changed height: the map's panel below fits itself again (js/ui/solar.js)
  detail.addEventListener('detailchange', () => el.dispatchEvent(new Event('statuschange', { bubbles: true })));
  return { el, unmount };
}
