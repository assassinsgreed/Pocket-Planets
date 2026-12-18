// How a rare world is marked: gold pixel sparkles around the planet (map and list), a
// "★ RARE WORLD" badge on its card, and its title once the year is revealed.
import { h } from './dom.js';

// Where the sparkles sit around the planet (% of its box) and when each twinkles (s).
const SPOTS = [[-6, 4, 0], [92, 18, 0.6], [86, 88, 1.1], [2, 82, 1.5]];

/** Four twinkling sparkles, positioned around a planet box that is position: relative. */
export function sparkles() {
  return SPOTS.map(([x, y, d]) => h('i', { class: 'spark', 'aria-hidden': 'true', style: `left:${x}%;top:${y}%;animation-delay:${d}s` }));
}

export const rareBadge = () => h('span', { class: 'rare-badge' }, '★ RARE WORLD');

/** The rare world's title, shown with the verdict. */
export const rareTitle = rare => h('div', { class: 'rare-title' }, rare.title);
