const storageKey = 'x99-element-styles';
const selectors = { title: '#project-name', header: '#header-font', body: '#body-font' };
export const softShadow = 'drop-shadow(0 4px 6px rgba(31, 41, 55, 0.22))';
export function visualStyleTarget(node) {
  return node.matches('#editing-selected-images img') ? node.closest('.color-overlay-wrapper') || node : node;
}
export function applyElementStyle(node, property, value) {
  (property === 'filter' ? visualStyleTarget(node) : node).style[property] = value;
}
export function elementStyleKey(node) {
  for (const [key, selector] of Object.entries(selectors)) if (node.matches(selector)) return key;
  if (node.matches('.button-div .btn')) return `button-${[...node.closest('.button-div').querySelectorAll('.btn')].indexOf(node)}`;
  if (node.matches('#editing-selected-images img')) return `image-${[...document.querySelectorAll('#editing-selected-images img')].indexOf(node)}`;
  return null;
}
export function saveElementStyle(node, property, value) {
  const key = elementStyleKey(node);
  if (!key) return;
  let saved = {};
  try { saved = JSON.parse(sessionStorage.getItem(storageKey) || '{}'); } catch {}
  saved[key] = { ...saved[key], [property]: value };
  sessionStorage.setItem(storageKey, JSON.stringify(saved));
}
export function applyElementStyles(board = document.querySelector('#edit-page, #final-page')) {
  if (!board) return;
  let saved = {};
  try { saved = JSON.parse(sessionStorage.getItem(storageKey) || '{}'); } catch {}
  const allowed = ['backgroundColor', 'color', 'padding', 'fontSize', 'fontFamily', 'borderRadius', 'filter'];
  for (const [key, styles] of Object.entries(saved)) {
    const node = selectors[key] ? board.querySelector(selectors[key]) : key.startsWith('button-')
      ? board.querySelectorAll('.button-div .btn')[Number(key.slice(7))]
      : key.startsWith('image-') ? board.querySelectorAll('#editing-selected-images img')[Number(key.slice(6))] : null;
    if (node) for (const property of allowed) if (styles[property] != null) applyElementStyle(node, property, styles[property]);
  }
}
