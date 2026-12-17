// Assembles planets from handwritten fragments, seeded by a key (date or endless).
import { createRng, hashString } from './rng.js';
import { evaluateFate } from './fate.js';
import { fillTemplate } from './text.js';
import { CONTENT } from './content/index.js';
import { makeName } from './names.js';

const has = (tags, t) => tags.includes(t);

function breaksRule(f, tags, rules) {
  const ft = f.tags || [];
  for (const r of rules) {
    if (r.when.some(t => has(tags, t)) && r.forbid.some(t => ft.includes(t))) return true;
    if (r.when.some(t => ft.includes(t)) && r.forbid.some(t => has(tags, t))) return true;
    if (r.when.some(t => ft.includes(t)) && r.forbid.some(t => ft.includes(t))) return true;
  }
  return false;
}

function compatible(f, tags, chosen, rules = []) {
  if ((f.requires || []).some(t => !has(tags, t))) return false;
  if (breaksRule(f, tags, rules)) return false;
  if (f.requiresAny && !f.requiresAny.some(t => has(tags, t))) return false;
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

export function generatePlanet(seedKey, slot, { reroll = 0, excludeWorlds = [] } = {}, content = CONTENT) {
  const key = `${seedKey}#${slot}.${reroll}`;
  const rng = createRng(key);
  const pickRng = rng.fork('pick');
  const tags = [];
  const chosen = [];
  const opts = { loreWeight: content.loreWeight ?? 1, themeBoost: content.themeBoost ?? 1, rules: content.rules || [] };
  const pick = (pool, filter = () => true) => choose(pickRng, pool, tags, chosen, filter, opts);
  const add = f => { chosen.push(f); for (const t of f.tags || []) if (!has(tags, t)) tags.push(t); return f; };

  const world = add(pick(content.worlds, f => !excludeWorlds.includes(f.id)));
  const sky = add(pick(content.skies));
  const quirkCount = pickRng.int(2, 3);
  // One wildcard: after one quirk that doesn't belong to the planet's theme, the rest
  // must belong, as long as any that fit are left.
  const quirks = [];
  let wild = false;
  for (let i = 0; i < quirkCount; i++) {
    const q = (wild && pick(content.quirks, f => belongs(f, tags))) || pick(content.quirks);
    if (!q) continue;
    quirks.push(add(q));
    if (!belongs(q, tags)) wild = true;
  }
  let life = null;
  if (pickRng.chance(content.lifeChance ?? 0.6)) { const l = pick(content.life); if (l) life = add(l); }
  let twist = null;
  if (pickRng.chance(content.twistChance ?? 0.35)) { const t = pick(content.twists); if (t) twist = add(t); }

  const name = makeName(rng.fork('name'), tags, content.names);
  // PIP's star rating is fixed first, so a fragment that quotes it ({stars}) agrees with the card.
  const ctx = { name, stars: rng.fork('stars').int(2, 5) };
  const textRng = rng.fork('text');
  const kinds = [[world, 'world'], [sky, 'sky'], ...quirks.map(q => [q, 'quirk']), [life, 'life'], [twist, 'twist']];
  // The card shows every danger and one harmless quirk; other harmless quirks stay off it and
  // turn up in the diary. A quirk that counters or worsens a danger here always stays on.
  const dangers = chosen.filter(f => f.danger || f.dooms);
  const matters = q => (q.tags || []).some(t => dangers.some(d => d !== q && ((d.counters || []).includes(t) || (d.aggravates && t in d.aggravates))));
  const harmless = quirks.filter(q => !q.danger && !q.dooms && q.log && !matters(q));
  const hiddenIds = harmless.slice(1).map(q => q.id);
  const lines = kinds.filter(([f]) => f).map(([f, kind]) => {
    const line = { id: f.id, kind, text: fillTemplate(f.text, textRng, ctx, f) };
    if (hiddenIds.includes(f.id)) line.hidden = true;
    return line;
  });

  const statRng = rng.fork('stats');
  const [tmin, tmax] = world.temp || [-20, 40];
  const tempC = statRng.int(tmin, tmax) + (sky.tempShift || 0);
  const gravity = has(tags, 'low-g') ? round1(statRng.range(0.15, 0.5))
    : has(tags, 'high-g') ? round1(statRng.range(1.8, 3.4)) : round1(statRng.range(0.6, 1.4));
  const dayHours = has(tags, 'tidally-locked') ? null
    : has(tags, 'fast-spin') ? statRng.int(2, 5)
    : has(tags, 'slow-spin') ? statRng.int(200, 900) : statRng.int(9, 70);

  const visual = { seed: hashString(key) };
  for (const f of chosen) if (f.visual) { const { features, ...rest } = f.visual; Object.assign(visual, rest); }
  visual.spin = has(tags, 'fast-spin') ? 0.5 : has(tags, 'slow-spin') || has(tags, 'tidally-locked') ? 0.08 : 0.2;
  // A tidally locked world keeps its day side to its sun: drawn without spin, day side lit.
  if (has(tags, 'tidally-locked')) visual.locked = true;

  const b = content.brochure;
  const bRng = rng.fork('brochure');
  const pitch = f => (f.pitch && f.pitch.length ? bRng.pick(f.pitch) : '');
  const brochure = fillTemplate([bRng.pick(b.openers), pitch(world), pitch(sky), bRng.pick(b.closers)].filter(Boolean).join(' '), bRng, ctx);
  const pip = { stars: ctx.stars, comment: fillTemplate(bRng.pick(b.pip), bRng, ctx) };

  const fate = evaluateFate(chosen, tags, rng.fork('fate'), ctx, { harshRisk: content.harshRisk ?? 0, twistId: twist && twist.id, hiddenIds });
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
    tags, lines, stats: { tempC, gravity, dayHours }, visual, pip, brochure, fate, loreIds,
  };
}

export function generateDay(seedKey, content = CONTENT) {
  const planets = [];
  for (let slot = 0; slot < 4; slot++) {
    planets.push(generatePlanet(seedKey, slot, { excludeWorlds: planets.map(p => p.world) }, content));
  }
  const survivors = () => planets.filter(p => p.fate.survived).length;
  const fix = wantSurvive => {
    const slot = hashString(seedKey) % 4;
    const others = planets.filter((_, i) => i !== slot).map(p => p.world);
    for (let reroll = 1; reroll < 200; reroll++) {
      const p = generatePlanet(seedKey, slot, { reroll, excludeWorlds: others }, content);
      if (p.fate.survived === wantSurvive) { planets[slot] = p; return; }
    }
  };
  if (survivors() === 0) fix(true);
  else if (survivors() === 4) fix(false);
  return planets;
}
