
import { selectedImages, notifySelectionChange }
    from './image-selection.js';

import {
    saveUploadedImage,
    getAllUploadedImages
} from './image-storage.js';

const uploadInput = document.querySelector('#user-image-input');
const uploadGrid = document.querySelector('.image-upload__grid');
const uploadMessage = document.querySelector('.image-upload__message');

const uploadedImages = [];

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif'
];

async function restoreUploadedImages() {
    try {
        const savedImages = await getAllUploadedImages();
        savedImages.forEach(({ key, file }) => {
            const id = key.replace('uploaded-', '');
            const imageURL = URL.createObjectURL(file);
            uploadedImages.push({
                id,
                key,
                category: 'uploaded',
                url: imageURL,
                alt: file.name
            });
        });
        displayUploadedImages();

    } catch (error) {
        console.error('Could not restore uploaded images:', error);
        showUploadMessage(
            'Your previously uploaded images could not be loaded.'
        );
    }
}

// Display upload messages.
function showUploadMessage(message) {

    if (uploadMessage) {
        uploadMessage.textContent = message;
    }

}


// Validate uploaded files.
function isValidImage(file) {

    if (!ALLOWED_TYPES.includes(file.type)) {
        showUploadMessage('Please upload a JPG, PNG, WEBP, or GIF image.');
        return false;
    }

    if (file.size > MAX_FILE_SIZE) {
        showUploadMessage('Images must be smaller than 5MB.');
        return false;
    }

    return true;

}


// Check whether an uploaded image is selected.
function isImageSelected(photo) {

    return selectedImages.some(
        (image) => image.key === photo.key
    );

}


// Update the selection appearance.
function updateUploadedImageTiles() {

    if (!uploadGrid) return;

    const tiles = uploadGrid.querySelectorAll(
        '.image-upload__tile'
    );

    tiles.forEach((tile) => {

        const isSelected = selectedImages.some(
            (image) => image.key === tile.dataset.imageKey
        );

        tile.style.border = isSelected
            ? '3px solid #839096'
            : 'none';

        tile.setAttribute(
            'aria-checked',
            String(isSelected)
        );

        const image = tile.querySelector('img');

        tile.setAttribute(
            'aria-label',
            `${image.alt}${isSelected ? ', selected' : ''}`
        );

    });

}


// Select or deselect an uploaded image.
function toggleUploadedImage(photo) {

    const selectedIndex = selectedImages.findIndex(
        (image) => image.key === photo.key
    );

    if (selectedIndex !== -1) {

        // Deselect an existing image.
        selectedImages.splice(selectedIndex, 1);

    } else {

        // Enforce the shared two-image limit.
        if (selectedImages.length >= 2) {

            showUploadMessage('You can only select two images.');

            return;
        }

        selectedImages.push({
            key: photo.key,
            id: photo.id,
            category: 'uploaded',
            url: photo.url,
            alt: photo.alt
        });

    }

    updateUploadedImageTiles();

    notifySelectionChange();

    showUploadMessage('');

}


// Create an uploaded image tile.
function createUploadedImageTile(photo) {

    const tile = document.createElement('figure');

    tile.className = 'image-upload__tile';

    tile.dataset.imageKey = photo.key;

    tile.setAttribute('role', 'checkbox');
    tile.setAttribute('tabindex', '0');

    const image = document.createElement('img');

    image.className = 'style-preview__image';
    image.src = photo.url;
    image.alt = photo.alt;

    image.width = 600;
    image.height = 600;

    image.loading = 'lazy';
    image.decoding = 'async';

    tile.append(image);

    function handleSelection() {
        toggleUploadedImage(photo);
    }

    tile.addEventListener('click', handleSelection);

    tile.addEventListener('keydown', (event) => {

        if (event.key === 'Enter' || event.key === ' ') {

            event.preventDefault();

            handleSelection();

        }

    });

    return tile;

}


// Display uploaded images.
function displayUploadedImages() {

    if (!uploadGrid) return;

    uploadGrid.replaceChildren();

    uploadedImages.forEach((photo) => {

        const tile = createUploadedImageTile(photo);

        uploadGrid.append(tile);

    });

    updateUploadedImageTiles();

}


// Process uploaded files.
async function handleImageUpload(event) {

    const files = Array.from(event.target.files);

    if (!files.length) return;

    let successfulUploads = 0;

    for (const file of files) {

        if (!isValidImage(file)) continue;

        const id = crypto.randomUUID();

        const key = `uploaded-${id}`;

        try {

            // Save the actual image file in IndexedDB.
            await saveUploadedImage(key, file);

            // Create a temporary URL for the current page.
            const imageURL = URL.createObjectURL(file);

            const photo = {
                id,
                key,
                category: 'uploaded',
                url: imageURL,
                alt: file.name
            };

            uploadedImages.push(photo);

            successfulUploads++;

        } catch (error) {

            console.error('Image upload failed:', error);

            showUploadMessage(
                'An image could not be saved. Please try again.'
            );

        }

    }

    if (successfulUploads > 0) {

        displayUploadedImages();

        showUploadMessage(
            `${successfulUploads} image(s) uploaded successfully.`
        );

    }

    // Reset input so the same file can be uploaded again.
    uploadInput.value = '';

}


// Keep uploaded tile appearance synchronized with preset selections.
document.addEventListener('imagesselectionchange', () => {

    updateUploadedImageTiles();

});


// Initialize uploads.
if (uploadInput && uploadGrid) {
    uploadInput.addEventListener(
        'change',
        handleImageUpload
    );
    restoreUploadedImages();
}

// Clean up temporary URLs when leaving the page.
window.addEventListener('pagehide', () => {

    uploadedImages.forEach((photo) => {

        URL.revokeObjectURL(photo.url);

    });

});
