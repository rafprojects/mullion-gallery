/**
 * The files an upload dialog lists, and what its button offers (P81-B).
 *
 * Designer, 2026-11-03: the button names what pressing it does, and Retry is
 * offered only where retrying can work. A file the server refused stays listed
 * with its reason, for the record, and is not sent again; files a dropped
 * connection or a timeout left stay queued, and the button reads "Retry N
 * files"; when only refused files remain, it reads "Done". A user who fixes a
 * refused file chooses it again, which queues it again.
 *
 * The rules are pure functions over one state value, so every upload path can
 * share them; `useUploadQueue` holds that value and answers each change at once,
 * which a dialog that uploads as soon as files are chosen needs.
 */

import { useCallback, useMemo, useRef, useState } from 'react';
import type { TFunction } from 'i18next';
import type { UploadFailure } from '@/utils/uploadFailure';

export interface UploadEntry {
  file: File;
  /** The server's reason for refusing this file; a refused file is not sent again. */
  refusal: string | null;
}

export interface UploadQueueState {
  entries: UploadEntry[];
  /** Why the last attempt did not finish, while the files it left are queued to retry. */
  interruption: string | null;
}

/** What became of one sent file: it left the list (arrived, or went to another flow), was refused, or did not arrive. */
export type UploadOutcome =
  | { kind: 'done' }
  | { kind: 'refused'; reason: string }
  | { kind: 'unsent'; reason: string };

export interface UploadAction {
  kind: 'upload' | 'retry' | 'done' | 'none';
  /** The files pressing the button sends. */
  count: number;
}

export const EMPTY_UPLOAD_QUEUE: UploadQueueState = { entries: [], interruption: null };

export function fileIdentity(file: File): string {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

/** Adds what was chosen: once each, a refused file queued again, no more than `limit`. A new choice ends a retry. */
export function addFiles(
  state: UploadQueueState,
  files: File[],
  limit = Number.POSITIVE_INFINITY,
): { state: UploadQueueState; truncated: boolean } {
  const entries = [...state.entries];
  const index = new Map(entries.map((entry, i) => [fileIdentity(entry.file), i]));
  for (const file of files) {
    const at = index.get(fileIdentity(file));
    if (at === undefined) {
      index.set(fileIdentity(file), entries.length);
      entries.push({ file, refusal: null });
    } else if (entries[at]!.refusal !== null) {
      entries[at] = { file, refusal: null };
    }
  }
  const truncated = entries.length > limit;
  return { state: { entries: truncated ? entries.slice(0, limit) : entries, interruption: null }, truncated };
}

export function removeFile(state: UploadQueueState, index: number): UploadQueueState {
  return { entries: state.entries.filter((_, i) => i !== index), interruption: null };
}

/** Applies what became of the files sent; a file with no outcome is left as it was. */
export function settleFiles(state: UploadQueueState, outcomes: ReadonlyMap<File, UploadOutcome>): UploadQueueState {
  let interruption: string | null = null;
  const entries: UploadEntry[] = [];
  for (const entry of state.entries) {
    const outcome = outcomes.get(entry.file);
    if (!outcome) entries.push(entry);
    else if (outcome.kind === 'refused') entries.push({ file: entry.file, refusal: outcome.reason });
    else if (outcome.kind === 'unsent') {
      interruption ??= outcome.reason;
      entries.push({ file: entry.file, refusal: null });
    }
  }
  return { entries, interruption };
}

/** A request that failed whole: its files are queued to retry if retrying can work, and refused if not. */
export function failFiles(state: UploadQueueState, files: File[], failure: UploadFailure): UploadQueueState {
  const outcome: UploadOutcome = failure.retryable
    ? { kind: 'unsent', reason: failure.reason }
    : { kind: 'refused', reason: failure.reason };
  return settleFiles(state, new Map(files.map((file) => [file, outcome])));
}

export function queuedFiles(state: UploadQueueState): File[] {
  return state.entries.filter((entry) => entry.refusal === null).map((entry) => entry.file);
}

export function uploadAction(state: UploadQueueState): UploadAction {
  const count = queuedFiles(state).length;
  if (count > 0) return { kind: state.interruption ? 'retry' : 'upload', count };
  return { kind: state.entries.length > 0 ? 'done' : 'none', count: 0 };
}

/** The button's words for an action. */
export function uploadActionLabel(action: UploadAction, t: TFunction): string {
  if (action.kind === 'retry') return t('upload_retry_n', 'Retry {{count}} file', { count: action.count });
  if (action.kind === 'done') return t('upload_done', 'Done');
  return action.count > 1 ? t('admin_media_upload_n', 'Upload {{count}} files', { count: action.count }) : t('admin_media_upload', 'Upload');
}

export function useUploadQueue() {
  const [state, setState] = useState<UploadQueueState>(EMPTY_UPLOAD_QUEUE);
  // Every change reads the latest value, so a choice and the upload it starts can share one handler.
  const latest = useRef(state);
  const commit = useCallback((next: UploadQueueState) => {
    latest.current = next;
    setState(next);
  }, []);

  const add = useCallback((files: File[], limit?: number) => {
    const result = addFiles(latest.current, files, limit);
    commit(result.state);
    return { queued: queuedFiles(result.state), truncated: result.truncated };
  }, [commit]);
  const remove = useCallback((index: number) => commit(removeFile(latest.current, index)), [commit]);
  const clear = useCallback(() => commit(EMPTY_UPLOAD_QUEUE), [commit]);
  // Both answer with the list as it now stands, so the caller can tell whether anything is left in it.
  const settle = useCallback((outcomes: ReadonlyMap<File, UploadOutcome>) => {
    const next = settleFiles(latest.current, outcomes);
    commit(next);
    return next;
  }, [commit]);
  const fail = useCallback((files: File[], failure: UploadFailure) => {
    const next = failFiles(latest.current, files, failure);
    commit(next);
    return next;
  }, [commit]);

  return useMemo(() => ({
    files: state.entries.map((entry) => entry.file),
    refusals: state.entries.map((entry) => entry.refusal),
    interruption: state.interruption,
    queued: queuedFiles(state),
    action: uploadAction(state),
    add,
    remove,
    clear,
    settle,
    fail,
  }), [state, add, remove, clear, settle, fail]);
}
