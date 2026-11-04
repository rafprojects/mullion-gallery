import { useMemo } from 'react';
import { useMullionColors } from '@/ui';
import type { Campaign, MediaItem } from '@/types';

const DATA_URI = 'data:image/svg+xml;utf8,';
// The marker the placeholder opens with, in any theme's colours, so it is never mistaken for a real cover.
const OPENING = '<svg data-mullion-fallback="" xmlns="http://www.w3.org/2000/svg"';

/**
 * The gallery's "no image" fallback: the brand placeholder the designer delivered (`mullion-brand-assets`,
 * `placeholder/`, 2026-10-02), its three panes in the theme's `border` on `surface` (P81-B). It names no product, since a
 * visitor sees it on the site owner's page (designer, 2026-11-04); the old one printed "Mullion" on a grey gradient.
 */
export function fallbackImageSrc({ surface, border }: { surface: string; border: string }): string {
  const svg =
    `${OPENING} width="400" height="300" viewBox="0 0 400 300">` +
    `<rect width="400" height="300" fill="${surface}"/>` +
    `<g transform="translate(152,102) scale(0.375)" fill="${border}">` +
    '<rect x="46" y="52" width="70" height="152" rx="12"/>' +
    '<rect x="130" y="140" width="80" height="64" rx="12"/>' +
    '<rect x="130" y="52" width="80" height="64" rx="12" transform="rotate(-10 170 84)"/>' +
    '</g></svg>';
  return `${DATA_URI}${encodeURIComponent(svg)}`;
}

/** Whether an image source is the placeholder, drawn in any theme. The campaign editor never saves one as a cover. */
export function isFallbackImageSrc(src: string | null | undefined): boolean {
  return !!src && src.startsWith(`${DATA_URI}${encodeURIComponent(OPENING)}`);
}

/**
 * A campaign as the gallery draws it: its thumbnail, cover and any video without a thumbnail take the placeholder. The
 * loaded data carries none, since the placeholder is drawn in the theme's colours and the theme can change.
 */
export function withFallbackImages(campaign: Campaign, src: string): Campaign {
  const missing = (m: MediaItem) => !m.thumbnail;
  if (campaign.thumbnail && campaign.coverImage && !campaign.videos.some(missing) && !campaign.images.some(missing)) {
    return campaign;
  }
  const fill = (m: MediaItem) => (m.thumbnail ? m : { ...m, thumbnail: src });
  return {
    ...campaign,
    thumbnail: campaign.thumbnail || src,
    coverImage: campaign.coverImage || src,
    videos: campaign.videos.map(fill),
    images: campaign.images.map(fill),
  };
}

/** The fallback in the colours of the theme it is drawn in. An image cannot read the theme's custom properties. */
export function useFallbackImageSrc(): string {
  const { surface, border } = useMullionColors();
  return useMemo(() => fallbackImageSrc({ surface, border }), [surface, border]);
}
