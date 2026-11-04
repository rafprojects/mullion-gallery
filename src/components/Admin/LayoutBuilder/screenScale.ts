/**
 * The editor's chrome at screen scale (P81-B; designer, 2026-11-03). The toolbar, the chip, the handles, the
 * badges and the rotate handle are for the user's hand, not part of the layout, so they keep their size at every
 * zoom. The canvas sets `--lb-inv` to 1 / zoom, and a length times it, or an element scaled by it, measures the
 * same on screen at 25% as at 200%.
 */

import type { CSSProperties } from 'react';

/** The custom property the canvas sets to 1 / zoom. */
export const INVERSE_ZOOM = '--lb-inv';

/** A length that measures `px` on screen at any zoom. */
export const screenPx = (px: number): string => `calc(${px}px * var(${INVERSE_ZOOM}, 1))`;

/** Scales an element to screen size about `origin`; its layout box keeps its canvas size. */
export const atScreenScale = (origin: string): CSSProperties => ({
  transform: `scale(var(${INVERSE_ZOOM}, 1))`,
  transformOrigin: origin,
});
