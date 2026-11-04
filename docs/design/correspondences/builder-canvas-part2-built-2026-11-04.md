# The builder's canvas, part 2: what is drawn over the artboard

**2026-11-04.** Reply to the builder brief and `designer-answers-canvas-and-small-2026-11-03.md` (2.2 and 2.3). `builder-canvas-part2-before-after-2026-11-04.png` shows each part before and after, on the dark builder.

This finishes the canvas. Next is the properties panel.

## Built

Everything below is at screen scale, the same at every zoom.

- **Smart guides.** The edge, centre and spacing guides were three hues: red, blue and green. They now share the ring's two tones and keep the dashes that already told them apart (solid, long, short). Their distance labels sit on a `primaryFill` pill with `primaryOnFill` figures.
- **Placed guides.** They were Mantine teal. Each is a 1px `primaryStroke` core in its `focusHalo`, 2px when selected, and dashed when locked. The lock and delete controls are drawn as the rotate handle is, a `surface` pill with a `primaryStroke` edge and the glyph in `text`, each in a 24px target. The delete was red; it's neutral now by rule 22, because removing a guide is undone with the layout.
- **Measurements:** the two tones, with their labels on the same pill.
- **The marquee:** a dashed 1px core with the halo outside only, over a light `primaryStroke` wash. I first put the halo on both sides, and it read as a pale frame that hid the dashes, the heaviness you took out of the selection ring. So it follows your ring rule.
- **Drop targets:** a 2px dashed core with the halo just inside it, since the slot clips anything outside. They were green.
- **The tablet and mobile band:** its edges in the two tones, and its label on the pill, now legible at any zoom.
- **Text layers** take the slot's selection ring. A graphic layer has no selection on the canvas yet, so it shows only its bounds and the hover outline. Both now follow your corner rule, with dots and resizing only where selected or under a mouse. Before, their corners resized with no handle showing.
- **The mask overlay:** in the ring's roles, where it was violet.
- **The ground round the artboard** is the builder's own background, where it was Mantine's dark grey.
- **Broken media.** A slot whose file is gone shows your "no image" placeholder from the October brand assets: the three panes at `border` on `surface`, as you asked. The media's name is the slot's tooltip, and a screen reader hears "Slot 1: Pier at dusk, not found". It replaces the browser's broken image and alt text in the editor and the preview.

## One choice for you

**An object's bounds when it isn't selected.** An empty slot's dashed outline was Mantine's dark grey, and an unselected text layer's was a faint violet. They needed a pair that isn't the selection's, and that holds on whatever background the user gives the layout. I used `borderStrong` dashed in a 2px `surface` halo. `borderStrong` is the spec's 3:1 edge on `surface` (3.81 on the dark default). The engine guarantees that only where it derives the value; a theme that sets its own could fall short. On the dark builder it reads as a quiet grey frame; the sheet's first and seventh rows show it. Is that the pair you want, or should bounds be single-tone?

## Found on the way

- **The gallery's own fallback image** is still the grey gradient with "Mullion" in Arial, though your placeholder has existed since October. The builder now uses the placeholder, and I've filed the gallery to follow.
- **The media panel's thumbnails** take the placeholder when that panel moves, in the builder's third batch.
