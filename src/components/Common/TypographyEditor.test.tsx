import { describe, it, expect, vi } from 'vitest';
import { render } from '@/test/test-utils';
import '@testing-library/jest-dom/vitest';
import { TypographyEditor } from './TypographyEditor';

/** The panel's number fields, by label, with the size they render at and whether their label scrubs. */
function numberFields(container: HTMLElement) {
  return Array.from(container.ownerDocument.querySelectorAll<HTMLElement>('.mullion-field'))
    .filter((field) => field.querySelector('[aria-roledescription="Number field"]'))
    .map((field) => ({
      label: (field.querySelector('.mullion-field-label')?.textContent ?? '').trim(),
      size: field.getAttribute('data-size'),
      scrubs: field.querySelector('.mullion-field-label-scrub') !== null,
    }));
}

// [P81-B] Two of the Typography panel's four reported problems have a named cause rather than a
// design question (FUTURE_TASKS, "Typography Panel Redesign"): the unit fields rendered a size
// taller than the panel's `xs`, and Line Height alone did not scrub.
describe('TypographyEditor', () => {
  it('renders every number field at the panel size, xs', () => {
    const { container } = render(
      <TypographyEditor value={{ fontSize: '28px', textStrokeWidth: '1px', textShadowBlur: '4px', textGlowBlur: '2px' }} onChange={vi.fn()} />,
    );
    const fields = numberFields(container);
    expect(fields.length, 'the editor renders its number fields').toBeGreaterThan(3);
    expect(fields.filter((f) => f.size !== 'xs')).toEqual([]);
  });

  it('lets Line Height scrub, as Letter Spacing and Word Spacing beside it do', () => {
    const { container } = render(<TypographyEditor value={{}} onChange={vi.fn()} />);
    const row = numberFields(container).filter((f) => /Line Height|Letter Spacing|Word Spacing/.test(f.label));
    expect(row.map((f) => f.label.replace(/\s+/g, ' '))).toHaveLength(3);
    expect(row.every((f) => f.scrubs)).toBe(true);
  });
});
