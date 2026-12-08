import { selectAddedElement, updateAddedElement } from './shapes-tool.js';
import { applyElementStyles, applyElementStyle, saveElementStyle, visualStyleTarget, softShadow } from './element-styles.js';
import { designReady } from './generate-design.js';

document.addEventListener('DOMContentLoaded', () => {
  const workspace = document.querySelector('#edit-page');
  const trigger = document.querySelector('#draw');
  const panel = document.querySelector('#draw-style-popout');
  const instruction = document.querySelector('#draw-instruction');
  const buttonSettings = document.querySelector('#button-style-popout');
  const addedSettings = document.querySelector('#added-element-settings');
  panel.append(buttonSettings);
  const shadowToggle = document.createElement('button');
  shadowToggle.id = 'element-shadow';
  shadowToggle.type = 'button';
  shadowToggle.className = 'element-shadow-toggle';
  shadowToggle.textContent = 'Drop shadow';
  shadowToggle.setAttribute('aria-pressed', 'false');
  shadowToggle.hidden = true;
  buttonSettings.before(shadowToggle);
  shadowToggle.addEventListener('click', () => {
    if (!selected) return;
    const enabled = shadowToggle.getAttribute('aria-pressed') !== 'true';
    apply('filter', enabled ? softShadow : 'none');
    shadowToggle.setAttribute('aria-pressed', String(enabled));
  });
  // Text color lives in the common color controls, not a second picker.
  document.querySelector('label[for="button-text-color"]').hidden = true;
  document.querySelector('#button-text-color').hidden = true;
  let selected = null;
  const rgbToHex = color => {
    const rgb = color.match(/\d+/g);
    return rgb?.length >= 3 ? '#' + rgb.slice(0, 3).map(channel => Number(channel).toString(16).padStart(2, '0')).join('') : '#ffffff';
  };
  function close() {
    selected?.classList.remove('draw-selected');
    selected = null;
    selectAddedElement(null);
    trigger.classList.remove('active'); trigger.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('draw-mode');
    panel.hidden = true; instruction.hidden = true;
  }
  function apply(property, value) {
    if (!selected) return;
    if (selected.matches('.design-element')) updateAddedElement(selected, property, value);
    else { applyElementStyle(selected, property, value); saveElementStyle(selected, property, value); }
  }
  function colors() {
    for (const [id, property] of [['draw-background-colors', 'backgroundColor'], ['draw-text-colors', 'color']]) {
      const container = document.getElementById(id);
      container.replaceChildren();
      document.querySelectorAll('.palette-swatch').forEach(swatch => {
        const color = swatch.style.backgroundColor || getComputedStyle(swatch).backgroundColor;
        const option = document.createElement('button');
        option.type = 'button'; option.className = 'draw-color-swatch'; option.style.backgroundColor = color;
        option.setAttribute('aria-label', `Use ${rgbToHex(color)} for ${property === 'color' ? 'text' : 'background'}`);
        option.title = rgbToHex(color).toUpperCase();
        option.addEventListener('click', () => apply(property, rgbToHex(color)));
        container.append(option);
      });
    }
  }
  function select(node) {
    if (!node || workspace.classList.contains('layout-mode')) return;
    selected?.classList.remove('draw-selected');
    selected = node; selected.classList.add('draw-selected');
    shadowToggle.hidden = false;
    shadowToggle.setAttribute('aria-pressed', String(getComputedStyle(visualStyleTarget(node)).filter.includes('drop-shadow')));
    selectAddedElement(node.matches('.design-element') ? node : null);
    const isButton = node.matches('.button-div .btn');
    const isFont = node.matches('#header-font, #body-font');
    const isHeader = node.matches('#project-name');
    buttonSettings.hidden = !(isButton || isFont || isHeader);
    buttonSettings.querySelector('legend').textContent = isHeader ? 'Header settings' : isFont ? 'Font settings' : 'Button style';
    document.querySelector('label[for="button-font-family"]').hidden = !isButton;
    document.querySelector('#button-font-family').hidden = !isButton;
    if (!node.matches('.design-element')) addedSettings.hidden = true;
    let selectionLabel = panel.querySelector('.style-selection-label');
    if (!selectionLabel) { selectionLabel = document.createElement('p'); selectionLabel.className = 'style-selection-label'; panel.prepend(selectionLabel); }
    selectionLabel.textContent = node.getAttribute('aria-label') || (node.id === 'header-font' ? 'Header font' : node.id === 'body-font' ? 'Body font' : node.matches('img') ? 'Image' : 'Button');
    const isImage = node.matches('img, .design-element--image');
    let imageHint = panel.querySelector('.image-edit-hint');
    if (!imageHint) {
      imageHint = document.createElement('p');
      imageHint.className = 'image-edit-hint';
      imageHint.textContent = 'Turn on Arrange to move this image independently. Use Image colors for a tint or Borders to change its corners.';
      panel.prepend(imageHint);
    }
    imageHint.hidden = !isImage;
    const colorSections = panel.querySelectorAll('.draw-style-section');
    colorSections[0].hidden = isImage;
    colorSections[1].hidden = isImage || node.matches('.design-element:not(.design-element--text):not(.design-element--button)');
    panel.querySelector('hr').hidden = isImage;
    const style = getComputedStyle(node);
    document.querySelector('#draw-background-custom').value = node.matches('.design-element:not(.design-element--image):not(.design-element--text)') ? (style.getPropertyValue('--element-color').trim() || '#ffffff') : rgbToHex(style.backgroundColor);
    document.querySelector('#draw-text-custom').value = rgbToHex(style.color);
    if (!buttonSettings.hidden) {
      document.querySelector('#button-padding').max = isButton ? 48 : 96;
      document.querySelector('#button-font-size').max = isButton ? 48 : 96;
      document.querySelector('#button-padding').value = parseFloat(style.paddingTop) || 0;
      document.querySelector('#button-padding-value').textContent = `${parseFloat(style.paddingTop) || 0}px`;
      document.querySelector('#button-font-size').value = parseFloat(style.fontSize);
      document.querySelector('#button-font-size-value').textContent = style.fontSize;
      document.querySelector('#button-font-family').value = node.style.fontFamily || 'inherit';
    }
    colors();
    trigger.classList.add('active'); trigger.setAttribute('aria-expanded', 'true');
    instruction.hidden = true; panel.hidden = false;
    // Ensure the sidebar stays open when changing selection within the same tool.
    document.dispatchEvent(new CustomEvent('x99-show-style'));
  }
  trigger.addEventListener('click', () => {
    if (!panel.hidden || !instruction.hidden) { close(); return; }
    trigger.classList.add('active'); trigger.setAttribute('aria-expanded', 'true');
    instruction.hidden = false;
  });
  document.querySelector('.tools-list').addEventListener('click', event => {
    if (event.target.closest('.tools:not(#draw)')) close();
  });
  workspace.addEventListener('click', event => {
    if (workspace.classList.contains('layout-mode') || event.target.closest('.color-palette, .refresh-button, .layout-piece-remove')) return;
    const node = event.target.closest('.design-element, .fonts ul, .button-div .btn, #editing-selected-images img, #project-name');
    if (!node) return;
    if (!node.matches('#project-name')) { event.preventDefault(); event.stopPropagation(); }
    select(node);
  }, true);
  document.addEventListener('x99-select-element', event => select(event.detail));
  document.querySelector('#draw-background-custom').addEventListener('input', event => apply('backgroundColor', event.target.value));
  document.querySelector('#draw-text-custom').addEventListener('input', event => apply('color', event.target.value));
  document.querySelector('#button-padding').addEventListener('input', event => {
    apply('padding', `${event.target.value}px`);
    document.querySelector('#button-padding-value').textContent = `${event.target.value}px`;
  });
  document.querySelector('#button-font-size').addEventListener('input', event => {
    apply('fontSize', `${event.target.value}px`);
    document.querySelector('#button-font-size-value').textContent = `${event.target.value}px`;
  });
  document.querySelector('#button-font-family').addEventListener('change', event => apply('fontFamily', event.target.value));
  document.querySelector('#draw-style-close').addEventListener('click', close);
  document.addEventListener('x99-close-style', close);
  document.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
  new MutationObserver(() => { if (!panel.hidden) colors(); }).observe(document.querySelector('.color-palette'), { subtree: true, childList: true, attributes: true, attributeFilter: ['style'] });
  designReady.then(() => applyElementStyles(workspace));
});
