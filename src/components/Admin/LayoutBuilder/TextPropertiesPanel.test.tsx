/**
 * P59-B Tests: TextPropertiesPanel — content, role, alignment, geometry,
 * z-order, remove, rename, and that the shared TypographyEditor is wired in.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, shownOption, within } from '@/test/test-utils';
import userEvent from '@testing-library/user-event';
import { TextPropertiesPanel, type TextPropertiesPanelProps } from './TextPropertiesPanel';
import type { LayoutTextLayer } from '@/types';

const baseText: LayoutTextLayer = {
  id: 't1',
  x: 10,
  y: 20,
  width: 50,
  height: 15,
  zIndex: 5,
  opacity: 0.9,
  content: 'Summer Sale',
  semanticTag: 'heading',
  textAlign: 'left',
  typography: { fontSize: '28px', fontWeight: 600 },
  name: 'Headline',
};

function makeProps(overrides: Partial<TextPropertiesPanelProps> = {}): TextPropertiesPanelProps {
  return {
    text: baseText,
    textIndex: 1,
    onUpdate: vi.fn(),
    onRename: vi.fn(),
    onRemove: vi.fn(),
    onBringToFront: vi.fn(),
    onSendToBack: vi.fn(),
    onBringForward: vi.fn(),
    onSendBackward: vi.fn(),
    ...overrides,
  };
}

describe('TextPropertiesPanel', () => {
  it('renders the layer name in the name input', () => {
    render(<TextPropertiesPanel {...makeProps()} />);
    expect(screen.getByLabelText('Text layer name')).toHaveValue('Headline');
  });

  it('falls back to "Text Layer N" when name is absent', () => {
    const text = { ...baseText, name: undefined };
    render(<TextPropertiesPanel {...makeProps({ text, textIndex: 3 })} />);
    expect(screen.getByLabelText('Text layer name')).toHaveValue('Text Layer 3');
  });

  it('renders the content in the text area', () => {
    render(<TextPropertiesPanel {...makeProps()} />);
    expect(screen.getByLabelText('Text content')).toHaveValue('Summer Sale');
  });

  it('commits content on blur via onUpdate', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    render(<TextPropertiesPanel {...makeProps({ onUpdate })} />);
    const area = screen.getByLabelText('Text content');
    await user.clear(area);
    await user.type(area, 'New copy');
    await user.tab();
    expect(onUpdate).toHaveBeenCalledWith('t1', { content: 'New copy' });
  });

  it('renders X%, Y%, W%, H% with correct values', () => {
    render(<TextPropertiesPanel {...makeProps()} />);
    expect(screen.getByLabelText('X position')).toHaveValue('10');
    expect(screen.getByLabelText('Y position')).toHaveValue('20');
    expect(screen.getByLabelText('Width %')).toHaveValue('50');
    expect(screen.getByLabelText('Height %')).toHaveValue('15');
  });

  it('calls onUpdate with new x when X input changes', () => {
    const onUpdate = vi.fn();
    render(<TextPropertiesPanel {...makeProps({ onUpdate })} />);
    fireEvent.change(screen.getByLabelText('X position'), { target: { value: '25' } });
    expect(onUpdate).toHaveBeenCalledWith('t1', expect.objectContaining({ x: 25 }));
  });

  it('rotation and opacity sliders are present', () => {
    render(<TextPropertiesPanel {...makeProps()} />);
    expect(screen.getByLabelText('Rotation')).toBeInTheDocument();
    expect(screen.getByLabelText('Opacity')).toBeInTheDocument();
  });

  it('renders the semantic-role select bound to the current value', () => {
    render(<TextPropertiesPanel {...makeProps()} />);
    // The role Select is bound to semanticTag='heading' → displays "Heading (H2)".
    expect(shownOption('Style')).toBe('Heading (H2)');
  });

  it('changing the alignment calls onUpdate', () => {
    const onUpdate = vi.fn();
    render(<TextPropertiesPanel {...makeProps({ onUpdate })} />);
    const center = document.querySelector('input[value="center"]') as HTMLInputElement;
    expect(center).toBeTruthy();
    fireEvent.click(center);
    expect(onUpdate).toHaveBeenCalledWith('t1', { textAlign: 'center' });
  });

  it('reuses the shared TypographyEditor (typography controls present)', () => {
    render(<TextPropertiesPanel {...makeProps()} />);
    // "Letter Spacing" is a label unique to TypographyEditor — confirms it is wired in.
    expect(screen.getByText('Letter Spacing')).toBeInTheDocument();
  });

  it('z-order action buttons are present and wired', () => {
    const onBringToFront = vi.fn();
    const onSendToBack = vi.fn();
    render(<TextPropertiesPanel {...makeProps({ onBringToFront, onSendToBack })} />);
    fireEvent.click(screen.getByRole('button', { name: /bring to front/i }));
    fireEvent.click(screen.getByRole('button', { name: /send to back/i }));
    expect(onBringToFront).toHaveBeenCalledWith('t1');
    expect(onSendToBack).toHaveBeenCalledWith('t1');
  });

  // [P81-B] Designer, 2026-11-04 (`designer-answers-builder-properties-2026-11-04.md`): removing a text layer is undone
  // with the layout, so by rule 22 it asks nothing and is not dangerous; "Danger zone" said it was.
  it('removes at once with a neutral button, and has no danger zone', () => {
    const onRemove = vi.fn();
    render(<TextPropertiesPanel {...makeProps({ onRemove })} />);
    const remove = screen.getByRole('button', { name: 'Remove text layer' });
    expect(remove).not.toHaveAttribute('data-mullion-tone', 'danger');
    fireEvent.click(remove);
    expect(onRemove).toHaveBeenCalledWith('t1');
    expect(screen.queryByText(/danger zone/i)).toBeNull();
  });

  // A group after a section row reads as part of it, so Position seemed to belong to Glow; every group now sits inside
  // a section, Stroke, Shadow and Glow nested in Text.
  it('holds its groups in three sections, Text, Layout and Stacking, with the effects nested in Text', () => {
    render(<TextPropertiesPanel {...makeProps()} />);
    const sectionOf = (el: Element) => el.closest('.mullion-accordion-item')?.querySelector('.mullion-accordion-control')?.textContent?.trim();
    const top = [...document.querySelectorAll('.mullion-accordion-control')].map((c) => c.textContent?.trim())
      .filter((name) => !/^(Stroke|Shadow|Glow)/.test(name ?? ''));
    expect(top).toEqual(['Text', 'Layout', 'Stacking']);
    expect(sectionOf(screen.getByText('Position', { exact: true }))).toBe('Layout');
    const stroke = screen.getByRole('button', { name: /^Stroke/ }).closest('.mullion-accordion-item')!.parentElement!;
    expect(sectionOf(stroke)).toBe('Text');
    expect(sectionOf(screen.getByRole('button', { name: 'Remove text layer' }))).toBe('Stacking');
  });

  it('takes rotation as a number field in degrees, as the slot does', () => {
    render(<TextPropertiesPanel {...makeProps()} />);
    expect(screen.getByRole('textbox', { name: 'Rotation' })).toBeInTheDocument();
    expect(screen.queryByRole('slider', { name: 'Rotation' })).toBeNull();
  });

  // [P81-B] Designer, 2026-11-04: the arrows take a label at the row's start, as the slot's Z-Index row does.
  it('labels its stacking arrows "Order"', () => {
    render(<TextPropertiesPanel {...makeProps()} />);
    const order = screen.getByRole('group', { name: 'Order' });
    const names = within(order).getAllByRole('button').map((b) => b.getAttribute('aria-label'));
    expect(names).toEqual(['Send to back', 'Send backward', 'Bring forward', 'Bring to front']);
  });

  it('draws the stacking buttons neutral', () => {
    render(<TextPropertiesPanel {...makeProps()} />);
    for (const name of ['Send to back', 'Send backward', 'Bring forward', 'Bring to front']) {
      expect(screen.getByRole('button', { name })).toHaveAttribute('data-mullion-tone', 'default');
    }
  });

  it('calls onRename on blur when the name changed', async () => {
    const user = userEvent.setup();
    const onRename = vi.fn();
    render(<TextPropertiesPanel {...makeProps({ onRename })} />);
    const input = screen.getByLabelText('Text layer name');
    await user.clear(input);
    await user.type(input, 'CTA');
    await user.tab();
    expect(onRename).toHaveBeenCalledWith('t1', 'CTA');
  });
});
