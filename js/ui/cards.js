// The row of four planet cards: the pick screen chooses with it, the reveal compares with it.
// Each card is a button: numeral, the planet, its name. Before the pick that is all (never a
// fate, a poll or a temperature). On the reveal (`reveal: { picked }`) each also says how its
// year went, your pick carries the flag, and setPoll draws the crew poll as a bar per card.
import { h, clear } from './dom.js';
import { ROMAN } from '../share.js';
import { pickFlag } from './detail.js';
import { sparkles } from './rare.js';

export const POLL_LOST = 'Connection to Brightwell Interstellar lost.';

/**
 * @param {object[]} planets
 * @param {{ selected?: number, onSelect?: (i: number) => void, canvas: (p: object, i: number) => HTMLElement,
 *           reveal?: { picked: number } | null }} o
 * @returns {{ el: HTMLElement, select: (i: number) => void, setPoll: (state: 'loading'|'lost'|{ pct: number[] }) => void, readonly selected: number }}
 */
export function cardRow(planets, { selected = 0, onSelect = () => {}, canvas, reveal = null }) {
  let at = selected;
  const polls = [];
  const lost = h('p', { class: 'card-poll-lost', hidden: true }, POLL_LOST);
  const cards = planets.map((p, i) => {
    const mine = !!reveal && i === reveal.picked;
    const fate = reveal ? (p.fate.survived
      ? h('span', { class: 'cfate alive' }, h('span', { class: 'px px-check', 'aria-hidden': 'true' }), 'LIVED')
      : h('span', { class: 'cfate dead' }, h('span', { class: 'px px-skull', 'aria-hidden': 'true' }), 'DIED')) : null;
    const poll = reveal ? h('span', { class: 'cpoll', 'aria-hidden': 'true' }) : null;
    if (poll) polls.push(poll);
    const label = `Planet ${ROMAN[i]}: ${p.name}${p.rare ? ', a rare world' : ''}${reveal ? `, ${p.fate.survived ? 'survived' : 'died'}${mine ? ', your pick' : ''}` : ''}`;
    return h('button', {
      type: 'button', class: `pcard${p.rare ? ' rare' : ''}${mine ? ' mine' : ''}`, 'aria-pressed': 'false', 'aria-label': label,
      onclick: () => { select(i); onSelect(i); },
    },
    h('span', { class: 'cnum' }, ROMAN[i], mine ? pickFlag(null) : null),
    h('span', { class: 'cpic' }, canvas(p, i), p.rare ? sparkles() : null),
    h('span', { class: 'cname' }, p.name),
    fate, poll);
  });
  const el = h('div', { class: `card-row${reveal ? ' reveal' : ''}` },
    h('div', { class: 'cards', role: 'group', 'aria-label': reveal ? 'The four planets: how each year went' : 'Choose a planet' }, ...cards), lost);
  function select(i) {
    at = i;
    cards.forEach((c, j) => c.setAttribute('aria-pressed', String(i === j)));
  }
  function setPoll(state) {
    lost.hidden = state !== 'lost';
    polls.forEach((cell, i) => {
      clear(cell);
      if (state === 'lost') return;
      if (state === 'loading') { cell.append(h('span', { class: 'cpct' }, '…')); return; }
      const fill = h('span', { class: 'cbar-fill' });
      fill.style.width = `${state.pct[i]}%`;
      cell.append(h('span', { class: 'cbar' }, fill), h('span', { class: 'cpct' }, `${state.pct[i]}%`));
    });
    if (state && state.pct) el.querySelector('.cards').setAttribute('aria-label', `The four planets: how each year went. Crew poll: ${state.pct.map((v, i) => `${ROMAN[i]} ${v}%`).join(', ')}`);
  }
  select(at);
  return { el, select, setPoll, get selected() { return at; } };
}
