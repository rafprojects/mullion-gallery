/**
 * Align and distribute, moved from the Layers panel to Edit's Arrange group and the selection toolbar (P81-B;
 * designer, 2026-11-05). A group whose every member is selected moves as one unit, as it did in the Layers panel.
 */
import { describe, it, expect } from 'vitest';
import { alignSlotsLeft, distributeSlotsHorizontally } from '@mullion/shared-utils';
import type { LayoutGroup, LayoutSlot } from '@/types';
import { arrangeUnitCount, arrangeUpdates } from './arrangeSlots';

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
