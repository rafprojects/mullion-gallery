import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@/test/test-utils';
import { expectNoA11yViolations } from '@/test/axe';
import { ConfirmModal } from './ConfirmModal';

describe('ConfirmModal', () => {
    it('keeps confirmation dialogs inside the active render tree', () => {
        render(
            <ConfirmModal
                opened={true}
                onClose={vi.fn()}
                onConfirm={vi.fn()}
                title="Discard changes?"
                message="Unsaved changes will be lost."
                confirmLabel="Discard"
            />,
        );

        const content = screen.getByText('Unsaved changes will be lost.');
        // [P81-A] Dialogs portal into their provider's overlay root (P80-F), which carries its tokens,
        // so the guarantee is a provider scope above the dialog rather than the render container.
        expect(content.closest('[data-mullion-scope]')).not.toBeNull();
    });

    it('has no structural a11y violations', async () => {
        const { container } = render(
            <ConfirmModal
                opened={true}
                onClose={vi.fn()}
                onConfirm={vi.fn()}
                title="Discard changes?"
                message="Unsaved changes will be lost."
                confirmLabel="Discard"
            />,
        );
        await expectNoA11yViolations(container);
    });
});