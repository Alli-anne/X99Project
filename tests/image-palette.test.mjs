import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleImageColors, paletteFromImageColors } from '../scripts/image-palette.js';

test('transparent pixels do not determine the image palette', () => {
  const pixels = new Uint8ClampedArray([
    255, 0, 0, 0, 255, 0, 0, 0, 0, 128, 64, 255, 0, 128, 64, 255
  ]);
  assert.deepEqual(sampleImageColors(pixels), ['#008040']);
  assert.equal(paletteFromImageColors(sampleImageColors(new Uint8ClampedArray(16)), '#123456'), null);
});

test('uploaded colors influence the palette while preserving the selected main color', () => {
  const palette = paletteFromImageColors(['#991122', '#226688', '#EEE8DD'], '#123456');
  assert.equal(palette.colors.primary, '#123456');
  assert.equal(palette.colors.secondary, '#991122');
  assert.ok(Object.values(palette.colors).includes('#EEE8DD'));
  assert.ok([...Object.values(palette.colors), ...Object.values(palette.extras)].includes('#226688'));
});

test('solid, white, and black uploads still produce five unique valid colors', () => {
  for (const color of ['#FFFFFF', '#000000', '#808080', '#F02040']) {
    const palette = paletteFromImageColors([color], color);
    const colors = [...Object.values(palette.colors), ...Object.values(palette.extras)];
    assert.equal(new Set(colors).size, 5);
    assert.ok(colors.every(value => /^#[0-9A-F]{6}$/.test(value)));
    assert.equal(palette.colors.primary, color);
  }
});
