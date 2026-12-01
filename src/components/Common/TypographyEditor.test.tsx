import { describe, it, expect, vi } from 'vitest';
import { render, screen, within, fireEvent, waitFor } from '@/test/test-utils';
import userEvent from '@testing-library/user-event';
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
  // A badge's: 12px on its 16px parent, with the brand brief's 0.02em tracking measured as 0.24px.
  const inherited = {
    fontFamily: 'Inter',
    fontSize: 12,
    fontWeight: '600',
    fontStyle: 'normal',
    textTransform: 'none',
    textDecoration: 'none',
    lineHeight: '1.4',
    letterSpacing: 0.24,
    wordSpacing: 0,
    parentFontSize: 16,
    rootFontSize: 16,
    color: '#336699',
  };
  const field = (label: RegExp) => screen.getByText(label, { selector: 'label' }).closest<HTMLElement>('.mullion-field')!;
  const inputPlaceholder = (label: RegExp) => within(field(label)).getByRole('textbox').getAttribute('placeholder');

  it('shows the inherited value in each empty field, with its source', () => {
    render(<TypographyEditor value={{}} onChange={vi.fn()} inherited={inherited} />);
    // A text or number field, or a searchable select, says it as a placeholder; a plain select in its trigger.
    const placeholder = (label: RegExp) => {
      const control = within(field(label)).queryByRole('textbox') ?? within(field(label)).getAllByRole('combobox')[0]!;
      return control instanceof HTMLInputElement ? control.placeholder : control.textContent?.trim();
    };
    expect(placeholder(/^Font Family/)).toBe('Inter · theme');
    // In the unit the slot shows, which the slot already says (designer, 2026-11-03).
    expect(placeholder(/^Font Size/)).toBe('12 · theme');
    expect(placeholder(/^Font Weight/)).toBe('600 · theme');
    expect(placeholder(/^Font Style/)).toBe('Normal · theme');
    expect(placeholder(/^Line Height/)).toBe('1.4 · theme');
    expect(placeholder(/^Letter Spacing/)).toBe('0.02 · theme');
    expect(placeholder(/^Word Spacing/)).toBe('0 · theme');
    expect(placeholder(/^Color/)).toBe('Theme text');
    expect(field(/^Color/).querySelector<HTMLElement>('.mullion-color-preview')!.style.getPropertyValue('--mullion-swatch')).toBe('rgba(51, 102, 153, 1)');
  });

  it('converts a placeholder when its field\'s unit changes', async () => {
    const user = userEvent.setup();
    render(<TypographyEditor value={{}} onChange={vi.fn()} inherited={inherited} />);
    const pick = async (label: RegExp, unit: string) => {
      await user.click(within(field(label)).getByRole('combobox', { name: 'Unit' }));
      await user.click(await screen.findByRole('option', { name: unit }));
    };
    await pick(/^Font Size/, 'em');
    expect(inputPlaceholder(/^Font Size/)).toBe('0.75 · theme');
    await pick(/^Font Size/, '%');
    expect(inputPlaceholder(/^Font Size/)).toBe('75 · theme');
    await pick(/^Letter Spacing/, 'px');
    expect(inputPlaceholder(/^Letter Spacing/)).toBe('0.24 · theme');
    await pick(/^Letter Spacing/, 'rem');
    expect(inputPlaceholder(/^Letter Spacing/)).toBe('0.015 · theme');
  });

  it('puts Color before Decoration', () => {
    const { container } = render(<TypographyEditor value={{}} onChange={vi.fn()} />);
    const labels = Array.from(container.ownerDocument.querySelectorAll('.mullion-field-label')).map((l) => l.textContent?.trim());
    expect(labels.indexOf('Color')).toBeLessThan(labels.indexOf('Decoration'));
  });

  it('draws Stroke, Shadow and Glow as flat sections that say how many of their fields are set', () => {
    const { container } = render(<TypographyEditor value={{ textStrokeWidth: '1px', textStrokeColor: '#000' }} onChange={vi.fn()} />);
    expect(container.ownerDocument.querySelector('.mullion-accordion')?.getAttribute('data-variant')).toBe('flat');
    expect(screen.getByRole('button', { name: /^Stroke/ })).toHaveAccessibleName(/^Stroke ?, 2 set$/);
    expect(screen.getByRole('button', { name: /^Shadow/ })).toHaveTextContent(/^Shadow$/);
  });

  // [P81-B] Designer, 2026-11-04: a count describes its section, so it sits beside the section's name at every level;
  // the right end of a row is for the section's Reset, and the effects have none.
  it('puts an effect\'s count beside its name, leaving the right end of its row empty', () => {
    render(<TypographyEditor value={{ textStrokeWidth: '1px', textStrokeColor: '#000' }} onChange={vi.fn()} />);
    const stroke = screen.getByRole('button', { name: /^Stroke/ });
    expect(stroke.querySelector('.mullion-accordion-label')).toHaveTextContent(/^Stroke ?, 2 set$/);
    expect(stroke.querySelector('.mullion-accordion-section')).toBeNull();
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

// [P81-B] Designer, 2026-11-03 (`designer-answers-typography-third-2026-11-03.md`, Q2): most visits to a gear
// popover change the text or the toggles, so its typography is a flat section, collapsed until wanted, with its
// count and its Reset on the row as an element has them in Settings.
describe('TypographyEditor, titled', () => {
  const titled = (value: Record<string, unknown>, onChange = vi.fn()) =>
    <TypographyEditor title="Title Typography" value={value} onChange={onChange} />;

  it('folds its fields under its title as a flat section, collapsed', async () => {
    render(titled({}));
    const section = screen.getByRole('button', { name: /^Title Typography/ });
    expect(section).toHaveAttribute('aria-expanded', 'false');
    expect(section.closest('.mullion-accordion')).toHaveAttribute('data-variant', 'flat');
    expect(screen.queryByText(/^Font Size/, { selector: 'label' })).toBeNull();
    fireEvent.click(section);
    await waitFor(() => expect(screen.getByText(/^Font Size/, { selector: 'label' })).toBeInTheDocument());
  });

  it('says how many fields are set, and resets from its row while it is closed', () => {
    const onChange = vi.fn();
    const { rerender } = render(titled({}, onChange));
    expect(screen.getByRole('button', { name: /^Title Typography/ })).toHaveTextContent(/^Title Typography$/);
    expect(screen.queryByRole('button', { name: /reset/i })).toBeNull();
    rerender(titled({ fontSize: '28px', color: '#ffffff' }, onChange));
    expect(screen.getByRole('button', { name: /^Title Typography/ })).toHaveAccessibleName(/^Title Typography ?, 2 set$/);
    const reset = screen.getByRole('button', { name: 'Reset Title Typography' });
    expect(reset).not.toHaveAttribute('data-mullion-tone', 'danger');
    fireEvent.click(reset);
    expect(onChange).toHaveBeenCalledWith({});
  });
});
