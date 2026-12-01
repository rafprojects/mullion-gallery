/**
 * P81-I, I13: the name field says when a name is accepted, so the typing before it is one history step.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MullionProvider } from '@/ui';
import { TemplateNameField } from './TemplateNameField';

function renderField(onCommit = vi.fn(), onChange = vi.fn(), isDirty = false) {
  render(<MullionProvider><TemplateNameField value="Layout" onChange={onChange} onCommit={onCommit} isDirty={isDirty} /></MullionProvider>);
  return { input: screen.getByRole('textbox', { name: 'Layout name' }), onCommit, onChange };
}

describe('TemplateNameField', () => {
  it('accepts the name when focus leaves, not while typing', () => {
    const { input, onCommit, onChange } = renderField();
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'Layout 2' } });
    expect(onChange).toHaveBeenCalledWith('Layout 2');
    expect(onCommit).not.toHaveBeenCalled();
    fireEvent.blur(input);
    expect(onCommit).toHaveBeenCalledTimes(1);
  });

  it('accepts the name on Enter', () => {
    const { input, onCommit } = renderField();
    fireEvent.keyDown(input, { key: 'a' });
    expect(onCommit).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onCommit).toHaveBeenCalledTimes(1);
  });

  // [P81-L] "Unsaved" was text beside the field, met only by reading the page line by line: Tab reached the field alone.
  it('describes the field as Unsaved while the layout has unsaved changes', () => {
    const { input } = renderField(vi.fn(), vi.fn(), true);
    expect(input).toHaveAccessibleDescription('Unsaved');
  });

  it('has no description when nothing is unsaved', () => {
    const { input } = renderField();
    expect(input).not.toHaveAttribute('aria-describedby');
  });
});
