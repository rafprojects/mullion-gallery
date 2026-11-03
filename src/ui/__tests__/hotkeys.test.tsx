/**
 * Keyboard shortcuts in WAI-ARIA's `aria-keyshortcuts` syntax (P81-A, user
 * decision): `Mod+Shift+A`, `?`, `Plus`. They replace Mantine's `mod+shift+a`,
 * which the admin's saved shortcuts were written in, so the parser also reads
 * that form once, to convert it.
 */

import { fireEvent, render } from '@testing-library/react';
import type { KeyboardEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  ariaKeyshortcuts,
  getHotkeyHandler,
  matchesShortcut,
  normalizeShortcut,
  shortcutFromEvent,
  shortcutKeys,
} from '../hotkeys';

const key = (init: Partial<KeyboardEventInit> & { key: string }) => new KeyboardEvent('keydown', init);

describe('normalizeShortcut', () => {
  it('writes a shortcut in ARIA form: modifiers first, capitalised, then the key', () => {
    expect(normalizeShortcut('Mod+Shift+A')).toBe('Mod+Shift+A');
    expect(normalizeShortcut('shift+mod+a')).toBe('Mod+Shift+A');
    expect(normalizeShortcut('Control+Alt+Delete')).toBe('Control+Alt+Delete');
    expect(normalizeShortcut('F5')).toBe('F5');
  });

  it('converts what Mantine stored', () => {
    expect(normalizeShortcut('mod+shift+a')).toBe('Mod+Shift+A');
    expect(normalizeShortcut('mod+n')).toBe('Mod+N');
    expect(normalizeShortcut('alt+arrowup')).toBe('Alt+ArrowUp');
    expect(normalizeShortcut('mod+[plus]')).toBe('Mod+Plus');
    expect(normalizeShortcut('space')).toBe('Space');
    expect(normalizeShortcut('escape')).toBe('Escape');
    expect(normalizeShortcut('f12')).toBe('F12');
  });

  it('drops Shift before a symbol, whose character already says it', () => {
    // Recorded on a US keyboard, where ? needs Shift; on others it does not.
    expect(normalizeShortcut('shift+?')).toBe('?');
    expect(normalizeShortcut('Mod+Shift+Plus')).toBe('Mod+Plus');
  });

  it('refuses a shortcut with no key, or two', () => {
    expect(normalizeShortcut('')).toBeNull();
    expect(normalizeShortcut('Mod+Shift')).toBeNull();
    expect(normalizeShortcut('A+B')).toBeNull();
  });
});

describe('matchesShortcut', () => {
  it('takes Mod as Control or Meta, and every other modifier exactly', () => {
    expect(matchesShortcut('Mod+N', key({ key: 'n', ctrlKey: true }))).toBe(true);
    expect(matchesShortcut('Mod+N', key({ key: 'n', metaKey: true }))).toBe(true);
    expect(matchesShortcut('Mod+N', key({ key: 'n' }))).toBe(false);
    expect(matchesShortcut('Mod+N', key({ key: 'n', ctrlKey: true, altKey: true }))).toBe(false);
    expect(matchesShortcut('Control+N', key({ key: 'n', metaKey: true }))).toBe(false);
  });

  it('holds Shift exactly for a letter or a named key', () => {
    expect(matchesShortcut('Mod+Shift+A', key({ key: 'A', ctrlKey: true, shiftKey: true }))).toBe(true);
    expect(matchesShortcut('Mod+Shift+A', key({ key: 'a', ctrlKey: true }))).toBe(false);
    expect(matchesShortcut('F', key({ key: 'F', shiftKey: true }))).toBe(false);
    expect(matchesShortcut('Escape', key({ key: 'Escape' }))).toBe(true);
  });

  it('matches a symbol whether or not Shift typed it', () => {
    // Mantine's held Shift exactly, so the default help shortcut never fired where ? needs Shift.
    expect(matchesShortcut('?', key({ key: '?', shiftKey: true }))).toBe(true);
    // And a bare + was its separator, so the canvas's zoom-in on + never parsed.
    expect(matchesShortcut('Plus', key({ key: '+', shiftKey: true }))).toBe(true);
    expect(matchesShortcut('0', key({ key: '0' }))).toBe(true);
  });

  it('matches the space bar by name', () => {
    expect(matchesShortcut('Space', key({ key: ' ' }))).toBe(true);
  });
});

describe('shortcutFromEvent', () => {
  it('records a key press in the form it will be matched in', () => {
    expect(shortcutFromEvent(key({ key: 'A', ctrlKey: true, shiftKey: true }))).toBe('Mod+Shift+A');
    expect(shortcutFromEvent(key({ key: 'k', metaKey: true }))).toBe('Mod+K');
    expect(shortcutFromEvent(key({ key: '?', shiftKey: true }))).toBe('?');
    expect(shortcutFromEvent(key({ key: ' ' }))).toBe('Space');
    // A modifier alone is not a shortcut yet.
    expect(shortcutFromEvent(key({ key: 'Shift', shiftKey: true }))).toBeNull();
  });
});

describe('ariaKeyshortcuts and shortcutKeys', () => {
  it('turns Mod into the platform\'s key for the attribute', () => {
    expect(ariaKeyshortcuts('Mod+Shift+A', { mac: true })).toBe('Meta+Shift+A');
    expect(ariaKeyshortcuts('Mod+Shift+A', { mac: false })).toBe('Control+Shift+A');
    expect(ariaKeyshortcuts('Plus', { mac: false })).toBe('Plus');
  });

  it('names each key for display, as the shortcuts dialog showed them', () => {
    expect(shortcutKeys('Mod+Shift+A', { mac: false })).toEqual(['Ctrl', 'Shift', 'A']);
    expect(shortcutKeys('Mod+Alt+K', { mac: true })).toEqual(['⌘', '⌥', 'K']);
    expect(shortcutKeys('?', { mac: false })).toEqual(['?']);
    expect(shortcutKeys('Plus', { mac: false })).toEqual(['+']);
  });
});

describe('getHotkeyHandler', () => {
  function press(handler: (e: KeyboardEvent<HTMLElement>) => void, init: KeyboardEventInit) {
    const { getByTestId, unmount } = render(<div data-testid="target" tabIndex={0} onKeyDown={handler} />);
    const notPrevented = fireEvent.keyDown(getByTestId('target'), init);
    unmount();
    return { prevented: !notPrevented };
  }

  it('runs the handler for its shortcut and stops the browser\'s own action', () => {
    const help = vi.fn();
    const zoomIn = vi.fn();
    const handler = getHotkeyHandler([
      ['?', help],
      ['Plus', zoomIn],
    ]);
    expect(press(handler, { key: '?', shiftKey: true }).prevented).toBe(true);
    press(handler, { key: '+', shiftKey: true });
    press(handler, { key: 'x' });
    expect(help).toHaveBeenCalledOnce();
    expect(zoomIn).toHaveBeenCalledOnce();
  });

  it('can leave the browser\'s own action alone', () => {
    const handler = getHotkeyHandler([['Escape', vi.fn(), { preventDefault: false }]]);
    expect(press(handler, { key: 'Escape' }).prevented).toBe(false);
  });
});
