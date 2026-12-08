let optionsPromise;

export function loadDesignOptions() {
  optionsPromise ??= fetch('./data/design-options.json').then(response => {
    if (!response.ok) throw new Error('Design options could not be loaded.');
    return response.json();
  }).catch(error => { optionsPromise = null; throw error; });
  return optionsPromise;
}

// Visit every palette before repeating, and change color families between picks.
export function drawPalette(palettes, history = {}, random = Math.random) {
  let seen = Array.isArray(history.seen) ? history.seen : [];
  let choices = palettes.filter(palette => !seen.includes(palette.id));
  if (!choices.length) { seen = []; choices = palettes; }
  const differentTheme = choices.filter(palette => palette.theme !== history.theme);
  if (differentTheme.length) choices = differentTheme;
  const palette = choices[Math.floor(random() * choices.length)];
  if (!palette) throw new Error('No palettes are available.');
  return { palette, history: { seen: [...seen, palette.id], theme: palette.theme } };
}

export function nextPalette(palettes) {
  let history;
  try { history = JSON.parse(sessionStorage.getItem('x99-palette-cycle') || '{}'); } catch { history = {}; }
  const next = drawPalette(palettes, history);
  sessionStorage.setItem('x99-palette-cycle', JSON.stringify(next.history));
  return next.palette;
}
