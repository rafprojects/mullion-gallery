/**
 * What the builder draws over the artboard (P81-B; designer, 2026-11-03 and 2026-11-04), shared by the slots, the
 * text and graphic layers, the guides and the measurements. Over content it takes two tones that keep 3:1 between
 * them, so one always separates from what is behind: the ring's `primaryStroke` in `focusHalo` for selections, guides,
 * drop targets and the marquee, and `borderStrong` in `surface` for an object's bounds. All of it at screen scale.
 */

import type { CSSProperties, PointerEvent, ReactElement } from 'react';
import { screenPx } from './screenScale';

export const STROKE = 'var(--mullion-color-primary-stroke)';
export const HALO = 'var(--mullion-color-focus-halo)';

/** A selection: the 2px core's inner edge on the object's edge, the 2px halo outside only (designer, 2026-11-04). */
export const SELECTION_RING = `0 0 0 ${screenPx(2)} ${STROKE}, 0 0 0 ${screenPx(4)} ${HALO}`;

/** An unselected object under a mouse: a hint, not a state, so 1px and no halo. */
export const HOVER_OUTLINE = `0 0 0 ${screenPx(1)} ${STROKE}`;

/** An unselected object's bounds, dashed `borderStrong` in a `surface` halo, on whatever ground the layout has. */
export const BOUNDS: CSSProperties = {
  outline: `${screenPx(1)} dashed var(--mullion-color-border-strong)`,
  boxShadow: `0 0 0 ${screenPx(2)} var(--mullion-color-surface)`,
};

/** A dashed two-tone edge drawn inside a box (a drop target, the marquee): the core on the edge, the halo beside it. */
export const twoToneEdge = (width: number): CSSProperties => ({
  border: `${screenPx(width)} dashed ${STROKE}`,
  boxShadow: `inset 0 0 0 ${screenPx(width)} ${HALO}`,
});

/** Hover from a mouse only: touch has no hover, so a press there selects before a corner can resize. */
export const mouseHover = (set: (on: boolean) => void) => ({
  onPointerEnter: (e: PointerEvent) => set(e.pointerType === 'mouse'),
  onPointerLeave: () => set(false),
});

// Each corner is a 24px target (rule 21's band) centred on the corner, with its dot drawn in the middle.
const cornerBand = (vertical: 'top' | 'bottom', horizontal: 'left' | 'right'): CSSProperties => ({
  width: screenPx(24),
  height: screenPx(24),
  [vertical]: screenPx(-12),
  [horizontal]: screenPx(-12),
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 10,
});
const edgeH: CSSProperties = { height: screenPx(8), cursor: 'ns-resize' };
const edgeV: CSSProperties = { width: screenPx(8), cursor: 'ew-resize' };

/** React-rnd's handles at screen scale. Rendered only where resizing is on, which is where the dots should show. */
export const HANDLE_STYLES = {
  topLeft: cornerBand('top', 'left'),
  topRight: cornerBand('top', 'right'),
  bottomLeft: cornerBand('bottom', 'left'),
  bottomRight: cornerBand('bottom', 'right'),
  top: { ...edgeH, top: screenPx(-4) },
  bottom: { ...edgeH, bottom: screenPx(-4) },
  left: { ...edgeV, left: screenPx(-4) },
  right: { ...edgeV, right: screenPx(-4) },
};

/** The dot for each corner, for react-rnd's `resizeHandleComponent`. */
export const handleDots = (dot: ReactElement) => ({ topLeft: dot, topRight: dot, bottomLeft: dot, bottomRight: dot });
