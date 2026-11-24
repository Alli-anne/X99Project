
export const selectedImages = [];

export function notifySelectionChange() {
    document.dispatchEvent(
        new CustomEvent('imagesselectionchange', {
            detail: {
                selectedImages: [...selectedImages]
            }
        })
    );
}
