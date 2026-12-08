import test from 'node:test';
import assert from 'node:assert/strict';
import { clearProjectSettings } from '../scripts/project-state.js';
import { presetSettings, layoutPresets, updatePresetOrder } from '../scripts/layout-presets.js';
function storage(values) {
  return Object.assign(Object.create({ removeItem(key) { delete this[key]; } }), values);
}
test('restart clears saved designs, uploads references, and style overrides without deleting unrelated settings', () => {
  const local = storage({projectButtonStyle:'saved', projectBorderSettings:'saved', projectColorSettings:'saved', 'other-app':'keep'});
  const session = storage({'x99-generated-design':'saved', 'x99-shape-elements':'uploaded-reference', 'x99-layout-settings':'saved', 'x99-main-color':'saved', 'x99-palette-history':'saved', selectedImages:'saved', unrelated:'keep'});
  clearProjectSettings(local, session);
  assert.deepEqual(Object.keys(local), ['other-app']);
  assert.deepEqual(Object.keys(session), ['unrelated']);
});
test('every layout keeps all sections and resets stale offsets without mutating presets', () => {
  const required = [...layoutPresets.classic.order].sort();
  for (const id of Object.keys(layoutPresets)) {
    const state = presetSettings(id);
    assert.deepEqual([...state.order].sort(), required);
    assert.deepEqual(state.positions, {});
    state.order.pop();
    assert.equal(layoutPresets[id].order.length, required.length);
  }
});
test('Buttons first places buttons above both title and palette', () => {
  const { order } = presetSettings('actions');
  assert.equal(order[0], 'button-div');
  assert.ok(order.indexOf('button-div') < order.indexOf('project-name'));
  assert.ok(order.indexOf('button-div') < order.indexOf('color-palette'));
});
test('all named layouts put the named content first, including saved older presets', () => {
  assert.equal(presetSettings('inspiration').order[0], 'img-div');
  assert.equal(presetSettings('classic').order[0], 'project-name');
  for (const [preset, section] of [['actions', 'button-div'], ['inspiration', 'img-div']]) {
    const oldOrder = ['project-name', 'color-palette', 'accessibility-warning', section,
      ...(preset === 'actions' ? ['fonts-div', 'img-div'] : ['fonts-div', 'button-div'])];
    assert.equal(updatePresetOrder({preset, order: oldOrder}).order[0], section);
  }
  const custom = {preset: 'actions', order: ['fonts-div', 'button-div', 'color-palette']};
  assert.deepEqual(updatePresetOrder(custom), custom);
});
