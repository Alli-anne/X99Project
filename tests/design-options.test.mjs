import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { drawPalette } from '../scripts/design-options.js';
const { palettes } = JSON.parse(await readFile(new URL('../data/design-options.json', import.meta.url)));

test('all 400 palettes are used before repeating and consecutive families differ when possible', () => {
  let history = {};
  const chosen = [];
  for (let i = 0; i < palettes.length; i++) {
    const available = palettes.filter(p => !history.seen?.includes(p.id));
    const result = drawPalette(palettes, history, () => 0);
    if (available.some(p => p.theme !== history.theme)) assert.notEqual(result.palette.theme, history.theme);
    chosen.push(result.palette.id);
    history = result.history;
  }
  assert.equal(new Set(chosen).size, palettes.length);
  const next = drawPalette(palettes, history, () => 0);
  assert.equal(next.history.seen.length, 1);
  assert.notEqual(next.palette.theme, history.theme);
});

test('expanded palette catalog has 400 unique five-color ideas and valid font recommendations', async () => {
  const data = JSON.parse(await readFile(new URL('../data/design-options.json', import.meta.url)));
  assert.equal(data.paletteCount, 400);
  assert.equal(palettes.length, 400);
  assert.equal(new Set(palettes.map(p => p.id)).size, 400);
  const combinations = new Set();
  for (const palette of palettes) {
    const swatches = ['primary', 'secondary', 'accent', 'background', 'text'].map(role => palette.colors[role]);
    assert.equal(new Set(swatches).size, 5, palette.name);
    swatches.forEach(hex => assert.match(hex, /^#[0-9A-F]{6}$/));
    combinations.add([...swatches].sort().join());
    assert.ok(palette.recommendedFontPairingIds.every(id => data.fontPairings.some(font => font.id === id)));
  }
  assert.equal(combinations.size, 400);
  assert.equal(new Set(palettes.map(p => p.theme)).size, 60);
});

test('category selections remain in category and handle exhausted cycles', () => {
  const subset = palettes.filter(p => p.categories.includes('organic'));
  const result = drawPalette(subset, { seen: palettes.map(p => p.id) });
  assert.ok(result.palette.categories.includes('organic'));
});

test('expanded font catalog has unique pairings, supported weights and valid palette references', async () => {
  const data = JSON.parse(await readFile(new URL('../data/design-options.json', import.meta.url)));
  assert.equal(data.fontPairingCount, 280);
  assert.equal(data.fontPairings.length, 280);
  assert.equal(new Set(data.fontPairings.map(p => p.id)).size, 280);
  assert.equal(new Set(data.fontPairings.map(p => p.name)).size, 280);
  assert.equal(new Set(data.fontPairings.map(p => p.heading.family)).size, 35);
  assert.equal(new Set(data.fontPairings.map(p => p.body.family)).size, 20);
  for (const pairing of data.fontPairings) {
    assert.ok(pairing.recommendedPaletteIds.every(id => palettes.some(p => p.id === id)));
    for (const font of [pairing.heading, pairing.body]) {
      if (pairing.id <= 200) continue;
      assert.ok(font.weights.includes(font.weight));
      assert.equal(new Set(font.weights).size, font.weights.length);
      assert.ok(font.weights.every(weight => Number.isInteger(weight) && weight >= 100 && weight <= 900));
    }
  }
});
