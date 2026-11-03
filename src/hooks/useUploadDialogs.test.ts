import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useUploadDialogs } from './useUploadDialogs';

// [P81-B] User decision, 2026-11-03: a kept upload list belongs to the campaign it was started for, so each
// campaign has its own dialog, kept while it holds anything, and only one is open at a time.
describe('useUploadDialogs', () => {
  it('opens one dialog per campaign, and only the last one asked for', () => {
    const { result } = renderHook(() => useUploadDialogs<string>());
    act(() => result.current.open('101', 'Harbour'));
    act(() => result.current.open('102', 'Old town'));
    expect(result.current.entries).toEqual([
      { key: '101', value: 'Harbour', open: false },
      { key: '102', value: 'Old town', open: true },
    ]);
  });

  it('opens a kept dialog again rather than adding a second for the same campaign', () => {
    const { result } = renderHook(() => useUploadDialogs<string>());
    act(() => result.current.open('101', 'Harbour'));
    act(() => result.current.close('101'));
    act(() => result.current.open('101', 'Harbour, renamed'));
    expect(result.current.entries).toEqual([{ key: '101', value: 'Harbour, renamed', open: true }]);
  });

  it('releases a closed dialog, and never an open one', () => {
    const { result } = renderHook(() => useUploadDialogs<string>());
    act(() => result.current.open('101', 'Harbour'));
    act(() => result.current.release('101'));
    expect(result.current.entries).toHaveLength(1);
    act(() => result.current.close('101'));
    act(() => result.current.release('101'));
    expect(result.current.entries).toEqual([]);
  });
});
