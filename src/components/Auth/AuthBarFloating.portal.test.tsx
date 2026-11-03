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
        expect(portal).toContainElement(await screen.findByRole('menu'));
    });

    it('sits on the overlay layer, below any dialog', () => {
        render(<AuthBarFloating {...props} />);
        expect(screen.getByRole('button', { name: 'Admin menu' }).style.zIndex).toBe('var(--mullion-layer-overlay)');
    });

    // [P81-B] A menu opens on the press, where the popover opened on the click, so a press that starts a
    // drag would open it before the button moved.
    it('opens neither on the press that starts a drag nor at its end, and opens on a click', async () => {
        render(<AuthBarFloating {...props} draggable />);
        const button = await screen.findByRole('button', { name: 'Admin menu' });
        const user = userEvent.setup();

        await user.pointer({ keys: '[MouseLeft>]', target: button, coords: { clientX: 100, clientY: 100 } });
        await new Promise((resolve) => requestAnimationFrame(resolve));
        expect(screen.queryByRole('menu'), 'the press opened it').toBeNull();
        await user.pointer([
            { target: button, coords: { clientX: 140, clientY: 140 } },
            { keys: '[/MouseLeft]', target: button },
        ]);
        await new Promise((resolve) => requestAnimationFrame(resolve));
        expect(screen.queryByRole('menu'), 'the end of the drag opened it').toBeNull();

        await user.click(button);
        expect(await screen.findByRole('menu')).toBeTruthy();
    });
});
