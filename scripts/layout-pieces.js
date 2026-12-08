// Move the image frame together with its crop and color overlay. Translating
// only the img clips the movement inside the stationary overflow:hidden frame.
export function layoutPieces(board) {
  return ['.fonts', '.button-div .btn', '#editing-selected-images img']
    .flatMap(selector => [...board.querySelectorAll(selector)])
    .map((node, index) => {
      let element = node;
      if (node.tagName === 'IMG') {
        let frame = node.closest('.color-overlay-wrapper');
        if (!frame) {
          frame = document.createElement('div');
          frame.className = 'color-overlay-wrapper';
          node.before(frame);
          frame.append(node);
          const overlay = document.createElement('span');
          overlay.className = 'color-overlay-layer';
          frame.append(overlay);
        }
        node.draggable = false;
        if (node.style.filter) { frame.style.filter = node.style.filter; node.style.filter = ''; }
        element = frame;
      }
      return { key: `piece-${index}`, element };
    });
}
