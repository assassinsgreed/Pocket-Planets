// The full content library. Every sentence a player reads is handwritten here.
import { WORLDS } from './worlds.js';
import { SKIES } from './skies.js';
import { QUIRKS } from './quirks.js';
import { LIFE } from './life.js';
import { TWISTS } from './twists.js';
import { THREADS, CODEX } from './lore.js';
import { BROCHURE, NAMES } from './brochure.js';
import { RULES } from './rules.js';

export const CONTENT = {
  // Global multiplier on lore-linked fragment weights: tunes how many planets carry lore (~1/3).
  loreWeight: 0.6,
  // Weight multiplier for fragments written for a specific theme, when they fit.
  themeBoost: 3,
  rules: RULES,
  worlds: WORLDS,
  skies: SKIES,
  quirks: QUIRKS,
  life: LIFE,
  twists: TWISTS,
  threads: THREADS,
  codex: CODEX,
  names: NAMES,
  brochure: BROCHURE,
};
