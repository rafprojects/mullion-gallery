/**
 * [P81-B] Designer, 2026-11-08 (`designer-answers-runbook-2026-11-08.md`): every editor asks "Discard changes?" the
 * same way. "Cancel" could mean cancel the edit, the opposite of what it did; the answers are "Keep editing", neutral
 * and focused so Enter is the safe one, and "Discard", danger, since the work cannot be brought back (rule 22).
 */
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@/test/test-utils';
import { DiscardChangesConfirm } from './DiscardChangesConfirm';

describe('DiscardChangesConfirm', () => {
  it('answers with Keep editing, focused and neutral, and Discard, danger', async () => {
    render(<DiscardChangesConfirm opened onKeepEditing={vi.fn()} onDiscard={vi.fn()} />);
    const dialog = await screen.findByRole('dialog', { name: 'Discard changes?' });
    const keep = screen.getByRole('button', { name: 'Keep editing' });
    const discard = screen.getByRole('button', { name: 'Discard' });
    expect(dialog).toContainElement(keep);
    await waitFor(() => expect(keep).toHaveFocus());
    expect(keep).not.toHaveAttribute('data-mullion-tone', 'danger');
    expect(discard).toHaveAttribute('data-mullion-tone', 'danger');
    // [P81-D] The word alone: no cross beside the corner's close, which keeps editing (designer, 2026-11-09).
    expect(discard.querySelector('svg')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull();
  });

  it('keeps editing on Keep editing, and discards on Discard', () => {
    const onKeepEditing = vi.fn();
    const onDiscard = vi.fn();
    render(<DiscardChangesConfirm opened onKeepEditing={onKeepEditing} onDiscard={onDiscard} />);
    fireEvent.click(screen.getByRole('button', { name: 'Keep editing' }));
    expect(onKeepEditing).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
    expect(onDiscard).toHaveBeenCalledOnce();
  });
});
