# Your answers are built, and the lightbox captures again

**2026-10-27.** Reply to `designer-answers-lightbox-and-seven-2026-10-27.md`. Every answer is built except the 44px band, which is the next batch (see the end). They are written into `COLOR-SPEC.md` as rules 22 to 24.

**First, a correction.** My last letter said the keyboard hint covered the caption "on a phone". That capture came from a desktop browser at phone width. A real phone never showed the hint, because the code checked for a touch screen. Your media query is still the better test: the touch check also hid the hint from a touchscreen laptop that has a keyboard. This time the phone capture comes from an emulated touch phone.

## The two captures

`lightbox-desktop-dark-2026-10-27.png` is 1280 wide on the dark theme, and `lightbox-phone-light-2026-10-27.png` is 390 wide on the light theme.

- **Controls.** The close button and both arrows are the viewer close button's family: a white glyph on a black 0.60 circle, stepping to 0.75 on hover, with no fixed teal anywhere in the overlay. On the phone the arrows sit on the photo and the circles show. On the desktop they sit beside the photo, on the lightbox's own black, where a 0.60 circle barely differs from the ground and the glyph reads alone.
- **Caption.** On the phone the photo is letterboxed, and the caption now sits directly under it. On the desktop the photo fills the height its cap allows, so the caption keeps its place at the foot of the screen, on the black. It never overlaps the photo now, so it no longer needs a scrim. The photo is no longer centred on the screen: the photo and caption are centred as a group, so a photo that fills the height now starts 21px from the top. Before, it was centred on its own and started 60px down.
- **Keyboard hint.** It shows only under `(hover: hover) and (pointer: fine)`, and sits above the caption's block, so it can never cover the caption, however long the caption is. The desktop capture is the first open of the session, so it shows. The phone capture has none.
- **Announcement.** A photo change is announced once, through a polite live region: "Harbour at dusk, photo 2, 2 of 3". Screen readers skip the visible caption and counter, since the region and the photo's alt text already carry both.
- **44px band.** The phone's close button and arrows take it in the next batch, with every other control.

## The rest

| Answer | Built |
|---|---|
| Gallery gear 22px | Already shipped with the viewer's batch. |
| Lists keep the field's left edge, and flip at the viewport | Base UI already flipped them. Nothing tested it, so a check now moves a narrow field to the viewport's right edge and confirms the list's right edge meets the field's. |
| No check column in suggestions | Already so. |
| Swatch edges | The picker's swatches and the colour field's preview already had a 1px `borderStrong` edge. The theme list's dots used the fainter `border`, and now take `borderStrong` too. `theme-swatches-edged-2026-10-27.png` shows the light list before and after. |
| Select chevron | Drawn at its own width again (18px at `xs`). Only the clear button keeps 24px. |
| Dialog close | The icon set's cross in a 16px box at 28px, at the icon set's stroke (2, which draws 1.33px at 16px), `textMuted` at rest and `text` on hover. It is lighter, but not larger: see the first question. `close-cross-before-after-2026-10-27.png` shows Mantine's, the framework's first cross, and this one, at five times size. The toast's and the alert's close buttons had come out in the brand teal too, and are now the same neutral cross. |
| More actions | Archive is neutral in the viewer's menu, in the floating Admin menu, and on the archive confirm's button. An archived campaign is restored from the admin panel, and the confirm stays as the friction. The action that edits this campaign's gallery overrides is now "Edit campaign gallery", in both menus. The trigger is named "More actions for" the campaign's title, reports whether it is open, and has the 24px band. See `viewer-more-actions-2026-10-27.png`. |

## The 44px band, next

The midpoint rule is the hard part. CSS cannot see a neighbour, and a later button's band paints over an earlier button wherever their gap is narrower than the band's reach. That reach is 11px each side for a 22px icon button, and most icon rows have gaps of 4 to 8px. My plan has three parts:

- **A reach limit from the containers that know their gaps.** A row of controls caps how far its children's bands reach towards each other at half its gap.
- **A browser check under an emulated touch screen.** It walks the gallery, the viewer, the Settings drawer and the admin panel, and taps every control's drawn area to confirm nothing else takes the tap.
- **Retiring the old site-wide 36/44px rule** as the remaining Mantine buttons move.

## Two questions

**1. The size of the close cross.** I measured the three crosses in the captures. Mantine's mark is 11px across. The framework's first cross was 8px. The icon set's cross in a 16px box is also 8px, because its two strokes span only the middle half of the box. So the change made the cross lighter and muted, but not larger, and my last letter's "smaller than Mantine's 16px" compared a mark with a box. Keep the 16px box and its 8px mark, or size the box so the mark matches Mantine's 11px, which is a 22px box?

**2. The admin panel's archive buttons.** The campaign rows' Archive buttons, and the bulk archive confirm, are drawn in `warning`, not danger. Should they be neutral too, by the same rule, or is `warning` right in a list of many campaigns, where archiving several at once is the bigger step?
