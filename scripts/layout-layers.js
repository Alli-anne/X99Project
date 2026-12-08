import { layoutPieces } from './layout-pieces.js';

export function layerPieces(board) {
  return [
    ...['project-name', 'color-palette', 'accessibility-warning'].flatMap(key => {
      const element = board.querySelector(`#${key}, .${key}`);
      return element ? [{ key, element }] : [];
    }),
    ...layoutPieces(board),
    ...[...board.querySelectorAll('.design-element')].map(element => ({ key: `added-${element.dataset.elementId}`, element }))
  ];
}

export function moveLayerToBack(keys, savedOrder, key) {
  const order = [...new Set([...savedOrder.filter(id => keys.includes(id)), ...keys])];
  return keys.includes(key) ? [key, ...order.filter(id => id !== key)] : order;
}

export function applyLayers(board, savedOrder = []) {
  const pieces = layerPieces(board);
  const keys = pieces.map(piece => piece.key);
  const order = [...new Set([...savedOrder.filter(key => keys.includes(key)), ...keys])];
  // Positive layers keep every piece above the board's white background.
  board.style.isolation = 'isolate';
  pieces.forEach(({ key, element }) => {
    element.style.position = 'relative';
    element.style.zIndex = String(order.indexOf(key) + 1);
  });
}
