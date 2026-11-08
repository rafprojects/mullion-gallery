import { describe, it, expect } from 'vitest';
import { render } from '@/test/test-utils';
import '@testing-library/jest-dom/vitest';
import { getClipPathForShape } from '@mullion/shared-utils';
import { ShapePreview } from './slotShapes';

// [P81-B] Designer, 2026-11-08: a shape's name carries no picture character; the option draws the mask itself, 16px,
// in the option's ink, before the word.
describe('ShapePreview', () => {
  it('draws a shape with the mask the slot uses', () => {
    for (const shape of ['chevron', 'arrow', 'diamond', 'parallelogram-left'] as const) {
      const { container, unmount } = render(<ShapePreview shape={shape} />);
      const mark = container.querySelector<HTMLElement>('[data-shape-preview]')!;
      expect(mark).toHaveAttribute('aria-hidden', 'true');
      expect(mark.style.clipPath).toBe(getClipPathForShape(shape));
      expect(mark.style.backgroundColor).toBe('currentcolor');
      unmount();
    }
  });

  it('draws the icon set\'s polygon for a custom mask, which has no fixed shape', () => {
    const { container } = render(<ShapePreview shape="custom" />);
    expect(container.querySelector('svg.tabler-icon-polygon')).not.toBeNull();
  });
});
