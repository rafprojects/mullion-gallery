/**
 * The framework's hooks (P81-A), which replace six of the seven the app took
 * from `@mantine/hooks`; the seventh, the hotkey handler, is `hotkeys.test.tsx`.
 * Each is held to what its call sites rely on in Mantine's.
 */

import { act, render, renderHook } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  useDebouncedValue,
  useDisclosure,
  useElementSize,
  useLocalStorage,
  useMediaQuery,
  useMergedRef,
} from '../hooks';

describe('useDisclosure', () => {
  it('opens, closes and toggles, with handlers that keep their identity', () => {
    const { result, rerender } = renderHook(() => useDisclosure(false));
    const handlers = result.current[1];
    act(() => result.current[1].open());
    expect(result.current[0]).toBe(true);
    act(() => result.current[1].toggle());
    expect(result.current[0]).toBe(false);
    act(() => result.current[1].toggle());
    act(() => result.current[1].close());
    expect(result.current[0]).toBe(false);
    rerender();
    expect(result.current[1]).toBe(handlers);
  });
});

describe('useMediaQuery', () => {
  let matches = false;
  const listeners = new Set<() => void>();
  beforeEach(() => {
    matches = false;
    listeners.clear();
    vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
      get matches() {
        return query === '(max-width: 36em)' && matches;
      },
      media: query,
      onchange: null,
      addEventListener: (_: string, fn: () => void) => listeners.add(fn),
      removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }) as unknown as MediaQueryList);
  });
  afterEach(() => vi.restoreAllMocks());

  it('reads the query on the first render and follows its changes', () => {
    matches = true;
    const { result } = renderHook(() => useMediaQuery('(max-width: 36em)'));
    // Mantine's read the query in an effect, so the first render was always false.
    expect(result.current).toBe(true);
    act(() => {
      matches = false;
      listeners.forEach((fn) => fn());
    });
    expect(result.current).toBe(false);
  });
});

describe('useLocalStorage', () => {
  beforeEach(() => localStorage.clear());

  it('reads what Mantine stored, as JSON, on the first render', () => {
    localStorage.setItem('mullion_media_viewMode_7', JSON.stringify('list'));
    localStorage.setItem('mullion_media_listPage_7', '3');
    const { result: mode } = renderHook(() => useLocalStorage({ key: 'mullion_media_viewMode_7', defaultValue: 'grid' }));
    const { result: page } = renderHook(() => useLocalStorage({ key: 'mullion_media_listPage_7', defaultValue: 1 }));
    expect(mode.current[0]).toBe('list');
    expect(page.current[0]).toBe(3);
  });

  it('falls back to the default, and takes a deserialiser', () => {
    localStorage.setItem('access', 'hide');
    const { result: fresh } = renderHook(() => useLocalStorage({ key: 'absent', defaultValue: false }));
    expect(fresh.current[0]).toBe(false);
    const { result } = renderHook(() =>
      useLocalStorage<'lock' | 'hide'>({ key: 'access', defaultValue: 'lock', deserialize: (v) => (v === 'hide' ? 'hide' : 'lock') }),
    );
    expect(result.current[0]).toBe('hide');
  });

  it('writes JSON, takes an updater, and keeps every hook on the same key in step', () => {
    const { result: a } = renderHook(() => useLocalStorage({ key: 'page', defaultValue: 1 }));
    const { result: b } = renderHook(() => useLocalStorage({ key: 'page', defaultValue: 1 }));
    act(() => a.current[1](2));
    expect(localStorage.getItem('page')).toBe('2');
    expect(b.current[0]).toBe(2);
    act(() => a.current[1]((n) => n + 1));
    expect(localStorage.getItem('page')).toBe('3');
    expect(b.current[0]).toBe(3);
  });

  it('follows a change made in another tab', () => {
    const { result } = renderHook(() => useLocalStorage({ key: 'size', defaultValue: 'medium' }));
    act(() => {
      localStorage.setItem('size', JSON.stringify('large'));
      window.dispatchEvent(new StorageEvent('storage', { key: 'size', newValue: JSON.stringify('large'), storageArea: localStorage }));
    });
    expect(result.current[0]).toBe('large');
  });
});

describe('useDebouncedValue', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('settles on the last value once it has been still for the wait, and can be cancelled', () => {
    const { result, rerender } = renderHook(({ value }) => useDebouncedValue(value, 300), { initialProps: { value: '' } });
    rerender({ value: 'ad' });
    act(() => vi.advanceTimersByTime(200));
    rerender({ value: 'adm' });
    act(() => vi.advanceTimersByTime(200));
    expect(result.current[0]).toBe('');
    act(() => vi.advanceTimersByTime(100));
    expect(result.current[0]).toBe('adm');
    rerender({ value: 'admin' });
    act(() => result.current[1]());
    act(() => vi.advanceTimersByTime(400));
    expect(result.current[0]).toBe('adm');
  });
});

describe('useElementSize', () => {
  it('reports the border box a frame after each resize', () => {
    let notify: ResizeObserverCallback = () => {};
    const observe = vi.fn();
    const Original = globalThis.ResizeObserver;
    globalThis.ResizeObserver = class {
      constructor(cb: ResizeObserverCallback) {
        notify = cb;
      }
      observe = observe;
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => frames.push(cb));
    try {
      let size = { width: 0, height: 0 };
      function Probe() {
        const { ref, width, height } = useElementSize<HTMLDivElement>();
        size = { width, height };
        return <div ref={ref} />;
      }
      render(<Probe />);
      expect(observe).toHaveBeenCalledOnce();
      act(() => {
        notify([{ borderBoxSize: [{ inlineSize: 800, blockSize: 640 }], contentRect: { width: 790, height: 630 } } as unknown as ResizeObserverEntry], {} as ResizeObserver);
      });
      expect(size).toEqual({ width: 0, height: 0 });
      act(() => frames.forEach((cb) => cb(0)));
      expect(size).toEqual({ width: 800, height: 640 });
    } finally {
      globalThis.ResizeObserver = Original;
      vi.restoreAllMocks();
    }
  });
});

describe('useMergedRef', () => {
  it('hands the node to an object ref and a callback ref alike', () => {
    const object = createRef<HTMLDivElement>();
    const callback = vi.fn();
    function Probe() {
      const ref = useMergedRef(object, callback);
      return <div ref={ref} data-testid="node" />;
    }
    const { getByTestId } = render(<Probe />);
    expect(object.current).toBe(getByTestId('node'));
    expect(callback).toHaveBeenCalledWith(getByTestId('node'));
  });
});
