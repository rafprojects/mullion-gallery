import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@/test/test-utils';
import { Menu } from '@/ui';
import { SpaceSwitcher, type SpaceSwitcherSpace } from './SpaceSwitcher';

// [P51-J] SpaceSwitcher takes `pageSpaces` as a prop
// (the WP-global read via usePageSpaces lives app-side, injected by AuthBar).
const SPACE_A: SpaceSwitcherSpace = { instanceId: 'space-a', name: 'Hero Gallery' };
const SPACE_B: SpaceSwitcherSpace = { instanceId: 'space-b', name: 'Products' };

// ── Single-space behaviour ────────────────────────────────────────────────────

describe('SpaceSwitcher — single space', () => {
  it('renders the active space name as a badge', () => {
    render(<SpaceSwitcher activeInstanceId="space-a" onSelect={vi.fn()} pageSpaces={[SPACE_A]} />);
    expect(screen.getByText('Hero Gallery')).toBeTruthy();
  });

  it('does not render the interactive aria-label when there is only one space', () => {
    render(<SpaceSwitcher activeInstanceId="space-a" onSelect={vi.fn()} pageSpaces={[SPACE_A]} />);
    // Single-space is a label; multi-space is a button named for what it chooses.
    expect(screen.queryByRole('button', { name: /^Space / })).toBeNull();
  });

  it('does not call onSelect when the single-space badge is clicked', () => {
    const onSelect = vi.fn();
    render(<SpaceSwitcher activeInstanceId="space-a" onSelect={onSelect} pageSpaces={[SPACE_A]} />);
    fireEvent.click(screen.getByText('Hero Gallery'));
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('falls back to instanceId as label when the space is not found in the page list', () => {
    // activeInstanceId is not in the page spaces list — label must degrade gracefully.
    render(<SpaceSwitcher activeInstanceId="unknown-id" onSelect={vi.fn()} pageSpaces={[SPACE_A]} />);
    expect(screen.getByText('unknown-id')).toBeTruthy();
  });
});

// ── Multi-space behaviour ─────────────────────────────────────────────────────

describe('SpaceSwitcher — multi-space', () => {
  // [P81-B] The name holds the visible text (WCAG 2.5.3, label in name) and says what it chooses;
  // "Switch targeted gallery space" named a button that showed only "Hero Gallery".
  it('names its button by the space it shows, after what it chooses', () => {
    render(<SpaceSwitcher activeInstanceId="space-a" onSelect={vi.fn()} pageSpaces={[SPACE_A, SPACE_B]} />);
    expect(screen.getByRole('button', { name: 'Space Hero Gallery' })).toBeTruthy();
  });

  it('opens a dropdown listing every page space when the badge is clicked', () => {
    render(<SpaceSwitcher activeInstanceId="space-a" onSelect={vi.fn()} pageSpaces={[SPACE_A, SPACE_B]} />);
    fireEvent.click(screen.getByRole('button', { name: /^Space / }));
    // Products is only present when the dropdown is open — proves it rendered.
    expect(screen.getByText('Products')).toBeTruthy();
    // Hero Gallery appears in both the trigger badge AND the active menu item.
    expect(screen.getAllByText('Hero Gallery')).toHaveLength(2);
  });

  it('calls onSelect with the correct instanceId when an inactive space is clicked', () => {
    const onSelect = vi.fn();
    render(<SpaceSwitcher activeInstanceId="space-a" onSelect={onSelect} pageSpaces={[SPACE_A, SPACE_B]} />);
    fireEvent.click(screen.getByRole('button', { name: /^Space / }));
    fireEvent.click(screen.getByText('Products'));
    expect(onSelect).toHaveBeenCalledOnce();
    expect(onSelect).toHaveBeenCalledWith('space-b');
  });

  it('calls onSelect with the same id when the space already targeted is chosen again', () => {
    // The parent's state update is idempotent, so the switcher reports every choice and lets it decide.
    const onSelect = vi.fn();
    render(<SpaceSwitcher activeInstanceId="space-a" onSelect={onSelect} pageSpaces={[SPACE_A, SPACE_B]} />);
    fireEvent.click(screen.getByRole('button', { name: /^Space / }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: /hero gallery/i }));
    expect(onSelect).toHaveBeenCalledWith('space-a');
  });

  it('reports the targeted space as checked, and marks it with a check', () => {
    render(<SpaceSwitcher activeInstanceId="space-a" onSelect={vi.fn()} pageSpaces={[SPACE_A, SPACE_B]} />);
    fireEvent.click(screen.getByRole('button', { name: /^Space / }));

    const heroItem = screen.getByRole('menuitemradio', { name: /hero gallery/i });
    const productsItem = screen.getByRole('menuitemradio', { name: /products/i });
    expect(heroItem.getAttribute('aria-checked')).toBe('true');
    expect(productsItem.getAttribute('aria-checked')).toBe('false');
    expect(heroItem.querySelector('svg')).not.toBeNull();
    expect(productsItem.querySelector('svg')).toBeNull();
  });

  // [P81-B] Designer, 2026-11-03: "Target" is our word for what the actions apply to; the user needs only
  // to know these are their spaces, and the check says which one is chosen.
  it('names its choices "Space"', () => {
    render(<SpaceSwitcher activeInstanceId="space-a" onSelect={vi.fn()} pageSpaces={[SPACE_A, SPACE_B]} />);
    fireEvent.click(screen.getByRole('button', { name: /^Space / }));
    expect(screen.getByRole('group', { name: 'Space' })).toBeTruthy();
  });
});

// [P81-B] Inside another menu a trigger of its own is a child a menu may not hold, and its arrow
// keys never reached it; the spaces join that menu as a group instead.
describe('SpaceSwitcher — inside another menu', () => {
  function inMenu(onSelect = vi.fn()) {
    render(
      <Menu defaultOpened>
        <Menu.Trigger>User menu</Menu.Trigger>
        <Menu.Content>
          <Menu.Item>Settings</Menu.Item>
          <SpaceSwitcher inMenu activeInstanceId="space-a" onSelect={onSelect} pageSpaces={[SPACE_A, SPACE_B]} />
        </Menu.Content>
      </Menu>,
    );
    return onSelect;
  }

  it('adds the spaces to that menu as a named group, with no trigger of its own', () => {
    inMenu();
    expect(screen.queryByRole('button', { name: /^Space / })).toBeNull();
    const group = screen.getByRole('group', { name: 'Space' });
    expect(within(group).getAllByRole('menuitemradio').map((el) => el.textContent)).toEqual(['Hero Gallery', 'Products']);
  });

  it('keeps the menu open on a choice, so the check is seen to move', () => {
    const onSelect = inMenu();
    fireEvent.click(screen.getByRole('menuitemradio', { name: /products/i }));
    expect(onSelect).toHaveBeenCalledWith('space-b');
    expect(screen.getByRole('menu')).toBeTruthy();
  });

  // [P81-B] Designer, 2026-11-03: the menu holds the space group only when there is more than one space.
  it('adds nothing to the menu on a single-space page', () => {
    render(<SpaceSwitcher inMenu activeInstanceId="space-a" onSelect={vi.fn()} pageSpaces={[SPACE_A]} />);
    expect(screen.queryByText('Hero Gallery')).toBeNull();
    expect(screen.queryByRole('menuitemradio')).toBeNull();
  });
});
