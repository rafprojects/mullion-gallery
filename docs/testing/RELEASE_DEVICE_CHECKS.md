# Release device checks

Checks that only a real device can make, run before every release. Each is named, so it isn't
skipped once nobody remembers why it's there. Record each run in the log below: the release, the
device and browser, who checked it and when.

## The checks

**D1. Builder: resize a slot by touch.** On a real phone or tablet, open a layout in the Layout
Builder, select a slot, then resize it from a corner dot. Expected: the slot resizes. Then press an
unselected slot's corner: it selects the slot and resizes nothing.

The browser tests check that only a selected slot's corners can be pressed, and that a press on an
unselected one selects it. Synthetic touch events never drove the resize itself, even on a selected
slot, while the same drag with a mouse does. So a person proves this one (designer, 2026-11-04,
`designer-answers-builder-canvas-part2-2026-11-04.md`).

## Log

| Release | Check | Device and browser | Result | Checked by | Date |
|---|---|---|---|---|---|
| | D1 | | | | |
