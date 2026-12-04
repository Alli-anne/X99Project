const button = document.querySelector('#reset-project');
const status = document.querySelector('#reset-status');
const projectKey = key => key.startsWith('x99-') || key === 'selectedImages'
  || ['projectButtonStyle', 'projectBorderSettings', 'projectColorSettings'].includes(key);

button.addEventListener('click', async () => {
  button.disabled = true;
  status.textContent = 'Clearing saved project data…';
  try {
    // Only remove Easy Design settings, not unrelated localhost applications.
    for (const storage of [localStorage, sessionStorage]) {
      Object.keys(storage).filter(projectKey).forEach(key => storage.removeItem(key));
    }
    await new Promise((resolve, reject) => {
      const request = indexedDB.deleteDatabase('easy-design-images');
      request.onsuccess = resolve;
      request.onerror = () => reject(request.error);
      request.onblocked = () => { status.textContent = 'Close other Easy Design tabs to finish clearing uploaded images.'; };
    });
    if ('caches' in window) {
      const names = await caches.keys();
      await Promise.all(names.filter(name => /easy-design|x99/i.test(name)).map(name => caches.delete(name)));
    }
    // Local development can also request a browser-managed HTTP cache and
    // cookie reset, including cookies that JavaScript cannot access.
    let browserCacheReset = false;
    if (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
      try {
        const response = await fetch('/__easy-design/reset-browser-data', { method: 'POST', cache: 'no-store' });
        browserCacheReset = response.status === 204;
      } catch { /* Saved project data is still cleared if the server is unavailable. */ }
    }
    status.textContent = 'Saved design, settings, and uploaded images cleared.'
      + (browserCacheReset ? ' Browser cache and cookie clearing requested.' : ' This project does not use cookies.');
    button.hidden = true;
    document.querySelector('#reset-done').hidden = false;
  } catch (error) {
    status.textContent = `Could not finish resetting: ${error.message}. Please try again.`;
    button.disabled = false;
  }
});
