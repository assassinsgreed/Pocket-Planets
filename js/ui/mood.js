// How the diary's planet reacts to the entry on screen: a mood from what the entry is about
// (its fragment, `entry.about`, set by js/fate.js). A danger's kinds count first, then the
// fragment's tags. The last entry never reacts, so nothing shows before its line is read.
import { CONTENT } from '../content/index.js';
import { KINDS } from '../content/kinds.js';

/** Moods in priority order: the first whose kinds or tags match wins. */
export const MOODS = [
  ['heat', { kinds: ['heat', 'volcanic'], tags: ['hot', 'heat', 'lava', 'scorching', 'volcanic', 'desert'] }],
  ['cold', { kinds: ['cold', 'ice'], tags: ['ice', 'frozen', 'snow', 'cold'] }],
  ['quake', { kinds: ['quake', 'rockfall', 'gravity'], tags: ['shifting'] }],
  ['dark', { kinds: ['dark', 'storms'], tags: ['dark', 'shade', 'storms', 'vacuum'] }],
  ['glow', { kinds: ['crystal', 'radiation'], tags: ['radiation'] }],
];

let byId = null;
function fragment(id) {
  if (!byId) {
    byId = new Map();
    for (const cat of ['worlds', 'skies', 'quirks', 'life', 'twists']) for (const f of CONTENT[cat] || []) byId.set(f.id, f);
    for (const r of CONTENT.rares || []) for (const f of [r.world, r.sky, r.twist]) if (f) byId.set(f.id, f);
  }
  return byId.get(id) || null;
}

/** The entry's mood, or null. */
export function entryMood(entry) {
  if (!entry || !entry.about || entry.tone === 'alive' || entry.tone === 'dead') return null;
  const kinds = KINDS[entry.about] || [];
  for (const [mood, m] of MOODS) if (kinds.some(k => m.kinds.includes(k))) return mood;
  const tags = (fragment(entry.about) || {}).tags || [];
  for (const [mood, m] of MOODS) if (tags.some(t => m.tags.includes(t))) return mood;
  return null;
}
