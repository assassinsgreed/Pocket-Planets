// The Brightwell crew poll panel on the daily reveal: how everyone picked today.
// It appears at once saying it's loading, then fills itself in from load(), or says the
// connection was lost. A result that lands after the player has moved on is harmless.
import { h, clear } from './dom.js';
import { ROMAN } from '../share.js';
import { percentages } from '../poll.js';

export function pollPanel({ yourSlot, load }) {
  const status = h('p', { class: 'poll-status' }, 'Receiving transmission…');
  const body = h('div', { class: 'poll-body' }, status);
  const el = h('section', { class: 'poll panel', 'aria-live': 'polite' },
    h('h2', { class: 'poll-title' }, 'BRIGHTWELL CREW POLL'), body);

  let loading;
  try { loading = Promise.resolve(load()); } catch (e) { loading = Promise.reject(e); }
  loading.then(fetched => {
    // Your own pick is in there somewhere; if the count hasn't caught up yet, count you in.
    const counts = fetched.every(n => n === 0) ? fetched.map((n, i) => (i === yourSlot ? 1 : 0)) : fetched;
    const pct = percentages(counts);
    const total = counts.reduce((a, b) => a + b, 0);
    clear(body).append(
      ...counts.map((_, i) => {
        const mine = i === yourSlot;
        const fill = h('span', { class: 'poll-fill' });
        fill.style.width = `${pct[i]}%`;
        return h('div', {
          class: mine ? 'poll-row mine' : 'poll-row', role: 'img',
          'aria-label': `Planet ${ROMAN[i]}: ${pct[i]} percent${mine ? ', your pick' : ''}`,
        },
        h('span', { class: 'poll-label' }, ROMAN[i]),
        h('span', { class: 'poll-bar' }, fill),
        h('span', { class: 'poll-pct' }, `${pct[i]}%`),
        mine ? h('span', { class: 'poll-you' }, '★ you') : h('span'));
      }),
      h('p', { class: 'poll-total' }, `${total.toLocaleString()} ${total === 1 ? 'colonist' : 'colonists'} today`));
  }).catch(e => {
    console.warn('poll: not loaded', e);
    status.textContent = 'Connection to Brightwell Interstellar lost.';
    status.classList.add('lost');
  });
  return el;
}
