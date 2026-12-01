import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@/test/test-utils';
import userEvent from '@testing-library/user-event';
import { AuthBarFloating } from './AuthBarFloating';
import { type SpaceSwitcherSpace } from './SpaceSwitcher';

type Win = typeof window & { [key: string]: unknown };

// [P51-J] pageSpaces is now an injected prop; cross-space openers stay on window.
const SPACE_A: SpaceSwitcherSpace = { instanceId: 'space-a', name: 'Hero Gallery' };
const SPACE_B: SpaceSwitcherSpace = { instanceId: 'space-b', name: 'Products' };

function setOpener(instanceId: string, fn: (...args: unknown[]) => void) {
    (window as Win)[`__mullionOpen_${instanceId}`] = fn;
}

afterEach(() => {
    delete (window as Win)['__mullionOpen_space-b'];
});

const adminProps = {
    email: 'admin@example.com',
    isAdmin: true,
    isAuthenticated: true,
    instanceId: 'space-a',
    pageSpaces: [SPACE_A, SPACE_B],
    onOpenAdminPanel: vi.fn(),
    onOpenSettings: vi.fn(),
    onLogout: vi.fn(),
};

async function openMenu() {
    await userEvent.click(screen.getByRole('button', { name: 'Admin menu' }));
    return screen.findByRole('menu');
}

/** The menu's items in order, radio items included, by name. */
function itemNames(menu: HTMLElement) {
    return Array.from(menu.querySelectorAll('[role^="menuitem"]')).map((el) => el.textContent?.trim());
}

// [P81-B] Designer, 2026-11-03: the floating button opens the minimal bar's menu, with the same items in
// the same order, where it held 12px subtle buttons and a campaign section a dialog always covered.
describe('AuthBarFloating — the menu', () => {
    it('opens a menu with the items of the minimal bar, in its order', async () => {
        render(<AuthBarFloating {...adminProps} />);
        const menu = await openMenu();
        expect(itemNames(menu)).toEqual(['Admin Panel', 'Settings', 'Hero Gallery', 'Products', 'Sign out']);
        expect(within(menu).getByRole('group', { name: 'Space' })).toBeTruthy();
    });

    it('leads with who is signed in, as the description of the menu', async () => {
        render(<AuthBarFloating {...adminProps} />);
        const menu = await openMenu();
        expect(within(menu).getByText('Signed in as admin@example.com')).toBeTruthy();
        expect(menu).toHaveAccessibleDescription('Signed in as admin@example.com');
    });

    // P81-I, I1: NVDA never speaks a menu container's description (opening moves focus to the first item), so the
    // line is also the button's description, heard on reaching it.
    it('says who is signed in on the Admin button itself, before the menu opens', () => {
        render(<AuthBarFloating {...adminProps} />);
        expect(screen.getByRole('button', { name: 'Admin menu' })).toHaveAccessibleDescription('Signed in as admin@example.com');
    });

    it('says the sign-in prompt on a visitor\'s Admin button', () => {
        render(<AuthBarFloating {...adminProps} isAdmin={false} isAuthenticated={false} />);
        expect(screen.getByRole('button', { name: 'Admin menu' })).toHaveAccessibleDescription('Sign in to access private campaigns.');
    });

    it('draws Sign out neutral, by rule 22', async () => {
        render(<AuthBarFloating {...adminProps} />);
        const menu = await openMenu();
        expect(within(menu).getByRole('menuitem', { name: 'Sign out' })).not.toHaveAttribute('data-mullion-tone', 'danger');
    });

    it('draws no space accent on the button or the menu', async () => {
        render(<AuthBarFloating {...adminProps} />);
        const button = screen.getByRole('button', { name: 'Admin menu' });
        const menu = await openMenu();
        expect(button.getAttribute('style') ?? '').not.toMatch(/mantine-color/);
        expect(menu.outerHTML).not.toMatch(/mantine-color/);
    });

    it('leaves the space group out on a one-space page', async () => {
        render(<AuthBarFloating {...adminProps} pageSpaces={[SPACE_A]} />);
        const menu = await openMenu();
        expect(itemNames(menu)).toEqual(['Admin Panel', 'Settings', 'Sign out']);
        expect(within(menu).queryByText('Hero Gallery')).toBeNull();
    });

    it('offers a visitor the sign-in prompt and a Sign in item', async () => {
        const onOpenSignIn = vi.fn();
        render(<AuthBarFloating {...adminProps} isAdmin={false} isAuthenticated={false} onOpenSignIn={onOpenSignIn} />);
        const menu = await openMenu();
        expect(menu).toHaveAccessibleDescription('Sign in to access private campaigns.');
        expect(itemNames(menu)).toEqual(['Sign in']);
        await userEvent.click(within(menu).getByRole('menuitem', { name: 'Sign in' }));
        expect(onOpenSignIn).toHaveBeenCalledOnce();
    });
});

describe('AuthBarFloating — one button per page', () => {
    it('draws one Admin button for two galleries', () => {
        render(
            <>
                <AuthBarFloating {...adminProps} />
                <AuthBarFloating {...adminProps} instanceId="space-b" />
            </>,
        );
        expect(screen.getAllByRole('button', { name: 'Admin menu' })).toHaveLength(1);
    });

    // [P81-B] Designer, 2026-11-03 (WCAG 2.4.1): the button is last on the page, so a keyboard user
    // would tab through every thumbnail to reach it.
    it('gives an admin a skip link in the gallery that moves focus to the button', async () => {
        const { container } = render(<AuthBarFloating {...adminProps} />);
        const skip = screen.getByRole('link', { name: 'Skip to admin menu' });
        expect(container).toContainElement(skip);
        await userEvent.click(skip);
        expect(screen.getByRole('button', { name: 'Admin menu' })).toHaveFocus();
    });

    it('gives the skip link to every gallery, each moving focus to the one button', async () => {
        render(
            <>
                <AuthBarFloating {...adminProps} />
                <AuthBarFloating {...adminProps} instanceId="space-b" />
            </>,
        );
        const links = screen.getAllByRole('link', { name: 'Skip to admin menu' });
        expect(links).toHaveLength(2);
        await userEvent.click(links[1]!);
        expect(screen.getByRole('button', { name: 'Admin menu' })).toHaveFocus();
    });

    it('gives a visitor no skip link', () => {
        render(<AuthBarFloating {...adminProps} isAdmin={false} />);
        expect(screen.queryByRole('link', { name: 'Skip to admin menu' })).toBeNull();
    });
});

// ── Cross-space opener routing ────────────────────────────────────────────────
//
// After switching the target space, Settings and Admin Panel must call the target
// space's window opener, not the local prop handlers.

describe('AuthBarFloating — cross-space opener routing', () => {
    it('calls onOpenSettings directly when own space is active', async () => {
        const onOpenSettings = vi.fn();
        render(<AuthBarFloating {...adminProps} onOpenSettings={onOpenSettings} />);
        const menu = await openMenu();
        await userEvent.click(within(menu).getByRole('menuitem', { name: 'Settings' }));
        expect(onOpenSettings).toHaveBeenCalledOnce();
    });

    it('routes Settings to the target space opener after switching, not the local handler', async () => {
        const otherOpener = vi.fn();
        setOpener('space-b', otherOpener);
        const onOpenSettings = vi.fn();
        render(<AuthBarFloating {...adminProps} onOpenSettings={onOpenSettings} />);
        const menu = await openMenu();
        // A radio item keeps the menu open, so the check is seen to move.
        await userEvent.click(within(menu).getByRole('menuitemradio', { name: 'Products' }));
        await userEvent.click(within(menu).getByRole('menuitem', { name: 'Settings' }));
        expect(otherOpener).toHaveBeenCalledWith('settings');
        expect(onOpenSettings).not.toHaveBeenCalled();
    });

    it('routes Admin Panel to the target space opener after switching, not the local handler', async () => {
        const otherOpener = vi.fn();
        setOpener('space-b', otherOpener);
        const onOpenAdminPanel = vi.fn();
        render(<AuthBarFloating {...adminProps} onOpenAdminPanel={onOpenAdminPanel} />);
        const menu = await openMenu();
        await userEvent.click(within(menu).getByRole('menuitemradio', { name: 'Products' }));
        await userEvent.click(within(menu).getByRole('menuitem', { name: 'Admin Panel' }));
        expect(otherOpener).toHaveBeenCalledWith('admin');
        expect(onOpenAdminPanel).not.toHaveBeenCalled();
    });
});
