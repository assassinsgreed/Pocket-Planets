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
