// The Brightwell crew poll panel on the daily reveal: how everyone picked today.
// It appears at once saying it's loading, then fills itself in from load(), or says the
// connection was lost. A result that lands after the player has moved on is harmless.
// The counts read as a table: numeral, planet name, bar, share, and a flag on your pick.
import { h, clear } from './dom.js';
import { ROMAN } from '../share.js';
import { percentages } from '../poll.js';
import { pickFlag } from './detail.js';

// `actions` (the share button, the countdown) sit under the counts whatever the poll does:
// a lost connection still leaves them there. card: false leaves off the panel frame, for a
// poll that sits inside another card.
export function pollPanel({ yourSlot, names = [], load, actions = [], card = true }) {
  const status = h('p', { class: 'poll-status' }, 'Receiving transmission…');
  const body = h('div', { class: 'poll-body', 'aria-live': 'polite' }, status);
  // the head of the poll carries the day's total beside the title, to keep the panel short
  const totalEl = h('p', { class: 'poll-total' });
  const el = h('section', { class: card ? 'poll panel' : 'poll' },
    h('div', { class: 'poll-head' }, h('h2', { class: 'poll-title' }, 'BRIGHTWELL CREW POLL'), totalEl), body,
    actions.length ? h('div', { class: 'poll-actions' }, ...actions) : null);

  let loading;
  try { loading = Promise.resolve(load()); } catch (e) { loading = Promise.reject(e); }
  loading.then(fetched => {
    // Your own pick is in there somewhere; if the count hasn't caught up yet, count you in.
    const counts = fetched.every(n => n === 0) ? fetched.map((n, i) => (i === yourSlot ? 1 : 0)) : fetched;
    const pct = percentages(counts);
    const total = counts.reduce((a, b) => a + b, 0);
    const rows = counts.map((_, i) => {
      const mine = i === yourSlot;
      const name = names[i] || '';
      const fill = h('span', { class: 'poll-fill' });
      fill.style.width = `${pct[i]}%`;
      return h('tr', {
        class: mine ? 'poll-row mine' : 'poll-row',
        'aria-label': `Planet ${ROMAN[i]}${name ? ` (${name})` : ''}: ${pct[i]} percent${mine ? ', your pick' : ''}`,
      },
      h('td', { class: 'poll-label' }, ROMAN[i]),
      h('td', { class: 'poll-name', title: name }, name),
      h('td', { class: 'poll-bar-cell', 'aria-hidden': 'true' }, h('span', { class: 'poll-bar' }, fill)),
      h('td', { class: 'poll-pct' }, `${pct[i]}%`),
      h('td', { class: 'poll-you' }, mine ? pickFlag(null) : ''));
    });
    clear(body).append(
      h('table', { class: 'poll-table' },
        h('thead', {}, h('tr', {},
          h('th', { scope: 'col', class: 'poll-label' }, '#'),
          h('th', { scope: 'col', class: 'poll-name' }, 'Planet'),
          h('th', { scope: 'col', class: 'poll-bar-cell' }, h('span', { class: 'sr' }, 'Bar')),
          h('th', { scope: 'col', class: 'poll-pct' }, 'Picks'),
          h('th', { scope: 'col', class: 'poll-you' }, h('span', { class: 'sr' }, 'Yours')))),
        h('tbody', {}, ...rows)));
    totalEl.textContent = `${total.toLocaleString()} ${total === 1 ? 'colonist' : 'colonists'} today`;
  }).catch(e => {
    console.warn('poll: not loaded', e);
    status.textContent = 'Connection to Brightwell Interstellar lost.';
    status.classList.add('lost');
  });
  return el;
}
