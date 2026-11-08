import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@/test/test-utils';
import '@testing-library/jest-dom/vitest';
import { AutoGridDialog } from './AutoGridDialog';

// [P81-B] Designer, 2026-11-08: the preview's cells stand for slots, so they are drawn as the canvas draws an empty
// slot, `surface2` with dashed `borderStrong` bounds, not a block of the primary beside the dialog's primary button.
describe('AutoGridDialog preview', () => {
  it('draws each cell as an empty slot', () => {
    render(<AutoGridDialog opened onClose={vi.fn()} onGenerate={vi.fn()} />);
    const cells = screen.getAllByTestId('auto-grid-preview-cell');
    expect(cells.length).toBeGreaterThan(1);
    for (const cell of cells) {
      const style = cell.getAttribute('style') ?? '';
      expect(style).toContain('background: var(--mullion-color-surface2)');
      expect(style).toContain('1px dashed var(--mullion-color-border-strong)');
      expect(style).not.toContain('primary');
      expect(style).not.toContain('opacity');
    }
  });
});
