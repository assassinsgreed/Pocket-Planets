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

import { explainChips, explainSummary, luckLine } from '../js/ui/explain.js';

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
  assertEq([c.width, c.height], [1200, 632]);
  const px = c.getContext('2d').getImageData(0, 0, 1200, 632).data;
  // scaled 4x without smoothing: every 4x4 block is one colour
  for (const [x, y] of [[48, 88], [200, 200], [600, 300], [1000, 500]]) {
    const at = (dx, dy) => px.slice(((y + dy) * 1200 + x + dx) * 4, ((y + dy) * 1200 + x + dx) * 4 + 4).join();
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

import { orbitOrder, orbitLayout, orbitPositions, LAPS, startAngle } from '../js/ui/orbits.js';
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
test('orbits: every planet stays in the map and clear of the sun, all the time', () => {
  const a0 = startAngle('2026-12-17');
  for (const width of [300, 360, 412, 560, 720, 1000]) {
    const L = orbitLayout(width);
    assert(L.planetR * 2 >= 44, `${width}: tap target`);
    assert(L.w <= width, `${width}: fits`);
    for (let s = 0; s < 1200; s++) {
      const ps = orbitPositions(L, a0, s * 0.75);
      assertEq(ps.length, 4);
      ps.forEach((p, i) => {
        const r = L.planetR;
        assert(p.depth >= 0 && p.depth <= 1, 'depth');
        assert(p.x - r >= 0 && p.x + r <= L.w && p.y - r >= 0 && p.y + r <= L.h, `${width}: planet ${i} out of the map`);
        assert(Math.hypot(p.x - L.cx, p.y - L.cy) >= L.sunR + r + 2, `${width}: planet ${i} touches the sun`);
      });
    }
  }
});
import { mountSolarMap } from '../js/ui/solar.js';
test('solar map: four planet buttons; choosing one fills the panel; destroy cleans up', () => {
  const box = document.createElement('div');
  box.style.width = '600px';
  document.body.append(box);
  const planets = [10, 60, -30, 20].map((tempC, i) => ({ name: `P${i}`, stats: { tempC } }));
  let unmounted = 0, chosen = null;
  const map = mountSolarMap(box, planets, {
    details: i => { const d = document.createElement('div'); d.className = 'd'; d.textContent = `details ${i}`; d.append(document.createElement('button')); d.lastChild.className = 'gold'; return d; },
    mount: () => () => unmounted++, seed: 'x', onSelect: i => { chosen = i; },
  });
  const btns = box.querySelectorAll('.orbit-planet');
  assertEq(btns.length, 4);
  assertEq(btns[0].getAttribute('aria-label'), 'Planet I: P0');
  assert(box.querySelector('.solar-panel .shown .hint'), 'hint before any choice');
  btns[2].click();
  assertEq(chosen, 2);
  assertEq(box.querySelector('.solar-panel .shown .d').textContent, 'details 2');
  assertEq(box.querySelectorAll('.solar-panel .shown').length, 1);
  assertEq(btns[2].getAttribute('aria-pressed'), 'true');
  assertEq(btns[0].getAttribute('aria-pressed'), 'false');
  assert(box.querySelector('.ring.chosen'), 'its ring is marked');
  map.select(1, { focus: true });
  assertEq(document.activeElement, box.querySelector('.solar-panel .shown button.gold'));
  assertEq(box.querySelector('.solar-panel .shown .d').textContent, 'details 1');
  assert(box.querySelector('.solar-map').style.width, 'laid out');
  map.destroy();
  assertEq(unmounted, 4);
  assertEq(box.childNodes.length, 0);
  box.remove();
});

import { pollPanel } from '../js/ui/poll.js';
const settle = () => new Promise(r => setTimeout(r, 0));

test('poll panel: loading, then rows and total', async () => {
  let resolve; const el = pollPanel({ yourSlot: 0, names: ['Vessa', 'Orl', 'Kettle Moon', 'Brine'], load: () => new Promise(r => { resolve = r; }) });
  assertEq(el.querySelector('.poll-title').textContent, 'BRIGHTWELL CREW POLL');
  assertEq(el.querySelector('.poll-status').textContent, 'Receiving transmission…');
  resolve([491, 144, 362, 207]); await settle();
  assertEq(el.querySelectorAll('.poll-row').length, 4);
  assertEq([...el.querySelectorAll('tbody .poll-label')].map(e => e.textContent), ['I', 'II', 'III', 'IV']);
  assertEq([...el.querySelectorAll('tbody .poll-name')].map(e => e.textContent), ['Vessa', 'Orl', 'Kettle Moon', 'Brine']);
  assertEq([...el.querySelectorAll('tbody .poll-pct')].map(e => e.textContent), ['41%', '12%', '30%', '17%']);
  assert(el.querySelectorAll('.poll-row')[0].classList.contains('mine'));
  assertEq([...el.querySelectorAll('tbody .poll-you')].map(e => e.textContent), ['★', '', '', '']);
  assertEq(el.querySelector('.poll-row').getAttribute('aria-label'), 'Planet I (Vessa): 41 percent, your pick');
  assertEq(el.querySelector('.poll-total').textContent, `${(1204).toLocaleString()} colonists today`);
  assert(!el.querySelector('.poll-status'), 'status line gone once loaded');
});
test('poll panel: failure shows the lost-connection line', async () => {
  const el = pollPanel({ yourSlot: 1, load: async () => { throw new Error('429'); } });
  await settle();
  assertEq(el.querySelector('.poll-status').textContent, 'Connection to Brightwell Interstellar lost.');
  assertEq(el.querySelectorAll('.poll-row').length, 0);
});
test('poll panel: all zeros counts you in', async () => {
  const el = pollPanel({ yourSlot: 3, load: async () => [0, 0, 0, 0] });
  await settle();
  assertEq([...el.querySelectorAll('tbody .poll-pct')].map(e => e.textContent), ['0%', '0%', '0%', '100%']);
  assertEq(el.querySelector('.poll-total').textContent, '1 colonist today');
});
test('poll panel: a result arriving after the panel is removed does not throw', async () => {
  let resolve; const host = document.createElement('div');
  const el = pollPanel({ yourSlot: 0, names: ['Vessa', 'Orl', 'Kettle Moon', 'Brine'], load: () => new Promise(r => { resolve = r; }) });
  host.append(el); el.remove();
  resolve([1, 0, 0, 0]); await settle();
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
test('register view: a single death shows no count; empty register says how to fill it', () => {
  assert(!renderRegister(grouped([{ ...egg, count: 1 }])).textContent.includes('×'));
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
    assert(modal.textContent.includes('ALBUM ·'));
    assert(!modal.textContent.includes('INCIDENT REGISTER'));
  } finally { modal.close(); modal.remove(); }
});
test('register view: the new incident is starred and marked', () => {
  const el = renderRegister(grouped([egg]), { highlight: 't-moon-egg' });
  const row = el.querySelector('.incident.new');
  assert(row, 'marked');
  assert(row.textContent.startsWith('★ #031'), row.textContent);
  assert(!renderRegister(grouped([egg])).querySelector('.incident.new'));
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
    assert(modal.textContent.includes('RARE WORLDS 1/12'), modal.textContent);
    assert(modal.querySelector('[data-key="a"]').classList.contains('rare'));
    assert(!modal.querySelector('[data-key="b"]').classList.contains('rare'));
  } finally { modal.close(); modal.remove(); }
});
test('solar map: a rare world sparkles and says so', () => {
  const box = document.createElement('div');
  box.style.width = '600px';
  document.body.append(box);
  const planets = [10, 60, -30, 20].map((tempC, i) => ({ name: `P${i}`, stats: { tempC }, rare: i === 1 ? { id: 'rare-ark', title: 'T' } : null }));
  const map = mountSolarMap(box, planets, { details: () => document.createElement('div'), mount: () => () => {}, seed: 'x' });
  try {
    const btns = box.querySelectorAll('.orbit-planet');
    assert(btns[1].classList.contains('rare'));
    assertEq(btns[1].querySelectorAll('.spark').length, 4);
    assertEq(btns[1].getAttribute('aria-label'), 'Planet II: P1, a rare world');
    assertEq(btns[0].querySelectorAll('.spark').length, 0);
  } finally { map.destroy(); box.remove(); }
});
