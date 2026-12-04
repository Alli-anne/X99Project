
export const MAX_SELECTED_IMAGES = 2;
let savedSelection = [];
try { savedSelection = JSON.parse(sessionStorage.getItem('selectedImages') || '[]'); } catch {}
export const selectedImages = Array.isArray(savedSelection)
    ? savedSelection.filter(image => image && typeof image.key === 'string').slice(0, MAX_SELECTED_IMAGES)
    : [];

export function selectUploadedImage(photo) {
    if (selectedImages.some(image => image.key === photo.key)) return false;
    const replaced = selectedImages.length >= MAX_SELECTED_IMAGES;
    if (replaced) selectedImages.shift();
    selectedImages.push(photo);
    notifySelectionChange();
    return replaced;
}

export function notifySelectionChange() {
    sessionStorage.setItem('selectedImages', JSON.stringify(selectedImages));
    const count = document.querySelector('#image-selection-count');
    if (count) count.textContent = `${selectedImages.length} of ${MAX_SELECTED_IMAGES} images selected`;
    document.dispatchEvent(
        new CustomEvent('imagesselectionchange', {
            detail: {
                selectedImages: [...selectedImages]
            }
        })
    );
}

notifySelectionChange();
