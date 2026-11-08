import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@/test/test-utils';
import '@testing-library/jest-dom/vitest';
import { TypographyEditor } from './TypographyEditor';

vi.mock('@mullion/shared-utils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@mullion/shared-utils')>()),
  getFailedFonts: () => new Set(['Roboto']),
}));

// [P81-B] Designer, 2026-11-08: a font that failed to load is a message in the warning role, the framework's alert with
// its role glyph, not a warning character at the start of a sentence in a badge.
describe('TypographyEditor, a font that failed to load', () => {
  it('says so in the warning alert', () => {
    render(<TypographyEditor value={{ fontFamily: 'Roboto' }} onChange={vi.fn()} />);
    const alert = screen.getByText(/Font failed to load/).closest('.mullion-alert');
    expect(alert).not.toBeNull();
    expect(alert).toHaveAttribute('data-mullion-tone', 'warning');
    expect(alert).toHaveAttribute('role', 'status');
  });
});
