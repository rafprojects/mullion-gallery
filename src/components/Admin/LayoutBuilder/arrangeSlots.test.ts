/**
 * Align and distribute, moved from the Layers panel to Edit's Arrange group and the selection toolbar (P81-B;
 * designer, 2026-11-05). A group whose every member is selected moves as one unit, as it did in the Layers panel.
 */
import { describe, it, expect, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { alignSlotsLeft, distributeSlotsHorizontally } from '@mullion/shared-utils';
import type { LayoutGroup, LayoutSlot } from '@/types';
import type { UseLayoutBuilderReturn } from '@/hooks/useLayoutBuilderState';
import { arrangeUnitCount, arrangeUpdates, useArrangeSlots } from './arrangeSlots';

const slot = (id: string, x: number, y = 0, width = 10, height = 10) => ({ id, x, y, width, height }) as LayoutSlot;
const group = (id: string, memberIds: string[]) => ({ id, memberIds }) as LayoutGroup;

describe('arrangeUpdates', () => {
  it('aligns free slots', () => {
    const slots = [slot('a', 20), slot('b', 40)];
    expect(arrangeUpdates(slots, [], new Set(['a', 'b']), alignSlotsLeft)).toEqual({ a: { x: 20 }, b: { x: 20 } });
  });

  it('moves a wholly selected group as one unit, keeping its members apart', () => {
    const slots = [slot('a', 10), slot('b', 30), slot('c', 5)];
    const updates = arrangeUpdates(slots, [group('g', ['a', 'b'])], new Set(['a', 'b', 'c']), alignSlotsLeft);
    expect(updates).toEqual({ a: { x: 5 }, b: { x: 25 }, c: { x: 5 } });
  });
});

describe('arrangeUnitCount', () => {
  it('counts free slots and wholly selected groups', () => {
    const slots = [slot('a', 10), slot('b', 30), slot('c', 5)];
    expect(arrangeUnitCount(slots, [], new Set(['a', 'b', 'c']))).toBe(3);
    expect(arrangeUnitCount(slots, [group('g', ['a', 'b'])], new Set(['a', 'b', 'c']))).toBe(2);
    expect(arrangeUnitCount(slots, [group('g', ['a', 'b'])], new Set(['a', 'c']))).toBe(2);
  });

  // The helpers fall back to aligning left or top below three, so two units must not reach Distribute.
  it('is what Distribute needs three of: with two it would align their left edges', () => {
    const two = [slot('a', 20), slot('b', 40)];
    expect(distributeSlotsHorizontally(two)).toEqual({ a: { x: 20 }, b: { x: 20 } });
  });
});

// [P81-B] Designer, 2026-11-05 (`designer-answers-arrange-2026-11-05.md`): two distributes, both by gap, since by gap
// is what people mean by even spacing; named without "by gap", as there is no other kind.
describe('useArrangeSlots', () => {
  it('offers two distributes, by gap, named for their direction', () => {
    const updateSlots = vi.fn();
    // Unequal widths, where the two differ: a 10 wide at 0, b 10 wide at 15, c 40 wide at 60. By centre, b would go
    // to 37.5; by gap the 40 left over is two gaps of 20, so b goes to 30.
    const slots = [slot('a', 0, 0, 10), slot('b', 15, 0, 10), slot('c', 60, 0, 40)];
    const builder = {
      template: { slots, groups: [] },
      selectedSlotIds: new Set(['a', 'b', 'c']),
      updateSlots,
    } as unknown as UseLayoutBuilderReturn;
    const { result } = renderHook(() => useArrangeSlots(builder));
    expect(result.current.distribute.map((a) => a.label)).toEqual(['Distribute horizontally', 'Distribute vertically']);
    result.current.distribute[0]!.run();
    expect(updateSlots).toHaveBeenCalledWith({ a: { x: 0 }, b: { x: 30 }, c: { x: 60 } }, 'Distribute horizontally');
  });
});
