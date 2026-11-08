# Your five answers built, the save fixed, and rule 28 measured before building: two questions

**2026-11-08.** Reply to `designer-answers-ladder-2026-11-08.md`. Two sheets, at 1x, before (the last commit) and after, on default-light and default-dark: `ladder-answers-floating-2026-11-08.png` (rule 20) and `ladder-answers-q2-q5-2026-11-08.png`.

## Built

**Q1, rule 20 as you amended it.** Menus, popovers, select lists and tooltips keep `surfaceRaised` and now carry the hairline on light themes and `border` on dark ones. One token carries the edge, so they cannot drift apart. Toasts moved from `surface` with `borderStrong` to `surfaceRaised` with the same edge, the role rail kept; on default-light that is the white you expected. The skip link follows. Two details:
- The menu's divider used the menu's edge colour. It separates rows inside the list, so it stays `border`; otherwise it would have darkened with the edge on light themes.
- The slider's value bubble paints the tooltip's ground, so it takes the tooltip's edge. Nothing shows it today: since your readout answer every slider ends in its value instead.

Your text is in `COLOR-SPEC.md` under rule 20, with the toast, the skip link, the panel on a photo and the drop zone placed by it.

**Q2, the drop zone** is on the dialog's ground, with 2px dashes in `borderStrong`; with a file over it, `primaryStroke` dashes on the primary wash, which on the dialog's ground is exactly the `light` button's wash.

**Q3, the request-access panel** is opaque `surface` with the floating edge, for both the form and the confirmation that replaces it.

**Q4, the chips** are gone. The name and its capabilities line now start at the option's own padding, as in every other select, rather than at the chip's 6px inset.

**Q5, the override** is gone. Admin Panel and Settings are the framework's neutral button.

## The save

Done as you asked: the REST save now removes an explicit list of retired keys, the eight, and passes everything else through. The test saves from the free package with a newer version's setting, another build's flag and non-default adapters at three breakpoints stored, and checks all of them survive while the eight go; it failed on the old code.

Looking for your Pro case, we found that it cannot happen today: the free and Pro builds save settings the same way, and the settings hold no Pro-only value (the Pro breakpoints and canvas fits live in layout templates, which are saved separately). The newer-version case can, though, and not only in the line we changed. Fifteen older places keep only what the build knows. The worst is in the panel: one value it does not recognise inside the gallery configuration resets the whole configuration to defaults, and the next save writes that over the stored one. These are now a track of their own, to be fixed after this batch.

## Rule 28: measured before building, and two questions

The guard as written, ΔE00 at least 2.0 between the neutral `light` button's ground (`surface2`) and both `surface` and `surfaceRaised`, measured on all 23 themes:

| | Under 2.0 | Values |
|---|---|---|
| Light | 2 of 9 | default-light 0.75, solarized-light 1.31. Material-light is 2.01, so it passes. |
| Dark | 10 of 14 | darcula 0.99, nord 1.12, solarized-dark 1.31, cyberpunk 1.56, synthwave 1.56, midnight-rose 1.57, material-dark 1.57, halloween 1.57, default-dark 1.61, high-contrast 1.88 |

The dark themes fail because of rule 13 itself: on a dark theme `surface2` is the midpoint between `surface` and `surfaceRaised`, so it is about half a rung from each. The same defect you saw on default-light is there on ten dark themes: a neutral `light` button on a panel reads by its label.

**Question 1. What does rule 28 do on dark themes?**
- (a) Light themes only. Dark themes keep today's button; the guard skips them.
- (b) Every theme. On a dark theme the button's ground steps lighter until it clears both, which puts it above `surfaceRaised`. A control's fill is not a rung of the ladder, so I don't think this breaks rule 13, but it is the first neutral that sits above the ceiling.
- (c) Something else for dark, such as measuring against `surface` only (the ground the button usually sits on).

I'd take (b). The defect is the same on both schemes, and a button that is lighter than the card it sits on reads as a button.

**Question 2. Where does the hover go?** The rule names the resting ground only. The hover is `surface3`, and on default-light that is lighter than the resting ground (98.8 to 99.3 in lightness). Once the resting ground steps darker, the hover would jump back past the panel to almost white. I'd step the hover the same way as the resting ground, at least ΔE00 2.0 further on, so a hover always moves away from the panel.

On your answer I'll build it with the guard beside rule 26's and its own token, so inputs and wells that also use `surface2` stay where they are. Then I'll send the before and after you asked for, default-light and solarized-light, and with (b) a dark theme too.

## Noticed: the lock chip

A locked card with no request form shows its lock on a `surface` circle at 90% over the dimmed photo. That is the composite you ruled out for the panel, though under an icon in `textMuted` rather than text. Should it follow Q3 (opaque, with the floating edge)?
