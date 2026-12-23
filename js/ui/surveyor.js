// The surveyor on screen: the pick screen's strip, the reveal's and Records' Surveyor block,
// the endless handover after a death, and the Crew memorial. Everything here takes a
// snapshot-shaped view ({ name, className, classId, look, traits: [{ name, blurb, sign, hidden }] },
// js/album.js), so a live round, an album entry and a memorial entry all draw the same way.
import { h } from './dom.js';
import { mountPortrait } from '../render/surveyor.js';
import { fmtDate } from '../album.js';

const UNKNOWN = 'Not known yet. It shows itself the first time it matters.';
const SIGN = { good: '+', bad: '-' };

/**
 * The traits as chips. A tap shows the trait's one-line description under them (a second tap
 * on the same chip hides it). Traits not yet learned read `???`.
 * blurb: an element elsewhere to show the description in (the status strip's detail row); what
 * is open there is `blurb.dataset.open` ("t0", "t1", ...), so other openers can share the row.
 */
export function traitChips(traits, { blurb: shared = null } = {}) {
  const blurb = shared || h('p', { class: 'trait-blurb', 'aria-live': 'polite', hidden: true });
  const chips = traits.map((t, i) => {
    const hidden = t.hidden || !t.name;
    const key = `t${i}`;
    const b = h('button', { type: 'button', class: `chip trait-chip${hidden ? ' unknown' : ` ${t.sign || ''}`}`, 'aria-expanded': 'false',
      onclick: () => {
        const open = blurb.dataset.open === key ? null : key;
        if (open) blurb.dataset.open = open; else delete blurb.dataset.open;
        blurb.hidden = open == null;
        if (open != null) blurb.textContent = hidden ? UNKNOWN : t.blurb;
        blurb.dispatchEvent(new Event('detailchange'));
      } },
    hidden ? '???' : t.name,
    !hidden && SIGN[t.sign] ? h('span', { class: 'sign', 'aria-label': t.sign === 'good' ? ' (helps)' : ' (hurts)' }, ` ${SIGN[t.sign]}`) : null);
    return b;
  });
  blurb.addEventListener('detailchange', () => chips.forEach((c, i) => c.setAttribute('aria-expanded', String(blurb.dataset.open === `t${i}`))));
  return h('div', { class: 'trait-box' }, h('div', { class: 'traits', role: 'group', 'aria-label': 'Traits' }, ...chips), shared ? null : blurb);
}

/**
 * A surveyor: portrait, NAME · CLASS, `extra` lines under it, and the trait chips.
 * turning: the portrait turns slowly while `motion()` says motion is on.
 * @returns {{ el: HTMLElement, unmount: () => void }}
 */
export function surveyorCard(v, { turning = false, motion = () => false, extra = [], className = '' } = {}) {
  const p = mountPortrait(v, { turning, motion });
  const el = h('div', { class: `surveyor ${className}`.trim() },
    h('div', { class: 'portrait-frame' }, p.canvas),
    h('div', { class: 'who' },
      h('div', { class: 'sv-name' }, `${v.name} · ${v.className}`),
      ...extra,
      traitChips(v.traits || [])));
  return { el, unmount: p.unmount };
}

/** After an endless death: the old surveyor listed as missing, the next one sent in. */
export function handoverCard(lost, next) {
  const p = mountPortrait(next);
  const el = h('div', { class: 'handover' },
    h('div', { class: 'portrait-frame' }, p.canvas),
    h('p', {}, `${lost.name} is listed as missing. Brightwell sends ${next.name}, ${next.className}.`));
  return { el, unmount: p.unmount };
}

const years = n => `${n} ${n === 1 ? 'YEAR' : 'YEARS'}`;
/** "SURVEYOR 2 · 3 YEARS LIVED": an endless surveyor's place in the run and their own tally. */
export const crewLine = (n, lived) => `SURVEYOR ${n + 1} · ${years(lived)} LIVED`;

/** The Records' Crew tab: the fallen endless surveyors, newest first. */
export function crewMemorial(entries) {
  // Still portraits: nothing to unmount.
  const card = e => {
    const c = surveyorCard({ ...e, traits: e.traits.map(t => (t.id ? t : { hidden: true })) }, {
      className: 'fallen',
      extra: [
        h('div', { class: 'sv-sub' }, fmtDate(e.date)),
        h('div', { class: 'sv-sub' }, crewLine(e.n, e.years)),
        h('div', { class: 'sv-line' }, `Last seen on ${e.planet}. ${e.line}`),
      ],
    });
    return c.el;
  };
  return h('div', { class: 'crew' },
    h('h2', {}, `CREW MEMORIAL · ${entries.length}`),
    h('p', {}, entries.length ? 'Endless surveyors who never came back, newest first. Traits they never showed stay ???.'
      : 'No one lost yet. Endless surveyors who die on the job are remembered here.'),
    ...entries.map(card));
}
