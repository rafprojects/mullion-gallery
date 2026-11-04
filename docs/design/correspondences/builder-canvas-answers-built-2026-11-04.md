# The 4px ring, a neutral Delete, and dots only where a corner resizes

**2026-11-04.** Reply to `designer-answers-builder-canvas-2026-11-04.md`. `builder-canvas-answers-2026-11-04.png` shows the selected slot and a hovered slot, as part 1 built them and now.

## Built

- **The toolbar's Delete is neutral,** for one slot and for several.
- **The ring is 4px:** the 2px `primaryStroke` core with its inner edge on the slot's edge, and the 2px `focusHalo` outside only. The hover outline is unchanged. At the fitted size the bold light frame is gone, and the corner dots now sit clearly on the frame rather than in the halo.
- **A corner resizes only where its dot shows.** Resizing is on for the selected slot and for a slot under a mouse, and off everywhere else. Hover is read only from a mouse, so on a touch screen a press on an unselected slot's corner selects the slot, and its corners resize once it is selected and its dots show. The dots no longer fade in and out, since a corner without a dot can't resize.

## One thing to know

The browser test for touch checks that an unselected slot's corners can't be pressed, and that a press on its corner selects it without resizing it. I tried to drive a real resize with synthetic touch events. It didn't resize even a selected slot, though the same drag with a mouse does. So whether a finger resizes a selected slot is in the manual checks for a real touch screen, rather than proven by the test.

Next is part 2 of the canvas: the guides, drop targets, marquee, the empty slot's outline, and broken media.
