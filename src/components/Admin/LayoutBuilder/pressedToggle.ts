import type { CSSProperties } from 'react';

/**
 * An icon toggle's props, on or off (P81-B; designer, 2026-11-04). Off it is a neutral icon; on it takes the checked
 * chip's look, the primary wash with a 1px `primaryStroke` edge, and `aria-pressed` reports which, so its name stays
 * the same in both states. Hover deepens the wash and keeps the edge.
 */
export function pressedToggle(on: boolean) {
  return {
    variant: on ? ('light' as const) : ('subtle' as const),
    tone: on ? ('primary' as const) : ('default' as const),
    'aria-pressed': on,
    style: (on ? { borderColor: 'var(--mullion-color-primary-stroke)' } : {}) as CSSProperties,
  };
}
