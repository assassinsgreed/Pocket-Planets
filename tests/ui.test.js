import { test, assert, assertEq } from './harness.js';
import { slotForKey, isAdvanceKey, ownsKeys, isTyping } from '../js/ui/keys.js';

const key = (k, mods = {}) => ({ key: k, ctrlKey: false, metaKey: false, altKey: false, ...mods });

test('keys: 1-4 pick a slot, other keys and modified ones do not', () => {
  assertEq(['1', '2', '3', '4'].map(k => slotForKey(key(k))), [0, 1, 2, 3]);
  assertEq(slotForKey(key('5')), null);
  assertEq(slotForKey(key('0')), null);
  assertEq(slotForKey(key('1', { ctrlKey: true })), null);
  assertEq(slotForKey(key('2', { metaKey: true })), null);
});
test('keys: Space and Enter advance the diary, unmodified only', () => {
  assert(isAdvanceKey(key(' ')));
  assert(isAdvanceKey(key('Enter')));
  assert(!isAdvanceKey(key('a')));
  assert(!isAdvanceKey(key('Enter', { altKey: true })));
});
test('keys: buttons and fields keep their own Space/Enter', () => {
  const wrap = document.createElement('div');
  wrap.innerHTML = '<button><span id="k-in">x</span></button><input id="k-field"><p id="k-p">t</p><a href="#" id="k-a">a</a>';
  assert(ownsKeys(wrap.querySelector('#k-in')), 'inside a button');
  assert(ownsKeys(wrap.querySelector('#k-field')));
  assert(ownsKeys(wrap.querySelector('#k-a')));
  assert(!ownsKeys(wrap.querySelector('#k-p')));
  assert(!ownsKeys(null));
  assert(isTyping(wrap.querySelector('#k-field')));
  assert(!isTyping(wrap.querySelector('button')));
});

import { explainChips, explainSummary, luckLine, traitLine, KIND_NOUN } from '../js/ui/explain.js';
import { KINDS } from '../js/content/kinds.js';

const planet = (survived, explain, lines) => ({
  lines: lines || [
    { id: 'w', kind: 'world', text: 'w' }, { id: 's', kind: 'sky', text: 's', danger: 'harsh' },
    { id: 'q', kind: 'quirk', text: 'q' }, { id: 'l', kind: 'life', text: 'l', danger: 'lethal' },
    { id: 'h', kind: 'quirk', text: 'h', hidden: true },
  ],
  fate: { survived, explain },
});

test('explain: no fate.explain means no chips and no summary', () => {
  const p = planet(true, undefined);
  assertEq(explainChips(p, true).size, 0);
  assertEq(explainSummary(p), null);
  assertEq(luckLine(p), null);
});
test('explain: chips on the killer, the aggravator and the counter', () => {
  const p = planet(false, { killedBy: 'l', worsened: [{ danger: 'l', by: 'q' }], saved: [{ danger: 's', by: 'w' }], luck: null });
  const mine = explainChips(p, true);
  assertEq(mine.get('l'), [{ kind: 'killed', text: 'KILLED YOU' }]);
  assertEq(mine.get('q'), [{ kind: 'worse', text: 'MADE IT WORSE' }]);
  assertEq(mine.get('w'), [{ kind: 'saved', text: 'SAVED YOU' }]);
  assertEq(mine.get('s'), [{ kind: 'countered', text: 'COUNTERED' }]);
  assertEq(explainChips(p, false).get('l')[0].text, 'WOULD KILL YOU');
});
test('explain: bonds chip the creature and the fact that tipped it', () => {
  const p = planet(true, { killedBy: null, worsened: [], saved: [], luck: null, bonds: [{ creature: 'l', way: 'friend', by: 'q' }] });
  assertEq(explainChips(p, true).get('l'), [{ kind: 'friend', text: 'BEFRIENDED YOU' }]);
  assertEq(explainChips(p, true).get('q'), [{ kind: 'won', text: 'WON IT OVER' }]);
  assertEq(explainChips(p, false).get('l')[0].text, 'WOULD BEFRIEND YOU');
  const foe = planet(false, { killedBy: 'l', worsened: [], saved: [], luck: null, bonds: [{ creature: 'l', way: 'foe', by: null }] });
  assertEq(explainChips(foe, true).get('l').map(c => c.text), ['KILLED YOU', 'FELL OUT WITH YOU']);
});
test('explain: a fact gets each chip once', () => {
  const p = planet(true, { killedBy: null, worsened: [], saved: [{ danger: 's', by: 'w' }, { danger: 'l', by: 'w' }], luck: null });
  assertEq(explainChips(p, true).get('w').length, 1);
});
test('explain: summaries name the kind of fact', () => {
  assertEq(explainSummary(planet(false, { killedBy: 'l', worsened: [{ danger: 'l', by: 'q' }, { danger: 'l', by: 'h' }], saved: [], luck: null })),
    'What killed you: the local life, made worse by a local quirk and a quirk you found.');
  assertEq(explainSummary(planet(true, { killedBy: null, worsened: [], saved: [{ danger: 's', by: 'w' }, { danger: 'l', by: 'l' }], luck: null })),
    'What saved you: the world itself and the local life.');
  assertEq(explainSummary(planet(true, { killedBy: null, worsened: [], saved: [], luck: null }, [{ id: 'w', kind: 'world', text: 'w' }])),
    'Nothing here was out to get you.');
  assertEq(explainSummary(planet(true, { killedBy: null, worsened: [], saved: [], luck: 'lucky' })), null);
});
test('explain: a trait chips the danger it touched and the why panel says what it did', () => {
  const guarded = planet(true, { killedBy: null, worsened: [], saved: [{ danger: 'l', by: 'trait:green-thumb' }], luck: null, traits: [{ id: 'green-thumb', effect: 'guard', danger: 'l' }] });
  assertEq(explainChips(guarded, true).get('l'), [{ kind: 'countered', text: 'GREEN THUMB SAW IT OFF' }]);
  assertEq(explainChips(guarded, false).get('l')[0].text, 'GREEN THUMB WOULD SEE IT OFF');
  assert(!explainChips(guarded, true).has('trait:green-thumb'), 'no chip on a fact that does not exist');
  assertEq(explainSummary(guarded), null);
  assertEq(traitLine(guarded), 'Green Thumb saw you through the local life.');
  // A danger with kinds is named by the kind the trait touched (no "trait", no "the world itself").
  const sporeLines = [{ id: 's-spore-haze', kind: 'sky', text: 's', danger: 'harsh' }, { id: 'q-glass-pollen', kind: 'quirk', text: 'q', danger: 'harsh' }];
  assertEq(traitLine(planet(true, { killedBy: null, worsened: [], saved: [{ danger: 's-spore-haze', by: 'trait:green-thumb' }], luck: null }, sporeLines)), 'Green Thumb saw you through the spores.');
  assertEq(traitLine(planet(false, { killedBy: 'q-glass-pollen', worsened: [{ danger: 'q-glass-pollen', by: 'trait:hay-fever' }], saved: [], luck: null }, sporeLines)), 'Hay Fever made the pollen worse.');
  assertEq(traitLine(planet(false, { killedBy: 'q-glass-pollen', worsened: [{ danger: 'q-glass-pollen', by: 'trait:hay-fever' }], saved: [], luck: null }, sporeLines), { traitName: () => null }), 'Something about you made the pollen worse.');
  const exposed = planet(false, { killedBy: 's', worsened: [{ danger: 's', by: 'trait:hay-fever' }, { danger: 's', by: 'q' }], saved: [], luck: null });
  assertEq(explainChips(exposed, true).get('s').map(c => c.text), ['KILLED YOU', 'HAY FEVER MADE IT WORSE']);
  assertEq(explainSummary(exposed), 'What killed you: the sky, made worse by a local quirk.');
  assertEq(traitLine(exposed), 'Hay Fever made the sky worse.');
  // Endless hides a trait not yet learned.
  assertEq(explainChips(exposed, false, { traitName: () => null }).get('s')[1].text, 'A TRAIT MAKES IT WORSE');
  const risky = planet(false, { killedBy: 's', worsened: [], saved: [], luck: null, traits: [{ id: 'homesick', effect: 'risk', danger: 's' }] });
  assertEq(traitLine(risky), 'Absorbed in Plants pushed your luck too far.');
  assertEq(traitLine(planet(true, { killedBy: null, worsened: [], saved: [], luck: null, traits: [{ id: 'patient', effect: 'risk', danger: 's' }] })), 'Greenhouse Habits kept bad luck at bay.');
  assertEq(traitLine(planet(true, { killedBy: null, worsened: [], saved: [], luck: null })), null);
  assertEq(traitLine(planet(true, undefined)), null);
});
test('explain: every danger kind has a name for the why panel', () => {
  for (const ks of Object.values(KINDS)) for (const k of ks) assert(KIND_NOUN[k], `no name for kind ${k}`);
});
test('explain: luck lines', () => {
  assert(/^Luck was on your side/.test(luckLine(planet(true, { killedBy: null, worsened: [], saved: [], luck: 'lucky' }))));
  assert(/^Bad luck/.test(luckLine(planet(false, { killedBy: 's', worsened: [], saved: [], luck: 'unlucky' }))));
});
test('explain: a save with no known fact (by: null) is handled', () => {
  const p = planet(true, { killedBy: null, worsened: [], saved: [{ danger: 's', by: null }], luck: null });
  assertEq(explainChips(p, true).get('s'), [{ kind: 'countered', text: 'COUNTERED' }]);
  assertEq(explainChips(p, true).has(null), false);
  assertEq(explainSummary(p), 'Something here kept the danger off you.');
});

import { codexGoals, threadHint } from '../js/codex.js';
import { CONTENT } from '../js/content/index.js';

const mini = {
  threads: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }, { id: 'c', title: 'C' }],
  codex: [
    { id: 'a-1', thread: 'a', order: 1 }, { id: 'a-2', thread: 'a', order: 2 },
    { id: 'b-1', thread: 'b', order: 1 },
    { id: 'c-2', thread: 'c', order: 2 }, { id: 'c-1', thread: 'c', order: 1 },
  ],
  worlds: [{ id: 'w', lore: '#a', tags: ['frozen', 'ice'] }],
  skies: [],
  quirks: [{ id: 'q1', lore: '#a', requiresAny: ['volcanic', 'lava'] }, { id: 'q2', lore: '#a', requires: ['frozen'] }, { id: 'q3', lore: 'c-1' }],
  life: [],
  twists: [{ id: 't1', lore: '#b' }, { id: 't2', lore: '#b', requires: ['breathable'] }],
};
test('codex goals: one per thread with a locked entry, pointing at the next one', () => {
  const goals = codexGoals(mini, ['a-1', 'b-1']);
  assertEq(goals.map(g => [g.thread, g.next, g.got, g.known]), [['a', 'a-2', 1, true], ['c', 'c-1', 0, false]]);
});
test('codex goals: hints come from where the thread\'s fragments live', () => {
  assertEq(threadHint('a', mini), 'Look on frozen worlds or volcanic worlds. It often turns up in a planet\'s quirks.');
  assertEq(threadHint('b', mini), 'It often comes out as a twist, after landing.', 'unknown tags make no place');
  assertEq(threadHint('c', mini), 'It often turns up in a planet\'s quirks.', 'entry-id links count');
  assertEq(threadHint('nope', mini), null);
});
test('codex goals: every thread in the real content has a hint', () => {
  const goals = codexGoals(CONTENT, []);
  assertEq(goals.length, CONTENT.threads.length);
  for (const g of goals) assert(g.hint && g.hint.length < 140, `${g.thread}: ${g.hint}`);
});

import { drawShareCard, shareCardBlob, CARD_ROW } from '../js/sharecard.js';
test('share card: draws a chunky PNG of the result', async () => {
  const r = { dayNo: 3, survived: false, deathDay: 121, streak: 2, modifier: 'A Very Long Modifier Title Indeed', site: 'x.io' };
  const c = await drawShareCard(r);
  // no planet: a compact card, and it only grows for the rows it has
  assertEq([c.width, c.height], [864, 584]);
  const short = await drawShareCard({ dayNo: 3, survived: true, deathDay: null, streak: 0 });
  assert(short.height < c.height, 'no modifier or site: a shorter card');
  const px = c.getContext('2d').getImageData(0, 0, 864, 584).data;
  // scaled 4x without smoothing: every 4x4 block is one colour
  for (const [x, y] of [[48, 88], [200, 200], [600, 300], [800, 500]]) {
    const at = (dx, dy) => px.slice(((y + dy) * 864 + x + dx) * 4, ((y + dy) * 864 + x + dx) * 4 + 4).join();
    assertEq(at(3, 3), at(0, 0), `block at ${x},${y}`);
  }
  const blob = await shareCardBlob(r);
  assertEq(blob.type, 'image/png');
  assert(blob.size > 1000);
});
test('share card: a block for each month, green to the death, red on it', async () => {
  const c = await drawShareCard({ dayNo: 3, survived: false, deathDay: 121, streak: 0 });
  const g = c.getContext('2d');
  const cell = i => Array.from(g.getImageData((CARD_ROW.x + i * CARD_ROW.step + 2) * 4, (CARD_ROW.y + 2) * 4, 1, 1).data.slice(0, 3)).join();
  assertEq([cell(0), cell(3), cell(4)], ['125,255,155', '255,107,122', '42,35,80']);
});

import { synth, SOUND_NAMES, RATE } from '../js/audio.js';
test('audio: every sound is short, bounded and bit-crushed', () => {
  assert(SOUND_NAMES.length >= 7);
  for (const name of ['select', 'blip', 'land', 'survive', 'death', 'codex', 'modifier']) {
    const s = synth(name);
    assert(s && s.length > 0 && s.length < RATE * 1.2, `${name} length`);
    const levels = new Set(s);
    assert(levels.size <= 15, `${name} has ${levels.size} levels`);
    assert([...s].every(v => Number.isFinite(v) && Math.abs(v) <= 1), `${name} bounded`);
    assert([...s].some(v => v !== 0), `${name} not silent`);
  }
  assertEq(synth('nope'), null);
  assertEq([...synth('death')].join(), [...synth('death')].join(), 'deterministic');
});
test('codex goals: the frontier thread points at its new worlds', () => {
  const g = codexGoals(CONTENT, []).find(x => x.thread === 'before');
  assert(g, 'thread present');
  assert(/Look on /.test(g.hint), g.hint);
});

import { orbitOrder, orbitLayout, tiltedLayout, orbitPositions, ringPath, toView, systemShape, SUNS, LAPS, startAngle, TILT, ELEVATION_MIN, ELEVATION_MAX } from '../js/ui/orbits.js';
test('orbits: hottest planet nearest the sun, ties by slot', () => {
  const ps = [10, 60, -30, 20].map(tempC => ({ stats: { tempC } }));
  assertEq(orbitOrder(ps), [1, 3, 0, 2]);
  assertEq(orbitOrder([10, 60, -30, 60].map(tempC => ({ stats: { tempC } }))), [1, 3, 0, 2]);
});
test('orbits: slow, inner rings faster; planets start a quarter-turn apart', () => {
  assertEq(LAPS.length, 4);
  assert(LAPS[0] >= 90, 'slow');
  for (let k = 1; k < 4; k++) assert(LAPS[k] > LAPS[k - 1], `ring ${k} slower than ring ${k - 1}`);
  const a0 = startAngle('2026-12-17');
  assert(Number.isFinite(a0) && a0 === startAngle('2026-12-17'), 'seeded');
  const L = orbitLayout(412);
  const ang = p => Math.atan2((p.y - L.cy) / L.tilt, p.x - L.cx);
  const ps = orbitPositions(L, a0, 0);
  for (let k = 1; k < 4; k++) {
    const d = ((ang(ps[k]) - ang(ps[k - 1])) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    assert(Math.abs(d - Math.PI / 2) < 1e-6, `ring ${k} a quarter-turn on`);
  }
});
test('orbits: every planet stays in the map and, seen from above, clear of the sun, all the time', () => {
  const a0 = startAngle('2026-12-17');
  for (const width of [300, 360, 412, 560, 720, 1000]) for (const day of ['round', 1, 2, 3, 4, 5, 6]) {
    const L = day === 'round' ? orbitLayout(width) : orbitLayout(width, systemShape(`2026-11-${day}`));
    assert(L.planetR * 2 >= 44, `${width}: tap target`);
    assert(L.w <= width, `${width}: fits`);
    for (let s = 0; s < 600; s++) {
      const ps = orbitPositions(L, a0, s * 1.5);
      assertEq(ps.length, 4);
      ps.forEach((p, i) => {
        const r = L.planetR;
        assert(p.depth >= 0 && p.depth <= 1, 'depth');
        assert(p.x - r >= 0 && p.x + r <= L.w && p.y - r >= 0 && p.y + r <= L.h, `${width}: planet ${i} out of the map`);
        assert(Math.hypot(p.x - L.cx, (p.y - L.cy) / L.tilt) >= L.sunR + r + 2, `${width}: planet ${i} touches the sun`);
      });
    }
  }
});
test('orbits: each day its own shapes and sun; orbits never cross; planets hurry near the sun', () => {
  const shapes = Array.from({ length: 60 }, (_, d) => systemShape(`2026-12-${d}`));
  assertEq(JSON.stringify(systemShape('2026-12-18')), JSON.stringify(systemShape('2026-12-18')), 'seeded');
  const kinds = new Set(shapes.map(s => s.sun.kind));
  assert(kinds.size >= 4, `sun kinds: ${[...kinds]}`);
  assert(shapes.some(s => s.sun.spots.length) && shapes.some(s => !s.sun.spots.length), 'spots some days');
  assert(new Set(shapes.map(s => s.sun.size.toFixed(2))).size > 20, 'sizes vary');
  for (const s of shapes) assert(SUNS.some(k => k.kind === s.sun.kind && s.sun.size >= k.size[0] && s.sun.size <= k.size[1]), 'size in range');
  for (const width of [300, 412, 720, 1000]) {
    let oval = 0;
    for (const shape of shapes) {
      const L = orbitLayout(width, shape);
      if (Math.min(...L.orbits.map(o => o.e)) > 0.15) oval++;
      const rAt = ({ a, e, peri }, phi) => a * (1 - e * e) / (1 + e * Math.cos(phi - peri));
      L.orbits.forEach((o, k) => {
        assert(o.e >= 0 && o.e <= 0.6, `${width}: e ${o.e}`);
        // (On the narrowest maps even round rings sit closer than that: there, only no crossing.)
        const need = L.planetR * 0.5 * 3 <= orbitLayout(width).radii[3] - orbitLayout(width).radii[0] ? L.planetR * 0.35 : 0;
        if (k) for (let phi = 0; phi < 2 * Math.PI; phi += 0.01) {
          assert(rAt(o, phi) - rAt(L.orbits[k - 1], phi) >= need - 1e-6, `${width}: orbits ${k - 1} and ${k} too close at ${phi.toFixed(2)}`);
        }
      });
      // The ring drawn is the path the planet takes.
      assert(offRing(L, 2, 0.7, 40) < 1, `${width}: the planet is off its ring`);
    }
    if (width >= 720) assert(oval > shapes.length / 2, `${width}: most days have clearly oval orbits (${oval})`);
  }
  // Kepler: quicker at the nearest point than the farthest.
  const L = orbitLayout(1000, { ...systemShape('x'), ecc: [0.45, 0.45, 0.45, 0.45] });
  const o = L.orbits[3], speedAt = t => { const [a, b] = [t, t + 0.01].map(s => orbitPositions(L, 0, s)[3]); return Math.hypot((b.x - a.x), (b.y - a.y) / L.tilt); };
  const at = []; for (let t = 0; t < LAPS[3]; t += 0.5) at.push({ t, d: Math.hypot(orbitPositions(L, 0, t)[3].x - L.cx, (orbitPositions(L, 0, t)[3].y - L.cy) / L.tilt) });
  at.sort((a, b) => a.d - b.d);
  assert(o.e > 0.2, `eccentric enough to tell: ${o.e}`);
  assert(speedAt(at[0].t) > speedAt(at[at.length - 1].t) * 1.1, 'hurries near the sun');
});
// How far ring k's planet, `seconds` in, is from the ring as drawn (px).
function offRing(V, k, a0, seconds) {
  const p = orbitPositions(V, a0, seconds)[k];
  const pts = [...ringPath(V, k, a0, 720).matchAll(/[ML]([-\d.]+) ([-\d.]+)/g)].map(m => [+m[1], +m[2]]);
  return Math.min(...pts.map(([x, y], i) => {       // to the nearest segment
    const [x2, y2] = pts[(i + 1) % pts.length], dx = x2 - x, dy = y2 - y;
    const t = Math.max(0, Math.min(1, ((p.x - x) * dx + (p.y - y) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x + t * dx - p.x, y + t * dy - p.y);
  }));
}
test('orbits: tipped any way, the system stays in the map and clear of the sun from above', () => {
  const a0 = startAngle('2026-12-18');
  for (const width of [300, 412, 720, 1000]) for (const day of ['round', 7, 8, 9]) {
    const L = day === 'round' ? orbitLayout(width) : orbitLayout(width, systemShape(`2026-11-${day}`));
    const same = tiltedLayout(L, Math.asin(TILT));
    assertEq(same.radii.map(r => r.toFixed(6)), L.radii.map(r => r.toFixed(6)), `${width}: the start is the plain layout`);
    assert(Math.abs(same.perspective - 0.15) < 1e-9, 'start perspective');
    assertEq(tiltedLayout(L, -5).elevation, ELEVATION_MIN, 'no flatter than the minimum');
    assertEq(tiltedLayout(L, 5).elevation, ELEVATION_MAX, 'no steeper than straight down');
    for (let e = ELEVATION_MIN; e <= ELEVATION_MAX + 1e-9; e += 0.1) {
      const V = tiltedLayout(L, e);
      assertEq([V.w, V.h], [L.w, L.h], 'the map keeps its size');
      for (let s = 0; s < 200; s++) {
        orbitPositions(V, a0, s * 4.5).forEach((p, i) => {
          const r = V.planetR;
          assert(p.x - r >= 0 && p.x + r <= V.w && p.y - r >= 0 && p.y + r <= V.h, `${width}@${e.toFixed(1)}: planet ${i} out of the map`);
          assert(Math.hypot(p.x - V.cx, (p.y - V.cy) / V.tilt) >= V.sunR + r + 2, `${width}@${e.toFixed(1)}: planet ${i} touches the sun`);
        });
      }
      // The rings drawn are the planets' paths; ships, carried as planets are, keep clear of them.
      assert(offRing(V, 3, a0, 33) < 1, `${width}@${e.toFixed(1)}: off its ring`);
      const [p0] = orbitPositions(L, a0, 50), [q0] = orbitPositions(V, a0, 50), q = toView(L, V, p0.x, p0.y);
      assert(Math.hypot(q.x - q0.x, q.y - q0.y) < 1e-6, `${width}@${e.toFixed(1)}: toView carries a planet to its place`);
    }
  }
});

import { mountSolarMap } from '../js/ui/solar.js';
test('solar map: four numbered planet buttons; a tap chooses and tells; destroy cleans up', () => {
  const box = document.createElement('div');
  box.style.width = '600px';
  document.body.append(box);
  const planets = [10, 60, -30, 20].map((tempC, i) => ({ name: `P${i}`, stats: { tempC } }));
  let unmounted = 0;
  const chosen = [];
  const map = mountSolarMap(box, planets, { mount: () => () => unmounted++, seed: 'x', onSelect: i => chosen.push(i) });
  const btns = box.querySelectorAll('.orbit-planet');
  assertEq(btns.length, 4);
  assertEq(btns[0].getAttribute('aria-label'), 'Planet I: P0');
  assertEq([...btns].map(b => b.querySelector('.orbit-name').textContent), ['I', 'II', 'III', 'IV']);
  assert(!box.querySelector('.solar-panel'), 'no panel of its own');
  btns[2].click();
  assertEq(chosen, [2]);
  assertEq(btns[2].getAttribute('aria-pressed'), 'true');
  assertEq(btns[0].getAttribute('aria-pressed'), 'false');
  assert(box.querySelector('.ring.chosen'), 'its ring is marked');
  map.select(1);
  assertEq(chosen, [2], 'select() from outside does not tell');
  assertEq(map.selected, 1);
  assertEq(btns[1].getAttribute('aria-pressed'), 'true');
  assert(box.querySelector('.solar-map').style.width, 'laid out');
  map.destroy();
  assertEq(unmounted, 4);
  assertEq(box.childNodes.length, 0);
  box.remove();
});

import { pollShares } from '../js/ui/poll.js';
import { cardRow, POLL_LOST } from '../js/ui/cards.js';
const settle = () => new Promise(r => setTimeout(r, 0));

test('poll: shares are percentages of the counts', async () => {
  assertEq(await pollShares({ yourSlot: 0, load: async () => [491, 144, 362, 207] }), { pct: [41, 12, 30, 17], total: 1204 });
});
test('poll: shares count you in when all zero; a failure rejects', async () => {
  assertEq(await pollShares({ yourSlot: 3, load: () => [0, 0, 0, 0] }), { pct: [0, 0, 0, 100], total: 1 });
  let failed = false;
  try { await pollShares({ yourSlot: 1, load: async () => { throw new Error('429'); } }); } catch { failed = true; }
  assert(failed, 'rejects');
});

const rowPlanets = [10, 60, -30, 20].map((tempC, i) => ({ name: `Planet ${'ABCD'[i]}`, stats: { tempC, gravity: 1, dayHours: 20 }, fate: { survived: i === 3 }, rare: i === 2 ? { id: 'r' } : null }));
const rowCanvas = () => document.createElement('canvas');
test('cards: four named cards, no temperature, select moves aria-pressed', () => {
  const seen = [];
  const row = cardRow(rowPlanets, { canvas: rowCanvas, onSelect: i => seen.push(i) });
  const cards = row.el.querySelectorAll('.pcard');
  assertEq(cards.length, 4);
  assertEq([...cards].map(c => c.querySelector('.cname').textContent), ['Planet A', 'Planet B', 'Planet C', 'Planet D']);
  assertEq([...cards].map(c => c.querySelector('.cnum').textContent), ['I', 'II', 'III', 'IV']);
  assert(!/°C|-30|60 /.test(row.el.textContent), 'no temperature on the cards');
  assertEq(cards[0].getAttribute('aria-pressed'), 'true');
  cards[2].click();
  assertEq(seen, [2]);
  assertEq(row.selected, 2);
  assertEq([...cards].map(c => c.getAttribute('aria-pressed')), ['false', 'false', 'true', 'false']);
  assertEq(cards[2].querySelectorAll('.spark').length, 4, 'a rare card sparkles');
  row.select(1);
  assertEq(cards[1].getAttribute('aria-pressed'), 'true');
});
test('cards: before the pick no fate or poll shows', () => {
  const row = cardRow(rowPlanets, { canvas: rowCanvas });
  assert(!row.el.querySelector('.cfate, .cpoll, .px-flag'), 'nothing of the fate');
  assert(!/LIVED|DIED|survived|died/.test(row.el.textContent + [...row.el.querySelectorAll('.pcard')].map(c => c.getAttribute('aria-label')).join()), 'no fate words');
});
test('cards: poll loading, shares and lost', () => {
  const row = cardRow(rowPlanets, { canvas: rowCanvas, reveal: { picked: 1 }, selected: 1 });
  const cards = row.el.querySelectorAll('.pcard');
  assertEq([...cards].map(c => c.querySelector('.cfate').textContent), ['DIED', 'DIED', 'DIED', 'LIVED']);
  assert(cards[1].querySelector('.px-flag') && cards[1].classList.contains('mine'), 'your flag');
  assert(!cards[0].querySelector('.px-flag'));
  row.setPoll('loading');
  assertEq([...cards].map(c => c.querySelector('.cpoll').textContent), ['…', '…', '…', '…']);
  row.setPoll({ pct: [41, 12, 30, 17] });
  assertEq([...cards].map(c => c.querySelector('.cpct').textContent), ['41%', '12%', '30%', '17%']);
  assertEq(cards[0].querySelector('.cbar-fill').style.width, '41%');
  assert(row.el.querySelector('.card-poll-lost').hidden);
  row.setPoll('lost');
  assert(!row.el.querySelector('.cbar'), 'no broken bars');
  assert(!row.el.querySelector('.card-poll-lost').hidden);
  assertEq(row.el.querySelector('.card-poll-lost').textContent, POLL_LOST);
});

import { renderRegister } from '../js/ui/register.js';
import { openAlbum } from '../js/ui/album.js';
const grouped = (entries) => ({
  found: entries.length, total: 9,
  groups: [
    { kind: 'world', label: 'WORLDS', found: 0, total: 4, entries: [] },
    { kind: 'twist', label: 'TWISTS', found: entries.length, total: 5, entries },
  ],
});
const egg = { id: 't-moon-egg', num: 31, text: 'the moon hatched, and the hatchling came down for its first meal: you.', name: 'Vessa', date: '2026-12-04', day: 301, mode: 'daily', count: 2, seq: 1 };
test('register view: heading, groups and unrecorded counts', () => {
  const t = renderRegister(grouped([egg])).textContent;
  for (const s of ['INCIDENT REGISTER · 1/9', 'TWISTS 1/5', 'WORLDS 0/4', '#031', 'Day 301 · Vessa', '×2', egg.text, '4 DEC 2026', '4 unrecorded']) assert(t.includes(s), s);
});
test('register view: unrecorded deaths are locked like the Codex', () => {
  const locked = [...renderRegister(grouped([egg])).querySelectorAll('.incident.locked')];
  assertEq(locked.length, 2);
  assert(locked.every(l => l.querySelector('.t').textContent.startsWith('???') && l.textContent.includes('▒▒▒▒')));
  assert(locked[0].querySelector('.times').textContent === '×4', locked[0].textContent);
});
test('register view: a single death shows no count; empty register says how to fill it', () => {
  assert(!renderRegister(grouped([{ ...egg, count: 1 }])).querySelector('.incident:not(.locked) .times'));
  assert(renderRegister(grouped([])).textContent.includes('Die somewhere new'));
});
test('album: tabs switch between planets and incidents', () => {
  const modal = document.createElement('dialog');
  document.body.append(modal);
  try {
    openAlbum(modal, [], grouped([egg]), { tab: 'incidents' });
    const tab = name => [...modal.querySelectorAll('[role="tab"]')].find(b => b.textContent === name);
    assertEq(tab('Incidents').getAttribute('aria-selected'), 'true');
    assert(modal.textContent.includes('INCIDENT REGISTER'));
    tab('Planets').click();
    assertEq(tab('Planets').getAttribute('aria-selected'), 'true');
    assert(modal.textContent.includes('PLANETS PLAYED · 0'));
    assertEq(modal.querySelector('[role="tablist"]').getAttribute('aria-label'), 'Records');
    assert(!modal.textContent.includes('INCIDENT REGISTER'));
  } finally { modal.close(); modal.remove(); }
});
test('album: a Codex tab when given one; tabs and ✕ share the pinned header, no Close button', () => {
  const modal = document.createElement('dialog');
  document.body.append(modal);
  try {
    const codex = () => [Object.assign(document.createElement('h2'), { textContent: 'CODEX · 0/3' })];
    openAlbum(modal, [], grouped([egg]), { tab: 'codex', codex });
    const tab = name => [...modal.querySelectorAll('[role="tab"]')].find(b => b.textContent === name);
    assertEq(tab('Codex').getAttribute('aria-selected'), 'true');
    assert(modal.textContent.includes('CODEX · 0/3'));
    for (const name of ['Planets', 'Incidents', 'Codex']) {
      tab(name).click();
      const head = modal.querySelector('.modal-head');
      assert(head.querySelector('[role="tablist"]') && head.querySelector('.modal-close'), name);
      assert(![...modal.querySelectorAll('button')].some(b => b.textContent === 'Close'), name);
    }
    modal.close();
    openAlbum(modal, [], grouped([egg]));
    assert(!tab('Codex'), 'no codex tab without a codex');
  } finally { modal.close(); modal.remove(); }
});
test('register view: the new incident is starred and marked', () => {
  const el = renderRegister(grouped([egg]), { highlight: 't-moon-egg' });
  const row = el.querySelector('.incident.new');
  assert(row, 'marked');
  assert(row.textContent.startsWith('★ #031'), row.textContent);
  assert(!renderRegister(grouped([egg])).querySelector('.incident.new'));
});
test('register view: groups start folded; a new incident opens its group only', () => {
  const shut = [...renderRegister(grouped([egg])).querySelectorAll('details')];
  assertEq(shut.length, 2);
  assert(shut.every(d => !d.open));
  const [worlds, twists] = renderRegister(grouped([egg]), { highlight: 't-moon-egg' }).querySelectorAll('details');
  assert(!worlds.open && twists.open);
  assert(twists.querySelector('summary').textContent.startsWith('★ TWISTS'));
});
test('album: a ✕ closes it from every view', () => {
  const modal = document.createElement('dialog');
  document.body.append(modal);
  try {
    openAlbum(modal, [], grouped([egg]), { tab: 'incidents' });
    const x = modal.querySelector('.modal-close');
    assert(x && x.getAttribute('aria-label') === 'Close');
    x.click();
    assert(!modal.open);
  } finally { modal.close(); modal.remove(); }
});

import { sparkles, rareBadge, rareTitle } from '../js/ui/rare.js';
test('rare: four twinkling sparkles, a badge, and a title', () => {
  const s = sparkles();
  assertEq(s.length, 4);
  assert(s.every(x => x.classList.contains('spark') && x.getAttribute('aria-hidden') === 'true'));
  assertEq(rareBadge().textContent, '★ RARE WORLD');
  assertEq(rareTitle({ id: 'rare-ark', title: 'The Ark That Never Left' }).textContent, 'The Ark That Never Left');
});
test('album: rare tiles are gold and the heading counts rare worlds', () => {
  const modal = document.createElement('dialog');
  document.body.append(modal);
  const e = (key, rare) => ({ key, name: key, date: '2026-12-22', mode: 'daily', round: null, slot: 0, visual: { seed: 1, palette: ['#000', '#444', '#888'] },
    stats: {}, survived: true, day: 365, line: 'x', modifier: null, rare, facts: [], log: [] });
  try {
    openAlbum(modal, [e('a', { id: 'rare-ark', title: 'The Ark That Never Left' }), e('b', null)], grouped([]), { rares: { found: 1, total: 12 } });
    assert(modal.textContent.includes('RARE WORLDS · 1/12'), modal.textContent);
    assert(modal.querySelector('[data-key="a"]').classList.contains('rare'));
    assert(!modal.querySelector('[data-key="b"]').classList.contains('rare'));
  } finally { modal.close(); modal.remove(); }
});
test('solar map: a rare world sparkles and says so', () => {
  const box = document.createElement('div');
  box.style.width = '600px';
  document.body.append(box);
  const planets = [10, 60, -30, 20].map((tempC, i) => ({ name: `P${i}`, stats: { tempC }, rare: i === 1 ? { id: 'rare-ark', title: 'T' } : null }));
  const map = mountSolarMap(box, planets, { mount: () => () => {}, seed: 'x' });
  try {
    const btns = box.querySelectorAll('.orbit-planet');
    assert(btns[1].classList.contains('rare'));
    assertEq(btns[1].querySelectorAll('.spark').length, 4);
    assertEq(btns[1].getAttribute('aria-label'), 'Planet II: P1, a rare world');
    assertEq(btns[0].querySelectorAll('.spark').length, 0);
  } finally { map.destroy(); box.remove(); }
});

// Synthetic pointer events, as a mouse would send them.
const pointer = (el, type, x, y) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'mouse', button: 0, clientX: x, clientY: y }));
test('solar map: dragging turns the system about the sun and chooses nothing; a tap still chooses', async () => {
  const box = document.createElement('div');
  box.style.width = '600px';
  document.body.append(box);
  const planets = [10, 60, -30, 20].map((tempC, i) => ({ name: `P${i}`, stats: { tempC } }));
  let chosen = null;
  const map = mountSolarMap(box, planets, { mount: () => () => {}, seed: 'x', moving: () => false, onSelect: i => { chosen = i; } });
  try {
    const el = box.querySelector('.solar-map'), btn = box.querySelectorAll('.orbit-planet')[0];
    const before = [...box.querySelectorAll('.orbit-planet')].map(b => b.style.transform);
    const r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    pointer(btn, 'pointerdown', x, y);
    for (let k = 1; k <= 5; k++) pointer(btn, 'pointermove', x + k * 12, y + k * 12);
    pointer(btn, 'pointerup', x + 60, y + 60);
    btn.click();
    await new Promise(res => setTimeout(res, 5));
    assertEq(chosen, null, 'the drag chose nothing');
    const after = [...box.querySelectorAll('.orbit-planet')].map(b => b.style.transform);
    assert(after.every((t, i) => t !== before[i]), 'every planet moved');
    assert(!el.classList.contains('turning'), 'done turning');
    pointer(btn, 'pointerdown', x, y); pointer(btn, 'pointerup', x + 2, y);
    btn.click();
    assertEq(chosen, 0, 'a tap that barely moves still chooses');
  } finally { map.destroy(); box.remove(); }
});

test('solar map: dragging up and down tips the system; the far side works the other way round', () => {
  const box = document.createElement('div');
  box.style.width = '600px';
  document.body.append(box);
  const planets = [10, 60, -30, 20].map((tempC, i) => ({ name: `P${i}`, stats: { tempC } }));
  const map = mountSolarMap(box, planets, { mount: () => () => {}, seed: 'x', moving: () => false });
  try {
    const el = box.querySelector('.solar-map'), outer = box.querySelectorAll('.ring')[3];
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2;
    const height = () => { const b = outer.getBoundingClientRect(); return b.height / b.width; };   // ring height / width
    const drag = (y, dy) => { pointer(el, 'pointerdown', x, y); for (let k = 1; k <= 5; k++) pointer(el, 'pointermove', x, y + k * dy / 5); pointer(el, 'pointerup', x, y + dy); };
    const h0 = height();
    drag(r.bottom - 10, 60);
    assert(height() > h0, 'pulling the near side down looks down on it more');
    drag(r.bottom - 10, -400);
    const flat = height();
    assert(flat < h0 * 0.5, 'pushing it up tips it nearly edge-on');
    drag(r.top + 4, -40);
    assert(height() > flat, 'pushing the far side up tips it back toward you');
    assertEq(el.style.height, `${Math.round(r.height)}px`, 'the map keeps its size');
  } finally { map.destroy(); box.remove(); }
});

test('solar map: turning and tipping the system turns the planets with it', () => {
  const box = document.createElement('div');
  box.style.width = '600px';
  document.body.append(box);
  const planets = [10, 60, -30, 20].map((tempC, i) => ({ name: `P${i}`, stats: { tempC } }));
  const turns = [];
  const mount = () => { const t = { yaw: 0, pitch: 0 }; turns.push(t); const un = () => {}; un.turnTo = (yaw, pitch) => { t.yaw = yaw; t.pitch = pitch; }; return un; };
  const map = mountSolarMap(box, planets, { mount, seed: 'x', moving: () => false });
  try {
    const el = box.querySelector('.solar-map'), r = el.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.bottom - 10;
    assert(turns.every(t => Math.abs(t.yaw) < 1e-9 && Math.abs(t.pitch) < 1e-9), 'untouched, the planets face as they always do');
    const drag = (dx, dy) => { pointer(el, 'pointerdown', x, y); for (let k = 1; k <= 5; k++) pointer(el, 'pointermove', x + k * dx / 5, y + k * dy / 5); pointer(el, 'pointerup', x + dx, y + dy); };
    drag(80, 0);
    assert(turns.every(t => t.yaw > 0 && Math.abs(t.pitch) < 1e-9), 'dragging the near side right spins them the way a planet dragged right turns');
    drag(0, 40);
    assert(turns.every(t => t.pitch > 0), 'looking down more steeply tips their tops toward you');
  } finally { map.destroy(); box.remove(); }
});

import { mountPlanet } from '../js/render/views.js';
test('planet view: a turnable planet turns when dragged, and the drag is no click', async () => {
  const wrap = document.createElement('div'), c = document.createElement('canvas');
  c.style.width = '128px';
  wrap.append(c);
  document.body.append(wrap);
  let clicks = 0;
  wrap.addEventListener('click', () => clicks++);
  const un = mountPlanet(c, { key: 'ui:turn', visual: { seed: 3, palette: ['#102030', '#405060', '#a0b0c0'], pattern: 'continents' } }, { turnable: true });
  try {
    assert(c.classList.contains('turnable'));
    pointer(c, 'pointerdown', 10, 10);
    pointer(c, 'pointermove', 50, 30);
    pointer(c, 'pointerup', 50, 30);
    c.click();
    await new Promise(res => setTimeout(res, 5));
    assertEq(clicks, 0, 'the drag is swallowed');
    c.click();
    assertEq(clicks, 1, 'later clicks get through');
    const r = c.getBoundingClientRect();
    const touch = (type, x, y) => c.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 8, pointerType: 'touch', button: 0, clientX: r.left + x, clientY: r.top + y }));
    let reached = 0;
    wrap.addEventListener('pointerdown', () => reached++);
    touch('pointerdown', 4, 4);
    assertEq(reached, 1, 'a touch in the corner is left to the page, to scroll');
    touch('pointerup', 4, 4);
    touch('pointerdown', 64, 64);
    assertEq(reached, 1, 'a touch on the planet takes hold of it');
    const ts = new Event('touchstart', { bubbles: true, cancelable: true });
    ts.touches = [{}];
    c.dispatchEvent(ts);
    assert(ts.defaultPrevented, 'the page does not scroll under a finger on the planet');
    touch('pointerup', 64, 64);
    assertEq(clicks, 2, 'a tap on the planet still clicks, once');
    const plain = document.createElement('canvas');
    const un2 = mountPlanet(plain, { key: 'ui:turn2', visual: { seed: 3, palette: ['#102030', '#405060', '#a0b0c0'], pattern: 'continents' } });
    assert(!plain.classList.contains('turnable'), 'not turnable unless asked');
    un2();
  } finally { un(); wrap.remove(); }
});

import { pipBlock, fmtStats, facts, factItems, planetView, entryView, planetDetail, yearHeading, unlockLabel } from '../js/ui/detail.js';
test('detail: PIP is the stars on one line and the comment under them', () => {
  const el = pipBlock({ stars: 3, comment: 'Lovely.' });
  assertEq(el.className, 'pip');
  assertEq(el.querySelector('.stars').textContent, '★★★☆☆');
  assertEq(el.querySelector('.stars').getAttribute('aria-label'), 'PIP rating 3 of 5');
  assertEq(el.querySelector('.comment').textContent, 'PIP: "Lovely."');
  assertEq(pipBlock(null), null);
});
test('detail: stats, facts with danger and chips', () => {
  const host = document.createElement('div');
  host.append(...fmtStats({ tempC: -4, gravity: 1.2, dayHours: null }));
  assertEq(host.textContent, '-4 °C · 1.2 g · DAY NEVER ENDS');
  assertEq(fmtStats({}), null);
  const p = planet(false, { killedBy: 'l', worsened: [], saved: [], luck: null });
  assertEq(factItems(p, { twist: false }).map(f => f.kind), ['world', 'sky', 'quirk', 'life']);
  const ul = facts(factItems(p, { chips: explainChips(p, true) }));
  assertEq(ul.querySelectorAll('li').length, 5);
  assert(ul.querySelector('li.found'), 'hidden quirk is found');
  assertEq(ul.querySelector('li.danger-lethal .why-killed').textContent, 'KILLED YOU');
  assert(ul.querySelector('li.danger-lethal .sr').textContent.includes('deadly'));
});
test('detail: year headings', () => {
  assertEq(yearHeading(true, false), 'YOUR YEAR');
  assertEq(yearHeading(false, true), 'IF YOU HAD PICKED THIS: YOU WOULD SURVIVE');
  assertEq(yearHeading(false, false), 'IF YOU HAD PICKED THIS: YOU WOULD DIE');
});
const livePlanet = isPick => ({
  ...planet(true, { killedBy: null, worsened: [], saved: [], luck: 'lucky' }),
  name: 'Vessa', rare: null, pip: { stars: 4, comment: 'Nice.' }, brochure: 'Sunny all year.',
  stats: { tempC: 20, gravity: 1, dayHours: 24 },
  fate: { survived: true, explain: { killedBy: null, worsened: [], saved: [], luck: 'lucky' }, log: [{ day: 1, text: 'Landed.', tone: 'calm' }] },
  isPick,
});
test('detail: a live planet and its album snapshot read the same', () => {
  const canvas = () => document.createElement('canvas');
  const mine = planetDetail(planetView(livePlanet(), { isPick: true, label: 'I · Vessa' }), { canvas });
  assert(!mine.querySelector('.px-flag'), 'the tab flags your pick, not the detail');
  assertEq(mine.querySelector('.brochure').textContent, 'BRIGHTWELL SAYS: Sunny all year.');
  assertEq(mine.querySelector('.log-head').textContent, 'YOUR YEAR');
  assert(!mine.querySelector('.why-sum'), 'your own luck goes with the verdict');
  const other = planetDetail(planetView(livePlanet(), { isPick: false }), { canvas });
  assertEq(other.querySelector('.log-head').textContent, 'IF YOU HAD PICKED THIS: YOU WOULD SURVIVE');
  assert(other.querySelector('.why-sum.small'), 'another planet shows its luck');
  const entry = { name: 'Vessa', survived: true, pip: { stars: 4, comment: 'Nice.' }, brochure: 'Sunny all year.', stats: { tempC: 20, gravity: 1, dayHours: 24 },
    facts: [{ kind: 'world', text: 'w', chips: [{ kind: 'saved', text: 'SAVED YOU' }] }], log: [{ day: 1, text: 'Landed.', tone: 'calm' }] };
  const page = planetDetail(entryView(entry), { canvas });
  for (const sel of ['.pip .stars', '.brochure', '.statsline', '.facts .why-saved', '.log li']) assert(page.querySelector(sel), sel);
  // An old snapshot, without PIP, brochure or chips, leaves them out.
  const old = planetDetail(entryView({ name: 'Orl', survived: false, stats: {}, facts: [{ kind: 'sky', text: 's', danger: 'harsh' }], log: [] }), { canvas });
  for (const sel of ['.pip', '.brochure', '.statsline', '.why']) assert(!old.querySelector(sel), sel);
  assert(old.querySelector('.facts li.danger-harsh'));
});
test('album: tiles say SURVIVED or DIED DAY n; a planet page matches the reveal', () => {
  const modal = document.createElement('dialog');
  document.body.append(modal);
  const e = (key, survived, extra = {}) => ({ key, name: key, date: '2026-12-22', mode: 'daily', round: null, slot: 0, visual: { seed: 1, palette: ['#000', '#444', '#888'] },
    stats: { tempC: 20, gravity: 1, dayHours: 24 }, survived, day: survived ? 365 : 42, line: 'x', modifier: 'Solar Maximum', rare: null,
    facts: [{ kind: 'world', text: 'w' }], log: [{ day: 1, text: 'Landed.', tone: 'calm' }], ...extra });
  try {
    openAlbum(modal, [e('a', true, { pip: { stars: 5, comment: 'Yes.' }, brochure: 'B.', why: ['What saved you: the sky.'] }), e('b', false)], grouped([]));
    assertEq(modal.querySelector('[data-key="a"] .v').textContent, ' SURVIVED');
    assertEq(modal.querySelector('[data-key="b"] .v').textContent, ' DIED DAY 42');
    modal.querySelector('[data-key="a"]').click();
    const back = modal.querySelector('.modal-head button:not(.modal-close)');
    assertEq(back.textContent, '◀\uFE0E Planets');
    for (const s of ['YOU SURVIVED', 'PIP: "Yes."', 'BRIGHTWELL SAYS: B.', 'What saved you: the sky.', '★ Solar Maximum', 'YOUR YEAR']) assert(modal.textContent.includes(s), s);
    assert(modal.querySelector('.detail .pip .stars'));
    back.click();
    modal.querySelector('[data-key="b"]').click();
    assert(modal.textContent.includes('YOU DIED') && !modal.querySelector('.pip'), 'an old entry shows what it has');
  } finally { modal.close(); modal.remove(); }
});
test('unlock toasts: the three kinds read in parallel', () => {
  assertEq(unlockLabel('rare'), 'NEW RARE WORLD REGISTERED');
  assertEq(unlockLabel('codex', ['The First Signal']), 'NEW CODEX ENTRY: The First Signal');
  assertEq(unlockLabel('codex', ['a', 'b', 'c']), '3 NEW CODEX ENTRIES');
  assertEq(unlockLabel('incident', '#007'), 'NEW INCIDENT REGISTERED: #007');
});

import { traitChips, surveyorCard, handoverCard, crewMemorial, crewLine } from '../js/ui/surveyor.js';
const sv = { name: 'Fern Yeats', className: 'Scientist', classId: 'scientist', look: { skin: 1, suit: 2, hair: 'short', hairColour: 0, propColour: 1 },
  traits: [{ id: 'trained-eye', name: 'Trained Eye', blurb: 'Spots the odd thing.', sign: 'good' }, { id: 'lab-rat', name: 'Lab Rat', blurb: 'Hates weather.', sign: 'bad', hidden: true }] };
test('surveyor: a tap on a trait shows its line, a second tap hides it; unknown traits read ???', () => {
  const box = traitChips(sv.traits);
  const [a, b] = box.querySelectorAll('.trait-chip');
  const blurb = box.querySelector('.trait-blurb');
  assert(a.textContent.startsWith('Trained Eye') && a.classList.contains('good'));
  assertEq(b.textContent, '???');
  assert(!b.textContent.includes('Lab Rat') && !box.textContent.includes('Hates weather'), 'a hidden trait gives nothing away');
  assert(blurb.hidden);
  a.click();
  assertEq(blurb.textContent, 'Spots the odd thing.');
  assertEq(a.getAttribute('aria-expanded'), 'true');
  b.click();
  assert(/Not known yet/.test(blurb.textContent));
  assertEq(a.getAttribute('aria-expanded'), 'false');
  b.click();
  assert(blurb.hidden);
});
import { statusStrip, statsBlock } from '../js/ui/status.js';
const stBlock = () => statsBlock({ label: 'Your stats', nums: [[3, 'played'], ['50%', 'survived']], pips: [true, false, null], pipsLabel: 'Last 14 days', none: 'not played' });
const solarMax = { title: 'Solar Maximum', text: 'Flares double.' };
test('status: strip shows surveyor, chips, modifier and stats', () => {
  const s = statusStrip({ who: { v: sv, sub: 'SURVEYOR 1 · 0 YEARS LIVED' }, modifier: solarMax, stats: stBlock() });
  const t = s.el.textContent;
  for (const x of ['Fern Yeats · Scientist', 'SURVEYOR 1 · 0 YEARS LIVED', 'Solar Maximum', 'played']) assert(t.includes(x), x);
  assert(s.el.querySelector('canvas.portrait'));
  assert(s.el.querySelector('.status-detail').hidden);
  s.unmount();
});
test('status: trait and modifier share one detail row', () => {
  const s = statusStrip({ who: { v: sv }, modifier: solarMax, stats: stBlock() });
  const chip = s.el.querySelector('.trait-chip'), mod = s.el.querySelector('.status-mod'), detail = s.el.querySelector('.status-detail');
  chip.click();
  assertEq(detail.textContent, 'Spots the odd thing.');
  assert(!detail.hidden);
  mod.click();
  assertEq(detail.textContent, 'Flares double.');
  assertEq(chip.getAttribute('aria-expanded'), 'false');
  assertEq(mod.getAttribute('aria-expanded'), 'true');
  mod.click();
  assert(detail.hidden);
  assertEq(mod.getAttribute('aria-expanded'), 'false');
  s.unmount();
});
test('status: opening or closing a detail tells the page the strip changed', () => {
  const s = statusStrip({ who: { v: sv }, modifier: solarMax, stats: stBlock() });
  document.body.append(s.el);
  let n = 0;
  const count = () => { n++; };
  document.addEventListener('statuschange', count);
  try {
    s.el.querySelector('.trait-chip').click();
    s.el.querySelector('.status-mod').click();
    s.el.querySelector('.status-mod').click();
    assertEq(n, 3);
  } finally { document.removeEventListener('statuschange', count); s.unmount(); s.el.remove(); }
});
test('status: no surveyor, no modifier', () => {
  const bare = statusStrip({ stats: stBlock() });
  assert(!bare.el.querySelector('.status-who') && !bare.el.querySelector('.status-mod'));
  const s = statusStrip({ who: { v: sv }, stats: stBlock() });
  assert(s.el.querySelector('.status-who') && !s.el.querySelector('.status-mod'));
  s.unmount();
});
test('status: hidden traits stay hidden', () => {
  const s = statusStrip({ who: { v: sv }, modifier: solarMax, stats: stBlock() });
  s.el.querySelectorAll('.trait-chip').forEach(c => c.click());
  assert(!s.el.textContent.includes('Lab Rat') && !s.el.textContent.includes('Hates weather'));
  s.unmount();
});
test('status: stats block', () => {
  const b = stBlock();
  assertEq(b.querySelectorAll('.num').length, 2);
  assertEq([...b.querySelectorAll('.strip i')].map(i => i.className), ['w', 'l', '']);
  assertEq(b.querySelector('.strip').getAttribute('aria-label'), 'Last 14 days');
});
test('surveyor: card, handover and crew memorial read right', () => {
  const c = surveyorCard(sv, { extra: [crewLine(1, 3)] });
  assert(c.el.textContent.includes('Fern Yeats · Scientist'));
  assert(c.el.querySelector('canvas.portrait'));
  c.unmount();
  assertEq(crewLine(0, 1), 'SURVEYOR 1 · 1 YEAR LIVED');
  const ho = handoverCard({ name: 'Fern Yeats' }, { ...sv, name: 'Goran Underhill', className: 'Planetcracker', classId: 'planetcracker' });
  assertEq(ho.el.querySelector('p').textContent, 'Fern Yeats is listed as missing. Brightwell sends Goran Underhill, Planetcracker.');
  const entry = { key: 'r#0', date: '2026-12-23', n: 0, name: 'Fern Yeats', classId: 'scientist', className: 'Scientist', look: sv.look, years: 2,
    traits: [{ id: 'trained-eye', name: 'Trained Eye', blurb: 'x', sign: 'good' }, { id: null, name: null, blurb: null }], line: 'Day 9: gone.', planet: 'Yolk Hollow' };
  const m = crewMemorial([entry]);
  const t = m.textContent;
  for (const s of ['CREW MEMORIAL · 1', 'Fern Yeats · Scientist', '23 DEC 2026', 'SURVEYOR 1 · 2 YEARS LIVED', 'Last seen on Yolk Hollow. Day 9: gone.', 'Trained Eye', '???']) assert(t.includes(s), s);
  assert(crewMemorial([]).textContent.includes('No one lost yet'));
});
test('surveyor: LEARNED toast, register class, crew tab', () => {
  assertEq(unlockLabel('trait', 'Hay Fever'), 'LEARNED: HAY FEVER');
  assert(renderRegister(grouped([{ ...egg, as: 'botanist' }])).textContent.includes('4 DEC 2026 · as the Botanist'));
  assert(!renderRegister(grouped([egg])).textContent.includes('as the'));
  const modal = document.createElement('dialog');
  document.body.append(modal);
  try {
    openAlbum(modal, [], grouped([egg]), { tab: 'crew', crew: () => [crewMemorial([])] });
    const tab = name => [...modal.querySelectorAll('[role="tab"]')].find(b => b.textContent === name);
    assertEq(tab('Crew').getAttribute('aria-selected'), 'true');
    assert(modal.textContent.includes('CREW MEMORIAL · 0'));
    modal.close();
    openAlbum(modal, [], grouped([egg]));
    assert(!tab('Crew'), 'no crew tab without one');
  } finally { modal.close(); modal.remove(); }
});

import { entryMood, MOODS } from '../js/ui/mood.js';
import { KINDS as MOOD_KINDS } from '../js/content/kinds.js';
import { CONTENT as MOOD_CONTENT } from '../js/content/index.js';
const withAbout = (e, id) => Object.defineProperty(e, 'about', { value: id, enumerable: false });
test('mood: kinds before tags', () => {
  const heatId = Object.keys(MOOD_KINDS).find(id => MOOD_KINDS[id].includes('volcanic'));
  assertEq(entryMood(withAbout({ day: 9, text: 'x', tone: 'omen' }, heatId)), 'heat');
  const coldId = Object.keys(MOOD_KINDS).find(id => MOOD_KINDS[id][0] === 'ice' || MOOD_KINDS[id][0] === 'cold');
  assertEq(entryMood(withAbout({ day: 9, text: 'x', tone: 'omen' }, coldId)), 'cold');
});
test('mood: unknown or missing about gives none', () => {
  assertEq(entryMood({ day: 3, text: 'x', tone: 'calm' }), null);
  assertEq(entryMood(withAbout({ day: 3, text: 'x', tone: 'calm' }, 'no-such-thing')), null);
  assertEq(entryMood(null), null);
});
test('mood: the last entry never reacts', () => {
  const heatId = Object.keys(MOOD_KINDS).find(id => MOOD_KINDS[id].includes('heat'));
  assertEq(entryMood(withAbout({ day: 200, text: 'x', tone: 'dead' }, heatId)), null);
  assertEq(entryMood(withAbout({ day: 365, text: 'x', tone: 'alive' }, heatId)), null);
});
test('mood: every table kind and tag exists in the content', () => {
  const kinds = new Set(Object.values(MOOD_KINDS).flat());
  const tags = new Set();
  for (const cat of ['worlds', 'skies', 'quirks', 'life', 'twists']) for (const f of MOOD_CONTENT[cat]) for (const t of f.tags || []) tags.add(t);
  for (const [mood, m] of MOODS) {
    for (const k of m.kinds) assert(kinds.has(k), `${mood}: no danger has kind ${k}`);
    for (const t of m.tags) assert(tags.has(t), `${mood}: no fragment has tag ${t}`);
  }
});

import { optionsPanel, pixels } from '../js/ui/shell.js';
import { helpPages } from '../js/ui/help.js';
test('shell: options panel toggles and install only when offered', () => {
  const got = [];
  const el = optionsPanel({ fx: true, sound: false, canInstall: false, onFx: v => got.push(['fx', v]), onSound: v => got.push(['sound', v]), onInstall: () => got.push(['install']) });
  const groups = el.querySelectorAll('.seg');
  assertEq(groups.length, 2);
  assertEq(groups[0].querySelector('[aria-pressed="true"]').textContent, 'On');
  assertEq(groups[1].querySelector('[aria-pressed="true"]').textContent, 'Off');
  groups[0].querySelectorAll('button')[1].click();
  groups[1].querySelectorAll('button')[0].click();
  assertEq(got, [['fx', false], ['sound', true]]);
  assert(!el.querySelector('.opt-install'), 'no install unless offered');
  const offered = optionsPanel({ fx: false, sound: true, canInstall: true, onFx() {}, onSound() {}, onInstall: () => got.push(['install']) });
  offered.querySelector('.opt-install').click();
  assertEq(got[got.length - 1], ['install']);
  assert(offered.textContent.includes('Needs FX on'), 'sound says it needs FX');
});
test('shell: pixel icons are 12 wide rects', () => {
  assertEq(pixels(['X.XX']), '<rect x="0" y="0" width="1" height="1"/><rect x="2" y="0" width="2" height="1"/>');
});
test('help: last page is About with the credits', () => {
  const pages = helpPages({ credits: 'Inspired by someone  · fonts', version: ' · v1.2.3' });
  const last = pages[pages.length - 1];
  assertEq(last.title, 'About');
  const text = last.body.map(n => n.textContent).join(' ');
  assert(text.includes('Inspired by someone · fonts'), text);
  assert(text.includes('Version v1.2.3'), text);
  assert(helpPages()[pages.length - 1].body.every(Boolean), 'no empty nodes without credits');
});

import { trackTicks, earlierEntries } from '../js/ui/diary.js';
test('diary: track ticks only for read entries', () => {
  const log = [{ day: 1 }, { day: 40 }, { day: 120 }, { day: 212 }];
  assertEq(trackTicks(log, 0), []);
  const two = trackTicks(log, 2);
  assertEq(two.map(t => t.day), [1, 40]);
  assertEq(two.map(t => t.at), [false, true]);
  assertEq(two[0].pct, 0);
  assert(!trackTicks(log, 3).some(t => t.day === 212), 'the death day is not drawn before it is read');
  assertEq(trackTicks(log, 9).length, 4);
  assertEq(trackTicks([{ day: 1 }], 1), [{ day: 1, pct: 0, at: true }]);
  assertEq(trackTicks([{ day: 365 }], 1)[0].pct, 100);
});
test('diary: stack holds earlier entries, newest last', () => {
  const log = [{ day: 1 }, { day: 40 }, { day: 120 }];
  assertEq(earlierEntries(log, 0), []);
  assertEq(earlierEntries(log, 2).map(e => e.day), [1, 40]);
});

import { outcomePanel, rollUp, decider } from '../js/ui/outcome.js';
const oStats = [[3, 'PLAYED'], ['50%', 'SURVIVED'], [1, 'STREAK'], [2, 'BEST']];
test('outcome: daily has share and countdown; stats boxes', () => {
  const share = document.createElement('button'); share.textContent = 'Share';
  const cd = document.createElement('span'); cd.className = 'countdown'; cd.textContent = 'NEXT PLANETS 01:00:00';
  const o = outcomePanel({ survived: false, dayLine: 'DAY 212 · NYNRYTH', why: ['What killed you: the sky.', 'Bad luck: most surveyors live through that.'], actions: [share, cd], stats: oStats });
  assertEq(o.el.querySelector('.big').textContent, 'YOU DIED');
  assert(o.el.querySelector('.o-stamp.px-skull'), 'a skull');
  assertEq(o.el.querySelector('.o-actions').children.length, 2);
  assert(o.el.querySelector('.o-actions').textContent.includes('Share'));
  assertEq(o.boxes.length, 4);
  assertEq(o.boxes.map(b => b.querySelector('b').textContent), ['3', '50%', '1', '2']);
  assert(o.el.querySelector('.o-why.more'), 'the luck line in blue');
  const lived = outcomePanel({ survived: true, dayLine: 'DAY 365 · X', actions: [], stats: oStats });
  assertEq(lived.el.querySelector('.big').textContent, 'YOU SURVIVED');
  assert(lived.el.querySelector('.o-stamp.px-check'), 'a tick');
});
test('outcome: endless swaps share for next planets', () => {
  const next = document.createElement('button'); next.textContent = 'Next planets ▶';
  const cd = document.createElement('span'); cd.textContent = 'RUN ENDS IN 01:00:00';
  const hand = document.createElement('div'); hand.className = 'handover';
  const o = outcomePanel({ survived: false, dayLine: 'DAY 40 · X', actions: [next, cd], stats: [[4, 'PLAYED'], [2, 'SURVIVED'], ['50%', 'SURVIVAL'], [3, 'BEST RUN']], extra: [hand] });
  assert(!o.el.textContent.includes('Share'), 'no share in endless');
  assert(o.el.querySelector('.o-actions').textContent.includes('Next planets'));
  assert(o.el.querySelector('.handover'), 'the handover card');
  assertEq(o.boxes[3].querySelector('span').textContent, 'BEST RUN');
});
test('outcome: roll-up counts to the new values, still without animate', async () => {
  const o = outcomePanel({ survived: true, dayLine: '', actions: [], stats: oStats });
  rollUp(o.boxes, ['3', '50%', '1', '2'], [4, '60%', 2, 2], { animate: false, flash: [2, 3] });
  assertEq(o.boxes.map(b => b.querySelector('b').textContent), ['4', '60%', '2', '2']);
  assert(!o.el.querySelector('.up'), 'no flash without animation');
  let ticks = 0;
  rollUp(o.boxes, [3, '50%', 1, 2], [4, '60%', 2, 2], { animate: true, flash: [2, 3], steps: 4, ms: 1, tick: () => ticks++ });
  await new Promise(r => setTimeout(r, 60));
  assertEq(o.boxes.map(b => b.querySelector('b').textContent), ['4', '60%', '2', '2']);
  assert(o.boxes[2].classList.contains('up'), 'the streak went up');
  assert(!o.boxes[3].classList.contains('up'), 'best did not');
  assert(ticks >= 1, 'it ticks');
});
test('outcome: decider is the killer, else the saver, else null when nothing decided', () => {
  const lines = [{ id: 'w', kind: 'world', text: 'Glass dunes.' }, { id: 's', kind: 'sky', text: 'No air.', danger: 'lethal' }, { id: 'l', kind: 'life', text: 'Friendly crabs.' }];
  const died = { lines, fate: { survived: false, explain: { killedBy: 's', worsened: [], saved: [] } } };
  assertEq(decider(died, true), { chip: 'KILLED YOU', kind: 'killed', text: 'No air.' });
  assertEq(decider(died, false).chip, 'WOULD KILL YOU');
  const saved = { lines, fate: { survived: true, explain: { killedBy: null, worsened: [], saved: [{ by: 'l', danger: 's' }] } } };
  assertEq(decider(saved, false), { chip: 'WOULD SAVE YOU', kind: 'saved', text: 'Friendly crabs.' });
  const quiet = { lines, fate: { survived: true, explain: { killedBy: null, worsened: [], saved: [] } } };
  assertEq(decider(quiet, true), null);
  assertEq(decider({ lines, fate: { survived: true } }, true), null);
});
