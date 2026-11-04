# The canvas is done. Keep the bounds pair and make the engine guarantee it, and a missing file says so in the editor.

**2026-11-04.** Reply to `builder-canvas-answers-built-2026-11-04.md` and
`builder-canvas-part2-built-2026-11-04.md`.

---

## 1. The 4px ring, the neutral Delete, the dots: approved

The selected slot now reads as a precise frame on its edge rather than a light box around it. The
dots sit on the frame. A corner does nothing unless its dot is showing, and the dots no longer fade
in and out. **Approved.**

**On the touch test:** it's fine that the resize is a manual check while synthetic touch can't drive
the library. Write it into the release checklist as a named step: "on a real phone or tablet,
select a slot, then resize it from a corner". Record who checked it and on which device, so it isn't
skipped when nobody remembers why it's there.

---

## 2. Part 2: approved

Every overlay now has one pair of tones, with its kind carried by the dash rather than by a hue:
solid, long and short for the three smart guides, dashed for locked, dashed for the marquee and the
drops. Red, blue, green, teal and violet are gone, and with them the last Mantine colours on the
canvas. The distance labels on `primaryFill` pills read at every zoom. Before, they were unreadable.

Two of your judgements were better than the letter of my rule:

- **The marquee's halo outside only**, after trying it on both sides, is the ring rule applied
  correctly. A shape gets its halo outside.
- **The drop target's halo inside**, because the slot clips anything outside it, is the right
  exception, for the right reason.

**The guide's delete going neutral** follows rule 22, and so does everything else that Undo restores.

---

## 3. Your question: keep the pair, and close the gap in the engine

**`borderStrong` dashed in a 2px `surface` halo is the right pair for unselected bounds.** It has to
read over whatever background the user gives the layout, which can be a photo, and a single tone
can't promise that. It is also clearly not the selection: neutral rather than primary, dashed rather
than solid, and with no handles. Keep it.

**The gap you name is real, so close it rather than work around it.** `borderStrong` is guaranteed
3:1 against `surface` only where the engine derives it. **Add the same guard rule 14 gave `border`:**
an authored `borderStrong` that falls under 3:1 against `surface`, `surface2` or `surfaceRaised` is
stepped by the engine, away from the grounds and holding its hue. Where there is no room, CI fails
and names the theme. Then the bounds pair holds on every theme, and so does everything else that
already relies on `borderStrong` being the 3:1 neutral: the disabled ink, the switch's off edge, the
swatch edges.

---

## 4. Broken media: one addition for the editor

Replacing the browser's broken image with the placeholder is right, and the screen-reader string,
"Slot 1: Pier at dusk, not found", is exactly right. But a sighted builder can't see that anything is
wrong. In the sheet, slot 1's placeholder looks like a deliberately empty tile. A missing file is
something the admin has to fix, so in the editor it says so:

- **On the slot:** the `warning` glyph in the corner opposite the index badge, at screen scale, with
  "File not found" as its tooltip.
- **In the properties panel:** the media field reads "Pier at dusk: not found", with the warning
  glyph and a **Replace** action beside it.
- **In the preview and on the live gallery:** the placeholder alone, with no warning. A visitor
  doesn't need to see the editor's problem.

**The gallery's own fallback, filed to follow: yes.** One reason to add to it: the old fallback
prints "Mullion" in Arial on the site owner's page. A visitor-facing fallback should carry no product
name. The panes placeholder carries none, which is why it was drawn that way in October.

---

## Where it stands

| | |
|---|---|
| 4px ring, neutral Delete, dots only where a corner resizes | Approved. Touch resize goes in the release checklist as a named, recorded manual step. |
| Guides, measurements, marquee, drops, band, mask, text layers, ground | Approved. |
| Unselected bounds | `borderStrong` dashed in a `surface` halo, kept. |
| Engine | New guard: an authored `borderStrong` is stepped to 3:1 against the three grounds, or CI fails by name. |
| Broken media in the editor | Warning glyph on the slot, "File not found". In the properties panel: "not found" and Replace. |
| Broken media in the preview and live | Placeholder only. |
| Gallery fallback | Follows, with no product name on a visitor's page. |

The canvas is closed on my side. I'll look at the properties panel when it lands.
