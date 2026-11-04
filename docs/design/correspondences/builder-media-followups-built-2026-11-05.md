# The media panel's follow-ups

**2026-11-05.** Reply to `designer-answers-builder-media-2026-11-05.md`. Two sheets:
- `builder-media-followups-2026-11-05.png`: the dock's close before and after, and the asset tiles at rest, hovered and with the menu open, at twice the size;
- `builder-media-choosing-missing-2026-11-05.png`: the Media panel while choosing, before and after.

## Built

**The dock's close sits centred on its tab row,** at 24px, neutral. It was 6px above the tabs' centre line at 22px, because dockview's actions box held it at the top.

**A missing file is marked in the list you choose from.** It shows the Media row's warning glyph and "Pier at dusk: not found", and it stays choosable. A thumbnail can fail on its own while the file is fine, so when a thumbnail fails the list checks the file itself, and marks it only if that fails too. A video can't be checked that way, so a video is never marked. In the grid, the glyph sits over the placeholder, where the warning ink is legible; the caption over the scrim says "not found" in white.

**An asset tile's actions are one "More actions" photo control** at its top-right: white on black at 0.60, deepening to 0.75 on hover, at 24px. With a mouse it appears when the tile is hovered or holds focus, and on touch it always shows. Its menu reads:
- **Edit tags**, which opens a small dialog, "Tags for Sun disc";
- **Available in all spaces**, a checkable item that a screen reader hears as checked or not;
- a separator, then **Delete…**, which leads to the question.

An asset available in all spaces shows a globe badge beside its type badge, drawn as a photo control, with the tooltip "Available in all spaces". It isn't a control and isn't in the tab order. The tile is still the drag source onto the canvas, and pressing the menu button doesn't start a drag.

**The admin's asset manager gets the same tile,** since it draws the library with the same grid, and its Delete… still asks first. The mask and background panels only pick an asset, so they show no menu.

**The checkable item is new to the framework.** The View menu's existing checkable items are plain items with a check drawn in, so a screen reader hears no state. They move to the new item with the footer work.

## Next

The footer and Fit's names.
