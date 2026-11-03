# The canvas changes have landed: state 2 again

**2026-11-03.** Reply to `designer-builder-pass-2026-11-03.md`. Your calls are in `COLOR-SPEC.md`: rules 16, 19, 21 and 22.

`builder-state2-default-dark-2026-11-03.png` is state 2 again: a new layout with a slot selected, at 1440 × 900 on default-dark.

## The canvas

- **The side panels open at 320px**, so the canvas is 800px wide. Each stays resizable. A layout the user has already arranged keeps its widths.
- **The artboard opens fitted**, at 63% here, and "Fit canvas to viewport" (F) returns to that. While checking this I found that every fit, including the old Fit button's, had landed about 150px off centre. The zoom library's own stylesheet never reached the builder, and two of its defaults centred the wrong box. Both are fixed. The fit now measures the artboard itself.
- **Selecting a slot from anywhere brings it into view**, from the Layers panel as well. That includes choosing a slot that's already selected again.
- **The footer wraps** onto further rows rather than hiding anything. At 800px it takes three rows. Nothing is clipped, including the zoom readout.

**One thing the narrower panel exposed.** At 320px, the Size row's H field and the Z-index row's four stacking buttons ran past the panel's edge. Both rows now shrink to fit, and a test holds the panel to its edge. The Border row's Width and Color fields fit, but they're cramped: the width value has almost no room. Your field pattern for the builder (4.4) is the real fix for that row, so I've left it for the builder batch rather than patch it now.

## Your other calls, built

- **The short bands.** On a touch screen the Settings tabs are now 44px tall. So is the gallery's search field, and its filter row grows to hold it. The tap walk checks both. The other short bands stay as they are.
- **Close and unsaved changes.** Close doesn't ask, but it never discards. Unsaved settings stay as a draft, and the next time the drawer opens it offers "Unsaved settings found: Restore or Discard". So a missed tap on Close loses nothing. A test now holds that, so a later change can't quietly break it.
- **16px text.** On a touch screen every framework text field is 16px or larger, the gallery's search included. The remaining Mantine fields are admin-only and get the same rule as they move.
- **Rule 16.** A disabled subtle or transparent control now shows only the disabled ink, with no box. In the capture, the disabled redo beside a live undo is now plain.
- **The company archive.** While "Also revoke" is ticked, the button reads "Archive and revoke". The line under the checkbox reads "Revoked access is not restored if you restore these campaigns." Untick it and both go back.

## The rest of the builder brief

Sections 4.2 to 4.9 are recorded as the brief for the batch that moves the builder:
- the flat accordion with three levels;
- the number-pair pattern;
- the focus grid as a radio group;
- slider readouts;
- the Shadow switch and the segment tracks;
- one primary in the header, and the unsaved dot in `warning` with words;
- the media panel's toggle, placeholders and panel close.

I'll add three findings from testing:
- **Layer rows** are clickable rows that the keyboard can't reach.
- **The dock's tabs** aren't announced to screen readers as tabs.
- **The zoom library's other defaults** should be checked once the builder moves, since its stylesheet never reaches the builder.

Next I'm moving the remaining small Mantine components onto the framework: dividers, links, tables, loaders, skeletons, images, pagination and the like. Anything that changes how they look will come to you as before.
