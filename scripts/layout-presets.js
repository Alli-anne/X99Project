export const layoutPresets = {
  classic: { label: 'Classic', order: ['project-name', 'color-palette', 'accessibility-warning', 'fonts-div', 'button-div', 'img-div'] },
  inspiration: { label: 'Images first', order: ['img-div', 'project-name', 'color-palette', 'accessibility-warning', 'fonts-div', 'button-div'] },
  actions: { label: 'Buttons first', order: ['button-div', 'project-name', 'color-palette', 'accessibility-warning', 'fonts-div', 'img-div'] }
};

export function presetSettings(id) {
  return { preset: id, order: [...layoutPresets[id].order], hidden: {}, removed: [], positions: {}, layers: [], gap: 28, padding: 26, panelPosition: { x: 0, y: 0 } };
}

export function updatePresetOrder(saved) {
  const oldActions = ['project-name', 'color-palette', 'accessibility-warning', 'button-div', 'fonts-div', 'img-div'];
  const oldImages = ['project-name', 'color-palette', 'accessibility-warning', 'img-div', 'fonts-div', 'button-div'];
  if ((saved?.preset === 'actions' && saved.order?.join() === oldActions.join()) ||
      (saved?.preset === 'inspiration' && saved.order?.join() === oldImages.join())) {
    return { ...saved, order: [...layoutPresets[saved.preset].order] };
  }
  return saved;
}
