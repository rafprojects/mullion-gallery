import { describe, expect, it } from 'vitest';
import { act, render, screen } from '@/test/test-utils';
import { focusFloatingAdmin, useFloatingAdminOwner, registerFloatingAdminButton } from './floatingAdmin';

function Claimant({ name }: { name: string }) {
  const owner = useFloatingAdminOwner();
  return owner ? <button ref={registerFloatingAdminButton}>{name}</button> : null;
}

// [P81-B] One floating Admin button per page (designer, 2026-11-03): every gallery claims it, and only
// the earliest claim still held draws it, so the buttons no longer stack on one corner.
describe('the floating Admin button registry', () => {
  it('gives the button to the first claimant only', () => {
    render(
      <>
        <Claimant name="first" />
        <Claimant name="second" />
      </>,
    );
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['first']);
  });

  it('hands the button to the next claimant when the owner goes', () => {
    const { rerender } = render(
      <>
        <Claimant key="a" name="first" />
        <Claimant key="b" name="second" />
      </>,
    );
    rerender(<Claimant key="b" name="second" />);
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['second']);
  });

  it('moves focus to the button of the owner, and reports when there is none', () => {
    const { unmount } = render(<Claimant name="only" />);
    act(() => {
      expect(focusFloatingAdmin()).toBe(true);
    });
    expect(screen.getByRole('button', { name: 'only' })).toHaveFocus();
    unmount();
    expect(focusFloatingAdmin()).toBe(false);
  });
});
