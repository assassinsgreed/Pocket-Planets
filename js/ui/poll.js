// The Brightwell crew poll on the daily reveal: how everyone picked today, as shares of the four
// planets. The reveal's card row draws them (js/ui/cards.js): a bar and a percentage per card.
// A result that lands after the player has moved on is harmless.
import { percentages } from '../poll.js';

/**
 * Loads the counts and turns them into percentages. Your own pick is in there somewhere: if the
 * count hasn't caught up yet (all zeros), you are counted in.
 * @param {{ yourSlot: number, load: () => Promise<number[]> | number[] }} o
 * @returns {Promise<{ pct: number[], total: number }>}
 */
export function pollShares({ yourSlot, load }) {
  return Promise.resolve().then(load).then(fetched => {
    const counts = fetched.every(n => n === 0) ? fetched.map((n, i) => (i === yourSlot ? 1 : 0)) : fetched;
    return { pct: percentages(counts), total: counts.reduce((a, b) => a + b, 0) };
  });
}
