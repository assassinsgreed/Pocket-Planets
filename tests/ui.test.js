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
