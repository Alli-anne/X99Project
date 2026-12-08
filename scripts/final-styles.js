import { applyElementStyles } from './element-styles.js';
import { layoutPieces } from './layout-pieces.js';
import { applyLayers } from './layout-layers.js';
import { updatePresetOrder } from './layout-presets.js';
const fallbackFinalColors = Object.fromEntries(['primary', 'secondary', 'accent', 'background'].map((role, index) => [role, '#' + (document.querySelectorAll('#final-page .palette-swatch')[index]?.textContent.trim().replace('#', '') || 'FFFFFF')]));

function getSavedSettings(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null');
  } catch (error) {
    console.error(`Could not read ${key}:`, error);
    return null;
  }
}

function getSessionSettings(key) {
  try {
    return JSON.parse(sessionStorage.getItem(key) || 'null');
  } catch (error) {
    console.error(`Could not read ${key}:`, error);
    return null;
  }
}

function colorToRgba(color, opacity) {
  if (color.startsWith('rgb')) {
    const values = color.match(/[\d.]+/g);

    if (!values || values.length < 3) {
      return `rgba(221, 216, 196, ${opacity})`;
    }

    return `rgba(${values[0]}, ${values[1]}, ${values[2]}, ${opacity})`;
  }

  let hex = color.replace('#', '');

  if (hex.length === 3) {
    hex = hex.split('').map(char => char + char).join('');
  }

  const red = parseInt(hex.substring(0, 2), 16);
  const green = parseInt(hex.substring(2, 4), 16);
  const blue = parseInt(hex.substring(4, 6), 16);

  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

function luminance(hex) {
  const value = hex.replace('#', '');
  const channels = [0, 2, 4].map((index) => parseInt(value.slice(index, index + 2), 16) / 255);
  return channels.map(channel => channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
    .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
}
const readableTextColor = hex => luminance(hex) > 0.179 ? '#000000' : '#ffffff';
function paletteTextColor(background, colors) {
  const contrast = hex => (Math.max(luminance(hex), luminance(background)) + 0.05) / (Math.min(luminance(hex), luminance(background)) + 0.05);
  return [...new Set(Object.values(colors))].sort((a, b) => contrast(b) - contrast(a))[0];
}

function applyFinalStyles() {
  const imageContainer = document.querySelector(
    '#editing-selected-images'
  );

  if (!imageContainer) return;

  const images = imageContainer.querySelectorAll('img');

  const buttons = document.querySelectorAll(
    '.button-div .btn'
  );

  const borderSettings = getSavedSettings(
    'projectBorderSettings'
  );

  const colorSettings = getSavedSettings(
    'projectColorSettings'
  );

  const savedPalette = getSessionSettings('x99-palette-colors')
    || document.querySelector('#final-page')?.designColors
    || fallbackFinalColors;
  const extraColors = getSessionSettings('x99-palette-extra-colors') || {};
  const paletteOrder = getSessionSettings('x99-palette-order') || [];
  const paletteCount = Math.min(5, Math.max(3, Number(getSessionSettings('x99-palette-count')) || 4));
  const buttonRoles = getSessionSettings('x99-button-color-roles') || {};
  const buttonStyle = getSavedSettings('projectButtonStyle') || {};
  document.querySelectorAll('.fonts ul').forEach((list) => {
    const color = sessionStorage.getItem(`x99-font-color-${list.id}`);
    if (color) list.style.color = color;
  });
  const buttonColors = { ...savedPalette, ...extraColors };

  const palette = document.querySelector('#final-page .color-palette');
  if (palette) {
    const defaultOrder = ['primary', 'secondary', 'accent', 'background', ...Object.keys(extraColors)];
    const order = [...new Set([...paletteOrder, ...defaultOrder])]
      .filter((role) => buttonColors[role])
      .slice(0, paletteCount);
    if (order.length) palette.replaceChildren();
    order.forEach((role) => {
      const swatch = document.createElement('div');
      swatch.className = 'palette-swatch';
      swatch.textContent = buttonColors[role].replace('#', '');
      swatch.style.backgroundColor = buttonColors[role];
      swatch.style.color = readableTextColor(buttonColors[role]);
      palette.append(swatch);
    });
  }

  buttons.forEach((button, index) => {
    const role = buttonRoles[index] || ['primary', 'secondary', 'accent'][index % 3];
    if (buttonColors[role]) {
      button.style.backgroundColor = buttonColors[role];
      button.style.color = paletteTextColor(buttonColors[role], buttonColors);
    }
    if (Number.isFinite(buttonStyle.padding)) button.style.padding = `${buttonStyle.padding}px`;
    if (buttonStyle.size) button.style.fontSize = `${buttonStyle.size}px`;
    if (buttonStyle.font) button.style.fontFamily = buttonStyle.font;
    if (buttonStyle.color) button.style.color = buttonStyle.color;
  });

  // Apply image and button borders independently.
  if (borderSettings) {

    function applyBorder(elements, settings) {
      if (!settings) return;

      elements.forEach((element) => {
        element.style.boxSizing = 'border-box';

        element.style.border = settings.enabled
          ? `${settings.thickness}px solid ${settings.color}`
          : 'none';

        element.style.borderRadius = Number.isFinite(settings.radius) ? `${settings.radius}px` : '';
      });
    }

    applyBorder(images, borderSettings.images);
    applyBorder(buttons, borderSettings.buttons);
  }

  // Apply saved color overlays to images.
  if (colorSettings) {

    images.forEach((img) => {
      let wrapper = img.parentElement;

      // Create wrapper if needed.
      if (!wrapper.classList.contains('color-overlay-wrapper')) {
        wrapper = document.createElement('div');
        wrapper.className = 'color-overlay-wrapper';

        img.parentNode.insertBefore(wrapper, img);
        wrapper.appendChild(img);
      }

      // Find or create overlay layer.
      let layer = wrapper.querySelector(
        '.color-overlay-layer'
      );

      if (!layer) {
        layer = document.createElement('span');
        layer.className = 'color-overlay-layer';
        wrapper.appendChild(layer);
      }

      const opacity = Number(colorSettings.opacity) / 100;

      // Apply the overlay color.
      layer.style.backgroundColor = colorSettings.enabled
        ? colorToRgba(colorSettings.color, opacity)
        : 'transparent';
      
      // Get the image's existing border radius.
      const imageRadius = getComputedStyle(img).borderRadius;
      
      // Synchronize the image, wrapper and overlay corners.
      img.style.borderRadius = imageRadius;
      wrapper.style.borderRadius = imageRadius;
      wrapper.style.overflow = 'hidden';
      layer.style.borderRadius = imageRadius;
    });
  }
}

function applySavedLayout() {
  const board = document.querySelector('#final-page');
  if (!board) return;

  let saved;
  try {
    saved = JSON.parse(sessionStorage.getItem('x99-layout-settings') || 'null');
  } catch {
    saved = null;
  }
  if (!saved) return;
  saved = updatePresetOrder(saved);

  applyLayers(board, saved.layers);
  const findPart = (id) => board.querySelector(`#${id}, .${id}`);
  const order = Array.isArray(saved.order) ? saved.order : [];
  board.style.setProperty('display', 'flex', 'important');
  board.style.setProperty('flex-direction', 'column', 'important');
  if (Number.isFinite(saved.gap)) board.style.setProperty('gap', `${saved.gap}px`);
  if (Number.isFinite(saved.padding)) board.style.setProperty('padding', `${saved.padding}px  ${saved.padding}px 48px`);

  order.forEach((id, index) => {
    const element = findPart(id);
    if (!element) return;
    element.style.setProperty('order', String(index), 'important');
    board.appendChild(element);
    element.hidden = Boolean(saved.hidden?.[id] || saved.removed?.includes(id));
  });

  layoutPieces(board).forEach(({ element, key }) => {
    element.hidden = saved.removed?.includes(key) || false;
    const position = saved.positions?.[key];
    if (position) element.style.transform = `translate(${position.x}px, ${position.y}px)`;
  });
  ['project-name', 'accessibility-warning'].forEach((id) => {
    const position = saved.positions?.[id];
    const element = findPart(id);
    if (position && element) element.style.transform = `translate(${position.x}px, ${position.y}px)`;
  });
}

// Apply styles when images are loaded.
function initializeFinalStyles() {
  applyFinalStyles();
  applySavedLayout();
  applyElementStyles();

  const imageContainer = document.querySelector(
    '#editing-selected-images'
  );

  if (imageContainer) {
    const observer = new MutationObserver(() => {
      applyFinalStyles();
    });

    observer.observe(imageContainer, {
      childList: true
    });
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initializeFinalStyles);
else initializeFinalStyles();

document.addEventListener('x99-design-applied', () => {
  applyFinalStyles();
  applySavedLayout();
  applyElementStyles();
});

// Also respond to the custom image-loaded event.
document.addEventListener('finalimagesloaded', () => {
  applyFinalStyles();
  applySavedLayout();
  applyElementStyles();
});

document.addEventListener('x99-elements-rendered', applySavedLayout);
