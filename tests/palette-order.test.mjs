import test from 'node:test';
import assert from 'node:assert/strict';
import { reorderUnlocked } from '../scripts/palette-order.js';
test('moving a color inserts it and shifts intervening colors', () => {
  assert.deepEqual(reorderUnlocked(['a','b','c','d','e'], 'd', 1), ['a','d','b','c','e']);
  assert.deepEqual(reorderUnlocked(['a','b','c','d','e'], 'b', 4), ['a','c','d','e','b']);
});
test('locked colors stay in their exact positions', () => {
  assert.deepEqual(reorderUnlocked(['a','b','c','d','e'], 'e', 1, {a:true,c:true}), ['a','e','c','b','d']);
  assert.deepEqual(reorderUnlocked(['a','b','c'], 'a', 2, {a:true}), ['a','b','c']);
  assert.deepEqual(reorderUnlocked(['a','b','c'], 'c', 0, {a:true}), ['a','b','c']);
});
