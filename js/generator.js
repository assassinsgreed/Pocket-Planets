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

function choose(rng, pool, tags, chosen, extraFilter, { loreWeight = 1, themeBoost = 1, rules = [] } = {}) {
  const ok = pool.filter(f => !chosen.includes(f) && extraFilter(f) && compatible(f, tags, chosen, rules));
  return rng.weighted(ok, f => (f.weight ?? 1) * (f.lore ? loreWeight : 1) * (themed(f) ? themeBoost : 1));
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
  const quirks = [];
  for (let i = 0; i < quirkCount; i++) {
    const q = pick(content.quirks);
    if (q) quirks.push(add(q));
  }
  let life = null;
  if (pickRng.chance(content.lifeChance ?? 0.6)) { const l = pick(content.life); if (l) life = add(l); }
  let twist = null;
  if (pickRng.chance(content.twistChance ?? 0.35)) { const t = pick(content.twists); if (t) twist = add(t); }

  const name = makeName(rng.fork('name'), tags, content.names);
  const ctx = { name };
  const textRng = rng.fork('text');
  const kinds = [[world, 'world'], [sky, 'sky'], ...quirks.map(q => [q, 'quirk']), [life, 'life'], [twist, 'twist']];
  const lines = kinds.filter(([f]) => f).map(([f, kind]) => ({ id: f.id, kind, text: fillTemplate(f.text, textRng, ctx, f) }));

  const statRng = rng.fork('stats');
  const [tmin, tmax] = world.temp || [-20, 40];
  const tempC = statRng.int(tmin, tmax) + (sky.tempShift || 0);
  const gravity = has(tags, 'low-g') ? round1(statRng.range(0.15, 0.5))
    : has(tags, 'high-g') ? round1(statRng.range(1.8, 3.4)) : round1(statRng.range(0.6, 1.4));
  const dayHours = has(tags, 'tidally-locked') ? null
    : has(tags, 'fast-spin') ? statRng.int(2, 5)
    : has(tags, 'slow-spin') ? statRng.int(200, 900) : statRng.int(9, 70);

  const visual = { seed: hashString(key) };
  for (const f of chosen) if (f.visual) Object.assign(visual, f.visual);
  visual.spin = has(tags, 'fast-spin') ? 0.5 : has(tags, 'slow-spin') || has(tags, 'tidally-locked') ? 0.08 : 0.2;

  const b = content.brochure;
  const bRng = rng.fork('brochure');
  const pitch = f => (f.pitch && f.pitch.length ? bRng.pick(f.pitch) : '');
  const brochure = fillTemplate([bRng.pick(b.openers), pitch(world), pitch(sky), bRng.pick(b.closers)].filter(Boolean).join(' '), bRng, ctx);
  const pip = { stars: bRng.int(2, 5), comment: fillTemplate(bRng.pick(b.pip), bRng, ctx) };

  const fate = evaluateFate(chosen, tags, rng.fork('fate'), ctx, { harshRisk: content.harshRisk ?? 0, twistId: twist && twist.id });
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
