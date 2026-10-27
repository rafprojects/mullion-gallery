import { useCallback, useEffect, useState } from 'react';
import { acquireBodyScrollLock, releaseBodyScrollLock } from './scrollLock';

// ── Hook ─────────────────────────────────────────────────────────────────────

interface UseLightboxOptions {
  initialOpen?: boolean;
}

interface UseLightboxResult {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  open: () => void;
  close: () => void;
  toggle: () => void;
}

/**
 * Open state and the body-scroll lock for a gallery's lightbox. No keys: the
 * lightbox component owns them, and a second listener here advanced the photo
 * twice per arrow press in six adapters (P81-B).
 */
export function useLightbox(options: UseLightboxOptions = {}): UseLightboxResult {
  const { initialOpen = false } = options;

  const [isOpen, setIsOpen] = useState(initialOpen);

  const open = useCallback(() => {
    setIsOpen(true);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
  }, []);

  const toggle = useCallback(() => setIsOpen((prev) => !prev), []);

  // Manage body-scroll lock through the shared module-level manager.
  //
  // Using an effect (rather than calling acquire/release directly from open/close)
  // ensures a single, canonical lock/unlock per open→close or close→open
  // transition and coordinates correctly with other concurrent lightbox
  // consumers regardless of close or unmount order.
  useEffect(() => {
    if (!isOpen) return;
    acquireBodyScrollLock();
    return () => {
      releaseBodyScrollLock();
    };
  }, [isOpen]);

  return { isOpen, setIsOpen, open, close, toggle };
}
