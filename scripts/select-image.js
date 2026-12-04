import { imagesByCategory } from './category-images.js';

import {
  selectedImages,
  notifySelectionChange,
  MAX_SELECTED_IMAGES
} from './image-selection.js';

const categories = document.querySelectorAll('input[name="category"]');
const previewGrid = document.querySelector('.style-preview__grid');
const previewTitle = document.querySelector('#preview-title');

function clearSelectedImages() {

  for (let i = selectedImages.length - 1; i >= 0; i--) {

    if (selectedImages[i].category !== 'uploaded') {
      selectedImages.splice(i, 1);
    }

  }

  notifySelectionChange();

}


function toggleImageSelection(photo, category, tile) {
  const imageKey = `${category}-${photo.id}`;

  const selectedIndex = selectedImages.findIndex(
    (image) => image.key === imageKey
  );

  if (selectedIndex !== -1) {
    // Clicking a selected image deselects it.
    selectedImages.splice(selectedIndex, 1);
  } else {
    // If two images are selected, do nothing.
    if (selectedImages.length >= MAX_SELECTED_IMAGES) {
      return;
    }

    selectedImages.push({
      key: imageKey,
      id: photo.id,
      category,
      url: photo.url,
      alt: photo.alt
    });
  }

  notifySelectionChange();
}

function updatePresetTiles() {
  if (!previewGrid) return;
  // Uploads share these same two selection slots.
  const tiles = previewGrid.querySelectorAll('.style-preview__tile');

  tiles.forEach((currentTile) => {
    const isSelected = selectedImages.some(
      (image) => image.key === currentTile.dataset.imageKey
    );

    currentTile.style.border = isSelected
      ? '3px solid #839096'
      : 'none';

    currentTile.setAttribute('aria-checked', String(isSelected));
    currentTile.setAttribute(
      'aria-label',
      `${currentTile.querySelector('img').alt}${isSelected ? ', selected' : ''}`
    );
  });

}

document.addEventListener('imagesselectionchange', updatePresetTiles);


// Build one square image tile for every photo in the category's list.
function showImages(category) {
  const photos = imagesByCategory[category];
  if (!photos || !previewGrid) return;

  if (previewTitle) {
    previewTitle.textContent =
      category.charAt(0).toUpperCase() + category.slice(1);
  }

  previewGrid.replaceChildren();

  const tiles = photos.map((photo) => {
    const tile = document.createElement('figure');
    tile.className = 'style-preview__tile';
    tile.setAttribute('role', 'checkbox');
    tile.setAttribute('tabindex', '0');

    const imageKey = `${category}-${photo.id}`;
    const isSelected = selectedImages.some(
      (image) => image.key === imageKey
    );

    tile.dataset.imageKey = imageKey;
    
    tile.setAttribute('aria-checked', String(isSelected));
    tile.style.border = isSelected
      ? '3px solid #839096'
      : 'none';

    const image = document.createElement('img');
    image.className = 'style-preview__image';
    image.src = photo.url;
    image.alt = photo.alt;
    image.width = 600;
    image.height = 600;
    image.loading = 'lazy';
    image.decoding = 'async';

    tile.append(image);

    tile.addEventListener('click', () => {
      toggleImageSelection(photo, category, tile);
    });

    tile.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggleImageSelection(photo, category, tile);
      }
    });

    return tile;
  });

  previewGrid.append(...tiles);
}

// Clear previous selections when a new category is selected.
categories.forEach((input) => {
  input.addEventListener('change', () => {
    if (input.checked) {
      clearSelectedImages();
      showImages(input.value);
    }
  });
});

// Display the initially selected category.
const initialCategory = [...categories].find(
  (input) => input.checked
);

if (initialCategory) {
  showImages(initialCategory.value);
}
