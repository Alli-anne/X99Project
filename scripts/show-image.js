
function showSelectedImages() {
  // Generated boards restore uploads from IndexedDB, not expired blob URLs.
  // Let generate-design own that asynchronous rendering instead of racing it.
  if (sessionStorage.getItem('x99-generated-design')) return;
  const container = document.querySelector(
    '#editing-selected-images'
  );

  if (!container) return;

  const selectedImages = JSON.parse(
    sessionStorage.getItem('selectedImages') || '[]'
  );

  container.replaceChildren();

  selectedImages.forEach((photo) => {
    const image = document.createElement('img');

    image.className = 'catagory-img';
    image.src = photo.url;
    image.alt = photo.alt;

    container.append(image);
  });

  // Tell other scripts that the images are ready.
  document.dispatchEvent(
    new CustomEvent('finalimagesloaded')
  );
}

showSelectedImages();
