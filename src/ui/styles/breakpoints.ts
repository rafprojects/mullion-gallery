/**
 * The breakpoints (P81-A), as constants rather than tokens.
 *
 * A media query cannot read a custom property, so the sheets write these
 * widths literally (`layout.css`), and every bundled theme declares the same
 * ones. Script that resolves a width against a breakpoint reads them here;
 * `breakpoints.test.ts` holds the three to one set.
 */

export const UI_BREAKPOINTS = {
  xs: '36em',
  sm: '48em',
  md: '62em',
  lg: '75em',
  xl: '88em',
} as const;

export type UiBreakpoint = keyof typeof UI_BREAKPOINTS;

/** A breakpoint in CSS pixels. An em in a media query is the browser's default 16px, whatever the root sets. */
export function uiBreakpointPx(step: UiBreakpoint): number {
  return parseFloat(UI_BREAKPOINTS[step]) * 16;
}
