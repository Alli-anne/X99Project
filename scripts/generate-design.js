import { loadDesignOptions, nextPalette } from './design-options.js';
import { layoutPresets, presetSettings } from './layout-presets.js';
import { imagesByCategory } from './category-images.js';
import { getUploadedImage } from './image-storage.js';
import { selectedImages } from './image-selection.js';
import { colorsFromUploadedFile, paletteFromImageColors } from './image-palette.js';

const designStorageKey = 'x99-generated-design';
const fontOverridesKey = 'x99-font-overrides';
const paletteRoles = ['primary', 'secondary', 'accent', 'background'];

function paletteLuminance(hex) {
  const value = hex.replace('#', '');
  const full = value.length === 3 ? value.split('').map((part) => part + part).join('') : value;
  return [0, 2, 4].map((index) => Number.parseInt(full.slice(index, index + 2), 16) / 255)
    .map((channel) => channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
    .reduce((total, channel, index) => total + channel * [0.2126, 0.7152, 0.0722][index], 0);
}

function readablePaletteColor(background, colors) {
  return [...paletteRoles.map(role => colors[role]), ...Object.values(JSON.parse(sessionStorage.getItem('x99-palette-extra-colors') || '{}'))]
    .sort((first, second) => {
      const contrast = (color) => {
        const firstLuminance = paletteLuminance(background);
        const secondLuminance = paletteLuminance(color);
        return (Math.max(firstLuminance, secondLuminance) + 0.05) /
          (Math.min(firstLuminance, secondLuminance) + 0.05);
      };
      return contrast(second) - contrast(first);
    })[0];
}

function blackOrWhite(hex) {
  return paletteLuminance(hex) > 0.179 ? '#000000' : '#ffffff';
}

function blendHex(first, second, amount = 0.5) {
  const toRgb = (hex) => hex.replace('#', '').match(/.{2}/g).map((part) => Number.parseInt(part, 16));
  const firstRgb = toRgb(first);
  const secondRgb = toRgb(second);
  return `#${firstRgb.map((channel, index) => Math.round(channel + (secondRgb[index] - channel) * amount).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

function distinctBlend(first, second, existing) {
  for (const amount of [0.35, 0.5, 0.65, 0.8]) {
    const candidate = blendHex(first, second, amount);
    if (!existing.has(candidate)) return candidate;
  }
  return blendHex(first, second, 0.5);
}
const imageLookup = new Map(
  Object.entries(imagesByCategory).flatMap(([category, photos]) =>
    photos.map((photo) => [`${category}-${photo.id}`, photo])
  )
);

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function getSelectedDesign() {
  return JSON.parse(
    sessionStorage.getItem('selectedImages') || '[]'
  );
}

function chooseDesign(options, category, selectedImages) {
  const palettes = options.palettes.filter((palette) =>
    palette.categories.includes(category)
  );
  if (!palettes.length) {
    throw new Error('No palettes are available for this category.');
  }
  const palette = nextPalette(palettes);
  const previous = getSavedDesign();
  const previousPairing = options.fontPairings.find(pairing => pairing.id === previous?.fontPairingId);
  const pairings = options.fontPairings.filter(pairing => pairing.heading.family !== previousPairing?.heading.family);
  const pairing = randomItem(pairings);

  if (!palette || !pairing) {
    throw new Error('No matching palette and font pairing was found.');
  }

  return {
    category,
    imageKeys: selectedImages.map((image) => image.key),
    paletteId: palette.id,
    fontPairingId: pairing.id,
    layoutPreset: randomItem(Object.keys(layoutPresets).filter(id => id !== previous?.layoutPreset)),
    buttonStyle: {
      padding: randomItem([8, 12, 18, 24]),
      size: randomItem([20, 24, 28, 32]),
      font: `"${pairing.body.family}", ${pairing.body.fallback}`,
      radius: randomItem([0, 8, 18, 32]),
      roles: randomItem([{ 0: 'primary', 1: 'accent' }, { 0: 'secondary', 1: 'primary' }, { 0: 'accent', 1: 'secondary' }])
    }
  };
}

function saveDesign(design) {
  sessionStorage.setItem(designStorageKey, JSON.stringify(design));
}

function getSavedDesign() {
  return JSON.parse(sessionStorage.getItem(designStorageKey) || 'null');
}

function getFontOverrides() {
  return JSON.parse(sessionStorage.getItem(fontOverridesKey) || '{}');
}

// Resolve saved choices back to the JSON, so it remains the source of font data.
function getDesignFonts(options, design = getSavedDesign()) {
  const pairing = options.fontPairings.find((item) => item.id === design?.fontPairingId)
    || options.fontPairings[0];
  const overrides = getFontOverrides();
  return Object.fromEntries(['heading', 'body'].map((role) => [role,
    options.fontPairings.map((item) => item[role])
      .find((font) => font.family === overrides[role]?.family) || pairing[role]
  ]));
}

function applyFonts(board, options, design) {
  const { heading, body } = getDesignFonts(options, design);
  const title = board.querySelector('#project-name');
  title.style.fontFamily = `"${heading.family}", ${heading.fallback}`;
  title.style.fontWeight = heading.weight;
  [[board.querySelector('#header-font'), heading], [board.querySelector('#body-font'), body]]
    .forEach(([list, font]) => {
      list.style.fontFamily = `"${font.family}", ${font.fallback}`;
      const weights = [...new Set(font.weights?.length ? font.weights : [font.weight])];
      list.replaceChildren(...weights.map((weight) => {
        const item = document.createElement('li');
        item.textContent = font.family;
        item.style.fontWeight = weight;
        return item;
      }));
    });
  let stylesheet = document.querySelector('#generated-fonts');
  if (!stylesheet) {
    stylesheet = document.createElement('link');
    stylesheet.id = 'generated-fonts';
    stylesheet.rel = 'stylesheet';
    document.head.append(stylesheet);
  }
  stylesheet.href = fontCssUrl([heading, body]);
}

function fontCssUrl(fonts) {
  const families = fonts.map((font) => {
    const family = encodeURIComponent(font.family).replace(/%20/g, '+');
    const weights = Array.isArray(font.weights) && font.weights.length
      ? font.weights
      : [font.weight];
    return `family=${family}:wght@${weights.join(';')}`;
  });
  return `https://fonts.googleapis.com/css2?${families.join('&')}&display=swap`;
}

async function applyDesign(board, options, design) {
  const palette = options.palettes.find((item) => item.id === design.paletteId);
  const pairing = options.fontPairings.find((item) => item.id === design.fontPairingId);
  if (!palette || !pairing) throw new Error('Saved design options are missing.');

  const savedPalette = JSON.parse(sessionStorage.getItem('x99-palette-colors') || 'null');
  const colors = {
    ...palette.colors,
    ...(design.imagePalette?.colors || {}),
    ...(savedPalette || {}),
    primary: savedPalette?.primary || sessionStorage.getItem('x99-main-color') || palette.colors.primary
  };
  board.designColors = colors;
  const existingColors = new Set(paletteRoles.map(role => colors[role].toUpperCase()));
  const extraOne = !existingColors.has(palette.colors.text.toUpperCase())
    ? palette.colors.text : distinctBlend(colors.primary, colors.secondary, existingColors);
  existingColors.add(extraOne);
  const extraColors = JSON.parse(sessionStorage.getItem('x99-palette-extra-colors') || 'null') || design.imagePalette?.extras || { 'extra-1': extraOne };
  sessionStorage.setItem('x99-palette-extra-colors', JSON.stringify(extraColors));
  if (!sessionStorage.getItem('x99-palette-count')) sessionStorage.setItem('x99-palette-count', '5');
  board.style.backgroundColor = '#fffdfd';
  board.style.color = readablePaletteColor('#fffdfd', colors);

  const title = board.querySelector('#project-name');
  title.textContent = sessionStorage.getItem('x99-project-name') || palette.name;
  applyFonts(board, options, design);
  board.querySelectorAll('#header-font, #body-font').forEach((list) => {
    list.style.color = readablePaletteColor(colors.secondary, colors);
    list.style.backgroundColor = colors.secondary;
  });

  const roles = ['primary', 'secondary', 'accent', 'background'];
  const textRoles = ['onPrimary', 'onSecondary', 'onAccent', 'text'];
  board.querySelectorAll('.palette-swatch').forEach((swatch, index) => {
    if (!roles[index]) return;
    swatch.style.backgroundColor = colors[roles[index]];
    swatch.style.color = blackOrWhite(colors[roles[index]]);
    swatch.textContent = colors[roles[index]].replace('#', '');
  });
  board.querySelectorAll('.btn').forEach((button, index) => {
    const buttonRoles = JSON.parse(sessionStorage.getItem('x99-button-color-roles') || '{}');
    const role = buttonRoles[index] || roles[index % 3];
    button.style.backgroundColor = colors[role];
    button.style.color = readablePaletteColor(colors[role], colors);
  });
  
  const imageContainer = board.querySelector('#editing-selected-images');
  const imageKeys = design.imageKeys || design.imageIds || [];
  
  // Remove old uploaded image URLs.
  imageContainer
    .querySelectorAll('img[data-uploaded-url]')
    .forEach((image) => {
      URL.revokeObjectURL(image.src);
    });
  
  const images = await Promise.all(
    imageKeys.map(async (key) => {
      // Check preset images first.
      const presetPhoto = imageLookup.get(key);
  
      if (presetPhoto) {
        const image = document.createElement('img');
        image.className = 'catagory-img';
        image.src = presetPhoto.url;
        image.alt = presetPhoto.alt;
        image.loading = 'lazy';
        return image;
      }
  
      // Otherwise, retrieve the uploaded image from IndexedDB.
      const uploadedFile = await getUploadedImage(key);
  
      if (!uploadedFile) {
        console.warn(`Image could not be found: ${key}`);
        return null;
      }
  
      const uploadedURL = URL.createObjectURL(uploadedFile);
  
      const image = document.createElement('img');
      image.className = 'catagory-img';
      image.src = uploadedURL;
      image.alt = uploadedFile.name || 'User uploaded image';
      image.loading = 'lazy';
      image.dataset.uploadedUrl = 'true';
  
      return image;
    })
  );
  
  imageContainer.replaceChildren(...images.filter(Boolean));
  
  document.dispatchEvent(
    new CustomEvent('x99-design-applied', { detail: colors })
  );
  
}

async function generateFromVibe() {
  const generateButton = document.querySelector('.vibe-page__generate-button');
  if (!generateButton) return;
  let uploading = false;
  let generating = false;
  const updateBusy = () => {
    generateButton.setAttribute('aria-disabled', String(uploading || generating));
    generateButton.textContent = uploading ? 'Uploading…' : generating ? 'Generating…' : 'Generate';
  };
  document.addEventListener('imageuploadstate', event => {
    uploading = event.detail.busy;
    updateBusy();
  });

  generateButton.addEventListener('click', async (event) => {
    event.preventDefault();
    if (uploading || generating) return;

    const currentSelection = [...selectedImages];

    if (!currentSelection.length) {
      alert('Choose at least one image before generating.');
      return;
    }

    sessionStorage.setItem(
      'selectedImages',
      JSON.stringify(currentSelection)
    );

    const selectedCategory =
      document.querySelector('input[name="category"]:checked')?.value ||
      currentSelection[0]?.category;

    try {
      generating = true;
      updateBusy();
      const options = await loadDesignOptions();
      const design = chooseDesign(options, selectedCategory, currentSelection);
      const samples = await Promise.all(currentSelection.filter(image => image.category === 'uploaded').map(async image => {
        const file = await getUploadedImage(image.key);
        if (!file) throw new Error('One of your uploaded images is missing. Please upload it again.');
        return colorsFromUploadedFile(file);
      }));
      // Interleave both uploads so the first photo cannot fill all the palette slots.
      const combined = Array.from({ length: 8 }, (_, i) => samples.map(colors => colors[i]).filter(Boolean)).flat();
      const imagePalette = paletteFromImageColors(combined, sessionStorage.getItem('x99-main-color'));
      // A new design starts with fresh styles instead of reusing old overrides.
      const keep = new Set(['x99-main-color', 'x99-project-name', 'x99-palette-cycle']);
      Object.keys(sessionStorage).filter(key => key.startsWith('x99-') && !keep.has(key))
        .forEach(key => sessionStorage.removeItem(key));
      ['projectButtonStyle', 'projectBorderSettings', 'projectColorSettings'].forEach(key => localStorage.removeItem(key));
      localStorage.setItem('projectButtonStyle', JSON.stringify(design.buttonStyle));
      localStorage.setItem('projectBorderSettings', JSON.stringify({ buttons: { enabled: false, radius: design.buttonStyle.radius, thickness: 2, color: '#000000' } }));
      sessionStorage.setItem('x99-button-color-roles', JSON.stringify(design.buttonStyle.roles));
      sessionStorage.setItem('x99-layout-settings', JSON.stringify(presetSettings(design.layoutPreset)));
      sessionStorage.setItem('x99-palette-count', '5');
      if (imagePalette) {
        design.imagePalette = imagePalette;
        sessionStorage.setItem('x99-palette-colors', JSON.stringify(imagePalette.colors));
        sessionStorage.setItem('x99-palette-extra-colors', JSON.stringify(imagePalette.extras));
      } else if (getSavedDesign()?.imagePalette) {
        // A deselected upload must not keep influencing the next generated board.
        sessionStorage.removeItem('x99-palette-colors');
        sessionStorage.removeItem('x99-palette-extra-colors');
      }
      if (imagePalette || getSavedDesign()?.imagePalette) {
        sessionStorage.removeItem('x99-palette-history');
        sessionStorage.removeItem('x99-palette-history-future');
      }
      saveDesign(design);

      sessionStorage.removeItem(fontOverridesKey);

      window.location.href = generateButton.href;

    } catch (error) {
      alert(error.message);
    } finally {
      generating = false;
      updateBusy();
    }
  });
}

async function applySavedDesign() {
  const board = document.querySelector('#edit-page, #final-page');
  if (!board) return;
  const design = getSavedDesign();
  try {
    const options = await loadDesignOptions();
    if (design) await applyDesign(board, options, design);
    else applyFonts(board, options);
  } catch (error) {
    console.error(error);
  }
}

async function setupFontRefresh() {
  const buttons = [...document.querySelectorAll('#edit-page .fonts h3 .refresh-button')];
  if (!buttons.length) return;
  buttons.forEach((button, index) => {
    button.addEventListener('click', async () => {
      try {
        const options = await loadDesignOptions();
        const role = index === 0 ? 'heading' : 'body';
        const currentOverrides = getFontOverrides();
        const currentFamily = getDesignFonts(options)[role].family;
        const candidates = [...new Map(options.fontPairings
          .map((item) => [item[role].family, item[role]])).values()]
          .filter((font) => font.family !== currentFamily);
        const nextFont = randomItem(candidates);
        if (!nextFont) return;
        sessionStorage.setItem(fontOverridesKey, JSON.stringify({
          ...currentOverrides,
          [role]: nextFont
        }));
        // Refresh typography without rebuilding colors, images, or the layout.
        applyFonts(document.querySelector('#edit-page'), options);
      } catch (error) {
        console.error('Could not refresh font.', error);
      }
    });
  });
}

generateFromVibe();
export const designReady = applySavedDesign();
setupFontRefresh();
