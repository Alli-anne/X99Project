// Preserve existing projects' default button settings; individual edits are now
// handled by the shared Style & Color inspector.
import { designReady } from './generate-design.js';
import { applyElementStyles } from './element-styles.js';
designReady.then(() => {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('projectButtonStyle') || '{}'); } catch {}
  let border = {};
  try { border = JSON.parse(localStorage.getItem('projectBorderSettings') || '{}').buttons || {}; } catch {}
  document.querySelectorAll('.button-div .btn').forEach(button => {
    button.style.padding = `${saved.padding ?? 18}px`;
    button.style.fontSize = `${saved.size ?? 32}px`;
    button.style.fontFamily = saved.font || 'inherit';
    if (saved.color) button.style.color = saved.color;
    if (Number.isFinite(border.radius)) button.style.borderRadius = `${border.radius}px`;
    if (border.enabled) button.style.border = `${border.thickness}px solid ${border.color}`;
  });
  for (const list of document.querySelectorAll('.fonts ul')) {
    const color = sessionStorage.getItem(`x99-font-color-${list.id}`);
    if (color) list.style.color = color;
  }
  applyElementStyles();
});
