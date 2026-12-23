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
import { PUZZLE } from './packs/puzzle.js';
import { WONDERS } from './packs/wonders.js';
import { DINOSAURS } from './packs/dinosaurs.js';
import { KINDS, NOUNS, KIND_NOUNS } from './kinds.js';
import { CLASSES, TRAITS, FIRST_NAMES, SURNAMES } from './surveyors.js';
import { TRAIT_LINES } from './surveyor-lines.js';
import { REWRITES, FIXES, CLASS_LINES, CLASS_STORIES } from './rewrites.js';
// Each trait carries its diary lines.
for (const [id, lines] of Object.entries(TRAIT_LINES)) if (TRAITS[id]) TRAITS[id].lines = lines;

// Packs added after launch: every fragment in them is `fresh`, so rounds dated before
// `newFrom` never see them (see roundContent in js/generator.js).
const freshPack = p => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, Array.isArray(v) ? v.map(f => ({ ...f, fresh: true })) : v]));
// The wonders (the puzzle cube, the six new abstract worlds, the dinosaurs) are `fresh` and `wonders`:
// rounds before `wondersFrom` never see them (see wondersGate in js/generator.js).
const wondersPack = p => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, Array.isArray(v) ? v.map(f => ({ ...f, fresh: true, wonders: true })) : v]));
const PACKS = [HOT, WET, STRANGE, GENERAL, FRONTIER, BONDS, freshPack(ABSTRACT), freshPack(ODDITIES), wondersPack(PUZZLE), wondersPack(WONDERS), wondersPack(DINOSAURS)];
// Each danger carries its `kind` (js/content/kinds.js) for surveyor traits. Kinds feed nothing
// else, so planets come out the same with or without them. Set in place, so a pack's own
// fragment objects are the ones in CONTENT.
// A surveyor class's own version of a diary line (`as`, js/content/rewrites.js) is read the same way.
// A danger's kinds, what a trait line calls it (`noun`, else by kind in fate.js) and its class lines.
const withKind = f => { if (KINDS[f.id]) f.kind = KINDS[f.id]; if (NOUNS[f.id]) f.noun = NOUNS[f.id]; if (CLASS_LINES[f.id]) f.as = CLASS_LINES[f.id]; if (CLASS_STORIES[f.id]) f.classStory = CLASS_STORIES[f.id]; return f; };
const merge = (base, key) => [...base, ...PACKS.flatMap(p => p[key] || [])].map(withKind);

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
  // The wonders start here. Rounds before this date are generated without them, and from it on
  // the old cube world is retired for the puzzle cube. Move it to the deploy date when shipping.
  wondersFrom: '2026-12-25',
  // The chance each planet (not the rare one) is an abstract world, from newFrom on.
  abstractChance: 0.1,
  // Surveyors (js/surveyor.js): who you play. Rounds dated before charactersFrom have none and
  // play exactly as they did. Move it to the deploy date when shipping, never earlier than today.
  surveyors: { classes: CLASSES, traits: TRAITS, firstNames: FIRST_NAMES, surnames: SURNAMES, kinds: KINDS },
  charactersFrom: '2026-12-25',
  // Reworded lines (js/content/rewrites.js) apply from this date on; earlier rounds keep the originals.
  kindNouns: KIND_NOUNS,
  rewrites: REWRITES,
  fixes: FIXES,
  rewriteFrom: '2026-12-22',
  // A trait's effect on a harsh danger's chance of killing you (see js/fate.js): guarded, exposed,
  // and the bounds any surveyor's chance is kept within, so traits move odds, never certainties.
  guardedRisk: 0.15,
  exposedRisk: 0.6,
  minRisk: 0.05,
  maxRisk: 0.6,
};
