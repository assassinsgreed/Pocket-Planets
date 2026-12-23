// Abstract worlds: how often they come up, and the closed rule that keeps them coherent.
import { test, assert, assertEq } from './harness.js';
import { generateDay, ABSTRACT_TAGS, roundContent } from '../js/generator.js';
import { CONTENT } from '../js/content/index.js';
import { addDays } from '../js/date.js';
import { SHAPES } from '../js/render/shapes.js';

const byId = new Map([...['worlds', 'skies', 'quirks', 'life', 'twists'].flatMap(k => CONTENT[k]), ...CONTENT.rares.flatMap(r => [r.world, r.sky, r.twist])].map(f => [f.id, f]));
const abstractWorlds = CONTENT.worlds.filter(w => (w.tags || []).includes('abstract'));
// The old cube is retired from wondersFrom on, so it has its own date; the rest start with the wonders or earlier.
const liveWorlds = abstractWorlds.filter(w => !w.retired);
const dateFor = w => (w.retired ? CONTENT.newFrom : CONTENT.wondersFrom);
const N = 1500;
const planets = [];
for (let i = 0; i < N; i++) planets.push(...generateDay(addDays(CONTENT.newFrom, i), CONTENT, { modifier: null }));
const isAbs = p => p.tags.includes('abstract');

test('abstract: eighteen worlds, one per shape, each drawn as its shape (the old cube is retired)', () => {
  assertEq(abstractWorlds.length, 18);
  assertEq(abstractWorlds.filter(w => w.retired).map(w => w.id).join(), 'w-cube');
  const shapes = abstractWorlds.map(w => w.visual.shape).sort();
  assertEq(JSON.stringify(shapes), JSON.stringify([...SHAPES].sort()));
  for (const w of abstractWorlds) {
    assert(w.fresh, `${w.id} not fresh`);
    assert(w.retired || w.wonders || w.visual.shape !== 'puzzle', `${w.id} not gated`);
    assert(w.tags.includes(w.visual.shape) && ABSTRACT_TAGS.includes(w.visual.shape), `${w.id} lacks its shape tag`);
  }
});

test('abstract: about one planet in ten, never on a pre-launch day', () => {
  const share = (100 * planets.filter(isAbs).length) / planets.length;
  assert(share >= 8 && share <= 12, `${share.toFixed(1)}% abstract`);
  for (let i = 1; i < 60; i++) assert(!generateDay(addDays(CONTENT.newFrom, -i)).some(isAbs), 'abstract before newFrom');
});

test('abstract: every world turns up', () => {
  const seen = new Set(planets.filter(isAbs).map(p => p.world));
  for (const w of liveWorlds) assert(seen.has(w.id), `${w.id} never drawn`);
  // The old cube was drawn only in the days before the wonders; none after.
  assert(!planets.some(p => p.world === 'w-cube' && p.key.slice(0, 10) >= CONTENT.wondersFrom), 'the retired cube turned up after wondersFrom');
});

test('abstract: closed rule holds both ways', () => {
  for (const p of planets) {
    const shapeTags = p.tags.filter(t => ABSTRACT_TAGS.includes(t));
    for (const id of p.fragments.slice(1)) {
      const f = byId.get(id);
      const wants = [...(f.requires || []), ...(f.requiresAny || [])].filter(t => ABSTRACT_TAGS.includes(t));
      if (isAbs(p)) assert(f.anywhere || wants.some(t => shapeTags.includes(t)), `${p.key}: ${id} on abstract world ${p.world}`);
      else assert(!wants.length, `${p.key}: abstract fragment ${id} on ordinary world ${p.world}`);
    }
  }
});

test('abstract: a round never repeats a world, even when every slot rolls abstract', () => {
  const content = { ...CONTENT, abstractChance: 1 };
  for (let i = 0; i < 40; i++) {
    const day = generateDay(addDays(CONTENT.newFrom, i), content, { modifier: null });
    assertEq(new Set(day.map(p => p.world)).size, 4);
    assert(day.every(p => isAbs(p) || p.rare), 'with many abstract worlds and chance 1, every slot but the rare one is abstract');
  }
  const one = { ...content, worlds: CONTENT.worlds.filter(w => !w.tags.includes('abstract') || w.id === abstractWorlds[0].id) };
  const day = generateDay(CONTENT.newFrom, one, { modifier: null });
  assertEq(new Set(day.map(p => p.world)).size, 4);
  assertEq(day.filter(isAbs).length, 1);
});

test('abstract: forcing one puts it in that slot', () => {
  for (const w of abstractWorlds) assertEq(generateDay(dateFor(w), CONTENT, { abstract: { id: w.id, slot: 0 } })[0].world, w.id);
});

test('abstract: worlds that are not round survive about as often as round ones', () => {
  let abs = 0, absLived = 0, ord = 0, ordLived = 0;
  for (const p of planets) {
    if (p.rare) continue;
    if (isAbs(p)) { abs++; if (p.fate.survived) absLived++; } else { ord++; if (p.fate.survived) ordLived++; }
  }
  const a = (100 * absLived) / abs, o = (100 * ordLived) / ord;
  assert(Math.abs(a - o) <= 6, `abstract ${a.toFixed(1)}% vs ordinary ${o.toFixed(1)}% (n=${abs})`);
});

test('abstract: each world survived on 15–85% of seeds', () => {
  for (const w of abstractWorlds) {
    let lived = 0;
    const n = 300;
    for (let i = 0; i < n; i++) if (generateDay(`abs-${w.id}-${i}:${dateFor(w)}`, CONTENT, { abstract: { id: w.id, slot: 0 }, modifier: null })[0].fate.survived) lived++;
    const pct = (100 * lived) / n;
    assert(pct >= 15 && pct <= 85, `${w.id}: ${pct.toFixed(0)}% survived`);
  }
});

test('abstract: each world has enough of its own content to vary', () => {
  for (const w of liveWorlds) {
    const tag = w.visual.shape;
    const own = k => CONTENT[k].filter(f => [...(f.requires || []), ...(f.requiresAny || [])].includes(tag));
    assert(own('skies').length >= 3, `${w.id} skies ${own('skies').length}`);
    assert(own('quirks').length >= 8, `${w.id} quirks ${own('quirks').length}`);
    assert(own('quirks').filter(q => q.danger).length >= 2, `${w.id} dangers`);
    assert(own('life').length >= 3, `${w.id} life ${own('life').length}`);
    assert(own('twists').length >= 3, `${w.id} twists ${own('twists').length}`);
    assert(w.story && w.stories && w.stories.length >= 1, `${w.id} needs two stories`);
    assert(Array.isArray(w.log) && w.log.length >= 2, `${w.id} needs alternative lines`);
  }
});

// From the final review.

test('abstract: Abstract Week always has at least one world that is not round', () => {
  let none = 0;
  for (let i = 0; i < 200; i++) {
    const day = generateDay(addDays(CONTENT.newFrom, i), CONTENT, { modifier: 'm-abstract-week' });
    if (!day.some(isAbs)) none++;
  }
  assertEq(none, 0);
});

test('abstract: a worse line keys on a tag only the fact it names provides', () => {
  const all = ['worlds', 'skies', 'quirks', 'life', 'twists'].flatMap(k => CONTENT[k]);
  const providers = tag => all.filter(f => (f.tags || []).includes(tag)).map(f => f.id);
  const drift = all.find(f => f.id === 'qr-drift'), heat = all.find(f => f.id === 'qk-heat-tiles');
  for (const [frag, word, owner] of [[drift, 'whistles', 'qr-whistles'], [heat, 'echoes', 'qk-echoes']]) {
    for (const [tag, line] of Object.entries(frag.aggravates)) {
      if (!line.toLowerCase().includes(word)) continue;
      assertEq(JSON.stringify(providers(tag)), JSON.stringify([owner]), `${frag.id} worse line on '${tag}'`);
    }
  }
});

test('oddities: fragments stay off worlds they contradict', () => {
  const get = id => ['quirks', 'twists'].flatMap(k => CONTENT[k]).find(f => f.id === id);
  const offOn = (id, tags) => { const f = get(id); for (const t of tags) assert((f.excludes || []).includes(t) || (f.requiresAny && !f.requiresAny.includes(t)), `${id} can land on '${t}'`); };
  offOn('qo-lighthouse', ['ocean']);
  offOn('t-surprise-party', ['gas', 'ocean']);
  offOn('t-good-neighbour', ['gas', 'ocean']);
  offOn('t-long-day', ['tidally-locked']);
  offOn('t-wrong-season', ['ice', 'heat', 'gas']);
  assert(!(get('qo-heavy-hats').tags || []).includes('fragile'), 'heavy hats do not make your gear brittle');
});

// From the second review: diaries from newFrom on (every world, not only abstract ones).
const fragOf = id => byId.get(id);
// The fragment as that round saw it (rewrites apply from rewriteFrom on).
const roundIds = new WeakMap();
const fragIn = (p, id) => {
  const c = roundContent(p.key);
  if (!roundIds.has(c)) roundIds.set(c, new Map(['worlds', 'skies', 'quirks', 'life', 'twists'].flatMap(k => c[k]).map(f => [f.id, f])));
  return roundIds.get(c).get(id);
};
const fatal = planets.filter(p => !p.fate.survived && p.fate.day > 60);

test('diary: a killer\'s warnings come in the last weeks before it strikes', () => {
  for (const p of fatal) {
    const cause = fragOf(p.fate.causeId);
    if (!cause || !cause.omens) continue;
    const omens = p.fate.log.filter(e => e.tone === 'omen' && cause.omens.some(o => e.text.startsWith(o.split('{')[0].slice(0, 30))));
    if (omens.length) assert(p.fate.day - omens[0].day <= 70, `${p.key}: first warning ${p.fate.day - omens[0].day} days before the end`);
  }
});

test('diary: a danger you live through shows how you got through it', () => {
  let n = 0;
  for (const p of planets) {
    if (!p.fate.survived || !p.fate.explain) continue;
    const omenLines = p.fate.log.filter(e => e.tone === 'omen');
    const last = omenLines[omenLines.length - 1];
    const owner = last && p.fragments.map(fragOf).find(f => f && (f.omens || []).some(o => last.text.startsWith(o.split('{')[0].slice(0, 30))));
    if (!owner || !owner.escape) continue;
    // A warning in a survived year, from a danger with an escape, is followed by a close call or a rescue.
    assert(p.fate.log.some(e => (e.tone === 'close' || e.tone === 'rescue') && e.day > last.day), `${p.key}: warning on day ${last.day} never resolved`);
    n++;
  }
  assert(n > 100, `only ${n} survived years with warnings`);
});

test('diary: a twist that saves you gets its own line', () => {
  let n = 0;
  for (const p of planets) {
    const t = p.twist && fragOf(p.twist);
    if (!t || !t.saves || !t.log || t.omens) continue;
    n++;
    assert(p.fate.log.some(e => e.tone === 'twist'), `${p.key}: ${t.id} never shown`);
  }
  assert(n > 20, `only ${n} saving twists`);
});

test('diary: a reveal about the year so far comes after the middle of it', () => {
  for (const p of planets) {
    const t = p.twist && fragOf(p.twist);
    if (!t || !t.late) continue;
    const e = p.fate.log.find(x => x.tone === 'twist');
    if (e && p.fate.day > 200) assert(e.day >= p.fate.day * 0.5, `${p.key}: ${t.id} on day ${e.day}`);
  }
});

test('diary: long stretches with nothing in them are rare', () => {
  let long = 0, years = 0;
  for (const p of planets) {
    if (p.fate.day < 200) continue;
    years++;
    const days = p.fate.log.map(e => e.day);
    if (days.some((d, i) => i && d - days[i - 1] > 120)) long++;
  }
  assert(long / years < 0.1, `${long}/${years} years have a gap of over four months`);
});

test('diary: an old injury comes back to haunt the death it set up', () => {
  let n = 0;
  for (const p of fatal) {
    const cause = fragIn(p, p.fate.causeId);
    if (!cause || !cause.hurt || !p.fate.log.some(e => e.tone === 'scar') || cause.omens.length < 2) continue;
    n++;
    assert(p.fate.log.some(e => e.text === cause.hurt), `${p.key}: no hurt line for ${cause.id}`);
  }
  assert(n > 5, `only ${n} injured deaths`);
});

test('abstract: nicknames come from the shape, never from a quirk', () => {
  const words = new Map(ABSTRACT_TAGS.map(t => [t, CONTENT.names.byTag[t] || []]));
  const others = Object.entries(CONTENT.names.byTag).filter(([t]) => !words.has(t)).flatMap(([, w]) => w);
  for (const p of planets.filter(isAbs)) {
    const own = p.tags.filter(t => words.has(t)).flatMap(t => words.get(t));
    // The nickname's word: "Crease Landing", "Old Crease", "Port Crease", "Creasehome".
    const word = p.name.replace(/^(Old|Port) /, '').split(' ')[0].replace(/home$/, '');
    if (others.includes(word) && !own.includes(word)) assert(false, `${p.key}: ${p.name}`);
  }
});

test('abstract: every abstract world is named for its shape, never an alien name', () => {
  for (const p of planets.filter(isAbs)) {
    const own = p.tags.filter(t => ABSTRACT_TAGS.includes(t)).flatMap(t => CONTENT.names.byTag[t] || []);
    const word = p.name.replace(/^(Old|Port) /, '').split(' ')[0].replace(/home$/, '');
    assert(own.includes(word), `${p.key}: ${p.name}`);
    assert(!/^(\w+) \1$/.test(p.name), `${p.key}: ${p.name} repeats itself`);
  }
});

test('abstract: every world wears each of its looks', () => {
  for (const w of liveWorlds.filter(w => w.visual.variants)) {
    const looks = new Set(planets.filter(p => p.world === w.id).map(p => JSON.stringify(p.visual.palette)));
    assert(looks.size >= w.visual.variants.length, `${w.id}: ${looks.size} looks`);
  }
});

test('wonders: before wondersFrom nothing new and the old cube; from it, the cube is retired', () => {
  const NEW = id => /^(w-puzzle|w-hulk|w-topiary|w-compass|w-carcass|w-cheese|w-flesh|w-dino)$/.test(id);
  for (let i = 1; i <= 400; i++) {
    for (const p of generateDay(addDays(CONTENT.wondersFrom, -i))) {
      assert(!NEW(p.world), `${p.key}: ${p.world} before wondersFrom`);
      assert(!p.fragments.some(f => byId.get(f) && byId.get(f).wonders), `${p.key}: wonders fragment before wondersFrom`);
    }
  }
  for (let i = 0; i < 200; i++) {
    for (const p of generateDay(addDays(CONTENT.wondersFrom, i))) {
      assert(p.world !== 'w-cube', `${p.key}: retired cube`);
      assert(!p.fragments.some(f => byId.get(f) && byId.get(f).retired), `${p.key}: retired fragment`);
    }
  }
});
test('wonders: the dinosaur world is ordinary, not abstract, and turns up', () => {
  const dino = planets.filter(p => p.world === 'w-dino');
  assert(dino.length >= 15, `${dino.length} dinosaur planets in ${N} days`);
  assert(dino.every(p => !p.tags.includes('abstract')), 'dinosaurs are not abstract');
});
