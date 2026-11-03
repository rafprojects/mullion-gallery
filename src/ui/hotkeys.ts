/**
 * Keyboard shortcuts (P81-A), written in WAI-ARIA's `aria-keyshortcuts`
 * syntax: the modifiers `Alt`, `Control`, `Meta` and `Shift`, then one key
 * named as `KeyboardEvent.key` names it, except `Plus` and `Space`. One token
 * is the framework's: `Mod`, which a press of Control or Meta (Cmd) satisfies,
 * so one binding serves Windows, Linux and the Mac.
 *
 * Shift is held exactly for a letter or a named key. A symbol or a digit
 * matches whether or not Shift typed it, because its character already says
 * what was pressed and keyboard layouts disagree about which need Shift.
 *
 * The admin's saved shortcuts were written in Mantine's form (`mod+shift+a`);
 * `normalizeShortcut` reads that too, case-blind, and writes the ARIA form.
 */

import type { KeyboardEvent as ReactKeyboardEvent } from 'react';

/** A shortcut, parsed. `key` is in ARIA form: `A`, `?`, `Plus`, `ArrowUp`. */
interface Shortcut {
  mod: boolean;
  control: boolean;
  meta: boolean;
  alt: boolean;
  shift: boolean;
  key: string;
}

const MODIFIER_TOKENS: Record<string, keyof Omit<Shortcut, 'key'>> = {
  mod: 'mod',
  control: 'control',
  ctrl: 'control',
  meta: 'meta',
  alt: 'alt',
  shift: 'shift',
};

/** Named keys, by their lower-case spelling. `[plus]` and `esc` are Mantine's. */
const NAMED_KEYS: Record<string, string> = Object.fromEntries(
  [
    'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'Backspace', 'ContextMenu', 'Delete', 'End', 'Enter',
    'Escape', 'Home', 'Insert', 'PageDown', 'PageUp', 'Plus', 'Space', 'Tab',
  ]
    .map((name) => [name.toLowerCase(), name])
    .concat([
      ['[plus]', 'Plus'],
      ['+', 'Plus'],
      [' ', 'Space'],
      ['esc', 'Escape'],
      ['del', 'Delete'],
    ]),
);

/** A key token or a `KeyboardEvent.key` value, in ARIA form. */
function keyName(token: string): string {
  const named = NAMED_KEYS[token.toLowerCase()];
  if (named) return named;
  if (/^f([1-9]|1\d|2[0-4])$/i.test(token)) return token.toUpperCase();
  return token.length === 1 ? token.toUpperCase() : token;
}

/** A symbol or a digit: one character that is not a letter, or `Plus`, which names one. */
const isSymbol = (key: string) => key === 'Plus' || (key.length === 1 && key.toLowerCase() === key.toUpperCase());

function parse(shortcut: string): Shortcut | null {
  const parsed: Shortcut = { mod: false, control: false, meta: false, alt: false, shift: false, key: '' };
  for (const token of shortcut.split('+').map((part) => part.trim())) {
    if (!token) continue;
    const modifier = MODIFIER_TOKENS[token.toLowerCase()];
    if (modifier) {
      parsed[modifier] = true;
    } else if (parsed.key) {
      return null;
    } else {
      parsed.key = keyName(token);
    }
  }
  if (!parsed.key) return null;
  // The character already says whether Shift was needed to type it.
  if (isSymbol(parsed.key)) parsed.shift = false;
  return parsed;
}

function write(shortcut: Shortcut): string {
  const parts: string[] = [];
  if (shortcut.mod) parts.push('Mod');
  if (shortcut.control) parts.push('Control');
  if (shortcut.meta) parts.push('Meta');
  if (shortcut.alt) parts.push('Alt');
  if (shortcut.shift) parts.push('Shift');
  parts.push(shortcut.key);
  return parts.join('+');
}

/** A shortcut in ARIA form (`Mod+Shift+A`), from that form or Mantine's; `null` if it names no single key. */
export function normalizeShortcut(shortcut: string): string | null {
  const parsed = parse(shortcut);
  return parsed ? write(parsed) : null;
}

function matchesParsed(shortcut: Shortcut, event: KeyboardEvent): boolean {
  if (keyName(event.key) !== shortcut.key) return false;
  if (shortcut.alt !== event.altKey) return false;
  if (shortcut.mod) {
    if (!event.ctrlKey && !event.metaKey) return false;
  } else if (shortcut.control !== event.ctrlKey || shortcut.meta !== event.metaKey) {
    return false;
  }
  return isSymbol(shortcut.key) || shortcut.shift === event.shiftKey;
}

/** Whether a key press is the shortcut. A shortcut that names no single key matches nothing. */
export function matchesShortcut(shortcut: string, event: KeyboardEvent): boolean {
  const parsed = parse(shortcut);
  return parsed !== null && matchesParsed(parsed, event);
}

const MODIFIER_KEYS = new Set(['Alt', 'AltGraph', 'Control', 'Meta', 'Shift', 'OS']);

/** A key press as a shortcut, for recording one; `null` while only modifiers are down. */
export function shortcutFromEvent(event: KeyboardEvent | ReactKeyboardEvent): string | null {
  if (MODIFIER_KEYS.has(event.key)) return null;
  const key = keyName(event.key);
  return write({
    mod: event.ctrlKey || event.metaKey,
    control: false,
    meta: false,
    alt: event.altKey,
    shift: event.shiftKey && !isSymbol(key),
    key,
  });
}

/** Whether this is a Mac, where `Mod` is Cmd. Tests and server rendering pass it in. */
export interface UiPlatform {
  mac: boolean;
}

const currentPlatform = (): UiPlatform => ({
  mac: typeof navigator !== 'undefined' && /mac/i.test(navigator.platform),
});

/** The `aria-keyshortcuts` value for a shortcut, with `Mod` as this platform's key. */
export function ariaKeyshortcuts(shortcut: string, platform: UiPlatform = currentPlatform()): string {
  const parsed = parse(shortcut);
  if (!parsed) return '';
  const { mod, ...rest } = parsed;
  return write({ ...rest, mod: false, control: rest.control || (mod && !platform.mac), meta: rest.meta || (mod && platform.mac) });
}

const KEY_LABELS: Record<string, string> = { Plus: '+' };

/** Each key of a shortcut as a person reads it: `Ctrl`, `Shift`, `A`, or `⌘` and `⌥` on a Mac. */
export function shortcutKeys(shortcut: string, platform: UiPlatform = currentPlatform()): string[] {
  const parsed = parse(shortcut);
  if (!parsed) return [];
  const keys: string[] = [];
  if (parsed.mod) keys.push(platform.mac ? '⌘' : 'Ctrl');
  if (parsed.control) keys.push('Ctrl');
  if (parsed.meta) keys.push(platform.mac ? '⌘' : 'Meta');
  if (parsed.alt) keys.push(platform.mac ? '⌥' : 'Alt');
  if (parsed.shift) keys.push('Shift');
  keys.push(KEY_LABELS[parsed.key] ?? parsed.key);
  return keys;
}

export interface UiHotkeyOptions {
  /** Stop the browser's own action for the keys. True unless set false. */
  preventDefault?: boolean | undefined;
}

export type UiHotkeyItem = [shortcut: string, handler: (event: KeyboardEvent) => void, options?: UiHotkeyOptions];

/** A key handler that runs each shortcut's handler when it is pressed. Each shortcut is parsed once, here. */
export function getHotkeyHandler(hotkeys: UiHotkeyItem[]) {
  const parsed = hotkeys.map(([shortcut, handler, options]) => ({ shortcut: parse(shortcut), handler, prevent: options?.preventDefault ?? true }));
  return (event: ReactKeyboardEvent<HTMLElement> | KeyboardEvent): void => {
    const native = 'nativeEvent' in event ? event.nativeEvent : event;
    for (const { shortcut, handler, prevent } of parsed) {
      if (!shortcut || !matchesParsed(shortcut, native)) continue;
      if (prevent) event.preventDefault();
      handler(native);
    }
  };
}
