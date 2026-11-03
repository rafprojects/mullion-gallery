import { describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import {
  EMPTY_UPLOAD_QUEUE,
  addFiles,
  failFiles,
  queuedFiles,
  removeFile,
  settleFiles,
  uploadAction,
  useUploadQueue,
  type UploadQueueState,
} from './useUploadQueue';

const file = (name: string) => new File([name], name, { type: 'image/jpeg', lastModified: 1 });
const names = (state: UploadQueueState) => state.entries.map((e) => `${e.file.name}${e.refusal ? ` (${e.refusal})` : ''}`);

// [P81-B] Designer, 2026-11-03, for every upload dialog. The table it builds:
//   a dropped connection or a timeout    the files that did not arrive stay queued   "Retry N files"
//   the server refused a file            listed with its reason, not queued          not offered for it
//   only refused files remain            the list, for the record                    "Done"
describe('the upload queue', () => {
  const [a, b, c] = [file('a.jpg'), file('b.jpg'), file('c.jpg')];

  it('queues what is chosen, once each, and offers to upload it', () => {
    const { state } = addFiles(addFiles(EMPTY_UPLOAD_QUEUE, [a, b]).state, [b, c]);
    expect(names(state)).toEqual(['a.jpg', 'b.jpg', 'c.jpg']);
    expect(uploadAction(state)).toEqual({ kind: 'upload', count: 3 });
  });

  it('keeps a refused file listed with its reason, sends it no more, and drops what arrived', () => {
    const sent = addFiles(EMPTY_UPLOAD_QUEUE, [a, b, c]).state;
    const state = settleFiles(sent, new Map([
      [a, { kind: 'done' as const }],
      [b, { kind: 'refused' as const, reason: 'File type not allowed' }],
      [c, { kind: 'done' as const }],
    ]));
    expect(names(state)).toEqual(['b.jpg (File type not allowed)']);
    expect(queuedFiles(state)).toEqual([]);
    expect(uploadAction(state), 'only refused files remain').toEqual({ kind: 'done', count: 0 });
  });

  it('offers to retry the files a dropped connection left, with the reason', () => {
    const sent = addFiles(EMPTY_UPLOAD_QUEUE, [a, b]).state;
    const state = failFiles(sent, [a, b], { retryable: true, reason: 'The connection dropped before the upload finished.' });
    expect(queuedFiles(state)).toEqual([a, b]);
    expect(state.interruption).toBe('The connection dropped before the upload finished.');
    expect(uploadAction(state)).toEqual({ kind: 'retry', count: 2 });
  });

  it('refuses every file of a batch the server refused whole', () => {
    const sent = addFiles(EMPTY_UPLOAD_QUEUE, [a, b]).state;
    const state = failFiles(sent, [a, b], { retryable: false, reason: 'Permission denied.' });
    expect(names(state)).toEqual(['a.jpg (Permission denied.)', 'b.jpg (Permission denied.)']);
    expect(uploadAction(state).kind).toBe('done');
  });

  it('retries only what did not arrive when a refusal and a dropped file come back together', () => {
    const sent = addFiles(EMPTY_UPLOAD_QUEUE, [a, b, c]).state;
    const state = settleFiles(sent, new Map([
      [a, { kind: 'done' as const }],
      [b, { kind: 'refused' as const, reason: 'Too large' }],
      [c, { kind: 'unsent' as const, reason: 'The connection dropped before the upload finished.' }],
    ]));
    expect(queuedFiles(state)).toEqual([c]);
    expect(uploadAction(state)).toEqual({ kind: 'retry', count: 1 });
  });

  it('queues a refused file again when it is chosen again, and a new choice is an upload, not a retry', () => {
    const refused = settleFiles(addFiles(EMPTY_UPLOAD_QUEUE, [a]).state, new Map([[a, { kind: 'refused' as const, reason: 'Too large' }]]));
    const again = addFiles(refused, [a]).state;
    expect(names(again)).toEqual(['a.jpg']);

    const interrupted = failFiles(addFiles(EMPTY_UPLOAD_QUEUE, [b]).state, [b], { retryable: true, reason: 'x' });
    expect(uploadAction(addFiles(interrupted, [c]).state)).toEqual({ kind: 'upload', count: 2 });
    expect(uploadAction(removeFile(interrupted, 0)).kind, 'removing the last file leaves nothing to do').toBe('none');
  });

  it('keeps no more than the limit, and says when it dropped some', () => {
    const { state, truncated } = addFiles(EMPTY_UPLOAD_QUEUE, [a, b, c], 2);
    expect(names(state)).toEqual(['a.jpg', 'b.jpg']);
    expect(truncated).toBe(true);
  });

  it('answers at once with what a choice queued, so a dialog that uploads on choosing can send it', () => {
    const { result } = renderHook(() => useUploadQueue());
    let queued: File[] = [];
    act(() => {
      queued = result.current.add([a, b]).queued;
    });
    expect(queued).toEqual([a, b]);
    expect(result.current.files).toEqual([a, b]);
    expect(result.current.refusals).toEqual([null, null]);
  });
});
