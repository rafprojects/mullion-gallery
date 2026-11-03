/**
 * One floating Admin button per page (P81-B; designer, 2026-11-03).
 *
 * Every gallery on a page renders its own auth bar, and in floating mode each
 * drew a button at the same corner of the viewport, so the buttons stacked and
 * only the topmost took a click. Every gallery's page shares one module
 * instance (one bundle, mounted once per host), so each floating bar claims the
 * button here and only the earliest claim still held draws it. Its menu's Space
 * group already lists every gallery on the page, so the one button reaches all
 * of them.
 *
 * The skip link each gallery draws moves focus to that one button, which lives
 * in another root: a fragment link cannot cross a shadow boundary.
 */

import { useEffect, useState, useSyncExternalStore } from 'react';

let claims: number[] = [];
let nextClaim = 0;
let ownerButton: HTMLElement | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit(): void {
  for (const listener of listeners) listener();
}

/** Claims the page's floating Admin button for this bar; true while this claim is the earliest held. */
export function useFloatingAdminOwner(): boolean {
  const [claim] = useState(() => (nextClaim += 1));
  useEffect(() => {
    claims = [...claims, claim];
    emit();
    return () => {
      claims = claims.filter((held) => held !== claim);
      emit();
    };
  }, [claim]);
  return useSyncExternalStore(subscribe, () => claims[0] === claim, () => false);
}

/** The owner's button, as a ref callback. */
export function registerFloatingAdminButton(element: HTMLElement | null): void {
  if (element) ownerButton = element;
  else if (ownerButton && !ownerButton.isConnected) ownerButton = null;
}

/** Moves focus to the page's floating Admin button; false when there is none. */
export function focusFloatingAdmin(): boolean {
  if (!ownerButton?.isConnected) return false;
  ownerButton.focus();
  return true;
}
