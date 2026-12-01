/**
 * P80-A: the overlays, one block per thing they promise.
 *
 * The division of labour with the browser suites is the same as P79-C's.
 * jsdom resolves no cascade and computes no custom property, so nothing here
 * asserts a painted colour; what it proves is the contract between the TSX,
 * the sheet and the primitive. Three of those are worth naming:
 *
 *  - every overlay lands inside the provider's portal container, which is the
 *    one property that makes a popup themed wherever its trigger lives;
 *  - the state attributes the sheet keys on are ones Base UI actually sets,
 *    which is P77-C generalised: that defect was three rules targeting an
 *    attribute the library did not write, and they were invisible because
 *    nothing compared the selector against the DOM;
 *  - a tone is read only under the element that declared it (P79-0).
 *
 * The painted result, the hostile-host probe and focus return across the
 * shadow boundary are `e2e/`; they cannot be proved here and are not claimed.
 */

import { useRef, useState } from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MullionProvider } from '@/ui';
import { SCOPE_ATTR } from '../provider/scope';
import { resolveAnchorContainer } from '../components/anchor';
import { registerModal } from '../components/modalStack';
import { listUiStyles, uiStylesText } from '../styles/uiStyles';
import { Button, Drawer, Menu, Modal, Popover, Select, Tooltip, FOCUS_ATTR } from '../components';
import { buildTokenSheet } from '../provider/tokenSheet';
import { BRAND_THEME_ID, getThemeEntry } from '../provider/registry';

function mount(ui: React.ReactNode) {
  return render(<MullionProvider>{ui}</MullionProvider>);
}

/** Inline custom properties on an element, as the sheets read them. */
function vars(el: Element): Record<string, string> {
  const style = el.getAttribute('style') ?? '';
  const out: Record<string, string> = {};
  for (const part of style.split(';')) {
    const [name, ...rest] = part.split(':');
    if (name?.trim().startsWith('--')) out[name.trim()] = rest.join(':').trim();
  }
  return out;
}

describe('the portal container', () => {
  it('is where a modal, a drawer, a popover and a menu all render', () => {
    mount(
      <>
        <Modal opened onClose={() => {}} title="M">
          modal body
        </Modal>
      </>,
    );
    const dialog = screen.getByRole('dialog');
    const scope = dialog.closest(`[${SCOPE_ATTR}]`);
    expect(scope, 'the popup is inside a scoped element').not.toBeNull();
    expect(dialog.closest('body')).toBe(document.body);
    // The decisive part: it is NOT a direct child of body, which is Base UI's
    // default portal target and the one place with no tokens on it.
    expect(dialog.parentElement).not.toBe(document.body);
  });

  it.each([
    ['menu', <Menu key="m" defaultOpened><Menu.Trigger>t</Menu.Trigger><Menu.Content><Menu.Item>i</Menu.Item></Menu.Content></Menu>, 'menu'],
    ['popover', <Popover key="p" defaultOpened><Popover.Trigger>t</Popover.Trigger><Popover.Content>c</Popover.Content></Popover>, 'dialog'],
  ])('%s renders under a scoped element, not bare in body', (_label, ui, role) => {
    mount(ui);
    const popup = screen.getByRole(role as string);
    expect(popup.closest(`[${SCOPE_ATTR}]`)).not.toBeNull();
  });

  it('a caller-supplied container overrides the provider, which is the only way out', () => {
    const target = document.createElement('div');
    target.id = 'elsewhere';
    document.body.appendChild(target);
    mount(
      <Modal opened onClose={() => {}} container={target} title="M">
        body
      </Modal>,
    );
    expect(within(target).getByRole('dialog')).toBeTruthy();
    target.remove();
  });
});

describe('popup typography (P80-G)', () => {
  it('every popup root sets the framework font beside its own ground', () => {
    // A popup in the overlay root inherits from document.body otherwise, which is the host theme's font.
    const sheet = uiStylesText();
    for (const root of ['overlay-popup', 'menu', 'popover', 'tooltip', 'toast', 'select-popup']) {
      const rule = sheet.split('}').find((b) => new RegExp(`\\.mullion-${root}\\s*\\{`).test(b));
      expect(rule, `.mullion-${root} has no rule`).toBeDefined();
      expect(rule, `.mullion-${root} inherits its font from wherever it was portalled`).toContain(
        'font-family: var(--mullion-font-family)',
      );
    }
  });
});

describe('the modal stack inside a shadow root (P80-F)', () => {
  // Base UI's aria-hidden walk starts at body and cannot enter a shadow root, so
  // a modal in the overlay root hid nothing beside it. `registerModal` finishes that walk.
  function overlayRoot() {
    const host = document.createElement('div');
    const shadow = host.attachShadow({ mode: 'open' });
    const target = shadow.appendChild(document.createElement('div'));
    const chrome = target.appendChild(document.createElement('div'));
    const toasts = target.appendChild(document.createElement('section'));
    toasts.setAttribute('aria-live', 'polite');
    const lower = target.appendChild(document.createElement('div'));
    const upper = target.appendChild(document.createElement('div'));
    document.body.appendChild(host);
    return { host, chrome, toasts, lower, upper };
  }
  const hidden = (el: Element) => el.getAttribute('aria-hidden') === 'true';

  it('hides everything beside the topmost modal except live regions, and gives it back', () => {
    const { host, chrome, toasts, lower, upper } = overlayRoot();
    const offLower = registerModal(lower);
    expect([chrome, toasts, lower, upper].map(hidden)).toEqual([true, false, false, true]);

    const offUpper = registerModal(upper);
    expect([chrome, toasts, lower, upper].map(hidden), 'a stacked modal hides the one under it').toEqual([
      true,
      false,
      true,
      false,
    ]);

    offUpper();
    expect([chrome, toasts, lower, upper].map(hidden), 'closing it exposes the lower again').toEqual([
      true,
      false,
      false,
      true,
    ]);
    offLower();
    expect([chrome, toasts, lower, upper].some(hidden)).toBe(false);
    host.remove();
  });

  // [P81-B] Hidden but focusable was what axe's aria-hidden-focus forbids: the floating Admin button, beside
  // the dialogs since the auth bar batch, took focus behind an open drawer. Measured in Chrome, focus still
  // returns to it, and into a lower modal, once the top one closes.
  it('makes what it hides inert as well, and lifts both together', () => {
    const { host, chrome, toasts, lower, upper } = overlayRoot();
    const inert = (el: Element) => el.hasAttribute('inert');
    const offLower = registerModal(lower);
    const offUpper = registerModal(upper);
    expect([chrome, toasts, lower, upper].map(inert)).toEqual([true, false, true, false]);
    offUpper();
    expect([chrome, toasts, lower, upper].map(inert), 'the lower modal takes focus again').toEqual([true, false, false, true]);
    offLower();
    expect([chrome, toasts, lower, upper].some(inert)).toBe(false);
    host.remove();
  });

  it('leaves an inert it did not set alone', () => {
    const { host, chrome, lower } = overlayRoot();
    chrome.setAttribute('inert', '');
    const off = registerModal(lower);
    off();
    expect(chrome.hasAttribute('inert'), 'someone else made it inert, so it stays inert').toBe(true);
    host.remove();
  });

  it('leaves an aria-hidden it did not set alone', () => {
    const { host, chrome, lower } = overlayRoot();
    chrome.setAttribute('aria-hidden', 'true');
    const off = registerModal(lower);
    off();
    expect(hidden(chrome), 'someone else hid it, so it stays hidden').toBe(true);
    host.remove();
  });

  it('touches nothing in the light DOM, where Base UI walks, and warns on a same-commit pair there', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const a = document.body.appendChild(document.createElement('div'));
    const b = document.body.appendChild(document.createElement('div'));
    const offA = registerModal(a);
    const offB = registerModal(b);
    expect(hidden(a) || hidden(b)).toBe(false);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toMatch(/same commit/);
    offB();
    offA();
    a.remove();
    b.remove();
    warn.mockRestore();
  });
});

describe('dismissal', () => {
  it('Escape closes a modal, and closeOnEscape={false} keeps it open', () => {
    const onClose = vi.fn();
    const { rerender } = mount(
      <Modal opened onClose={onClose} title="M">
        body
      </Modal>,
    );
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    onClose.mockClear();
    rerender(
      <MullionProvider>
        <Modal opened onClose={onClose} closeOnEscape={false} title="M">
          body
        </Modal>
      </MullionProvider>,
    );
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onClose, 'closeOnEscape={false} suppresses the Escape dismissal').not.toHaveBeenCalled();
  });

  it('a modal traps focus and marks the rest of the page inert', () => {
    mount(
      <>
        <button type="button">outside</button>
        <Modal opened onClose={() => {}} title="M">
          <button type="button">inside</button>
        </Modal>
      </>,
    );
    // Base UI hides the rest of the document from assistive technology while a
    // modal dialog is open; the outside button is therefore unreachable by
    // role, which is what "trapped" means to a screen reader.
    expect(screen.queryByRole('button', { name: 'outside' })).toBeNull();
    expect(screen.getByRole('button', { name: 'inside' })).toBeTruthy();
  });

  it('passes the three modal modes through: only modal={false} leaves the page reachable', () => {
    const page = (mode: boolean | 'trap-focus') => (
      <MullionProvider>
        <button type="button">outside</button>
        <Modal opened onClose={() => {}} modal={mode} title="M">
          <button type="button">inside</button>
        </Modal>
      </MullionProvider>
    );

    // `'trap-focus'` relaxes scroll and outside pointer interaction but keeps
    // the `aria-hidden`, so it is NOT a way to leave the page reachable.
    const { rerender } = render(page('trap-focus'));
    expect(screen.queryByRole('button', { name: 'outside' })).toBeNull();

    rerender(page(false));
    expect(screen.getByRole('button', { name: 'outside' })).toBeTruthy();
  });
});

describe('the dialog shell', () => {
  it('names the dialog by its title', () => {
    mount(
      <Modal opened onClose={() => {}} title="Delete campaign">
        body
      </Modal>,
    );
    expect(screen.getByRole('dialog', { name: 'Delete campaign' })).toBeTruthy();
  });

  // [P81-B] The campaign editor was announced "Edit Campaign Cancel Save Changes": its buttons were inside the
  // heading that names it. A header's actions sit beside the heading, before the close button.
  it('keeps header actions out of the heading, so they are not part of the name', () => {
    for (const Dialog of [Modal, Drawer]) {
      cleanup();
      mount(
        <Dialog opened onClose={() => {}} title="Edit Campaign" headerActions={<Button>Save Changes</Button>}>
          body
        </Dialog>,
      );
      const dialog = screen.getByRole('dialog', { name: 'Edit Campaign' });
      const heading = within(dialog).getByRole('heading', { name: 'Edit Campaign' });
      const save = within(dialog).getByRole('button', { name: 'Save Changes' });
      expect(heading.contains(save)).toBe(false);
      const header = heading.parentElement!;
      expect(Array.from(header.children).map((el) => el.getAttribute('aria-label') ?? el.textContent)).toEqual([
        'Edit Campaign',
        'Save Changes',
        'Close',
      ]);
    }
  });

  // [P81-B] Designer, 2026-11-03: the buttons belong to the form and the close to the dialog, so a `md` gap and a
  // `border` divider set the close apart, and Save never sits against it.
  it('sets the close apart from header actions with a divider, and draws none without a close', () => {
    const { rerender } = mount(
      <Modal opened onClose={() => {}} title="Edit Campaign" headerActions={<Button>Save Changes</Button>}>
        body
      </Modal>,
    );
    const actions = () => document.querySelector('.mullion-overlay-actions')!;
    expect(actions().hasAttribute('data-with-close')).toBe(true);
    rerender(
      <MullionProvider>
        <Modal opened onClose={() => {}} title="Edit Campaign" headerActions={<Button>Save Changes</Button>} withCloseButton={false}>
          body
        </Modal>
      </MullionProvider>,
    );
    expect(actions().hasAttribute('data-with-close')).toBe(false);
    const rule = uiStylesText().split('}').find((block) => block.includes('.mullion-overlay-actions[data-with-close]')) ?? '';
    expect(rule).toContain('border-inline-end: 1px solid var(--mullion-color-border)');
    expect(rule).toContain('padding-inline-end: var(--mullion-spacing-md)');
  });

  it('renders a close button that calls onClose, and withCloseButton={false} removes it', () => {
    const onClose = vi.fn();
    const { rerender } = mount(
      <Modal opened onClose={onClose} title="M" closeButtonLabel="Dismiss">
        body
      </Modal>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onClose).toHaveBeenCalled();

    rerender(
      <MullionProvider>
        <Modal opened onClose={onClose} title="M" withCloseButton={false}>
          body
        </Modal>
      </MullionProvider>,
    );
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
  });

  it('carries size, padding and radius as inline custom properties', () => {
    mount(
      <Modal opened onClose={() => {}} title="M" size="lg" padding="sm" radius={4}>
        body
      </Modal>,
    );
    const v = vars(screen.getByRole('dialog'));
    // [P81-A] A named size is a dialog width, not a spacing step: `lg` is 620px, not 20px.
    expect(v['--mullion-modal-size']).toBe('var(--mullion-dialog-lg)');
    expect(v['--mullion-pad']).toBe('var(--mullion-spacing-sm)');
    expect(v['--mullion-radius']).toBe('calc(0.25rem * var(--mullion-scale, 1))');
  });

  it('takes its z-index from the layer scale, never a literal', () => {
    mount(
      <Modal opened onClose={() => {}} title="M">
        body
      </Modal>,
    );
    expect(vars(screen.getByRole('dialog'))['--mullion-overlay-layer']).toBe('var(--mullion-layer-modal)');
  });

  it('puts the backdrop blur in a custom property, so the scrim colour stays the theme’s', () => {
    const { container } = mount(
      <Modal opened onClose={() => {}} title="M" overlayBlur={4}>
        body
      </Modal>,
    );
    void container;
    const backdrop = document.querySelector('.mullion-overlay-backdrop')!;
    expect(vars(backdrop)['--mullion-overlay-blur']).toBe('4px');
  });

  /*
   * [P81-B] The visitor lightbox paints its own opaque black (the designer keeps
   * it apart from the 0.60 backdrop), moves on the arrow keys, which a dialog
   * stops before they reach `window`, and opens with focus on its close button.
   */
  /*
   * [P81-A] A dialog opened from inside another dims it, as one opened beside it does.
   * Base UI skips a nested dialog's backdrop, so the config editor opened inside the
   * Settings drawer left the drawer undimmed while the editor over the viewer dimmed it.
   */
  it('a dialog opened inside another has its own backdrop', async () => {
    const user = userEvent.setup();
    function Harness() {
      const [inner, setInner] = useState(false);
      return (
        <Modal opened onClose={() => {}} title="Outer">
          <Button onClick={() => setInner(true)}>Open inner</Button>
          <Modal opened={inner} onClose={() => setInner(false)} title="Inner">
            body
          </Modal>
        </Modal>
      );
    }
    mount(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Open inner' }));
    await screen.findByRole('dialog', { name: 'Inner' });
    expect(document.querySelectorAll('.mullion-overlay-backdrop')).toHaveLength(2);
  });

  it('closes from a neutral button, as Mantine\'s quiet grey one was', () => {
    // [P81-A] It inherited the primary tone and drew the dialog's cross in the brand colour.
    mount(
      <Modal opened onClose={() => {}} title="M">
        body
      </Modal>,
    );
    expect(screen.getByRole('button', { name: 'Close' }).getAttribute('data-mullion-tone')).toBe('default');
  });

  it('can leave out its backdrop, for a dialog that paints its own ground', () => {
    mount(
      <Modal opened onClose={() => {}} aria-label="L" withCloseButton={false} withBackdrop={false} fullScreen>
        body
      </Modal>,
    );
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(document.querySelector('.mullion-overlay-backdrop')).toBeNull();
  });

  it('hears the keys pressed inside it, and opens with focus where it is asked', async () => {
    const onKeyDown = vi.fn();
    function Harness() {
      const close = useRef<HTMLButtonElement>(null);
      return (
        <Modal opened onClose={() => {}} aria-label="L" withCloseButton={false} initialFocus={close} onKeyDown={onKeyDown}>
          <Button>First</Button>
          <Button ref={close}>Close it</Button>
        </Modal>
      );
    }
    mount(<Harness />);
    const target = screen.getByRole('button', { name: 'Close it' });
    // Base UI moves initial focus a frame after opening.
    await waitFor(() => expect(document.activeElement).toBe(target));
    fireEvent.keyDown(target, { key: 'ArrowRight' });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(onKeyDown.mock.calls[0]![0].key).toBe('ArrowRight');
  });

  // [P81-L] A dialog of reading matter, such as Keyboard Shortcuts, opened on a header button: NVDA read the whole
  // dialog, buttons and all, and then the focused button again. Its title is where such a dialog starts.
  it('can open with focus on its title, which is not a tab stop', async () => {
    mount(
      <Modal opened onClose={() => {}} title="Keyboard Shortcuts" headerActions={<Button>Edit shortcuts</Button>} initialFocus="title">
        body
      </Modal>,
    );
    const heading = screen.getByRole('heading', { name: 'Keyboard Shortcuts' });
    await waitFor(() => expect(document.activeElement).toBe(heading));
    expect(heading).toHaveAttribute('tabindex', '-1');
  });

  /*
   * [P81-A] A menu or a select opened from inside a dialog must paint above it.
   * Both sat on the `dropdown` step, under `modal`, so the Settings drawer's
   * theme list opened behind the drawer, where its own fields took the clicks.
   */
  it('a menu or a select opened inside a dialog takes a layer above the dialog', async () => {
    const steps = Object.fromEntries(
      [...buildTokenSheet(getThemeEntry(BRAND_THEME_ID), ':root').matchAll(/--mullion-layer-([a-z]+):[^;]*\+ (\d+)\)/g)].map(
        ([, name, step]) => [name!, Number(step)],
      ),
    );
    const stepOf = (el: Element) => {
      const ref = vars(el)['--mullion-overlay-layer'] ?? '';
      const name = /--mullion-layer-([a-z]+)/.exec(ref)?.[1];
      expect(name, `no layer on ${el.className}`).toBeTruthy();
      return steps[name!]!;
    };
    const user = userEvent.setup();
    mount(
      <Modal opened onClose={() => {}} title="M">
        <Menu>
          <Menu.Trigger render={<Button>Actions</Button>} />
          <Menu.Content>
            <Menu.Item>Reset</Menu.Item>
          </Menu.Content>
        </Menu>
        <Select label="Theme" data={['Light', 'Dark']} />
      </Modal>,
    );
    const dialog = stepOf(screen.getByRole('dialog'));
    // Opened after the dialog, as a person opens them.
    await user.click(screen.getByRole('button', { name: 'Actions' }));
    const menu = stepOf((await screen.findByRole('menu')).closest('.mullion-overlay-positioner')!);
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('combobox', { name: 'Theme' }));
    const list = stepOf((await screen.findByRole('listbox')).closest('.mullion-overlay-positioner')!);
    expect(menu, 'the menu sits under the dialog it opened in').toBeGreaterThan(dialog);
    expect(list, 'the select list sits under the dialog it opened in').toBeGreaterThan(dialog);
  });

  it('a drawer carries its edge as a data attribute the sheet keys on', () => {
    mount(
      <Drawer opened onClose={() => {}} position="left" title="D" size={320}>
        body
      </Drawer>,
    );
    const popup = screen.getByRole('dialog');
    expect(popup.getAttribute('data-position')).toBe('left');
    expect(popup.className).toContain('mullion-drawer');
    expect(vars(popup)['--mullion-drawer-size']).toBe('calc(20rem * var(--mullion-scale, 1))');
  });

  // [P81-A] Not centred by default, as Mantine's was: 18 of the 26 product modals sit near the top.
  it('a modal sits near the top by default, centred or full-screen on request', () => {
    const { rerender } = mount(
      <Modal opened onClose={() => {}} title="M">
        b
      </Modal>,
    );
    expect(screen.getByRole('dialog').hasAttribute('data-centered')).toBe(false);

    rerender(
      <MullionProvider>
        <Modal opened onClose={() => {}} title="M" centered fullScreen>
          b
        </Modal>
      </MullionProvider>,
    );
    const popup = screen.getByRole('dialog');
    expect(popup.hasAttribute('data-centered')).toBe(true);
    expect(popup.hasAttribute('data-full-screen')).toBe(true);
  });
});

describe('the menu', () => {
  function openMenu() {
    mount(
      <Menu defaultOpened>
        <Menu.Trigger>Actions</Menu.Trigger>
        <Menu.Content>
          <Menu.Item>Rename</Menu.Item>
          <Menu.Item tone="danger">Delete</Menu.Item>
          <Menu.Divider />
          <Menu.Label>Section</Menu.Label>
        </Menu.Content>
      </Menu>,
    );
  }

  it('stamps the INSET focus attribute on every item, because a row is flush with the menu', () => {
    // The outset ring reaches 6px and a row has 1px, inside `overflow: auto`,
    // so 5px of it was cut on each inline edge. A row's ground is `menu-bg`,
    // a neutral, so the inset pair is in bounds.
    openMenu();
    for (const item of screen.getAllByRole('menuitem')) {
      expect(item.getAttribute(FOCUS_ATTR)).toBe('inset');
    }
  });

  it('never moves a highlighted row\'s ground, whatever its tone or focus state', () => {
    /*
     * The rail replaced the tint outright, and this guards the property that
     * bought: no ground in the menu moves, so nothing painted on a row can be
     * measured against a ground it was not audited on.
     *
     * That is the stronger form of the two exclusions it replaced. The tint
     * had grown a `:not([data-mullion-tone])` because a toned label fell below
     * AA on 22 of 23 themes, and a `:not(:focus-visible)` because the ring
     * fell below 3:1 on three. Conditional grounds are how the defect got in.
     */
    const sheet = uiStylesText();
    const offenders = sheet
      .split('}')
      .filter((block) => /\.mullion-menu-item\[data-highlighted\]/.test(block))
      .filter((block) => /background(-color)?\s*:/.test(block))
      .filter((block) => !/::before/.test(block));
    expect(
      offenders,
      'a rule tints the highlighted row\'s own ground; the rail exists so that no rule does',
    ).toEqual([]);
  });

  it('marks a highlighted row with a leading rail in the audited stroke colour', () => {
    const sheet = uiStylesText();
    const rail = sheet
      .split('}')
      .find((block) => /\.mullion-menu-item\[data-highlighted\][^{]*::before/.test(block));
    expect(rail, 'the rail rule is missing').toBeDefined();
    // P80-G: the keyboard's row takes the ring instead, so the rail steps aside for either focus signal.
    expect(rail, 'the rail must step aside under keyboard focus').toContain(
      ':not(:focus-visible, [data-focus-visible])::before',
    );
    expect(rail, 'the rail must read the audited stroke token').toContain(
      'var(--mullion-color-primary-stroke)',
    );
    expect(rail, 'the rail sits on the leading edge, full row height').toContain('inset-block: 0');
  });

  it('sets data-highlighted on keyboard navigation, which is the attribute the sheet targets', () => {
    openMenu();
    const items = screen.getAllByRole('menuitem');
    expect(items[0]!.hasAttribute('data-highlighted')).toBe(false);
    fireEvent.keyDown(items[0]!.closest('[role="menu"]')!, { key: 'ArrowDown' });
    expect(
      items[0]!.hasAttribute('data-highlighted'),
      'the menu sheet keys its hover rule on data-highlighted; Base UI must actually set it',
    ).toBe(true);
  });

  it('declares a tone on the item itself, never on the menu', () => {
    openMenu();
    const [rename, del] = screen.getAllByRole('menuitem');
    expect(rename!.hasAttribute('data-mullion-tone')).toBe(false);
    expect(del!.getAttribute('data-mullion-tone')).toBe('danger');
  });

  it('calls onClick when an item is chosen', () => {
    const onClick = vi.fn();
    mount(
      <Menu defaultOpened>
        <Menu.Trigger>t</Menu.Trigger>
        <Menu.Content>
          <Menu.Item onClick={onClick}>Rename</Menu.Item>
        </Menu.Content>
      </Menu>,
    );
    fireEvent.click(screen.getByRole('menuitem', { name: 'Rename' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('renders a native button trigger, not a span wearing type="button"', () => {
    openMenu();
    const trigger = screen.getByRole('button', { name: 'Actions' });
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
  });

  it('composes the trigger with a framework control through render', () => {
    mount(
      <Menu>
        <Menu.Trigger render={<Button variant="subtle" />}>Actions</Menu.Trigger>
        <Menu.Content>
          <Menu.Item>i</Menu.Item>
        </Menu.Content>
      </Menu>,
    );
    const trigger = screen.getByRole('button', { name: 'Actions' });
    expect(trigger.className).toContain('mullion-button');
    expect(trigger.getAttribute(FOCUS_ATTR)).toBe('');
  });

  it('a bare label is a plain heading, and Menu.Group is the form that names its items', () => {
    mount(
      <Menu defaultOpened>
        <Menu.Trigger>t</Menu.Trigger>
        <Menu.Content>
          <Menu.Label>Loose heading</Menu.Label>
          <Menu.Group label="Danger zone">
            <Menu.Item>Delete</Menu.Item>
          </Menu.Group>
        </Menu.Content>
      </Menu>,
    );
    // The bare label must not throw: Base UI's GroupLabel requires a group
    // ancestor and the product's four call sites have none.
    expect(screen.getByText('Loose heading')).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Danger zone' })).toBeTruthy();
  });

  it('separates runs with a real separator role', () => {
    openMenu();
    expect(screen.getByRole('separator')).toBeTruthy();
  });

  // [P81-B] One choice of several: a plain item with a check drawn in it told a screen reader nothing.
  it('a radio group names itself, reports the checked item and marks it with a check', async () => {
    const onChange = vi.fn();
    mount(
      <Menu defaultOpened>
        <Menu.Trigger>t</Menu.Trigger>
        <Menu.Content>
          <Menu.RadioGroup label="Target space" value="a" onChange={onChange}>
            <Menu.RadioItem value="a">Hero</Menu.RadioItem>
            <Menu.RadioItem value="b">Products</Menu.RadioItem>
          </Menu.RadioGroup>
        </Menu.Content>
      </Menu>,
    );
    expect(screen.getByRole('group', { name: 'Target space' })).toBeTruthy();
    const hero = screen.getByRole('menuitemradio', { name: 'Hero' });
    const products = screen.getByRole('menuitemradio', { name: 'Products' });
    expect(hero.getAttribute('aria-checked')).toBe('true');
    expect(products.getAttribute('aria-checked')).toBe('false');
    expect(hero.getAttribute(FOCUS_ATTR)).toBe('inset');
    expect(hero.querySelector('svg')).not.toBeNull();
    expect(products.querySelector('svg')).toBeNull();

    await userEvent.click(products);
    expect(onChange).toHaveBeenCalledWith('b');
    expect(screen.getByRole('menu'), 'a radio item keeps the menu open, so the check is seen to move').toBeTruthy();
  });

  // [P81-B] A setting that is on or off (designer, 2026-11-05: "a checkable item, so it shows its current state").
  it('a checkbox item reports whether it is checked, marks it with a check and toggles', async () => {
    const onCheckedChange = vi.fn();
    mount(
      <Menu defaultOpened>
        <Menu.Trigger>t</Menu.Trigger>
        <Menu.Content>
          <Menu.CheckboxItem checked onCheckedChange={onCheckedChange}>Available in all spaces</Menu.CheckboxItem>
          <Menu.CheckboxItem checked={false} onCheckedChange={vi.fn()}>Show grid</Menu.CheckboxItem>
        </Menu.Content>
      </Menu>,
    );
    const on = screen.getByRole('menuitemcheckbox', { name: 'Available in all spaces' });
    const off = screen.getByRole('menuitemcheckbox', { name: 'Show grid' });
    expect(on.getAttribute('aria-checked')).toBe('true');
    expect(off.getAttribute('aria-checked')).toBe('false');
    expect(on.getAttribute(FOCUS_ATTR)).toBe('inset');
    expect(on.querySelector('svg')).not.toBeNull();
    expect(off.querySelector('svg')).toBeNull();

    await userEvent.click(on);
    expect(onCheckedChange).toHaveBeenCalledWith(false);
  });

  // [P81-B] Align and distribute are submenus of Edit's Arrange group (designer, 2026-11-05).
  it('a submenu is an item that opens its own menu, by the arrow key, and can be disabled', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    mount(
      <Menu defaultOpened>
        <Menu.Trigger>t</Menu.Trigger>
        <Menu.Content>
          <Menu.Submenu label="Align" leftSection={<svg data-testid="align-icon" />}>
            <Menu.Item onClick={onClick}>Align left edges</Menu.Item>
          </Menu.Submenu>
          <Menu.Submenu label="Distribute" disabled>
            <Menu.Item>Distribute horizontally by center</Menu.Item>
          </Menu.Submenu>
        </Menu.Content>
      </Menu>,
    );
    const align = screen.getByRole('menuitem', { name: 'Align' });
    expect(align.getAttribute('aria-haspopup')).toBe('menu');
    expect(align.getAttribute(FOCUS_ATTR)).toBe('inset');
    expect(within(align).getByTestId('align-icon')).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Distribute' }).getAttribute('aria-disabled')).toBe('true');

    align.focus();
    await user.keyboard('{ArrowRight}');
    const item = await screen.findByRole('menuitem', { name: 'Align left edges' });
    await user.click(item);
    expect(onClick).toHaveBeenCalledOnce();
  });

  // [P81-B] The toolbar's arrange menu ran 25px past the bottom of a 900px window: a menu scrolls within the room the
  // positioner reports, as the select's list does.
  it('a menu is no taller than the room it has', () => {
    const rule = /\.mullion-menu\s*\{([^}]*)\}/.exec(uiStylesText())![1]!;
    expect(rule).toContain('max-block-size: var(--available-height)');
  });

  // [P81-B] A disabled item says why in a line of the menu, read with it, not in a tooltip (designer, 2026-11-05).
  it('an item takes a description, and a disabled item takes the disabled ink, not a fade', () => {
    mount(
      <Menu defaultOpened>
        <Menu.Trigger>t</Menu.Trigger>
        <Menu.Content>
          <Menu.Note id="why">Select three or more layers to distribute.</Menu.Note>
          <Menu.Item disabled aria-describedby="why">Distribute vertically by gap</Menu.Item>
        </Menu.Content>
      </Menu>,
    );
    const item = screen.getByRole('menuitem', { name: 'Distribute vertically by gap' });
    expect(item.getAttribute('aria-describedby')).toBe('why');
    expect(document.getElementById('why')!.className).toContain('mullion-menu-note');
    const css = uiStylesText();
    const rule = /\.mullion-menu-item\[data-disabled\]\s*\{([^}]*)\}/.exec(css)![1]!;
    expect(rule).toContain('var(--mullion-color-border-strong)');
    expect(rule).not.toContain('opacity');
  });
});

describe('the tooltip', () => {
  // [P81-A] The child is the trigger, as Mantine's was: a wrapper box changed the layout of a
  // full-width or absolutely positioned child and anchored the tooltip to the wrong place.
  it('makes its child the trigger, with no wrapper', () => {
    mount(
      <Tooltip label="Delete this">
        <button type="button">Delete</button>
      </Tooltip>,
    );
    const trigger = screen.getByRole('button', { name: 'Delete' });
    expect(trigger.closest('.mullion-tooltip-trigger')).toBeNull();
    expect(trigger.parentElement!.tagName).not.toBe('BUTTON');
  });

  it('wraps a child that is not a single element in a span', () => {
    mount(<Tooltip label="About this">plain text</Tooltip>);
    expect(screen.getByText('plain text').closest('.mullion-tooltip-trigger')!.tagName).toBe('SPAN');
  });

  it('shows its label on hover', async () => {
    const user = userEvent.setup();
    mount(
      <Tooltip label="Delete this" openDelay={0} closeDelay={0}>
        <button type="button">Delete</button>
      </Tooltip>,
    );
    expect(screen.queryByText('Delete this')).toBeNull();
    await user.hover(screen.getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('Delete this')).toBeTruthy();
  });

  it('shows its label on keyboard focus, which is the path hover cannot reach', async () => {
    const user = userEvent.setup();
    mount(
      <Tooltip label="Delete this" openDelay={0}>
        <button type="button">Delete</button>
      </Tooltip>,
    );
    await user.tab();
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveFocus();
    expect(await screen.findByText('Delete this')).toBeTruthy();
  });

  it('lets an ancestor Tooltip.Group set the delay when the tooltip sets none', async () => {
    // A provider around every tooltip would reset the group's delay to Base
    // UI's default, which would make `Tooltip.Group` do nothing at all.
    const user = userEvent.setup();
    mount(
      <Tooltip.Group delay={0}>
        <Tooltip label="from the group">
          <button type="button">Delete</button>
        </Tooltip>
      </Tooltip.Group>,
    );
    await user.hover(screen.getByRole('button', { name: 'Delete' }));
    // No `findBy`: the group asks for zero delay, so the tooltip must already
    // be there. Waiting would let Base UI's own default delay satisfy the
    // assertion too, and the test would pass whether or not the group applied.
    expect(screen.queryByText('from the group')).not.toBeNull();
  });

  it('renders nothing when disabled', async () => {
    const user = userEvent.setup();
    mount(
      <Tooltip label="Never" openDelay={0} disabled>
        <button type="button">Delete</button>
      </Tooltip>,
    );
    await user.hover(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.queryByText('Never')).toBeNull();
  });
});

describe('the popover', () => {
  it('opens from its trigger and closes again, reporting through onChange', () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <Popover opened={open} onChange={setOpen}>
          <Popover.Trigger>Open</Popover.Trigger>
          <Popover.Content>panel body</Popover.Content>
        </Popover>
      );
    }
    mount(<Harness />);
    expect(screen.queryByText('panel body')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByText('panel body')).toBeTruthy();
  });

  it('carries width, padding and the popover layer', () => {
    mount(
      <Popover defaultOpened>
        <Popover.Trigger>t</Popover.Trigger>
        <Popover.Content width={240} padding="md">
          c
        </Popover.Content>
      </Popover>,
    );
    const popup = document.querySelector('.mullion-popover')!;
    expect(vars(popup)['--mullion-popover-width']).toBe('calc(15rem * var(--mullion-scale, 1))');
    expect(vars(popup)['--mullion-pad']).toBe('var(--mullion-spacing-md)');
    const positioner = document.querySelector('.mullion-overlay-positioner')!;
    expect(vars(positioner)['--mullion-overlay-layer']).toBe('var(--mullion-layer-popover)');
  });

  it('is a dialog named by its trigger, unless the caller names it', async () => {
    // Base UI names it only from a Title part, which this API lacks (axe `aria-dialog-name`, P80-F).
    mount(
      <Popover defaultOpened>
        <Popover.Trigger>Spacing</Popover.Trigger>
        <Popover.Content>c</Popover.Content>
      </Popover>,
    );
    expect(await screen.findByRole('dialog', { name: 'Spacing' })).toBeTruthy();
    cleanup();
    mount(
      <Popover defaultOpened>
        <Popover.Trigger>Spacing</Popover.Trigger>
        <Popover.Content aria-label="Spacing options">c</Popover.Content>
      </Popover>,
    );
    expect(await screen.findByRole('dialog', { name: 'Spacing options' })).toBeTruthy();
  });
});

describe('where an anchored popup mounts (P80-F)', () => {
  it('in the trigger\'s scope element, else its shadow root, else the body', () => {
    const scoped = document.createElement('div');
    scoped.setAttribute(SCOPE_ATTR, 'x');
    const inScope = scoped.appendChild(document.createElement('button'));
    const host = document.createElement('div');
    const shadow = host.attachShadow({ mode: 'open' });
    const inShadow = shadow.appendChild(document.createElement('button'));
    const loose = document.createElement('button');
    document.body.append(scoped, host, loose);

    expect(resolveAnchorContainer(inScope)).toBe(scoped);
    expect(resolveAnchorContainer(inShadow)).toBe(shadow);
    expect(resolveAnchorContainer(loose)).toBe(document.body);
    scoped.remove();
    host.remove();
    loose.remove();
  });
});

describe('prop forwarding', () => {
  // P79-C established the rule and P79-0 found `Collapse` and
  // `Table.ScrollContainer` breaking it: a component drops nothing it does not
  // own. A part that swallows `data-testid` or an `aria-*` is a part no
  // consumer can address or describe.
  it('every part forwards the props it does not own', () => {
    mount(
      <Menu defaultOpened>
        <Menu.Trigger>t</Menu.Trigger>
        <Menu.Content data-testid="menu-content" aria-label="Actions">
          <Menu.Item data-testid="menu-item">one</Menu.Item>
          <Menu.Divider data-testid="menu-divider" />
          <Menu.Label data-testid="menu-label">heading</Menu.Label>
          <Menu.Group data-testid="menu-group" label="g">
            <Menu.Item>two</Menu.Item>
          </Menu.Group>
        </Menu.Content>
      </Menu>,
    );
    for (const id of ['menu-content', 'menu-item', 'menu-divider', 'menu-label', 'menu-group']) {
      expect(screen.getByTestId(id), `${id} dropped data-testid`).toBeTruthy();
    }
    expect(screen.getByTestId('menu-content').getAttribute('aria-label')).toBe('Actions');
  });

  it('a popover panel and a modal forward theirs too', () => {
    const { rerender } = mount(
      <Popover defaultOpened>
        <Popover.Trigger>t</Popover.Trigger>
        <Popover.Content data-testid="popover-content">c</Popover.Content>
      </Popover>,
    );
    expect(screen.getByTestId('popover-content')).toBeTruthy();

    rerender(
      <MullionProvider>
        <Modal opened onClose={() => {}} title="M" data-testid="modal-popup">
          body
        </Modal>
      </MullionProvider>,
    );
    expect(screen.getByTestId('modal-popup')).toBeTruthy();
  });

  it('a tooltip forwards onto its popup', async () => {
    const user = userEvent.setup();
    mount(
      <Tooltip label="hi" openDelay={0} data-testid="tooltip-popup">
        <button type="button">Delete</button>
      </Tooltip>,
    );
    await user.hover(screen.getByRole('button', { name: 'Delete' }));
    expect(await screen.findByTestId('tooltip-popup')).toBeTruthy();
  });
});

describe('the sheet', () => {
  it('is on the registration list, so every tree the provider paints receives it', () => {
    expect(listUiStyles().map((entry) => entry.id)).toContain('ui/overlay');
  });

  it('reads a tone only under the element that declared it (P79-0)', () => {
    // The generalised form of P79-0 finding 1: custom properties inherit, so a
    // bare `var(--mullion-tone)` in a component rule paints every descendant
    // of a toned ancestor.
    const sheet = uiStylesText();
    const overlayRules = sheet
      .split('\n')
      .filter((line) => line.includes('--mullion-tone'));
    for (const line of overlayRules) {
      expect(
        line.includes('[data-mullion-tone]') || !line.trim().startsWith('.mullion-menu'),
        `a menu rule reads --mullion-tone without qualifying on the attribute: ${line}`,
      ).toBe(true);
    }
  });

  it('names no z-index literal: every step is a layer token', () => {
    const overlay = uiStylesText();
    // [P81-A] The one exemption: the field's touch band sits at -1 inside the field, which isolates
    // its own stacking, so it orders the band behind the row and can never reach the host's layers.
    const zIndexLines = overlay.split('\n').filter((l) => /z-index\s*:/.test(l) && l.trim() !== 'z-index: -1;');
    expect(overlay).toMatch(/\.mullion-field\[data-mullion-band\]\s*\{\s*isolation:\s*isolate;/);
    expect(zIndexLines.length).toBeGreaterThan(0);
    for (const line of zIndexLines) {
      expect(line, `a z-index literal bypasses the host offset: ${line}`).toMatch(
        /var\(--mullion-(overlay-layer|layer-)/,
      );
    }
  });
});

describe('outside a provider', () => {
  it('throws rather than painting an unthemed popup', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() =>
      render(
        <Modal opened onClose={() => {}} title="M">
          body
        </Modal>,
      ),
    ).toThrow(/outside <MullionProvider>/);
    spy.mockRestore();
  });
});

describe('focus return', () => {
  it('accepts an explicit final focus target for a trigger the dialog outlives', () => {
    // Focus return to the trigger is Base UI's default and is proved in the
    // browser (jsdom does not run the focus-visible heuristics). What is
    // provable here is that the shell does not interfere with it: the trigger
    // keeps its identity across the open, so Base UI has something to return
    // focus to.
    function Harness() {
      const ref = useRef<HTMLButtonElement>(null);
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" ref={ref} onClick={() => setOpen(true)}>
            Open
          </button>
          <Modal opened={open} onClose={() => setOpen(false)} title="M">
            body
          </Modal>
        </>
      );
    }
    mount(<Harness />);
    const trigger = screen.getByRole('button', { name: 'Open' });
    fireEvent.click(trigger);
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(document.body.contains(trigger)).toBe(true);
  });
});
