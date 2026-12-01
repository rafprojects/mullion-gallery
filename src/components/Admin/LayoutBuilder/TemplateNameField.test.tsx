/**
 * P81-I, I13: the name field says when a name is accepted, so the typing before it is one history step.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MullionProvider } from '@/ui';
import { TemplateNameField } from './TemplateNameField';

function renderField(onCommit = vi.fn(), onChange = vi.fn()) {
  render(<MullionProvider><TemplateNameField value="Layout" onChange={onChange} onCommit={onCommit} isDirty={false} /></MullionProvider>);
  return { input: screen.getByRole('textbox', { name: 'Template name' }), onCommit, onChange };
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
});
