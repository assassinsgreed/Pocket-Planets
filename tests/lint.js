// Content lint: the user's review rules that a machine can check. Used by tests/lint.test.js
// (which fails on new problems) and by samples.html (which flags them beside each diary, so
// a review batch is checked before the user reads it). See .claude/skills/writing-planet-content.
import { CONTENT } from '../js/content/index.js';
import { GENERIC_LOG } from '../js/fate.js';

const KINDS = ['worlds', 'skies', 'quirks', 'life', 'twists'];
export function allFragments(content = CONTENT) {
  return [...KINDS.flatMap(k => content[k]), ...content.rares.flatMap(r => [r.world, r.sky, r.twist])];
}
export function fragmentIndex(content = CONTENT) { return new Map(allFragments(content).map(f => [f.id, f])); }

const STOP = new Set(('the a an and or but of to in on at by for with from into onto over under is are was were be been it its ' +
  'this that these those there here you your yours they them their he she his her we our as so if then than when where which ' +
  'who what how all any some every each one two three not no nor do does did has have had can could will would just very ' +
  'only also more most out up down off about after before again still even ever like').split(' '));
const words = t => String(t).toLowerCase().replace(/\{[^}]*\}/g, ' ').match(/[a-z']+/g) || [];
const stem = w => w.replace(/'s$/, '').replace(/(ing|ed|es|s)$/, '');
const content = t => new Set(words(t).filter(w => w.length > 2 && !STOP.has(w)).map(stem));

/** Share of the card text's content words that a diary line repeats (0..1), and how many. */
export function overlap(cardText, line) {
  const a = content(cardText), b = content(line);
  if (!a.size) return { share: 0, shared: 0 };
  let shared = 0;
  for (const w of a) if (b.has(w)) shared++;
  return { share: shared / a.size, shared };
}

// A diary line that mostly repeats its card text adds nothing ("diaries shouldn't restate the card").
// Calibrated on the lines the user flagged in review (all 0.75 or more).
export const RESTATE_SHARE = 0.75, RESTATE_MIN = 4;
const restates = (text, line) => { const o = overlap(text, line); return o.share >= RESTATE_SHARE && o.shared >= RESTATE_MIN; };

export const lines = f => [...(Array.isArray(f.log) ? f.log : f.log ? [f.log] : []), ...(f.story || []), ...(f.stories || []).flat()];

// Things the surveyor can't count on having: an escape or survive line that leans on one only
// reads right when the planet has it ("escapes only use what you always have").
// High ground, ropes, the dome and your own body are always there; a cave or an outpost is not.
const LUCKY = /\b(caves?|caverns?|tunnels?|burrows?|lava tubes?|bunkers?|outposts?)\b/i;
const OWN = LUCKY;

// "The beans have gone off" read oddly in review: food goes bad, or goes green.
export const GONE_OFF = /\bgone off\b|\bgo(es)? off\b(?= (in|overnight|between))/i;
// "After last time" points at an injury the diary may never have shown.
export const LAST_TIME = /after last time/i;
const diaryText = f => [...lines(f), ...(f.omens || []), ...['escape', 'death', 'survive'].map(k => f[k]).filter(x => typeof x === 'string')];

/** Problems in the content itself, as [{ id, rule, detail }]. */
export function lintContent(content = CONTENT) {
  const out = [];
  for (const f of allFragments(content)) {
    for (const l of diaryText(f)) if (GONE_OFF.test(l)) out.push({ id: f.id, rule: 'gone-off', detail: l });
    if (typeof f.hurt === 'string' && LAST_TIME.test(f.hurt)) out.push({ id: f.id, rule: 'hurt-last-time', detail: f.hurt });
    if (f.text) for (const l of lines(f)) if (restates(f.text, l)) out.push({ id: f.id, rule: 'restates-card', detail: l });
    for (const k of ['escape', 'survive']) {
      const l = f[k];
      // A danger may lean on what its own card text establishes (a cave quirk's own cave).
      if (typeof l === 'string' && LUCKY.test(l) && !OWN.test(f.text || '')) out.push({ id: f.id, rule: 'escape-needs-luck', detail: `${k}: ${l}` });
    }
  }
  return out;
}

const GENERIC = new Set(GENERIC_LOG.map(g => g.text));
// Generic lines that assume ordinary ground, wrong on a paper, cube or ring world.
const GROUND = /\b(hill|rock|stone|soil|mud|dirt|pebble)s?\b/i;

/** The fragment whose omen opens this diary entry, if any. */
const omenOwner = (text, frags) => frags.find(f => f && (f.omens || []).some(o => text.startsWith(o.split('{')[0].slice(0, 30))));

/** Problems in one generated planet's diary, as [{ rule, detail }]. */
export function lintPlanet(p, byId = fragmentIndex()) {
  const out = [];
  const frags = p.fragments.map(id => byId.get(id)).filter(Boolean);
  const log = p.fate.log;
  if (p.tags.includes('abstract')) {
    for (const e of log) if (GENERIC.has(e.text) && GROUND.test(e.text)) out.push({ rule: 'ground-line-on-abstract', detail: e.text });
  }
  if (!p.fate.survived) {
    // A fatal year tells the killer and at most one other danger.
    const others = new Set(log.filter(e => e.tone === 'omen').map(e => omenOwner(e.text, frags)).filter(f => f && f.id !== p.fate.causeId).map(f => f.id));
    if (others.size > 1) out.push({ rule: 'competing-dangers', detail: [...others].join(', ') });
  }
  return out;
}

/** Lines told in more than `share` of the diaries: the same flavour line read again and again. */
export function overused(planets, share = 0.04) {
  const n = new Map();
  for (const p of planets) for (const t of new Set(p.fate.log.slice(1, -1).map(e => e.text))) n.set(t, (n.get(t) || 0) + 1);
  return [...n].filter(([, c]) => c / planets.length > share).sort((a, b) => b[1] - a[1]).map(([text, c]) => ({ text, share: c / planets.length }));
}
