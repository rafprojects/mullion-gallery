/**
 * Coverage tests for useBuilderOverlayColors: both colour scheme branches. The shell's colours, which
 * useBuilderShellColors computed until P81-D, are the framework's tokens in builder.css (builderDock.test.ts).
 */
import { describe, it, expect, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useBuilderOverlayColors } from './useBuilderOverlayColors';

// The framework's theme manager, mocked to control the theme and colour scheme.
const useThemeMock = vi.hoisted(() => vi.fn());

vi.mock('@/ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/ui')>()),
  useMullionTheme: useThemeMock,
}));

const darkTheme = { themeId: 'default-dark', colorScheme: 'dark' as const };
const lightTheme = { themeId: 'default-light', colorScheme: 'light' as const };

// ── useBuilderOverlayColors ───────────────────────────────────────────────

describe('useBuilderOverlayColors', () => {
  it('returns DARK color set when colorScheme is dark', () => {
    useThemeMock.mockReturnValue(darkTheme);
    const { result } = renderHook(() => useBuilderOverlayColors());
    expect(result.current.rulerBg).toContain('rgba(30,30,30');
  });

  it('returns LIGHT color set when colorScheme is light (line 72 else branch)', () => {
    useThemeMock.mockReturnValue(lightTheme);
    const { result } = renderHook(() => useBuilderOverlayColors());
    expect(result.current.rulerBg).toContain('rgba(215,215,215');
  });
});
