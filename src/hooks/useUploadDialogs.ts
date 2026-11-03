/**
 * Upload dialogs, one per campaign (P81-B).
 *
 * A dialog closed mid-upload, or with files left in its list, stays mounted so
 * its upload goes on and its list survives (designer, 2026-11-03). The user
 * decided the same day that such a list belongs to the campaign it was started
 * for: opening another campaign's dialog opens that campaign's own, and the
 * first carries on behind its toast. A host renders one dialog per entry, and
 * each dialog releases its entry once it is closed and holds nothing.
 */

import { useCallback, useState } from 'react';

export interface UploadDialogEntry<T> {
  key: string;
  value: T;
  open: boolean;
}

export function useUploadDialogs<T>() {
  const [entries, setEntries] = useState<UploadDialogEntry<T>[]>([]);

  const open = useCallback((key: string, value: T) => {
    setEntries((prev) => {
      const next = prev.map((entry) => (entry.key === key ? { key, value, open: true } : { ...entry, open: false }));
      return next.some((entry) => entry.key === key) ? next : [...next, { key, value, open: true }];
    });
  }, []);

  const close = useCallback((key: string) => {
    setEntries((prev) => prev.map((entry) => (entry.key === key ? { ...entry, open: false } : entry)));
  }, []);

  // Only a closed entry goes: a release that races a reopen must not take the dialog from under it.
  const release = useCallback((key: string) => {
    setEntries((prev) => prev.filter((entry) => entry.key !== key || entry.open));
  }, []);

  return { entries, open, close, release };
}
