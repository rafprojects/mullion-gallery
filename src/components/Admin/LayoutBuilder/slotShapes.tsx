/**
 * [P81-B] The slot and graphic layer shape pickers' options draw each shape, 16px, in the option's ink, before its
 * name (designer, 2026-11-08): the picture is the information, so it is drawn from the mask the slot will use rather
 * than spelled with a character in a translated string.
 */
import { IconPolygon } from '@tabler/icons-react';
import { getClipPathForShape } from '@mullion/shared-utils';
import type { LayoutSlotShape } from '@/types';

/** Wider than tall where the mask's own box is: a rectangle and an ellipse would read as a square and a circle. */
const WIDE: ReadonlySet<LayoutSlotShape> = new Set(['rectangle', 'ellipse']);

export function ShapePreview({ shape }: { shape: LayoutSlotShape }) {
  if (shape === 'custom') {
    return <IconPolygon size={16} aria-hidden="true" style={{ flex: 'none' }} />;
  }
  return (
    <span
      data-shape-preview=""
      aria-hidden="true"
      style={{
        display: 'inline-block',
        flex: 'none',
        width: 16,
        height: WIDE.has(shape) ? 10 : 16,
        backgroundColor: 'currentColor',
        clipPath: getClipPathForShape(shape),
      }}
    />
  );
}
