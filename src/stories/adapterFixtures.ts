import type { MediaItem, GalleryBehaviorSettings, ResolvedGallerySectionRuntime, ContainerDimensions } from '@/types';
import { DEFAULT_GALLERY_BEHAVIOR_SETTINGS } from '@/types';

export type { GalleryBehaviorSettings, ResolvedGallerySectionRuntime, ContainerDimensions };

/**
 * A local image of the given size: two tones and a disc, so its shape and orientation show. [P81-C] The fixtures used
 * remote photos (picsum.photos), which the screenshot suite captured before they arrived, so it compared empty frames;
 * a data URI is there at once and never changes. No text, which would add font noise to the captures.
 */
function swatch(ground: string, mark: string, width: number, height: number): string {
  const r = Math.round(Math.min(width, height) / 4);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`
    + `<rect width="${width}" height="${height}" fill="${ground}"/>`
    + `<rect width="${width}" height="${Math.round(height / 3)}" y="${Math.round((height * 2) / 3)}" fill="${mark}" opacity="0.5"/>`
    + `<circle cx="${Math.round(width / 3)}" cy="${Math.round(height / 3)}" r="${r}" fill="${mark}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Stable 9-item media fixture (landscape × 4, portrait × 3, square × 2) used
 *  by all adapter stories and P49-D visual regression tests. */
export const FIXTURE_MEDIA: MediaItem[] = [
  { id: 'm1', type: 'image', source: 'upload', url: swatch('#2e5c8a', '#f2c14e', 800, 600), width: 800, height: 600, order: 0, caption: 'Landscape 1' },
  { id: 'm2', type: 'image', source: 'upload', url: swatch('#7a3b69', '#9fd8cb', 600, 800), width: 600, height: 800, order: 1, caption: 'Portrait 1' },
  { id: 'm3', type: 'image', source: 'upload', url: swatch('#3f7d4e', '#f4e9cd', 800, 600), width: 800, height: 600, order: 2, caption: 'Landscape 2' },
  { id: 'm4', type: 'image', source: 'upload', url: swatch('#b5523b', '#fbe3b0', 600, 800), width: 600, height: 800, order: 3, caption: 'Portrait 2' },
  { id: 'm5', type: 'image', source: 'upload', url: swatch('#4b4e8c', '#ffb4a2', 600, 600), width: 600, height: 600, order: 4, caption: 'Square 1' },
  { id: 'm6', type: 'image', source: 'upload', url: swatch('#1f6f78', '#ffd166', 800, 600), width: 800, height: 600, order: 5, caption: 'Landscape 3' },
  { id: 'm7', type: 'image', source: 'upload', url: swatch('#8c5e2a', '#cde7f0', 600, 600), width: 600, height: 600, order: 6, caption: 'Square 2' },
  { id: 'm8', type: 'image', source: 'upload', url: swatch('#5a3f8f', '#e9f5a1', 600, 800), width: 600, height: 800, order: 7, caption: 'Portrait 3' },
  { id: 'm9', type: 'image', source: 'upload', url: swatch('#9a2f45', '#b8e0d2', 800, 600), width: 800, height: 600, order: 8, caption: 'Landscape 4' },
];

export const FIXTURE_SETTINGS: GalleryBehaviorSettings = {
  ...DEFAULT_GALLERY_BEHAVIOR_SETTINGS,
};

export const FIXTURE_RUNTIME: ResolvedGallerySectionRuntime = {
  breakpoint: 'desktop',
  scope: 'unified',
  common: {},
  background: {
    type: 'none',
    color: '',
    gradient: '',
    imageUrl: '',
  },
  adapterSettings: {},
};

export const FIXTURE_CONTAINER: ContainerDimensions = {
  width: 900,
  height: 500,
};
