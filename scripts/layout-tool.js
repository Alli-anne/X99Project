import { layoutPieces } from './layout-pieces.js';
import { layerPieces, applyLayers, moveLayerToBack } from './layout-layers.js';
import { layoutPresets, presetSettings, updatePresetOrder } from './layout-presets.js';
const layoutButton = document.querySelector('#eyedropper');
const board = document.querySelector('#edit-page');
const sidebar = document.querySelector('#edit-tools');
const layoutKey = 'x99-layout-settings';
const layoutParts = [
  ['project-name', 'Project name'],
  ['color-palette', 'Color palette'],
  ['accessibility-warning', 'Accessibility warning'],
  ['fonts-div', 'Fonts'],
  ['button-div', 'Buttons'],
  ['img-div', 'Images']
];

if (layoutButton && board) {
  const panel = document.createElement('div');
  panel.id = 'layout-popout';
  panel.className = 'border-popout';
  panel.hidden = true;
  panel.innerHTML = '<div class="tool-panel-heading"><h3>Arrange layout</h3><button class="tool-close" type="button" aria-label="Close layout settings">×</button></div><p class="layout-help">Turn Arrange on, then drag pieces directly on the board. Pieces can overlap. Select a piece and press Delete to remove it.</p><div class="layout-spacing"><label for="layout-gap">Section gap <output id="layout-gap-value">24px</output></label><input id="layout-gap" type="range" min="0" max="80" value="24"><label for="layout-padding">Board padding <output id="layout-padding-value">26px</output></label><input id="layout-padding" type="range" min="0" max="80" value="26"></div><button class="layout-send-back" type="button" disabled>Move to back</button><p class="layout-layer-status" role="status">Select a piece on the board to change its layer.</p><button class="layout-restore" type="button">Restore removed pieces</button><div class="layout-list"></div>';
  document.querySelector('#edit-tools')?.append(panel);

  const list = panel.querySelector('.layout-list');
  const defaults = { order: layoutParts.map(([id]) => id), hidden: {} };
  let saved = {};
  try { saved = JSON.parse(sessionStorage.getItem(layoutKey) || '{}'); } catch { saved = {}; }
  saved = updatePresetOrder(saved);
  const state = { preset: saved.preset || 'classic', order: [...(saved.order || defaults.order)], hidden: { ...(saved.hidden || {}) }, positions: { ...(saved.positions || {}) }, layers: [...(saved.layers || [])], removed: [...(saved.removed || [])], gap: saved.gap ?? 24, padding: saved.padding ?? 26, panelPosition: saved.panelPosition || { x: 0, y: 0 } };
  const presetControl = document.querySelector('#layout-preset');
  if (presetControl) {
    Object.entries(layoutPresets).forEach(([id, preset]) => presetControl.add(new Option(preset.label, id)));
    presetControl.value = saved.preset || 'classic';
    presetControl.addEventListener('change', () => {
      recordChange();
      Object.assign(state, presetSettings(presetControl.value));
      applyOrder(); renderControls(); save();
      gapInput.value = state.gap;
      paddingInput.value = state.padding;
      panel.querySelector('#layout-gap-value').textContent = `${state.gap}px`;
      panel.querySelector('#layout-padding-value').textContent = `${state.padding}px`;
    });
  }
  let selectedPiece = null;
  const sendBack = panel.querySelector('.layout-send-back');
  const layerStatus = panel.querySelector('.layout-layer-status');
  function selectLayer(element) {
    selectedPiece?.classList.remove('layout-selected');
    selectedPiece = element;
    element.classList.add('layout-selected');
    sendBack.disabled = false;
    layerStatus.textContent = 'Move this piece behind the other pieces.';
  }
  function selectLayerFromEvent(event) {
    if (!board.classList.contains('layout-mode')) return;
    const piece = layerPieces(board).find(({ key, element }) => key !== 'color-palette' && element.contains(event.target));
    if (piece) selectLayer(piece.element);
  }
  board.addEventListener('pointerdown', selectLayerFromEvent, true);
  board.addEventListener('focusin', selectLayerFromEvent);
  sendBack.addEventListener('click', () => {
    const pieces = layerPieces(board);
    const selected = pieces.find(piece => piece.element === selectedPiece);
    if (!selected) return;
    recordChange();
    state.layers = moveLayerToBack(pieces.map(piece => piece.key), state.layers || [], selected.key);
    applyLayers(board, state.layers);
    save();
    layerStatus.textContent = 'Moved to back.';
  });
  const undoButton = document.querySelector('#undo');
  const redoButton = document.querySelector('#redo');
  const history = [];
  const future = [];

  function save() {
    sessionStorage.setItem(layoutKey, JSON.stringify(state));
    if (board.classList.contains('layout-mode')) {
      if (undoButton) undoButton.disabled = history.length === 0;
      if (redoButton) redoButton.disabled = future.length === 0;
    }
  }
  function syncPaletteHistoryButtons() {
    if (board.classList.contains('layout-mode')) return;
    let undoLength = 0;
    let redoLength = 0;
    try {
      undoLength = JSON.parse(sessionStorage.getItem('x99-palette-history') || '[]').length;
      redoLength = JSON.parse(sessionStorage.getItem('x99-palette-history-future') || '[]').length;
    } catch {}
    if (undoButton) undoButton.disabled = undoLength === 0;
    if (redoButton) redoButton.disabled = redoLength === 0;
  }
  function copyState() { return JSON.parse(JSON.stringify(state)); }
  function recordChange() { history.push(copyState()); future.length = 0; save(); }
  function restoreState(next) {
    Object.keys(state).forEach((key) => delete state[key]);
    Object.assign(state, next);
    if (presetControl) presetControl.value = state.preset || 'classic';
    applyOrder();
    renderControls();
    save();
  }

  function findPart(id) {
    return board.querySelector(`#${id}, .${id}`);
  }

  function applyOrder() {
    board.style.setProperty('display', 'flex', 'important');
    board.style.setProperty('flex-direction', 'column', 'important');
    state.order.forEach((id) => {
      const element = findPart(id);
      if (element) {
        element.style.setProperty('order', String(state.order.indexOf(id)), 'important');
        board.appendChild(element);
      }
    });
    layoutParts.forEach(([id]) => {
      const element = findPart(id);
      if (element) element.hidden = Boolean(state.hidden[id]);
    });
    board.style.setProperty('gap', `${state.gap}px`);
    board.style.setProperty('padding-top', `${state.padding}px`);
    board.style.setProperty('padding-right', `${state.padding}px`);
    board.style.setProperty('padding-bottom', '48px');
    board.style.setProperty('padding-left', `${state.padding}px`);
    applyPositions();
  }

  function applyPositions() {
    getDraggablePieces().forEach(({ key, element }) => {
      const position = state.positions[key];
      element.hidden = state.removed.includes(key);
      element.style.transform = position ? `translate(${position.x}px, ${position.y}px)` : '';
    });
    applyLayers(board, state.layers);
    panel.style.transform = `translate(${state.panelPosition.x}px, ${state.panelPosition.y}px)`;
  }

  function getDraggablePieces() {
    const pieces = [];
    layoutParts.filter(([id]) => !['color-palette', 'fonts-div', 'button-div', 'img-div'].includes(id)).forEach(([id]) => {
      const element = findPart(id);
      if (element) pieces.push({ key: id, element });
    });
    pieces.push(...layoutPieces(board));
    return pieces;
  }

  function renderControls() {
    list.replaceChildren();
    state.order.filter((id) => id !== 'img-div').forEach((id) => {
      const label = layoutParts.find(([partId]) => partId === id)?.[1] || id;
      const row = document.createElement('div');
      row.className = 'layout-item';
      row.draggable = true;
      row.dataset.layoutId = id;
      row.innerHTML = `<span class="layout-handle" aria-hidden="true">⋮⋮</span><span class="layout-label">${label}</span><button class="layout-visibility" type="button" aria-pressed="${!state.hidden[id]}" aria-label="${state.hidden[id] ? 'Show' : 'Hide'} ${label}">${state.hidden[id] ? '○' : '●'}</button>`;
      row.querySelector('.layout-visibility').addEventListener('click', () => {
        recordChange();
        state.hidden[id] = !state.hidden[id];
        applyOrder();
        save();
        renderControls();
      });
      row.addEventListener('dragstart', (event) => {
        event.dataTransfer.setData('text/plain', id);
        row.classList.add('is-dragging');
      });
      row.addEventListener('dragend', () => row.classList.remove('is-dragging'));
      row.addEventListener('dragover', (event) => event.preventDefault());
      row.addEventListener('drop', (event) => {
        event.preventDefault();
        const fromId = event.dataTransfer.getData('text/plain');
        const from = state.order.indexOf(fromId);
        const to = state.order.indexOf(id);
        if (from < 0 || to < 0 || from === to) return;
        recordChange();
        const [moved] = state.order.splice(from, 1);
        state.order.splice(to, 0, moved);
        applyOrder();
        save();
        renderControls();
      });
      list.append(row);
    });
  }

  function close() {
    panel.hidden = true;
    layoutButton.setAttribute('aria-expanded', 'false');
    board.classList.remove('layout-mode');
    selectedPiece?.classList.remove('layout-selected');
    selectedPiece = null;
    sendBack.disabled = true;
    layerStatus.textContent = 'Select a piece on the board to change its layer.';
    syncPaletteHistoryButtons();
  }

  layoutButton.addEventListener('click', () => {
    const opening = panel.hidden;
    if (!opening) { close(); return; }
    document.querySelector('#border-popout')?.setAttribute('hidden', '');
    document.querySelector('#color-popout')?.setAttribute('hidden', '');
    panel.hidden = !opening;
    layoutButton.setAttribute('aria-expanded', String(opening));
    board.classList.toggle('layout-mode', opening);
    if (opening) renderControls();
    else syncPaletteHistoryButtons();
  });
  panel.querySelector('.tool-close').addEventListener('click', close);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') close();
  });
  sidebar?.addEventListener('toggle', () => {
    if (!sidebar.open) close();
  });
  sidebar?.addEventListener('click', (event) => {
    if (event.target.closest('#draw, #shapes, #colors, #boarders')) close();
  });
  panel.querySelector('.layout-restore').addEventListener('click', () => {
    recordChange();
    state.removed = [];
    applyPositions();
    save();
  });

  const panelHeading = panel.querySelector('.tool-panel-heading');
  panelHeading.addEventListener('pointerdown', (event) => {
    if (panel.dataset.docked) return;
    if (event.target.closest('button')) return;
    const start = state.panelPosition;
    recordChange();
    const originX = event.clientX;
    const originY = event.clientY;
    panelHeading.setPointerCapture(event.pointerId);
    const move = (moveEvent) => {
      state.panelPosition = {
        x: start.x + moveEvent.clientX - originX,
        y: start.y + moveEvent.clientY - originY
      };
      panel.style.transform = `translate(${state.panelPosition.x}px, ${state.panelPosition.y}px)`;
    };
    const end = () => {
      panelHeading.removeEventListener('pointermove', move);
      panelHeading.removeEventListener('pointerup', end);
      panelHeading.releasePointerCapture?.(event.pointerId);
      save();
    };
    panelHeading.addEventListener('pointermove', move);
    panelHeading.addEventListener('pointerup', end, { once: true });
  });

  const gapInput = panel.querySelector('#layout-gap');
  const paddingInput = panel.querySelector('#layout-padding');
  const updateSpacing = () => {
    if (!gapInput.dataset.historyStarted) {
      recordChange();
      gapInput.dataset.historyStarted = 'true';
    }
    state.gap = Number(gapInput.value);
    state.padding = Number(paddingInput.value);
    panel.querySelector('#layout-gap-value').textContent = `${state.gap}px`;
    panel.querySelector('#layout-padding-value').textContent = `${state.padding}px`;
    applyOrder();
    save();
  };
  gapInput.value = state.gap;
  paddingInput.value = state.padding;
  panel.querySelector('#layout-gap-value').textContent = `${state.gap}px`;
  panel.querySelector('#layout-padding-value').textContent = `${state.padding}px`;
  gapInput.addEventListener('input', updateSpacing);
  paddingInput.addEventListener('input', updateSpacing);
  gapInput.addEventListener('change', () => { delete gapInput.dataset.historyStarted; });
  paddingInput.addEventListener('change', () => { delete gapInput.dataset.historyStarted; });

  const boundPieces = new WeakSet();
  function enablePieceDragging() {
    getDraggablePieces().forEach(({ key, element }) => {
      element.dataset.layoutPiece = key;
      element.draggable = false;
      if (boundPieces.has(element)) return;
      boundPieces.add(element);
      element.addEventListener('pointerdown', (event) => {
        // Normal clicks edit content; only Arrange mode can move it.
        if (!board.classList.contains('layout-mode') || panel.hidden || event.button !== 0) return;
        if (event.target.closest('.refresh-button, input, select, textarea')) return;
        event.preventDefault();
        if (element === sidebar && event.target.closest('button, input, .border-popout')) return;
        selectedPiece?.classList.remove('layout-selected');
        selectedPiece = element;
        element.classList.add('layout-selected');
        let moved = false;
        const start = state.positions[key] || { x: 0, y: 0 };
        const originX = event.clientX;
        const originY = event.clientY;
        element.setPointerCapture(event.pointerId);
        const move = (moveEvent) => {
          if (!board.classList.contains('layout-mode') || panel.hidden) { end(); return; }
          if (!moved) {
            if (Math.hypot(moveEvent.clientX - originX, moveEvent.clientY - originY) < 3) return;
            recordChange();
            moved = true;
          }
          const position = { x: start.x + moveEvent.clientX - originX, y: start.y + moveEvent.clientY - originY };
          state.positions[key] = position;
          element.style.transform = `translate(${position.x}px, ${position.y}px)`;
        };
        const end = () => {
          element.removeEventListener('pointermove', move);
          element.removeEventListener('pointerup', end);
          element.removeEventListener('pointercancel', end);
          if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId);
          save();
        };
        element.addEventListener('pointermove', move);
        element.addEventListener('pointerup', end, { once: true });
        element.addEventListener('pointercancel', end, { once: true });
      });
    });
  }

  layoutParts.forEach(([id]) => {
    const element = findPart(id);
    if (!element) return;
    element.draggable = false;
    element.addEventListener('dragstart', (event) => {
      if (!board.classList.contains('layout-mode')) { event.preventDefault(); return; }
      event.dataTransfer.setData('text/plain', id);
    });
    element.addEventListener('dragover', (event) => {
      if (board.classList.contains('layout-mode')) event.preventDefault();
    });
    element.addEventListener('drop', (event) => {
      if (!board.classList.contains('layout-mode') || panel.hidden) return;
      event.preventDefault();
      const from = state.order.indexOf(event.dataTransfer.getData('text/plain'));
      const to = state.order.indexOf(id);
      if (from < 0 || to < 0 || from === to) return;
      const [moved] = state.order.splice(from, 1);
      state.order.splice(to, 0, moved);
      applyOrder();
      renderControls();
      save();
    });
  });
  enablePieceDragging();
  document.addEventListener('x99-elements-rendered', () => applyLayers(board, state.layers));
  document.addEventListener('x99-design-applied', () => {
    enablePieceDragging();
    applyPositions();
  });
  document.addEventListener('keydown', (event) => {
    if (event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (!board.classList.contains('layout-mode') || !selectedPiece || !['Delete', 'Backspace'].includes(event.key)) return;
    const key = selectedPiece.dataset.layoutPiece;
    if (!key || key === 'sidebar') return;
    event.preventDefault();
    recordChange();
    state.removed = [...new Set([...state.removed, key])];
    selectedPiece.hidden = true;
    selectedPiece.classList.remove('layout-selected');
    selectedPiece = null;
    sendBack.disabled = true;
    save();
  });
  undoButton?.addEventListener('click', () => {
    if (!board.classList.contains('layout-mode')) return;
    const previous = history.pop();
    if (!previous) return;
    future.push(copyState());
    restoreState(previous);
  });
  redoButton?.addEventListener('click', () => {
    if (!board.classList.contains('layout-mode')) return;
    const next = future.pop();
    if (!next) return;
    history.push(copyState());
    restoreState(next);
  });
  save();
  applyOrder();
}
