import test from 'node:test';
import assert from 'node:assert/strict';
import { moveLayerToBack } from '../scripts/layout-layers.js';

test('sending a piece behind every other layer preserves the other layer order', () => {
  const keys = ['title', 'palette', 'font', 'button', 'image'];
  const saved = ['image', 'font', 'title', 'button', 'palette'];
  const next = moveLayerToBack(keys, saved, 'button');
  assert.deepEqual(next, ['button', 'image', 'font', 'title', 'palette']);
  assert.deepEqual(moveLayerToBack(keys, next, 'button'), next);
  assert.deepEqual(saved, ['image', 'font', 'title', 'button', 'palette']);
});

test('layer ordering includes new elements and discards removed ones', () => {
  assert.deepEqual(moveLayerToBack(['title', 'button', 'added-new'], ['removed', 'button', 'title'], 'added-new'), ['added-new', 'button', 'title']);
});
