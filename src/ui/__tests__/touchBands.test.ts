/**
 * [P81-A] The 44px touch band's geometry (designer, 2026-10-27): under a coarse
 * pointer a control's target reaches out to 44px without changing what is
 * drawn, and where two controls are closer than that, each band stops at the
 * midpoint between them, so neither takes the other's taps.
 */

import { describe, expect, it } from 'vitest';
import { bandReaches, type BandBox } from '../styles/touchBands';

const box = (left: number, top: number, width: number, height: number): BandBox => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
});
const screen = box(0, 0, 400, 800);
const reaches = (controls: BandBox[], banded = controls.map(() => true)) =>
  bandReaches(controls.map((rect, i) => ({ rect, banded: banded[i]!, bounds: screen })), 44);

describe('bandReaches', () => {
  it('reaches out to 44px on every side of a lone small control', () => {
    expect(reaches([box(100, 100, 22, 22)])).toEqual([{ left: 11, right: 11, top: 11, bottom: 11 }]);
  });

  it('gives a control already 44px or larger no band on that axis', () => {
    expect(reaches([box(100, 100, 120, 36)])).toEqual([{ left: 0, right: 0, top: 4, bottom: 4 }]);
  });

  it('stops each band at the midpoint between two close controls', () => {
    // Edit campaign and More actions, 4px apart in the viewer.
    const [a, b] = reaches([box(100, 100, 136, 30), box(240, 104, 22, 22)]);
    expect(a!.right).toBe(0);
    expect(b!.left).toBe(2);
    expect(b!.right).toBe(11);
    expect(a!.top).toBe(7);
  });

  it('stops a band at the midpoint to a control that takes no band of its own', () => {
    const [a] = reaches([box(100, 100, 22, 22), box(128, 100, 60, 60)], [true, false]);
    expect(a!.right).toBe(3);
    expect(a!.left).toBe(11);
  });

  it('keeps two diagonal neighbours’ bands apart along their wider separation', () => {
    const [a, b] = reaches([box(100, 100, 22, 22), box(130, 140, 22, 22)]);
    // 8px apart across, 18px apart down: the cap falls on the vertical axis.
    expect(a!.bottom).toBe(9);
    expect(b!.top).toBe(9);
    const grownA = { right: 122 + a!.right, bottom: 122 + a!.bottom };
    const grownB = { left: 130 - b!.left, top: 140 - b!.top };
    expect(grownA.right <= grownB.left || grownA.bottom <= grownB.top).toBe(true);
  });

  it('leaves alone a pair whose drawn boxes overlap, which a band cannot resolve', () => {
    const [a] = reaches([box(100, 100, 22, 22), box(110, 110, 22, 22)]);
    expect(a).toEqual({ left: 11, right: 11, top: 11, bottom: 11 });
  });

  it('stays inside its bounds, so a band never widens the page or a scroller', () => {
    const [a] = bandReaches([{ rect: box(372, 4, 22, 22), banded: true, bounds: screen }], 44);
    expect(a).toEqual({ left: 11, right: 6, top: 4, bottom: 11 });
  });

  it('never caps a band below 24px, whatever its neighbours (designer, 2026-11-03)', () => {
    // Two 18px buttons 2px apart: the midpoint would allow 1px, but rule 21's 24px is a floor.
    const [a, b] = reaches([box(100, 100, 18, 18), box(120, 100, 18, 18)]);
    expect(a!.right).toBe(3);
    expect(b!.left).toBe(3);
    expect(a!.left).toBe(13);
  });

  it('keeps the floor inside its bounds, so the page still never widens', () => {
    const [a] = bandReaches([{ rect: box(380, 100, 18, 18), banded: true, bounds: screen }], 44);
    expect(a!.right).toBe(2);
  });

  it('gives an unbanded control no reach', () => {
    expect(reaches([box(100, 100, 22, 22)], [false])).toEqual([{ left: 0, right: 0, top: 0, bottom: 0 }]);
  });
});
