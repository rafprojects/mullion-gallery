import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useShortcutConfig, ACTION_DEFAULTS, ACTION_IDS } from './useShortcutConfig';

const STORAGE_KEY = 'mullion_admin_shortcuts';

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useShortcutConfig', () => {
  describe('initial state', () => {
    it('returns default keys when no overrides are stored', () => {
      const { result } = renderHook(() => useShortcutConfig());
      expect(result.current.effectiveMap.openHelp).toBe('?');
      expect(result.current.effectiveMap.newCampaign).toBe('Mod+N');
      expect(result.current.effectiveMap.importJson).toBe('Mod+I');
      expect(result.current.effectiveMap.bulkSelect).toBe('Mod+Shift+A');
    });

    it('hasCustomizations is false when no overrides exist', () => {
      const { result } = renderHook(() => useShortcutConfig());
      expect(result.current.hasCustomizations).toBe(false);
    });

    it('loads persisted overrides from localStorage on mount', () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ newCampaign: 'Mod+M' }));
      const { result } = renderHook(() => useShortcutConfig());
      expect(result.current.effectiveMap.newCampaign).toBe('Mod+M');
      expect(result.current.effectiveMap.openHelp).toBe('?');
    });

    it('converts shortcuts saved in Mantine\'s form, and saves them back converted', () => {
      // [P81-A] Saved before the framework's ARIA syntax; each is read once and rewritten.
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ newCampaign: 'mod+shift+m', openHelp: 'shift+?' }));
      const { result } = renderHook(() => useShortcutConfig());
      expect(result.current.effectiveMap.newCampaign).toBe('Mod+Shift+M');
      // `?` is the default once its Shift is dropped, so it is no longer an override.
      expect(result.current.effectiveMap.openHelp).toBe('?');
      expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')).toEqual({ newCampaign: 'Mod+Shift+M' });
    });

    it('falls back to defaults when localStorage contains invalid JSON', () => {
      localStorage.setItem(STORAGE_KEY, 'not-json');
      const { result } = renderHook(() => useShortcutConfig());
      expect(result.current.effectiveMap.newCampaign).toBe('Mod+N');
    });

    it('exposes actionDefs with all defaults', () => {
      const { result } = renderHook(() => useShortcutConfig());
      for (const id of ACTION_IDS) {
        expect(result.current.actionDefs[id].defaultKey).toBe(ACTION_DEFAULTS[id].defaultKey);
        expect(typeof result.current.actionDefs[id].label).toBe('string');
      }
    });
  });

  describe('updateShortcut', () => {
    it('updates the effective map for the given action', () => {
      const { result } = renderHook(() => useShortcutConfig());
      act(() => { result.current.updateShortcut('newCampaign', 'Mod+M'); });
      expect(result.current.effectiveMap.newCampaign).toBe('Mod+M');
    });

    it('returns null on successful update', () => {
      const { result } = renderHook(() => useShortcutConfig());
      let error: string | null = 'sentinel';
      act(() => { error = result.current.updateShortcut('newCampaign', 'Mod+M'); });
      expect(error).toBeNull();
    });

    it('persists the override to localStorage', () => {
      const { result } = renderHook(() => useShortcutConfig());
      act(() => { result.current.updateShortcut('newCampaign', 'Mod+M'); });
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, string>;
      expect(stored.newCampaign).toBe('Mod+M');
    });

    it('writes a key in ARIA form, whatever form it was given in', () => {
      // [P81-A] The framework's shortcuts are ARIA's syntax; Mantine's lower-case form is read too.
      const { result } = renderHook(() => useShortcutConfig());
      act(() => { result.current.updateShortcut('newCampaign', 'mod+m'); });
      expect(result.current.effectiveMap.newCampaign).toBe('Mod+M');
      act(() => { result.current.updateShortcut('importJson', 'shift+!'); });
      expect(result.current.effectiveMap.importJson).toBe('!');
    });

    it('marks hasCustomizations as true after a successful update', () => {
      const { result } = renderHook(() => useShortcutConfig());
      act(() => { result.current.updateShortcut('newCampaign', 'Mod+M'); });
      expect(result.current.hasCustomizations).toBe(true);
    });

    it('does not store an override when setting a key back to its default', () => {
      const { result } = renderHook(() => useShortcutConfig());
      act(() => { result.current.updateShortcut('newCampaign', 'Mod+M'); });
      act(() => { result.current.updateShortcut('newCampaign', 'Mod+N'); });
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, string>;
      expect(stored.newCampaign).toBeUndefined();
    });

    it('rejects reserved keys and returns an error message', () => {
      const { result } = renderHook(() => useShortcutConfig());
      let error: string | null = null;
      act(() => { error = result.current.updateShortcut('newCampaign', 'escape'); });
      expect(error).toMatch(/reserved/i);
      expect(result.current.effectiveMap.newCampaign).toBe('Mod+N');
    });

    it('rejects function keys', () => {
      const { result } = renderHook(() => useShortcutConfig());
      let error: string | null = null;
      act(() => { error = result.current.updateShortcut('newCampaign', 'f5'); });
      expect(error).toMatch(/reserved/i);
    });

    it('rejects keys already used by another action and returns an error message', () => {
      const { result } = renderHook(() => useShortcutConfig());
      let error: string | null = null;
      // Mod+I is already the importJson default
      act(() => { error = result.current.updateShortcut('newCampaign', 'Mod+I'); });
      expect(error).toMatch(/already used/i);
      expect(result.current.effectiveMap.newCampaign).toBe('Mod+N');
    });

    it('does not modify other action bindings on update', () => {
      const { result } = renderHook(() => useShortcutConfig());
      act(() => { result.current.updateShortcut('newCampaign', 'Mod+M'); });
      expect(result.current.effectiveMap.openHelp).toBe('?');
      expect(result.current.effectiveMap.importJson).toBe('Mod+I');
      expect(result.current.effectiveMap.bulkSelect).toBe('Mod+Shift+A');
    });
  });

  describe('resetToDefaults', () => {
    it('restores all keys to defaults', () => {
      const { result } = renderHook(() => useShortcutConfig());
      act(() => {
        result.current.updateShortcut('newCampaign', 'Mod+M');
        result.current.updateShortcut('importJson', 'Mod+J');
      });
      act(() => { result.current.resetToDefaults(); });
      expect(result.current.effectiveMap.newCampaign).toBe('Mod+N');
      expect(result.current.effectiveMap.importJson).toBe('Mod+I');
    });

    it('clears localStorage after reset', () => {
      const { result } = renderHook(() => useShortcutConfig());
      act(() => { result.current.updateShortcut('newCampaign', 'Mod+M'); });
      act(() => { result.current.resetToDefaults(); });
      expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    });

    it('sets hasCustomizations to false after reset', () => {
      const { result } = renderHook(() => useShortcutConfig());
      act(() => { result.current.updateShortcut('newCampaign', 'Mod+M'); });
      act(() => { result.current.resetToDefaults(); });
      expect(result.current.hasCustomizations).toBe(false);
    });
  });

  describe('persistence round-trip', () => {
    it('multiple updates accumulate in localStorage', () => {
      const { result } = renderHook(() => useShortcutConfig());
      act(() => { result.current.updateShortcut('newCampaign', 'Mod+M'); });
      act(() => { result.current.updateShortcut('importJson', 'Mod+J'); });
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, string>;
      expect(stored.newCampaign).toBe('Mod+M');
      expect(stored.importJson).toBe('Mod+J');
    });

    it('survives a remount with stored overrides', () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ bulkSelect: 'Mod+B' }));
      const { result } = renderHook(() => useShortcutConfig());
      expect(result.current.effectiveMap.bulkSelect).toBe('Mod+B');
      expect(result.current.hasCustomizations).toBe(true);
    });
  });
});
