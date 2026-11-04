import type { CSSProperties } from 'react';

/**
 * Checkered backing so transparent assets read visually at zero detection cost:
 * an opaque image simply covers the pattern, a transparent PNG/SVG shows it.
 * Shared by the builder asset grid and the per-space asset library.
 */
// [P81-B] The theme's ground and `border`, where it was Mantine's body and a fixed gray-4 on every theme.
export const CHECKERED_BG: CSSProperties = {
  backgroundColor: 'var(--mullion-color-background)',
  backgroundImage:
    'linear-gradient(45deg, var(--mullion-color-border) 25%, transparent 25%), ' +
    'linear-gradient(-45deg, var(--mullion-color-border) 25%, transparent 25%), ' +
    'linear-gradient(45deg, transparent 75%, var(--mullion-color-border) 75%), ' +
    'linear-gradient(-45deg, transparent 75%, var(--mullion-color-border) 75%)',
  backgroundSize: '12px 12px',
  backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0',
};
