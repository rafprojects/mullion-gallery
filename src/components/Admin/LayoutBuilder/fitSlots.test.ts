/**
 * Fit … to canvas, named for what it moves (P81-B, part 3c; designer, 2026-11-03): "Fit selection to canvas" with
 * slots selected, "Fit all layers to canvas" with none, and the breakpoint's name in place of "canvas" on tablet and
 * mobile. Fit (F) changes the view; this moves slots.
 */
import { describe, it, expect } from 'vitest';
import { fitSlotsLabel, fitSlotsBand } from './fitSlots';

const t = (_key: string, fallback: string, values?: Record<string, unknown>) =>
  fallback.replace(/\{\{(\w+)\}\}/g, (_m, k: string) => String(values?.[k] ?? ''));

describe('fitSlotsLabel', () => {
  it('names the selection or all slots, on the canvas', () => {
    expect(fitSlotsLabel(t, 'desktop', true)).toBe('Fit selection to canvas');
    expect(fitSlotsLabel(t, 'desktop', false)).toBe('Fit all layers to canvas');
  });

  it('names the breakpoint on tablet and mobile', () => {
    expect(fitSlotsLabel(t, 'tablet', true)).toBe('Fit selection to Tablet');
    expect(fitSlotsLabel(t, 'mobile', false)).toBe('Fit all layers to Mobile');
  });
});

describe('fitSlotsBand', () => {
  it('is the whole canvas on desktop', () => {
    expect(fitSlotsBand('desktop', 1200)).toEqual({ leftPct: 0, widthPct: 100 });
  });

  it('is the device width, centred, on a breakpoint', () => {
    const band = fitSlotsBand('mobile', 1200);
    expect(band.widthPct).toBeLessThan(100);
    expect(band.leftPct).toBeCloseTo((100 - band.widthPct) / 2, 6);
  });
});
