import { useCallback, useEffect, useMemo, useState } from 'react';
import { normalizeShortcut } from '@/ui';

export type ShortcutActionId = 'openHelp' | 'newCampaign' | 'importJson' | 'bulkSelect';

export interface ShortcutActionDef {
  defaultKey: string;
  label: string;
}

export type ShortcutEffectiveMap = Record<ShortcutActionId, string>;

export interface ShortcutConfigHandle {
  effectiveMap: ShortcutEffectiveMap;
  actionDefs: Record<ShortcutActionId, ShortcutActionDef>;
  hasCustomizations: boolean;
  updateShortcut: (id: ShortcutActionId, key: string) => string | null;
  resetToDefaults: () => void;
}

export const ACTION_DEFAULTS: Record<ShortcutActionId, ShortcutActionDef> = {
  openHelp:    { defaultKey: '?',           label: 'Open keyboard shortcuts help' },
  newCampaign: { defaultKey: 'Mod+N',       label: 'New campaign' },
  importJson:  { defaultKey: 'Mod+I',       label: 'Import campaign from JSON' },
  bulkSelect:  { defaultKey: 'Mod+Shift+A', label: 'Select all / deselect all' },
};

export const ACTION_IDS = Object.keys(ACTION_DEFAULTS) as ShortcutActionId[];

const STORAGE_KEY = 'mullion_admin_shortcuts';

// Keys that cannot be remapped: navigation fundamentals and common browser shortcuts.
// Shortcuts are in ARIA's syntax (P81-A); `normalizeShortcut` also reads Mantine's older form.
const RESERVED_KEYS = new Set([
  'Escape', 'Tab',
  'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12',
  'Mod+R', 'Mod+W', 'Mod+T', 'Mod+F', 'Mod+L', 'Mod+Q', 'Mod+H',
  'Mod+Shift+I', 'Mod+Shift+J',
]);

function loadOverrides(): Partial<ShortcutEffectiveMap> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
    const result: Partial<ShortcutEffectiveMap> = {};
    for (const id of ACTION_IDS) {
      const val = (parsed as Record<string, unknown>)[id];
      const key = typeof val === 'string' ? normalizeShortcut(val) : null;
      // A saved key that converts to the default is no longer an override.
      if (key && key !== ACTION_DEFAULTS[id].defaultKey) result[id] = key;
    }
    return result;
  } catch {
    // non-fatal: localStorage unavailable or JSON parse error — use empty overrides
    return {};
  }
}

function saveOverrides(overrides: Partial<ShortcutEffectiveMap>): void {
  try {
    if (Object.keys(overrides).length === 0) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
    }
  } catch {
    // localStorage may be unavailable in some environments
  }
}

export function useShortcutConfig(): ShortcutConfigHandle {
  const [overrides, setOverrides] = useState<Partial<ShortcutEffectiveMap>>(loadOverrides);

  // Keys saved in Mantine's form are read converted; write them back converted, once.
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored !== null && stored !== JSON.stringify(overrides)) saveOverrides(overrides);
    } catch {
      // localStorage may be unavailable in some environments
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only what was loaded on mount
  }, []);

  const effectiveMap = useMemo<ShortcutEffectiveMap>(() => {
    const map = {} as ShortcutEffectiveMap;
    for (const id of ACTION_IDS) {
      map[id] = overrides[id] ?? ACTION_DEFAULTS[id].defaultKey;
    }
    return map;
  }, [overrides]);

  const hasCustomizations = useMemo(
    () => ACTION_IDS.some((id) => overrides[id] !== undefined),
    [overrides],
  );

  const updateShortcut = useCallback((id: ShortcutActionId, key: string): string | null => {
    const normalized = normalizeShortcut(key);

    if (!normalized) {
      return 'Shortcut key cannot be empty';
    }

    if (RESERVED_KEYS.has(normalized)) {
      return `"${key}" is reserved and cannot be used`;
    }

    // Check for conflicts with other actions
    for (const otherId of ACTION_IDS) {
      if (otherId === id) continue;
      const otherKey = overrides[otherId] ?? ACTION_DEFAULTS[otherId].defaultKey;
      if (normalizeShortcut(otherKey) === normalized) {
        return `"${key}" is already used by "${ACTION_DEFAULTS[otherId].label}"`;
      }
    }

    const next: Partial<ShortcutEffectiveMap> = { ...overrides, [id]: normalized };
    // Drop overrides that match the default (keep stored map clean)
    if (normalized === ACTION_DEFAULTS[id].defaultKey) {
      delete next[id];
    }
    setOverrides(next);
    saveOverrides(next);
    return null;
  }, [overrides]);

  const resetToDefaults = useCallback(() => {
    setOverrides({});
    saveOverrides({});
  }, []);

  return { effectiveMap, actionDefs: ACTION_DEFAULTS, hasCustomizations, updateShortcut, resetToDefaults };
}
