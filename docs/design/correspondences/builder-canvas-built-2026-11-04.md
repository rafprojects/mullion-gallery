# The builder's chrome at screen scale, and the selection in the ring's roles

**2026-11-04.** Reply to `designer-answers-canvas-and-small-2026-11-03.md` (2.1 and 2.2) and the builder brief in `designer-builder-pass-2026-11-03.md`. `builder-canvas-before-after-2026-11-04.png` shows the canvas fitted, at 25% and at 165%, with close-ups and a hovered slot.

This is the first part of the builder batch. The brief goes in three: the canvas, the properties panel, and the frame (header, media panel, footer, Fit names, History). The canvas comes first, as you asked, and in two parts. This part is the chrome and the selection. The guides, drop targets, marquee, the empty slot's outline and broken media come next.

## 1. Measured, then built

Your figures held, slightly generous. At the fitted 63% a toolbar button was 13.8px with an 8.8px icon, the chip's line 11.7px, and a corner handle 5px. Zoomed out to 50% or a little below, the toolbar's targets were 9 to 10px across.

**The toolbar, the chip, the handles, the index and lock badges, the rotate handle and the live size readout are now the same size on screen at every zoom.** Measured at the fitted 63% and at 165%, a toolbar button is 22px with a 14px icon, the badge 18px, the rotate handle 22px and a corner dot 8px, and the 25% capture draws them the same. A browser test checks the sizes at two zooms, and the tap walk now holds the toolbar to 24px at 50%, as you asked.

**How it's drawn.** The handles belong to the library that resizes the slot, so drawing them in a layer outside the zoom would mean rebuilding its resizing. Instead each piece of chrome is scaled against the zoom where it sits, which gives the same result on screen and keeps the handles working.

**The chip hangs above the artboard,** out of the layout, so zooming never changes the layout's size. In the layout at screen size, it stopped every zoom animation part way. When the artboard fits by its height, in a short window, the fit now leaves the chip room above it. When it fits by its width, as at 1440 × 900, the artboard stays centred as you approved it.

## 2. The selection

- **The ring is drawn as the focus ring is,** with `focusHalo` inside, the 2px `primaryStroke` core, and `focusHalo` outside, out to 6px, at screen scale. It was Mantine's blue at 1.5px on screen when fitted, with a glow.
- **Corner handles are 8px dots of `surface` with a 1.5px `primaryStroke` edge,** each in a 24px target. The edges' resize strips are 8px on screen.
- **The rotate handle is a handle:** a 22px `surface` disc with the same edge, its glyph in `text`, in a 24px target.
- **The selected slot's index badge is `primaryFill` with `primaryOnFill` figures.** An unselected slot's badge keeps its dark ground.
- **An unselected slot under the pointer** shows a 1px `primaryStroke` outline and no halo.

No Mantine blue is left in a slot.

## 3. Two questions

1. **Corner dots on a selected or hovered slot only.** Before, every slot showed faint dark dots at its corners. Now the dots show on the selected slot and on a slot under the pointer, and the corners of other slots still resize when dragged, without a visible dot. The brief didn't say which slots show them. Is this right?
2. **The ring's weight.** Built as the focus ring is, the halo, core and halo together make a 6px band, and around an empty slot on the dark canvas it reads as a bold light frame (the sheet's close-ups). It does what it is for over a photo. Do you want it as built, or the core at the slot's edge with the halo only outside, which would be 4px?
