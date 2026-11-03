/**
 * The framework's hooks (P81-A): six of the seven the app took from
 * `@mantine/hooks`, held to what their call sites rely on in Mantine's. The
 * seventh, the hotkey handler, is `./hotkeys`, in ARIA's syntax rather than Mantine's.
 *
 * Two differ on purpose. `useMediaQuery` and `useLocalStorage` read on the
 * first render, where Mantine's read in an effect and rendered the default
 * first, which is a frame of the wrong layout or the wrong saved view. Every
 * stored value stays readable: storage is JSON, as Mantine wrote it.
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type Ref,
  type RefCallback,
} from 'react';

// ---------------------------------------------------------------------------
// useDisclosure
// ---------------------------------------------------------------------------

export interface UiDisclosureHandlers {
  open: () => void;
  close: () => void;
  toggle: () => void;
}

/** An open flag and three handlers that keep their identity across renders. */
export function useDisclosure(initial = false): readonly [boolean, UiDisclosureHandlers] {
  const [opened, setOpened] = useState(initial);
  const handlers = useMemo<UiDisclosureHandlers>(
    () => ({
      open: () => setOpened(true),
      close: () => setOpened(false),
      toggle: () => setOpened((current) => !current),
    }),
    [],
  );
  return [opened, handlers] as const;
}

// ---------------------------------------------------------------------------
// useMediaQuery
// ---------------------------------------------------------------------------

function mediaList(query: string): MediaQueryList | null {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(query) : null;
}

/** Whether a media query matches, from the first render on. `initialValue` is the server's answer. */
export function useMediaQuery(query: string, initialValue = false): boolean {
  const subscribe = useCallback(
    (notify: () => void) => {
      const list = mediaList(query);
      if (!list) return () => {};
      // Some test doubles of `matchMedia` carry only the legacy listener pair, or neither.
      if (typeof list.addEventListener === 'function') {
        list.addEventListener('change', notify);
        return () => list.removeEventListener('change', notify);
      }
      if (typeof list.addListener === 'function') {
        list.addListener(notify);
        return () => list.removeListener(notify);
      }
      return () => {};
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => mediaList(query)?.matches ?? initialValue,
    () => initialValue,
  );
}

// ---------------------------------------------------------------------------
// useLocalStorage
// ---------------------------------------------------------------------------

/** Dispatched on the window when a hook writes, so every hook on that key follows. */
const STORAGE_EVENT = 'mullion-local-storage';

export interface UiLocalStorageOptions<T> {
  key: string;
  defaultValue: T;
  /** Reads a stored string. JSON by default, falling back to the raw string, as Mantine's did. */
  deserialize?: ((value: string) => T) | undefined;
  serialize?: ((value: T) => string) | undefined;
}

function parseJson<T>(value: string): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return value as T;
  }
}

/** Blocked storage (a sandboxed frame, strict privacy settings) reads as empty and writes nothing. */
function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Nothing to keep it in; the value still holds for this page.
  }
}

/** A value kept in `localStorage` under `key`, shared by every hook on that key. */
export function useLocalStorage<T>({
  key,
  defaultValue,
  deserialize = parseJson,
  serialize = JSON.stringify,
}: UiLocalStorageOptions<T>): readonly [T, (next: T | ((current: T) => T)) => void] {
  const read = (): T => {
    const stored = readStorage(key);
    return stored === null || stored === '' ? defaultValue : deserialize(stored);
  };
  const [state, setState] = useState(() => ({ key, value: read() }));
  // A new key reads its own stored value, during render rather than a frame later.
  const current = state.key === key ? state : { key, value: read() };
  if (current !== state) setState(current);

  // The latest value and options, for the stable setter and the listeners.
  const latest = useRef({ value: current.value, defaultValue, deserialize, serialize });
  useEffect(() => {
    latest.current = { value: current.value, defaultValue, deserialize, serialize };
  });

  const setValue = useCallback(
    (next: T | ((current: T) => T)) => {
      const resolved = next instanceof Function ? next(latest.current.value) : next;
      latest.current.value = resolved;
      writeStorage(key, latest.current.serialize(resolved));
      setState({ key, value: resolved });
      window.dispatchEvent(new CustomEvent(STORAGE_EVENT, { detail: { key, value: resolved } }));
    },
    [key],
  );

  useEffect(() => {
    const onWrite = (event: Event) => {
      const detail = (event as CustomEvent<{ key: string; value: T }>).detail;
      if (detail.key === key) setState({ key, value: detail.value });
    };
    const onOtherTab = (event: StorageEvent) => {
      if (event.storageArea !== window.localStorage || event.key !== key) return;
      const { defaultValue: fallback, deserialize: parse } = latest.current;
      setState({ key, value: event.newValue === null ? fallback : parse(event.newValue) });
    };
    window.addEventListener(STORAGE_EVENT, onWrite);
    window.addEventListener('storage', onOtherTab);
    return () => {
      window.removeEventListener(STORAGE_EVENT, onWrite);
      window.removeEventListener('storage', onOtherTab);
    };
  }, [key]);

  return [current.value, setValue] as const;
}

// ---------------------------------------------------------------------------
// useDebouncedValue
// ---------------------------------------------------------------------------

/** The value once it has been still for `wait` milliseconds, and a way to drop the pending change. */
export function useDebouncedValue<T>(value: T, wait: number): readonly [T, () => void] {
  const [settled, setSettled] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cancel = useCallback(() => clearTimeout(timer.current), []);
  useEffect(() => {
    timer.current = setTimeout(() => setSettled(value), wait);
    return () => clearTimeout(timer.current);
  }, [value, wait]);
  return [settled, cancel] as const;
}

// ---------------------------------------------------------------------------
// useElementSize
// ---------------------------------------------------------------------------

/** An element's border box, measured a frame after each resize, as Mantine's was. */
export function useElementSize<T extends HTMLElement = HTMLElement>(): {
  ref: RefCallback<T>;
  width: number;
  height: number;
} {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const observer = useRef<ResizeObserver | null>(null);
  const frame = useRef(0);
  const ref = useCallback((node: T | null) => {
    observer.current?.disconnect();
    observer.current = null;
    cancelAnimationFrame(frame.current);
    if (!node) return;
    observer.current = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        const box = entry.borderBoxSize?.[0] ?? entry.contentBoxSize?.[0];
        setSize(box ? { width: box.inlineSize, height: box.blockSize } : { width: entry.contentRect.width, height: entry.contentRect.height });
      });
    });
    observer.current.observe(node);
  }, []);
  return { ref, width: size.width, height: size.height };
}

// ---------------------------------------------------------------------------
// useMergedRef
// ---------------------------------------------------------------------------

function assignRef<T>(ref: Ref<T> | undefined, node: T | null): void {
  if (typeof ref === 'function') ref(node);
  else if (ref) (ref as { current: T | null }).current = node;
}

/**
 * One stable callback ref that hands the node to every ref given, object or
 * callback. It reads the refs of the latest render, so pass refs that live as
 * long as the element, as `useRef` and `useCallback` refs do.
 */
export function useMergedRef<T>(...refs: Array<Ref<T> | undefined>): RefCallback<T> {
  const latest = useRef(refs);
  useEffect(() => {
    latest.current = refs;
  });
  return useCallback((node: T | null) => latest.current.forEach((ref) => assignRef(ref, node)), []);
}
