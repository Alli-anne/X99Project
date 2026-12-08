import { saveUploadedImage, getUploadedImage } from './image-storage.js';
// Keep added elements with this tab's project, including on the final page.
const board = document.querySelector('#edit-page, #final-page');
const trigger = document.querySelector('#shapes');
const storageKey = 'x99-shape-elements';
const types = { rectangle: 'Rectangle', circle: 'Circle', triangle: 'Triangle', line: 'Line', text: 'Text', button: 'Button', image: 'Image' };
const hasText = item => item && ['text', 'button'].includes(item.type);
let elements = [];
try {
  const saved = JSON.parse(sessionStorage.getItem(storageKey) || '[]');
  if (Array.isArray(saved)) elements = saved.filter(item => item && types[item.type]);
} catch { /* A new project starts with no added elements. */ }

let selectForStyling = () => {};
let styleAddedElement = () => {};
const imageLoads = [];
export const selectAddedElement = node => selectForStyling(node);
export const updateAddedElement = (node, property, value) => styleAddedElement(node, property, value);

if (board) {
  const area = document.createElement('div');
  area.className = 'shape-elements';
  area.setAttribute('aria-label', 'Added design elements');
  board.append(area);
  let selectedId = null;
  let panel;
  let settings;
  const imageURLs = new Map();
  const save = () => sessionStorage.setItem(storageKey, JSON.stringify(elements));
  const selected = () => elements.find(item => item.id === selectedId);

  function updateElement(node, item) {
    node.style.setProperty('--element-color', item.color);
    node.style.width = `${item.size}px`;
    node.style.height = `${item.type === 'line' ? 12 : item.size}px`;
    node.style.transform = `translate(${item.x}px, ${item.y}px)`;
    node.style.filter = item.filter || 'none';
    if (item.type === 'image') node.style.height = 'auto';
    if (hasText(item)) {
      node.style.height = 'auto';
      if (item.backgroundColor) node.style.backgroundColor = item.backgroundColor;
      node.style.fontFamily = item.fontFamily || 'inherit';
      node.style.fontSize = `${item.fontSize ?? 24}px`;
      node.style.color = item.type === 'text' ? item.color : (item.textColor || '#ffffff');
      node.style.padding = item.type === 'button' ? `${item.padding ?? 16}px` : '0';
      node.style.borderRadius = item.type === 'button' ? `${item.radius ?? 12}px` : '0';
      node.querySelector('span').textContent = item.text ?? (item.type === 'text' ? 'Your text' : 'Button');
    }
  }

  function select(id) {
    selectedId = id;
    area.querySelectorAll('.design-element').forEach(node => {
      node.classList.toggle('is-selected', node.dataset.elementId === id);
    });
    const item = selected();
    if (!settings) return;
    settings.disabled = !item;
    settings.hidden = !item;
    settings.querySelector('.element-text-settings').hidden = !hasText(item);
    settings.querySelector('.element-button-settings').hidden = item?.type !== 'button';
    if (item) {
      settings.querySelector('#shape-color').value = item.color;
      settings.querySelector('#shape-size').value = item.size;
      settings.querySelector('output').textContent = `${item.size}px`;
      settings.querySelector('#element-text').value = item.text ?? '';
      settings.querySelector('#element-font-size').value = item.fontSize ?? 24;
      settings.querySelector('#element-text-color').value = item.textColor || '#ffffff';
      settings.querySelector('#element-padding').value = item.padding ?? 16;
      settings.querySelector('#element-radius').value = item.radius ?? 12;
      settings.querySelector('label[for="shape-size"]').firstChild.textContent = hasText(item) ? 'Width ' : 'Size ';
      settings.querySelector('label[for="shape-color"]').textContent = item.type === 'button' ? 'Background color' : item.type === 'text' ? 'Text color' : 'Color';
    }
  }

  function open() {
    document.querySelectorAll('#border-popout, #color-popout').forEach(other => { other.hidden = true; });
    document.querySelectorAll('#boarders, #colors').forEach(other => other.setAttribute('aria-expanded', 'false'));
    // Stop the color-styling tool before editing an added element.
    if (document.body.classList.contains('draw-mode')) document.querySelector('#draw')?.click();
    panel.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    document.querySelector('#edit-tools').open = true;
  }

  function render() {
    area.replaceChildren();
    area.hidden = elements.length === 0;
    elements.forEach(item => {
      const node = document.createElement(trigger ? 'button' : item.type === 'text' ? 'p' : 'div');
      node.className = `design-element design-element--${item.type}`;
      node.dataset.elementId = item.id;
      if (trigger || !hasText(item)) node.setAttribute('aria-label', `${types[item.type]} element`);
      if (trigger) node.type = 'button';
      else if (!hasText(item)) node.setAttribute('role', 'img');
      if (item.type === 'image') {
        const image = document.createElement('img');
        image.alt = item.name || 'Uploaded image';
        image.draggable = false;
        node.append(image);
        if (imageURLs.has(item.imageKey)) image.src = imageURLs.get(item.imageKey);
        else imageLoads.push(getUploadedImage(item.imageKey).then(file => {
          if (!file) { image.alt = 'Uploaded image is no longer available'; return; }
          const url = URL.createObjectURL(file);
          imageURLs.set(item.imageKey, url);
          image.src = url;
          return image.decode().catch(() => {});
        }).catch(() => { image.alt = 'Could not load uploaded image'; }));
      }
      if (hasText(item)) node.append(document.createElement('span'));
      updateElement(node, item);
      area.append(node);
      if (!trigger) return;
      node.addEventListener('click', () => {
        if (board.classList.contains('layout-mode')) return;
        document.dispatchEvent(new CustomEvent('x99-select-element', { detail: node }));
      });
      // Added elements follow the same Arrange-only movement rule as the board.
      node.addEventListener('pointerdown', event => {
        if (event.button !== 0 || !board.classList.contains('layout-mode')) return;
        event.stopPropagation();
        select(item.id);
        node.focus();
        const start = { x: item.x, y: item.y, clientX: event.clientX, clientY: event.clientY };
        node.setPointerCapture(event.pointerId);
        const move = next => {
          if (!board.classList.contains('layout-mode')) { end(); return; }
          item.x = start.x + next.clientX - start.clientX;
          item.y = start.y + next.clientY - start.clientY;
          updateElement(node, item);
        };
        const end = () => {
          node.removeEventListener('pointermove', move);
          node.removeEventListener('pointerup', end);
          node.removeEventListener('pointercancel', end);
          if (node.hasPointerCapture(event.pointerId)) node.releasePointerCapture(event.pointerId);
          save();
        };
        node.addEventListener('pointermove', move);
        node.addEventListener('pointerup', end);
        node.addEventListener('pointercancel', end);
      });
      node.addEventListener('keydown', event => {
        if (!board.classList.contains('layout-mode')) return;
        const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
        if (!direction) return;
        event.preventDefault();
        event.stopPropagation();
        item.x += direction[0] * (event.shiftKey ? 10 : 1);
        item.y += direction[1] * (event.shiftKey ? 10 : 1);
        updateElement(node, item);
        save();
      });
    });
    if (panel) select(selectedId);
    document.dispatchEvent(new CustomEvent('x99-elements-rendered'));
  }

  if (trigger) {
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', 'shapes-popout');
    panel = document.createElement('div');
    panel.id = 'shapes-popout';
    panel.className = 'border-popout';
    panel.hidden = true;
    panel.innerHTML = `<div class="tool-panel-heading"><h3>Add elements</h3><button type="button" class="tool-close" aria-label="Close add elements">×</button></div>
      <p>Choose an element to add. Click it to edit. Turn on Arrange layout to drag it or move it with arrow keys.</p>
      <div class="shape-choices"></div>
      <fieldset id="added-element-settings" hidden disabled><legend>Selected element</legend>
        <label for="shape-color">Color</label><input id="shape-color" type="color" value="#839096">
        <label for="shape-size">Size <output>100px</output></label><input id="shape-size" type="range" min="24" max="600" value="100">
        <div class="element-text-settings" hidden>
          <label for="element-text">Text</label><textarea id="element-text" rows="3" maxlength="1000"></textarea>
          <label for="element-font-size">Text size</label><input id="element-font-size" type="range" min="12" max="72" value="24">
        </div>
        <div class="element-button-settings" hidden>
          <label for="element-text-color">Text color</label><input id="element-text-color" type="color" value="#ffffff">
          <label for="element-padding">Padding</label><input id="element-padding" type="range" min="0" max="48" value="16">
          <label for="element-radius">Corner rounding</label><input id="element-radius" type="range" min="0" max="100" value="12">
        </div>
        <button type="button" class="shape-remove">Remove element</button>
      </fieldset>`;
    document.querySelector('#edit-tools').append(panel);
    settings = panel.querySelector('fieldset');
    // Added elements use the same inspector as the existing board content.
    document.querySelector('#draw-style-popout').append(settings);
    for (const id of ['shape-color', 'element-text-color']) {
      settings.querySelector(`#${id}`).hidden = true;
      settings.querySelector(`label[for="${id}"]`).hidden = true;
    }
    selectForStyling = node => { select(node?.dataset.elementId || null); };
    styleAddedElement = (node, property, value) => {
      const item = elements.find(item => item.id === node.dataset.elementId);
      if (!item) return;
      const key = property === 'backgroundColor' ? (item.type === 'text' ? 'backgroundColor' : 'color') : property === 'color' ? (item.type === 'text' ? 'color' : 'textColor') : property;
      item[key] = value;
      updateElement(node, item); save(); select(item.id);
    };
    const upload = document.createElement('input');
    upload.type = 'file'; upload.accept = 'image/jpeg,image/png,image/webp,image/gif'; upload.multiple = true; upload.hidden = true;
    const uploadStatus = document.createElement('p'); uploadStatus.setAttribute('role', 'status');
    panel.append(upload, uploadStatus);
    upload.addEventListener('change', async () => {
      const uploadButton = panel.querySelector('[data-add-image]');
      uploadButton.disabled = true;
      for (const file of upload.files) {
        if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type) || file.size > 5 * 1024 * 1024) {
          uploadStatus.textContent = 'Choose a JPG, PNG, WebP, or GIF under 5 MB.'; continue;
        }
        const url = URL.createObjectURL(file);
        try {
          const preview = new Image(); preview.src = url; await preview.decode();
          const imageKey = `uploaded-${crypto.randomUUID()}`;
          await saveUploadedImage(imageKey, file);
          imageURLs.set(imageKey, url);
          const item = { id: crypto.randomUUID(), type: 'image', imageKey, name: file.name, size: 320, color: '#ffffff', x: 0, y: 0 };
          elements.push(item); selectedId = item.id; save(); render();
          area.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'center' });
          uploadStatus.textContent = `${file.name} added at the bottom of your design.`;
        } catch {
          URL.revokeObjectURL(url);
          uploadStatus.textContent = `Could not add ${file.name}. Please try another image.`;
        }
      }
      upload.value = ''; uploadButton.disabled = false;
    });
    const close = () => {
      panel.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
    };
    trigger.addEventListener('click', () => panel.hidden ? open() : close());
    panel.querySelector('.tool-close').addEventListener('click', close);
    document.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
    document.querySelector('#edit-tools').addEventListener('click', event => {
      if (event.target.closest('.tools:not(#shapes)')) close();
    });
    document.querySelector('#edit-tools').addEventListener('toggle', event => {
      if (!event.currentTarget.open) close();
    });
    Object.entries(types).forEach(([type, label]) => {
      const button = document.createElement('button');
      button.type = 'button';
      if (type === 'image') {
        button.textContent = '＋ Upload image'; button.dataset.addImage = 'true';
        button.addEventListener('click', () => upload.click());
        panel.querySelector('.shape-choices').append(button); return;
      }
      button.textContent = `${{ rectangle: '▰', circle: '●', triangle: '▲', line: '━', text: 'T', button: '▣' }[type]} ${label}`;
      button.addEventListener('click', () => {
        const paletteColor = document.querySelector('.palette-swatch')?.textContent.trim().replace('#', '');
        const item = { id: crypto.randomUUID(), type, size: 100, color: /^[0-9a-f]{6}$/i.test(paletteColor) ? `#${paletteColor}` : '#839096', x: 0, y: 0 };
        if (hasText(item)) {
          Object.assign(item, { size: 220, text: type === 'text' ? 'Your text' : 'Button', fontSize: 24, textColor: '#ffffff', padding: 16, radius: 12 });
          if (type === 'text') item.color = '#222222';
          else {
            const rgb = item.color.slice(1).match(/../g).map(channel => parseInt(channel, 16));
            item.textColor = (rgb[0] * .299 + rgb[1] * .587 + rgb[2] * .114) > 150 ? '#000000' : '#ffffff';
          }
        }
        elements.push(item);
        selectedId = item.id;
        save();
        render();
        area.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'center' });
        area.lastElementChild.focus({ preventScroll: true });
        document.dispatchEvent(new CustomEvent('x99-select-element', { detail: area.lastElementChild }));
      });
      panel.querySelector('.shape-choices').append(button);
    });
    settings.querySelectorAll('input, textarea').forEach(input => input.addEventListener('input', () => {
      const item = selected();
      if (!item) return;
      item.color = settings.querySelector('#shape-color').value;
      item.size = Number(settings.querySelector('#shape-size').value);
      if (hasText(item)) {
        item.text = settings.querySelector('#element-text').value;
        item.fontSize = Number(settings.querySelector('#element-font-size').value);
        item.textColor = settings.querySelector('#element-text-color').value;
        item.padding = Number(settings.querySelector('#element-padding').value);
        item.radius = Number(settings.querySelector('#element-radius').value);
      }
      settings.querySelector('output').textContent = `${item.size}px`;
      updateElement([...area.children].find(node => node.dataset.elementId === item.id), item);
      save();
    }));
    settings.querySelector('.shape-remove').addEventListener('click', () => {
      elements = elements.filter(item => item.id !== selectedId);
      selectedId = null;
      save();
      render();
    });
  }
  render();
  window.addEventListener('pagehide', event => { if (!event.persisted) imageURLs.forEach(url => URL.revokeObjectURL(url)); });
}
export const elementsReady = Promise.all(imageLoads);
