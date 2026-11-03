import { describe, it, expect, vi } from 'vitest';
import { render, screen, within, fireEvent, waitFor } from '@/test/test-utils';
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

  // [P81-B] Designer, 2026-11-03: within a panel every number label drags or none does; Typography drags on all.
  it('drags on every number label, the effects\' included', async () => {
    const { container } = render(<TypographyEditor value={{}} onChange={vi.fn()} />);
    const seen = new Set<string>();
    const still: string[] = [];
    const collect = () => numberFields(container).forEach((f) => {
      if (!seen.has(f.label)) { seen.add(f.label); if (!f.scrubs) still.push(f.label); }
    });
    collect();
    // One effect open at a time, so each is opened in turn.
    for (const name of [/^Stroke/, /^Shadow/, /^Glow/]) {
      fireEvent.click(screen.getByRole('button', { name }));
      await waitFor(() => expect(screen.getByRole('button', { name })).toHaveAttribute('aria-expanded', 'true'));
      collect();
    }
    expect(seen.size).toBeGreaterThan(8);
    expect(still).toEqual([]);
  });

  it('lets Line Height scrub, as Letter Spacing and Word Spacing beside it do', () => {
    const { container } = render(<TypographyEditor value={{}} onChange={vi.fn()} />);
    const row = numberFields(container).filter((f) => /Line Height|Letter Spacing|Word Spacing/.test(f.label));
    expect(row.map((f) => f.label.replace(/\s+/g, ' '))).toHaveLength(3);
    expect(row.every((f) => f.scrubs)).toBe(true);
  });
});

// [P81-B] Designer, 2026-11-03 (`designer-answers-auth-settings-typography-2026-11-03.md`, section 3): an
// empty field means "use the theme", so it shows what it inherits; the layout and the units follow how type
// is specified; the resets are neutral (rule 22) and move nothing.
describe('TypographyEditor, redesigned', () => {
  const inherited = {
    fontFamily: 'Inter',
    fontSize: '16px',
    fontWeight: '600',
    fontStyle: 'normal',
    textTransform: 'none',
    textDecoration: 'none',
    lineHeight: '1.4',
    letterSpacing: 'normal',
    wordSpacing: '0px',
    color: '#336699',
  };
  const field = (label: RegExp) => screen.getByText(label, { selector: 'label' }).closest<HTMLElement>('.mullion-field')!;

  it('shows the inherited value in each empty field, with its source', () => {
    render(<TypographyEditor value={{}} onChange={vi.fn()} inherited={inherited} />);
    // A text or number field, or a searchable select, says it as a placeholder; a plain select in its trigger.
    const placeholder = (label: RegExp) => {
      const control = within(field(label)).queryByRole('textbox') ?? within(field(label)).getAllByRole('combobox')[0]!;
      return control instanceof HTMLInputElement ? control.placeholder : control.textContent?.trim();
    };
    expect(placeholder(/^Font Family/)).toBe('Inter · theme');
    expect(placeholder(/^Font Size/)).toBe('16px · theme');
    expect(placeholder(/^Font Weight/)).toBe('600 · theme');
    expect(placeholder(/^Font Style/)).toBe('Normal · theme');
    expect(placeholder(/^Line Height/)).toBe('1.4 · theme');
    expect(placeholder(/^Letter Spacing/)).toBe('normal · theme');
    expect(placeholder(/^Color/)).toBe('Theme text');
    expect(field(/^Color/).querySelector<HTMLElement>('.mullion-color-preview')!.style.getPropertyValue('--mullion-swatch')).toBe('rgba(51, 102, 153, 1)');
  });

  it('puts Color before Decoration', () => {
    const { container } = render(<TypographyEditor value={{}} onChange={vi.fn()} />);
    const labels = Array.from(container.ownerDocument.querySelectorAll('.mullion-field-label')).map((l) => l.textContent?.trim());
    expect(labels.indexOf('Color')).toBeLessThan(labels.indexOf('Decoration'));
  });

  it('draws Stroke, Shadow and Glow as flat sections that say how many of their fields are set', () => {
    const { container } = render(<TypographyEditor value={{ textStrokeWidth: '1px', textStrokeColor: '#000' }} onChange={vi.fn()} />);
    expect(container.ownerDocument.querySelector('.mullion-accordion')?.getAttribute('data-variant')).toBe('flat');
    expect(screen.getByRole('button', { name: /^Stroke/ })).toHaveTextContent('Stroke2 set');
    expect(screen.getByRole('button', { name: /^Shadow/ })).toHaveTextContent(/^Shadow$/);
  });

  it('starts Letter and Word Spacing in em, and Size in px', () => {
    render(<TypographyEditor value={{}} onChange={vi.fn()} />);
    const unit = (label: RegExp) => within(field(label)).getByRole('combobox', { name: 'Unit' }).textContent;
    expect(unit(/^Letter Spacing/)).toBe('em');
    expect(unit(/^Word Spacing/)).toBe('em');
    expect(unit(/^Font Size/)).toBe('px');
  });

  it('resets with a neutral Reset that is always in its row, so nothing moves when it appears', () => {
    const onChange = vi.fn();
    const { rerender } = render(<TypographyEditor value={{}} onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Reset' })).toBeDisabled();
    rerender(<TypographyEditor value={{ fontSize: '28px' }} onChange={onChange} />);
    const reset = screen.getByRole('button', { name: 'Reset' });
    expect(reset).not.toHaveAttribute('data-mullion-tone', 'danger');
    fireEvent.click(reset);
    expect(onChange).toHaveBeenCalledWith({});
  });

  it('leaves the reset to a host that draws its own', () => {
    render(<TypographyEditor value={{ fontSize: '28px' }} onChange={vi.fn()} withReset={false} />);
    expect(screen.queryByRole('button', { name: /reset/i })).toBeNull();
  });
});
