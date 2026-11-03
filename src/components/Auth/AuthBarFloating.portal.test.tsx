import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@/test/test-utils';
import userEvent from '@testing-library/user-event';
import { AuthBarFloating } from './AuthBarFloating';

const props = {
    email: 'admin@example.com',
    isAdmin: true,
    isAuthenticated: true,
    onOpenAdminPanel: vi.fn(),
    onOpenSettings: vi.fn(),
    onLogout: vi.fn(),
};

describe('AuthBarFloating placement', () => {
    // [P81-B] Inside the gallery, a host wrapper's transform pinned the button to the wrapper and a
    // sticky header covered the menu. The button and its menu share the provider's container, so the
    // menu still portals into its trigger's root.
    it('mounts the button and its menu together in the provider portal container', async () => {
        const { container } = render(<AuthBarFloating {...props} />);

        const button = screen.getByRole('button', { name: 'Admin menu' });
        expect(container).not.toContainElement(button);
        const portal = button.closest('[data-mullion-portal]');
        expect(portal).not.toBeNull();

        await userEvent.click(button);
        expect(portal).toContainElement(await screen.findByText('Signed in as admin@example.com'));
    });

    // [P81-B] Every gallery's button sits at the same viewport position; the one with an active
    // campaign has to win the click, which raising the gallery's host no longer reaches.
    it('raises its layer one step when it is the instance that should win a shared position', () => {
        const { unmount } = render(<AuthBarFloating {...props} />);
        expect(screen.getByRole('button', { name: 'Admin menu' }).style.zIndex).toBe('var(--mullion-layer-overlay)');
        unmount();

        render(<AuthBarFloating {...props} raised />);
        expect(screen.getByRole('button', { name: 'Admin menu' }).style.zIndex).toBe('calc(var(--mullion-layer-overlay) + 1)');
    });

    it('opens on a click but not on the click that ends a drag', async () => {
        render(<AuthBarFloating {...props} draggable />);
        const button = await screen.findByRole('button', { name: 'Admin menu' });
        const user = userEvent.setup();

        await user.pointer([
            { keys: '[MouseLeft>]', target: button, coords: { clientX: 100, clientY: 100 } },
            { target: button, coords: { clientX: 140, clientY: 140 } },
            { keys: '[/MouseLeft]', target: button },
        ]);
        expect(screen.queryByText('Signed in as admin@example.com')).toBeNull();

        await user.click(button);
        expect(await screen.findByText('Signed in as admin@example.com')).toBeTruthy();
    });
});
