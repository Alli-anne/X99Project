
import { selectedImages, notifySelectionChange, selectUploadedImage, MAX_SELECTED_IMAGES }
    from './image-selection.js';

import {
    saveUploadedImage,
    getAllUploadedImages,
    deleteUploadedImage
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
            const photo = {
                id,
                key,
                category: 'uploaded',
                url: imageURL,
                alt: file.name
            };
            if (!uploadedImages.some(image => image.key === key)) uploadedImages.push(photo);
            const selected = selectedImages.find(image => image.key === key);
            if (selected) Object.assign(selected, photo);
        });
        displayUploadedImages();
        notifySelectionChange();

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
        if (selectedImages.length >= MAX_SELECTED_IMAGES) {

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

    const item = document.createElement('div');
    item.className = 'image-upload__item';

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

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'image-upload__remove';
    remove.textContent = '× Remove';
    remove.setAttribute('aria-label', `Remove uploaded image ${photo.alt}`);
    remove.addEventListener('click', () => removeUploadedImage(photo, remove));

    // Keep removal separate from the checkbox so it cannot toggle selection.
    item.append(tile, remove);
    return item;

}

async function removeUploadedImage(photo, button) {
    if (uploadInput.disabled) return;
    const index = uploadedImages.findIndex(image => image.key === photo.key);
    if (index === -1) return;
    button.disabled = true;
    button.textContent = 'Removing…';
    uploadInput.disabled = true;
    document.dispatchEvent(new CustomEvent('imageuploadstate', { detail: { busy: true } }));
    try {
        await deleteUploadedImage(photo.key);
        uploadedImages.splice(index, 1);
        const selectedIndex = selectedImages.findIndex(image => image.key === photo.key);
        if (selectedIndex !== -1) selectedImages.splice(selectedIndex, 1);
        notifySelectionChange();

        // Do not leave the current board pointing at a deleted upload.
        let design;
        try { design = JSON.parse(sessionStorage.getItem('x99-generated-design') || 'null'); } catch {}
        if (design) {
            for (const key of ['imageKeys', 'imageIds']) {
                if (Array.isArray(design[key])) design[key] = design[key].filter(value => value !== photo.key);
            }
            sessionStorage.setItem('x99-generated-design', JSON.stringify(design));
        }
        URL.revokeObjectURL(photo.url);
        displayUploadedImages();
        showUploadMessage(`${photo.alt} removed. ${selectedImages.length} of ${MAX_SELECTED_IMAGES} images selected.`);
    } catch (error) {
        console.error('Could not remove uploaded image:', error);
        button.disabled = false;
        button.textContent = '× Remove';
        showUploadMessage('This image could not be removed. Please try again.');
    } finally {
        uploadInput.disabled = false;
        document.dispatchEvent(new CustomEvent('imageuploadstate', { detail: { busy: false } }));
        if (!button.isConnected) {
            const buttons = uploadGrid.querySelectorAll('.image-upload__remove');
            (buttons[Math.min(index, buttons.length - 1)] || uploadInput).focus();
        }
    }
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
    let replacedSelection = false;
    let failedUploads = 0;
    uploadInput.disabled = true;
    uploadGrid.setAttribute('aria-busy', 'true');
    document.dispatchEvent(new CustomEvent('imageuploadstate', { detail: { busy: true } }));

    for (const file of files) {

        if (!isValidImage(file)) { failedUploads++; continue; }

        const id = crypto.randomUUID();

        const key = `uploaded-${id}`;

        try {

            // Decode before saving, so a renamed or corrupt file cannot become a selection.
            const validationURL = URL.createObjectURL(file);
            try {
                const preview = new Image();
                preview.src = validationURL;
                await preview.decode();
            } finally { URL.revokeObjectURL(validationURL); }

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
            replacedSelection = selectUploadedImage(photo) || replacedSelection;

            successfulUploads++;

        } catch (error) {
            failedUploads++;

            console.error('Image upload failed:', error);

            showUploadMessage(
                'An image could not be saved. Please try again.'
            );

        }

    }

    if (successfulUploads > 0) {

        displayUploadedImages();

        showUploadMessage(
            `${successfulUploads} image(s) uploaded. ${selectedImages.length} of ${MAX_SELECTED_IMAGES} images selected.${replacedSelection ? ' The newest upload replaced the oldest selection.' : ''} Your selected uploads will inspire the palette and appear on your design board.${failedUploads ? ` ${failedUploads} file(s) could not be uploaded; use a valid JPG, PNG, WEBP, or GIF under 5MB.` : ''}`
        );

    }

    // Reset input so the same file can be uploaded again.
    uploadInput.value = '';
    uploadInput.disabled = false;
    uploadGrid.removeAttribute('aria-busy');
    document.dispatchEvent(new CustomEvent('imageuploadstate', { detail: { busy: false } }));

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
window.addEventListener('pagehide', (event) => {
    if (event.persisted) return;

    uploadedImages.forEach((photo) => {

        URL.revokeObjectURL(photo.url);

    });

});
