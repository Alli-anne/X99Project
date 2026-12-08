import { clearUploadedImages } from './image-storage.js';
import { clearProjectSettings } from './project-state.js';

// An epoch also prevents an old open tab or Back navigation restoring a reset board.
const epochKey = 'easy-design-reset-epoch';
const openedEpoch = localStorage.getItem(epochKey);
function checkRestart() {
  if (localStorage.getItem(epochKey) === openedEpoch) return;
  clearProjectSettings(sessionStorage);
  location.replace('opening.html');
}
window.addEventListener('pageshow', checkRestart);
window.addEventListener('storage', event => { if (event.key === epochKey) checkRestart(); });

const button = document.querySelector('#restart-project');
if (button) {
  const dialog = document.createElement('dialog');
  dialog.className = 'restart-dialog';
  dialog.setAttribute('aria-labelledby', 'restart-title');
  dialog.innerHTML = `<h2 id="restart-title">Start fresh?</h2>
    <p>This clears your design, settings, and all uploaded images from this browser. It cannot be undone.</p>
    <div><button type="button" class="restart-cancel">Keep designing</button><button type="button" class="restart-confirm">Clear everything & restart</button></div>
    <p class="restart-status" role="status"></p>`;
  document.body.append(dialog);
  button.addEventListener('click', () => dialog.showModal());
  dialog.querySelector('.restart-cancel').addEventListener('click', () => dialog.close());
  dialog.querySelector('.restart-confirm').addEventListener('click', async event => {
    event.target.disabled = true;
    try {
      await clearUploadedImages();
      clearProjectSettings(localStorage, sessionStorage);
      localStorage.setItem(epochKey, crypto.randomUUID());
      location.replace('opening.html');
    } catch (error) {
      dialog.querySelector('.restart-status').textContent = `Could not finish restarting: ${error.message}. Try again.`;
      event.target.disabled = false;
    }
  });
}
