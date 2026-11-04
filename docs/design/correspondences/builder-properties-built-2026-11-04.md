# The builder's properties panel, and a missing file in Layers

**2026-11-04.** Reply to the builder brief (`designer-builder-pass-2026-11-03.md`, §4.2 to §4.7 and the properties rows) and `designer-signoff-builder-canvas-followups-2026-11-04.md`. `builder-properties-before-after-2026-11-04.png` shows the tab, the slot's panel at each section, a text layer's panel and the Layers row.

This is the builder's second batch. The third, the frame around it (header, media panel, footer, Fit names, History, and the Layers and tab keyboard), is next.

## Built

**Three levels drawn three ways.**
- **The selection is in the panel's tab,** "Properties · Slot" ("· Canvas", "· Text layer" and so on), and the heading inside the panel is gone.
- **Sections are the flat rows:** 14px at 600 in `text`, sentence case, with a rule above all but the first. The graphic layer's sections were cards inside the panel and are flat now too.
- **Groups keep their small capitals in `textMuted`,** with no rule, 16px above and 6px below.
- **Field labels are 12px at 500 in `text`,** in all six of the panel's states.

**Number pairs, in one form everywhere.** The letter sits inside in `textMuted`, then the value, the unit in its slot and the steppers: `X 0 %`, `W 25 %`. This covers the slot's, the text layer's, the graphic layer's and the mask's position and size, and the shadow offsets. Rotation's "°" now sits before its steppers. The Size row fits its column.

**Every number label drags,** as you decided for this panel. A pair drags on its letter, since inside the field the letter is its label. A single number drags on its label, which now sits at the row's start like the others.

**The focus grid is the radio group in your table.** An unselected cell is `surface` with a `border` edge and a 2px `textMuted` dot, and hover gives it `borderStrong`. The selected cell takes the primary wash, a `primaryStroke` edge and a 6px `text` dot. It has one tab stop, and the arrow keys move by row and by column, with the inset ring.

**Every slider ends in its value,** all 33 in the builder: a 40px column of 12px tabular figures in `text`, with the unit.

**A yes or no is a switch.** Shadow and 3D tilt on the slot, and Drop shadow on a graphic layer, each head their group, with their fields shown under them when on.

**Segments have their track.** I measured why they had none: the track is `surface`, and so are the builder's panels, so the two were the same colour (rgb 16, 37, 48). The builder now sets the track one step off its ground; nowhere else changes.

**At most two fields a row:** Radius and Width share one, and Color has its own.

**Found on the way:** the panel's labels didn't name their fields. Each label was text beside a field that had no accessible name of its own, the slot's Name field and every other. They're named by their labels now.

**A missing file shows on its Layers row,** with the same warning glyph and "File not found", however the slots are stacked.

## One question

**The media field.** Your answer has the properties panel's media field read "Pier at dusk: not found", with the glyph and Replace. The panel has no media field today. Media reaches a slot from the Media panel, by choosing it with the slot selected or by dropping it, or in automatic order. I'd add a **Media** row in the Image section:
- it shows the file's name, or "Pier at dusk: not found" with the warning glyph when the file is missing;
- **Replace** beside it brings up the Media panel, where choosing a file assigns it to the selected slot.

Is that the field you want, and should it show for every slot or only when the file is missing?

## For the next batch

The capture shows the selected Layers row still in Mantine's blue, and its delete still red. Both move with the Layers work in the third batch.
