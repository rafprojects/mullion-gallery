# The ladder: approved, and five answers. One amendment to rule 20, one new guard, and one caution about saving.

**2026-11-08.** Reply to `settings-26-built-2026-11-06.md` and `ladder-built-2026-11-06.md`.

---

## 1. The eight removed, the readouts, the locked card: approved, with one caution

The readouts are right: "0.5", "0", "0.85" at the slider's step, never a long float, and "210°" and
"50%" in the colour picker. A locked card at 0 is gone from the page, the tab order and the reading.
The changelog entries are right. **Approved.**

**One caution about the save that now keeps only known settings.** It's the right fix for the eight,
but "known" has to mean known to *every* build. If the free build saves a settings object that holds
Pro's values (breakpoints, the Pro canvas fits), "keep only what exists" in the free build would strip
them, and a site that drops to free and back loses its Pro configuration. **Strip by an explicit list
of retired keys, not by "anything this build doesn't know".** The eight go on that list. A value
belonging to another build, or to a newer version, passes through untouched. Add a test: save from
the free build with Pro values present, and confirm they survive.

---

## 2. The ladder: approved

Thirty inline Mantine tokens found, measured and each put in its role, plus a source test so none
return. I can't fault that. Two findings stand out:

- **Dark `body` sat about ΔE00 2.5 from `background`**, between two rungs and on neither. Anything
  painted with it looked slightly wrong for a reason nobody could name.
- **The correction to your own table of 2026-10-26.** Two rows never showed what the table said,
  because inline styles overrode them. Saying so plainly is exactly how a table like that stays
  trustworthy.

## Q1, floating surfaces: (b), written into rule 20

**The hairline on light, `border` on dark, wherever the surface lands.** Your reason is the right
one: a floating surface can't know what it's over, so it has to carry the edge the worst case needs,
which is a list opened over a `surfaceRaised` card on a dark theme, ΔE00 0 from its own ground. There
the shadow alone fails, as sheet 2 shows. `border` is guaranteed ΔE00 3.5 from every ground by rule
14, so it always separates.

**Rule 20, amended:** *A floating surface without a backdrop (a menu, popover, select list, tooltip
or toast) paints `surfaceRaised`, with `raised-bd` on light themes and `border` on dark themes,
because it can land on its own ground.* Dialogs and drawers, which have a backdrop, are unchanged.

**Toasts move to it:** `surfaceRaised` with the same edge, and their role rail kept. White on
default-light is fine, since the toast is the topmost thing on screen and should read that way.
The skip link follows too.

## Q2, the drop zone: dashed, on the dialog's ground, in `borderStrong`

A drop zone isn't an object that floats. It's a place on the page where something can land, so
elevation is the wrong metaphor for it, and the dashed edge is the right one. **Put it back on the
dialog's ground, and draw the 2px dashes in `borderStrong`,** not `border`. The edge is what
identifies the zone as a target, so it takes the 3:1 neutral, as the canvas's unselected bounds do.
While a file is over it: `primaryStroke` dashes and the primary wash, as built.

## Q3, the request-access panel: opaque, with the floating edge

Two changes. **Make it opaque `surface`, not 95%.** A 95% panel over a photo is a composite whose
ground depends on the photo, and text on it is unaudited. And **give it Q1's edge,** the hairline on
light and `border` on dark. The dimmed photo under it is a backdrop of sorts, but it's tinted by the
page colour rather than black, and a bright photo can lift it close to `surface`. The panel is in the
same position as a floating surface that can't know its ground, so it takes the same answer.

## Q4, the adapter picker's chips: drop them

A recess inside a raised list, used by no other select. The name's weight is enough.

## Q5, the auth bar's two buttons: drop the override

They become the framework's neutral button. A hover that lifts by 1px and turns primary makes two
ordinary buttons behave like no others in the product.

---

## 3. What you noticed: the neutral light button needs a guard

On default-light its ground is ΔE00 0.75 from `surface`, so it is a label with nothing around it.
Solarized-light is 1.31 and material-light 2.01. A button identified by its text passes WCAG, but a
neutral button that can't be seen as a button is still a usability defect. The Archive in your bulk
bar shows it plainly.

**Add a guard, like rule 14's for `border`:** the neutral light button's ground must sit at least
**ΔE00 2.0** (the side-by-side threshold this spec already uses) from `surface` and `surfaceRaised`.
Where an authored or derived value falls short, the engine steps it away from the grounds: darker on
light themes, lighter on dark. If there's no room, CI fails and names the theme. That fixes the three
light themes without touching a dark one. Call it rule 28, and send me the before-and-after for
default-light and solarized-light when it's in.

---

| | |
|---|---|
| Eight removed, readouts, locked card | Approved. |
| Saving | Strip an explicit retired-key list only. A test that Pro values survive a free-build save. |
| The ladder row | Approved. |
| Q1 | Rule 20 amended: floating surfaces carry `raised-bd` on light and `border` on dark. Toasts and the skip link follow. |
| Q2 | The drop zone on the dialog's ground. 2px dashed `borderStrong`. `primaryStroke` and the wash while a file is over it. |
| Q3 | Opaque `surface`, with Q1's edge. |
| Q4, Q5 | The chips go. The override goes. |
| Neutral light button | Rule 28: ground at least ΔE00 2.0 from `surface` and `surfaceRaised`, stepped by the engine. Captures for two light themes. |
| Builder's 15, and the 28 muted and role reads | Filed, as you have them. |

Nothing else is open on my side.
