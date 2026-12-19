// Assembles planets from handwritten fragments, seeded by a key (date or endless).
import { createRng, hashString } from './rng.js';
import { evaluateFate, assessFate } from './fate.js';
import { fillTemplate } from './text.js';
import { CONTENT } from './content/index.js';
import { makeName } from './names.js';

const has = (tags, t) => tags.includes(t);

// ── Start dates ──────────────────────────────────────────────────────────────
// Content added after launch is marked `fresh: true`. A round dated before
// `content.newFrom` is generated without it (and without alternative lines or abstract
// worlds), so a day someone may already have played never changes under them.
const dateOf = key => { const m = /\d{4}-\d\d-\d\d/.exec(key); return m ? m[0] : null; };
/** True when a round (by seed key) predates the newest content. */
export function isLegacy(seedKey, content = CONTENT) {
  const d = dateOf(seedKey);
  return !!(d && content.newFrom && d < content.newFrom);
}
const POOLS = ['worlds', 'skies', 'quirks', 'life', 'twists', 'modifiers', 'rares'];
const legacyCache = new WeakMap();
/** The content a round is generated from: everything, or for an older round, what existed then. */
export function roundContent(seedKey, base = CONTENT) {
  if (base.legacy || !isLegacy(seedKey, base)) return base;
  let c = legacyCache.get(base);
  if (!c) {
    c = { ...base, legacy: true, abstractChance: 0 };
    for (const k of POOLS) if (Array.isArray(base[k])) c[k] = base[k].filter(f => !f.fresh);
    legacyCache.set(base, c);
  }
  return c;
}
// A fragment may offer alternative diary lines (`log: [...]`) and stories (`stories: [[...]]`,
// besides `story`). One of each is chosen per planet; an older round always gets the first.
function chooseVariant(f, rng, legacy) {
  const multiLog = Array.isArray(f.log), multiStory = f.stories && f.stories.length;
  if (!multiLog && !multiStory) return f;
  const out = { ...f };
  if (multiLog) out.log = legacy ? f.log[0] : rng.pick(f.log);
  if (multiStory && !legacy) {
    const all = [...(f.story ? [f.story] : []), ...f.stories];
    out.story = rng.pick(all);
  }
  delete out.stories;
  return out;
}

function breaksRule(f, tags, rules) {
  const ft = f.tags || [];
  for (const r of rules) {
    if (r.when.some(t => has(tags, t)) && r.forbid.some(t => ft.includes(t))) return true;
    if (r.when.some(t => ft.includes(t)) && r.forbid.some(t => has(tags, t))) return true;
    if (r.when.some(t => ft.includes(t)) && r.forbid.some(t => ft.includes(t))) return true;
  }
  return false;
}

// Abstract worlds are closed: on a planet tagged `abstract`, a fragment joins only if it was
// written for that world (it requires one of the planet's abstract tags, or `abstract` itself)
// or is marked `anywhere`. Abstract worlds' own fragments require their tags, so they never
// reach ordinary planets.
export const ABSTRACT_TAGS = ['abstract', 'paper', 'mobius', 'railway', 'skyworld', 'cube', 'shell', 'ring', 'beetle', 'built', 'breathing', 'flat'];
const isAbstract = f => (f.tags || []).includes('abstract');
function closedOut(f, tags) {
  if (!has(tags, 'abstract') || f.anywhere) return false;
  const wants = [...(f.requires || []), ...(f.requiresAny || [])];
  return !wants.some(t => ABSTRACT_TAGS.includes(t) && has(tags, t));
}

function compatible(f, tags, chosen, rules = []) {
  if (closedOut(f, tags)) return false;
  if ((f.requires || []).some(t => !has(tags, t))) return false;
  if (breaksRule(f, tags, rules)) return false;
  if (f.requiresAny && !f.requiresAny.some(t => has(tags, t))) return false;
  // One either-way creature per planet: its thread is the planet's story.
  if (f.bond && chosen.some(c => c.bond)) return false;
  if ((f.excludes || []).some(t => has(tags, t))) return false;
  for (const c of chosen) if ((c.excludes || []).some(t => (f.tags || []).includes(t))) return false;
  return true;
}

// Fragments written for a specific theme (requires/requiresAny) get a weight boost
// when they fit, so a volcanic world tends to collect volcanic details.
const themed = f => !!((f.requires && f.requires.length) || (f.requiresAny && f.requiresAny.length));
// `suits` lists the planet tags a fragment goes well with, without requiring them.
const suited = (f, tags) => !!(f.suits && f.suits.some(t => has(tags, t)));
// A fragment belongs on this planet when it was written for its theme or suits it.
const belongs = (f, tags) => themed(f) || suited(f, tags);
// A fragment that names what it suits, on a planet it doesn't suit, is a poor fit.
const MISFIT = 0.3;

function choose(rng, pool, tags, chosen, extraFilter, { loreWeight = 1, themeBoost = 1, rules = [] } = {}) {
  const ok = pool.filter(f => !chosen.includes(f) && extraFilter(f) && compatible(f, tags, chosen, rules));
  const fit = f => (belongs(f, tags) ? themeBoost : f.suits ? MISFIT : 1);
  return rng.weighted(ok, f => (f.weight ?? 1) * (f.lore ? loreWeight : 1) * fit(f));
}

function round1(x) { return Math.round(x * 10) / 10; }

// PIP surveys geology, not biology: it rates a planet as if the lifeform were not there,
// and even then gets about three planets in ten backwards (PIP_NOISE). Tuned so that
// always trusting PIP wins 52–62% of days (the balance tests check it): better than
// chance (~43%), but not a win button.
const PIP_NOISE = 0.3;

function pipStars(chosen, life, twist, rng) {
  const seen = chosen.filter(f => f !== life);
  const tags = [...new Set(seen.flatMap(f => f.tags || []))];
  const verdict = assessFate(seen, tags, twist && twist.id);
  const good = (verdict !== 'deadly') !== rng.chance(PIP_NOISE);
  return good ? rng.int(4, 5) : rng.int(2, 3);
}

// How much more often a rare world draws a quirk that provides one of its `favour` tags,
// so whether its danger is countered really varies from one visit to the next.
const FAVOUR = 8;

/**
 * One planet. `opts.rare` (a record from content.rares) fixes its world, sky, twist and
 * name; its quirks and lifeform are drawn as usual.
 */
export function generatePlanet(seedKey, slot, { reroll = 0, excludeWorlds = [], rare = null, abstract = false } = {}, content = CONTENT) {
  content = roundContent(seedKey, content);
  const key = `${seedKey}#${slot}.${reroll}`;
  const rng = createRng(key);
  const pickRng = rng.fork('pick');
  const tags = [];
  const chosen = [];
  const opts = { loreWeight: content.loreWeight ?? 1, themeBoost: content.themeBoost ?? 1, rules: content.rules || [] };
  const pick = (pool, filter = () => true) => choose(pickRng, pool, tags, chosen, filter, opts);
  const add = f => { chosen.push(f); for (const t of f.tags || []) if (!has(tags, t)) tags.push(t); return f; };

  // A rare world's core goes in first, so everything drawn after it fits.
  // An abstract slot draws an abstract world, or a given one (`abstract` as an id); with none
  // left unused this round, it falls back to an ordinary world.
  const unused = f => !excludeWorlds.includes(f.id);
  const abstractWorld = !rare && abstract
    ? (typeof abstract === 'string' ? content.worlds.find(f => f.id === abstract) : pick(content.worlds, f => isAbstract(f) && unused(f)))
    : null;
  const world = add(rare ? rare.world : abstractWorld || pick(content.worlds, f => !isAbstract(f) && unused(f)));
  const sky = add(rare ? rare.sky : pick(content.skies));
  if (rare) add(rare.twist);
  const favoured = f => rare && (rare.favour || []).some(t => (f.tags || []).includes(t));
  const quirkPool = rare ? content.quirks.map(f => (favoured(f) ? { ...f, weight: (f.weight ?? 1) * FAVOUR } : f)) : content.quirks;
  const quirkCount = pickRng.int(2, 3);
  // One wildcard: after one quirk that doesn't belong to the planet's theme, the rest
  // must belong, as long as any that fit are left.
  const quirks = [];
  let wild = false;
  for (let i = 0; i < quirkCount; i++) {
    const q = (wild && pick(quirkPool, f => belongs(f, tags))) || pick(quirkPool);
    if (!q) continue;
    quirks.push(add(q));
    if (!belongs(q, tags)) wild = true;
  }
  let life = null;
  if (pickRng.chance(content.lifeChance ?? 0.6)) { const l = pick(content.life); if (l) life = add(l); }
  let twist = rare ? rare.twist : null;
  if (!rare && pickRng.chance(content.twistChance ?? 0.35)) { const t = pick(content.twists); if (t) twist = add(t); }
  // The core went in first; the rest of the code expects the usual order (world, sky, quirks, life, twist).
  if (rare) { chosen.splice(chosen.indexOf(twist), 1); chosen.push(twist); }

  // An abstract world is nicknamed for its shape, never for a quirk (no "Old Candle" on paper).
  const nameTags = has(tags, 'abstract') ? tags.filter(t => ABSTRACT_TAGS.includes(t)) : tags;
  const name = rare ? rare.name : makeName(rng.fork('name'), nameTags, content.names, { numerals: !content.legacy });
  // PIP's star rating is fixed first, so a fragment that quotes it ({stars}) agrees with the card.
  const ctx = { name, stars: pipStars(chosen, life, twist, rng.fork('stars')) };
  const textRng = rng.fork('text');
  const kinds = [[world, 'world'], [sky, 'sky'], ...quirks.map(q => [q, 'quirk']), [life, 'life'], [twist, 'twist']];
  // The card shows every danger and one harmless quirk; other harmless quirks stay off it and
  // turn up in the diary. A quirk that counters or worsens a danger here always stays on.
  // An either-way creature's foe side counts: what would hold it off belongs on the card too.
  const dangers = [...chosen.filter(f => f.danger || f.dooms), ...chosen.filter(f => f.bond).map(f => f.bond.foe)];
  // So does one that sways an either-way creature, so a careful reader can tell how it will go.
  const bonders = chosen.filter(f => f.bond);
  const matters = q => (q.tags || []).some(t => dangers.some(d => d !== q && ((d.counters || []).includes(t) || (d.aggravates && t in d.aggravates)))
    || bonders.some(b => b !== q && (b.bond.likes.includes(t) || b.bond.dislikes.includes(t))));
  const harmless = quirks.filter(q => !q.danger && !q.dooms && !q.bond && q.log && !matters(q));
  const hiddenIds = harmless.slice(1).map(q => q.id);
  const lines = kinds.filter(([f]) => f).map(([f, kind]) => {
    const line = { id: f.id, kind, text: fillTemplate(f.text, textRng, ctx, f) };
    if (hiddenIds.includes(f.id)) line.hidden = true;
    const danger = f.dooms ? 'lethal' : f.danger;
    if (danger) line.danger = danger;
    return line;
  });
  // A twist's clue is visible before the pick; the twist itself is not. Its own rng
  // keeps the other lines' numbers the same whether or not a clue is written.
  if (twist && twist.clue) {
    lines.splice(lines.length - 1, 0, { id: `${twist.id}:clue`, kind: 'clue', text: fillTemplate(twist.clue, rng.fork('clue'), ctx, twist) });
  }

  const statRng = rng.fork('stats');
  const [tmin, tmax] = world.temp || [-20, 40];
  const tempC = statRng.int(tmin, tmax) + (sky.tempShift || 0);
  const gravity = has(tags, 'low-g') ? round1(statRng.range(0.15, 0.5))
    : has(tags, 'high-g') ? round1(statRng.range(1.8, 3.4)) : round1(statRng.range(0.6, 1.4));
  const dayHours = has(tags, 'tidally-locked') ? null
    : has(tags, 'fast-spin') ? statRng.int(2, 5)
    : has(tags, 'slow-spin') ? statRng.int(200, 900) : statRng.int(9, 70);

  const visual = { seed: hashString(key) };
  for (const f of chosen) if (f.visual) {
    const { features, variants, ...rest } = f.visual;
    // A world with `variants` (abstract worlds) wears one of them, or its own look, by seed.
    const look = variants && variants.length ? [{}, ...variants][visual.seed % (variants.length + 1)] : {};
    Object.assign(visual, rest, look);
  }
  visual.spin = has(tags, 'fast-spin') ? 0.5 : has(tags, 'slow-spin') || has(tags, 'tidally-locked') ? 0.08 : 0.2;
  // A tidally locked world keeps its day side to its sun: drawn without spin, day side lit.
  if (has(tags, 'tidally-locked')) visual.locked = true;

  const b = content.brochure;
  const bRng = rng.fork('brochure');
  const pitch = f => (f.pitch && f.pitch.length ? bRng.pick(f.pitch) : '');
  const brochure = fillTemplate([bRng.pick(b.openers), pitch(world), pitch(sky), bRng.pick(b.closers)].filter(Boolean).join(' '), bRng, ctx);
  const pip = { stars: ctx.stars, comment: fillTemplate(bRng.pick(b.pip), bRng, ctx) };

  // Alternative lines are chosen on their own stream, so nothing else on the planet moves.
  const vRng = rng.fork('variant');
  const told = chosen.map(f => chooseVariant(f, vRng, !!content.legacy));
  const fate = evaluateFate(told, tags, rng.fork('fate'), ctx, { harshRisk: content.harshRisk ?? 0, twistId: twist && twist.id, hiddenIds, legacy: !!content.legacy });
  // A hidden quirk the diary had no room to reveal goes back on the card.
  const revealed = new Set(fate.log.filter(e => e.tone === 'found').map(e => e.id));
  for (const l of lines) if (l.hidden && !revealed.has(l.id)) delete l.hidden;
  for (const e of fate.log) delete e.id;
  // Story features to draw. One from the twist or a quirk still hidden from the card is
  // secret: the planet shows only a hint of it until the year is over.
  const stillHidden = new Set(lines.filter(l => l.hidden).map(l => l.id));
  const feats = new Map();
  for (const f of chosen) for (const fname of (f.visual && f.visual.features) || []) {
    const secret = f === twist || stillHidden.has(f.id);
    feats.set(fname, feats.has(fname) ? feats.get(fname) && secret : secret);
  }
  visual.features = [...feats].map(([fname, secret]) => ({ name: fname, secret }));
  const loreIds = chosen.filter(f => f.lore).map(f => f.lore);

  return {
    key, slot, name, world: world.id, sky: sky.id, quirks: quirks.map(q => q.id),
    life: life && life.id, twist: twist && twist.id, fragments: chosen.map(f => f.id),
    tags, lines, stats: { tempC, gravity, dayHours }, visual, pip, brochure, fate, loreIds, modifier: null,
    rare: rare ? { id: rare.id, title: rare.title } : null,
  };
}

// Daily modifiers: about a third of rounds (daily or endless, by seed key) change the odds.
const MODIFIER_CHANCE = 0.35;
const CATS = ['worlds', 'skies', 'quirks', 'life', 'twists'];

function modifierFor(seedKey, content) {
  const mods = roundContent(seedKey, content).modifiers || [];
  const rng = createRng(`${seedKey}#modifier`);
  if (!mods.length || !rng.chance(MODIFIER_CHANCE)) return null;
  return rng.pick(mods);
}

const publicModifier = m => m && { id: m.id, title: m.title, text: m.text };

/** The round's daily modifier, `{ id, title, text }`, or null on an ordinary round. */
export function dayModifier(seedKey, content = CONTENT) {
  return publicModifier(modifierFor(seedKey, content));
}

// A copy of the content with a modifier's tuning and weights applied. CONTENT itself is
// never touched. `weigh` entries multiply the weight of fragments (in `cats`, default all)
// carrying any of `tags`, or linked to any of the `lore` threads.
export function applyModifier(content, mod) {
  if (!mod) return content;
  const out = { ...content, ...(mod.tuning || {}) };
  for (const w of mod.weigh || []) {
    const hit = f => (w.tags || []).some(t => (f.tags || []).includes(t)) || (w.lore || []).includes(f.lore);
    for (const cat of w.cats || CATS) {
      out[cat] = out[cat].map(f => (hit(f) ? { ...f, weight: (f.weight ?? 1) * w.by } : f));
    }
  }
  return out;
}

// Rare worlds: about one round in fifty (4 planets × 1 in 200) has one, in a seeded slot.
function rareFor(seedKey, content, forced) {
  const rares = content.rares || [];
  if (forced) {
    const rare = rares.find(r => r.id === forced.id);
    return rare ? { rare, slot: forced.slot ?? 0 } : null;
  }
  // Not before launch: a day already played must not change under a player's feet.
  const date = /\d{4}-\d\d-\d\d/.exec(seedKey);
  if (date && content.rareFrom && date[0] < content.rareFrom) return null;
  const rng = createRng(`${seedKey}#rare`);
  if (!rares.length || !rng.chance(content.rareChance ?? 0)) return null;
  return { slot: rng.int(0, 3), rare: rng.pick(rares) };
}

/**
 * The four planets of a round. `opts.modifier` (an id) forces a modifier, or `null`
 * forces none; by default the seed key decides. `opts.rare` ({ id, slot }) forces a rare world.
 */
export function generateDay(seedKey, base = CONTENT, opts = {}) {
  base = roundContent(seedKey, base);
  const mod = opts.modifier !== undefined
    ? (base.modifiers || []).find(m => m.id === opts.modifier) || null
    : modifierFor(seedKey, base);
  const content = applyModifier(base, mod);
  const r = rareFor(seedKey, content, opts.rare);
  // Which slots are abstract worlds: one seeded roll each, never the rare slot. The roll
  // belongs to the slot, so the survivor fix below keeps a slot abstract or ordinary.
  // `opts.abstract` ({ id, slot }) forces one.
  // `abstractMin` (a modifier's promise, as in Abstract Week) makes a seeded non-rare slot
  // abstract when none rolled.
  const rolled = [0, 1, 2, 3].map(slot => {
    if (r && r.slot === slot) return false;
    if (opts.abstract && opts.abstract.slot === slot) return opts.abstract.id;
    return createRng(`${seedKey}#${slot}#abstract`).chance(content.abstractChance ?? 0);
  });
  if (content.abstractMin && !rolled.some(Boolean)) {
    const open = [0, 1, 2, 3].filter(slot => !(r && r.slot === slot));
    rolled[createRng(`${seedKey}#abstract-min`).pick(open)] = true;
  }
  const abstractOf = slot => rolled[slot];
  const planets = [];
  for (let slot = 0; slot < 4; slot++) {
    const rare = r && r.slot === slot ? r.rare : null;
    planets.push(generatePlanet(seedKey, slot, { excludeWorlds: planets.map(p => p.world), rare, abstract: abstractOf(slot) }, content));
  }
  const survivors = () => planets.filter(p => p.fate.survived).length;
  const fix = wantSurvive => {
    // Never the rare world's slot: it is the round's event, not a dial to turn.
    let slot = hashString(seedKey) % 4;
    if (r && slot === r.slot) slot = (slot + 1) % 4;
    const others = planets.filter((_, i) => i !== slot).map(p => p.world);
    for (let reroll = 1; reroll < 200; reroll++) {
      const p = generatePlanet(seedKey, slot, { reroll, excludeWorlds: others, abstract: abstractOf(slot) }, content);
      if (p.fate.survived === wantSurvive) { planets[slot] = p; return; }
    }
  };
  if (survivors() === 0) fix(true);
  else if (survivors() === 4) fix(false);
  for (const p of planets) p.modifier = publicModifier(mod);
  return planets;
}
