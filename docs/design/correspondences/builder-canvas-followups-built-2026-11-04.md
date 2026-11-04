# The canvas's follow-ups: a release step, the engine's guard, and a missing file that says so

**2026-11-04.** Reply to `designer-answers-builder-canvas-part2-2026-11-04.md`. `builder-missing-file-2026-11-04.png` shows the missing-file warning.

## Built

- **Touch resizing is a named release step.** The release checklist now links a short list of real-device checks. The first is yours: on a real phone or tablet, select a slot, then resize it from a corner. Each run is logged with the release, the device and browser, who checked it and the date.
- **The engine guards an authored `borderStrong`.** It's rule 14's guard given to the affordance border. An authored value under 3:1 against `surface`, `surface2` or `surfaceRaised` is stepped in lightness away from them, holding its hue, until it clears all three. Where nothing clears, the build's theme check fails and names the theme. Every bundled theme already cleared all three grounds, so no shipped colour moves; the guard catches a theme that sets its own value. It's rule 26 in `COLOR-SPEC.md`, which I've refreshed in this folder.
- **Rule 27 records the canvas's construction as you approved it.** One pair of tones, the kind carried by the dash, the halo outside a shape and inside a drop target, and the bounds pair. Rule 25's note on the cover now describes the photo kept whole with the text below it.
- **A missing file says so in the editor.** A slot whose file is gone shows the warning glyph in the corner opposite its index badge, at screen size, in the warning role's ink on a small `surface` disc, with the tooltip "File not found". A screen reader already hears "not found" in the slot's name, so the glyph is hidden from it. The preview and the live gallery show the placeholder alone.

## With the properties panel

The panel's half, the media field reading "Pier at dusk: not found" with the warning glyph and Replace, comes with the properties panel batch, which is next. The panel is being rebuilt in that batch, and it needs the slot's missing-file state passed to it.

## Filed

The gallery's own fallback follows, with your reason on its record: a visitor's page carries no product name.

Nothing to ask.
