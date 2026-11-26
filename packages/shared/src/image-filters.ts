import type { FilterMode, FilterParams } from './types';

export interface FilterPresetSpec {
  id: FilterMode;
  label: string;
  description: string;
}

export const FILTER_PRESETS: FilterPresetSpec[] = [
  { id: 'original', label: 'Original', description: 'Raw cropped capture without tone adjustments.' },
  { id: 'lighten', label: 'Lighten', description: 'Boosts midtones and lifts dark shadows.' },
  { id: 'magic_color', label: 'Magic Color', description: 'Whitens paper background while keeping ink and color crisp.' },
  { id: 'grayscale', label: 'Grayscale', description: 'Balanced monochrome shading for clean archiving.' },
  { id: 'bw', label: 'B&W', description: 'High-contrast binary ink threshold for crisp text & small PDFs.' },
  { id: 'eco', label: 'Eco / Ink Saver', description: 'Softens solid fills to save printer toner.' },
  { id: 'remove_shadow', label: 'Remove Shadow', description: 'Normalizes uneven lighting across folds and corners.' },
  { id: 'enhance', label: 'Enhance & Sharpen', description: 'Adaptive local contrast and edge sharpening.' },
  { id: 'super', label: 'Super HD', description: 'High-clarity detail recovery for small or dense print.' },
];

/** Compute a CSS filter string for instant client preview across all 9 scan enhancement modes. */
export function buildPreviewFilterCss(mode: FilterMode, params: FilterParams): string {
  const b = 100 + params.brightness;
  const c = 100 + params.contrast;
  switch (mode) {
    case 'original':
      return `brightness(${b}%) contrast(${c}%)`;
    case 'lighten':
      return `brightness(${b + 16}%) contrast(${c + 6}%)`;
    case 'magic_color':
      return `brightness(${b + 12}%) contrast(${c + 24}%) saturate(125%)`;
    case 'grayscale':
      return `grayscale(100%) brightness(${b + 6}%) contrast(${c + 12}%)`;
    case 'bw':
      return `grayscale(100%) brightness(${b + 14}%) contrast(${c + 65}%)`;
    case 'eco':
      return `grayscale(100%) brightness(${b + 22}%) contrast(${c + 20}%)`;
    case 'remove_shadow':
      return `brightness(${b + 18}%) contrast(${c + 16}%) saturate(108%)`;
    case 'enhance':
      return `brightness(${b + 8}%) contrast(${c + 32}%) saturate(112%)`;
    case 'super':
      return `brightness(${b + 10}%) contrast(${c + 38}%) saturate(118%)`;
  }
}

/**
 * Clean-room pixel pipeline operating on RGBA ImageData (used inside HTML5 Canvas).
 * Runs 100% locally offline on client devices with zero proprietary code.
 */
export function applyFilterToRgbaPixels(
  data: Uint8ClampedArray,
  mode: FilterMode,
  params: FilterParams,
): void {
  const brightOffset = (params.brightness / 50) * 45;
  const contrastFactor = Math.pow((100 + params.contrast * 1.2) / 100, 1.4);

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    if (mode === 'grayscale' || mode === 'bw' || mode === 'eco') {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (mode === 'bw') {
        const thresh = 148 - params.brightness * 0.8;
        const v = lum > thresh ? 255 : 12;
        r = g = b = v;
      } else if (mode === 'eco') {
        const v = lum > 155 ? 255 : Math.min(255, Math.round(lum * 1.2 + 45));
        r = g = b = v;
      } else {
        r = g = b = lum;
      }
    } else if (mode === 'magic_color' || mode === 'enhance' || mode === 'super') {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const boost = mode === 'super' ? 1.38 : mode === 'magic_color' ? 1.3 : 1.24;
      if (lum > 185) {
        r = Math.min(255, r * 1.12 + 24);
        g = Math.min(255, g * 1.12 + 24);
        b = Math.min(255, b * 1.12 + 24);
      } else {
        r = (r - 128) * boost + 128;
        g = (g - 128) * boost + 128;
        b = (b - 128) * boost + 128;
      }
    } else if (mode === 'lighten' || mode === 'remove_shadow') {
      const lift = mode === 'remove_shadow' ? 28 : 22;
      r = Math.min(255, r * 1.08 + lift);
      g = Math.min(255, g * 1.08 + lift);
      b = Math.min(255, b * 1.08 + lift);
    }

    r = (r - 128) * contrastFactor + 128 + brightOffset;
    g = (g - 128) * contrastFactor + 128 + brightOffset;
    b = (b - 128) * contrastFactor + 128 + brightOffset;

    data[i] = Math.max(0, Math.min(255, r));
    data[i + 1] = Math.max(0, Math.min(255, g));
    data[i + 2] = Math.max(0, Math.min(255, b));
  }
}
