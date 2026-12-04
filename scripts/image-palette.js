const rgb = hex => hex.replace('#', '').match(/../g).map(value => parseInt(value, 16));
const hex = channels => `#${channels.map(value => Math.round(value).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
const distance = (a, b) => Math.hypot(...a.map((value, i) => value - b[i]));
const lightness = color => color[0] * .2126 + color[1] * .7152 + color[2] * .0722;
const blend = (a, b, amount) => a.map((value, i) => value * (1 - amount) + b[i] * amount);

// Quantize a small sample rather than reading every pixel of a full-size photo.
// Alpha weighting prevents invisible RGB values from dominating transparent PNGs.
export function sampleImageColors(pixels) {
  const buckets = new Map();
  for (let i = 0; i < pixels.length; i += 4) {
    const weight = pixels[i + 3] / 255;
    if (weight < .5) continue;
    const color = [pixels[i], pixels[i + 1], pixels[i + 2]];
    const key = color.map(channel => Math.floor(channel / 24)).join(',');
    const bucket = buckets.get(key) || { count: 0, sum: [0, 0, 0] };
    bucket.count += weight;
    color.forEach((channel, j) => { bucket.sum[j] += channel * weight; });
    buckets.set(key, bucket);
  }
  const ranked = [...buckets.values()].sort((a, b) => b.count - a.count);
  const colors = [];
  for (const bucket of ranked) {
    const color = bucket.sum.map(channel => channel / bucket.count);
    if (colors.every(existing => distance(existing, color) >= 48)) colors.push(color);
    if (colors.length === 8) break;
  }
  return colors.map(hex);
}

export function paletteFromImageColors(samples, mainColor) {
  const candidates = [...new Set(samples)].map(rgb);
  if (!candidates.length) return null;
  const primary = /^#[0-9a-f]{6}$/i.test(mainColor || '') ? rgb(mainColor) : candidates[0];
  const selected = [primary];
  const choose = (pool, fallback) => {
    const candidate = pool.find(color => selected.every(other => distance(color, other) >= 48));
    const color = candidate || fallback;
    selected.push(color);
    return color;
  };
  const base = candidates[0];
  const secondary = choose(candidates, blend(base, [255, 255, 255], .45));
  const accent = choose([...candidates].sort((a, b) =>
    Math.min(...selected.map(color => distance(b, color))) - Math.min(...selected.map(color => distance(a, color)))),
  blend(base, [0, 0, 0], .55));
  const background = choose(candidates.filter(color => lightness(color) > 195).sort((a, b) => lightness(b) - lightness(a)),
    blend(base, [255, 255, 255], .92));
  const extra = choose(candidates, blend(base, [255, 255, 255], .65));

  // Monochrome images still need distinct swatches, including white/black uploads.
  const used = new Set();
  const unique = [primary, secondary, accent, background, extra].map(color => {
    let value = hex(color);
    if (used.has(value)) {
      for (const amount of [.2, .4, .6, .8]) {
        value = hex(blend(base, lightness(base) > 128 ? [0, 0, 0] : [255, 255, 255], amount));
        if (!used.has(value)) break;
      }
    }
    used.add(value);
    return value;
  });
  return {
    colors: Object.fromEntries(['primary', 'secondary', 'accent', 'background'].map((role, i) => [role, unique[i]])),
    extras: { 'extra-1': unique[4] }
  };
}

export async function colorsFromUploadedFile(file) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    const scale = 64 / Math.max(image.naturalWidth, image.naturalHeight);
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return sampleImageColors(context.getImageData(0, 0, canvas.width, canvas.height).data);
  } finally { URL.revokeObjectURL(url); }
}
