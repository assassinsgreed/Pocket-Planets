// The full content library. Every sentence a player reads is handwritten here.
import { WORLDS } from './worlds.js';
import { SKIES } from './skies.js';
import { QUIRKS } from './quirks.js';
import { LIFE } from './life.js';
import { TWISTS } from './twists.js';
import { THREADS, CODEX } from './lore.js';
import { BROCHURE, NAMES } from './brochure.js';
import { RULES } from './rules.js';
import { MODIFIERS } from './modifiers.js';
import { RARES } from './rares.js';
import { HOT } from './packs/hot.js';
import { WET } from './packs/wet.js';
import { STRANGE } from './packs/strange.js';
import { GENERAL } from './packs/general.js';
import { FRONTIER } from './packs/frontier.js';
import { BONDS } from './packs/bonds.js';
import { ABSTRACT } from './packs/abstract.js';
import { ODDITIES } from './packs/oddities.js';

// Packs added after launch: every fragment in them is `fresh`, so rounds dated before
// `newFrom` never see them (see roundContent in js/generator.js).
const freshPack = p => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, Array.isArray(v) ? v.map(f => ({ ...f, fresh: true })) : v]));
const PACKS = [HOT, WET, STRANGE, GENERAL, FRONTIER, BONDS, freshPack(ABSTRACT), freshPack(ODDITIES)];
const merge = (base, key) => [...base, ...PACKS.flatMap(p => p[key] || [])];

export const CONTENT = {
  // Global multiplier on lore-linked fragment weights: tunes how many planets carry lore (~1/3).
  loreWeight: 0.6,
  // Weight multiplier for fragments written for a specific theme, when they fit.
  themeBoost: 3,
  rules: RULES,
  // How often a planet gets a lifeform / a twist (tunes survival rate and surprise).
  lifeChance: 0.75,
  twistChance: 0.5,
  // Chance that a single uncountered harsh hazard is still fatal.
  harshRisk: 0.25,
  worlds: merge(WORLDS, 'worlds'),
  skies: merge(SKIES, 'skies'),
  quirks: merge(QUIRKS, 'quirks'),
  life: merge(LIFE, 'life'),
  twists: merge(TWISTS, 'twists'),
  threads: merge(THREADS, 'threads'),
  codex: merge(CODEX, 'codex'),
  // Packs may add surveyor nicknames for their own world tags.
  names: { ...NAMES, byTag: Object.assign({}, NAMES.byTag, ...PACKS.map(p => p.names || {})) },
  brochure: BROCHURE,
  modifiers: MODIFIERS,
  // Rare worlds: the chance a round has one (4 planets × 1 in 200), and the first date
  // (daily or endless) they can turn up on, so days already played never change.
  rares: RARES,
  rareChance: 0.02,
  rareFrom: '2026-12-18',
  // Content marked `fresh` (abstract worlds, the variety pass), alternative diary lines and
  // abstract worlds start on this date; earlier rounds generate exactly as they did before.
  // Move it to the deploy date when shipping, as with rareFrom.
  newFrom: '2026-12-18',
  // The chance each planet (not the rare one) is an abstract world, from newFrom on.
  abstractChance: 0.1,
};
