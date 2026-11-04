# The builder's header: one primary

**2026-11-04.** The first part of the builder's third batch, from the builder pass §4.8 (`designer-builder-pass-2026-11-03.md`) and your history ruling (`designer-answers-retry-and-auth-2026-11-03.md`). `builder-header-before-after-2026-11-04.png` shows the bar on dark, on light and in preview. `builder-history-menu-before-after-2026-11-04.png` shows the history list and the Edit menu.

## Built

**Save is the bar's one primary.** The menu triggers, Undo, Redo, and the history and Preview icons are `text` with the subtle hover. Close is the neutral default button. Your rule 16 revision was already in, so a disabled Redo shows only the disabled ink.

**The unsaved dot** paints the `warning` role's text rung and says "Unsaved changes", as its accessible name and in a tooltip. Measured from the painted pixels, it is 7.83:1 on the dark header and 6.25:1 on the light one. Mantine's yellow measured 1.53:1 on that light header, close to your 1.56:1.

**Delete and Clear guides are neutral in the menus,** by rule 22. Undo restores deleted slots, and cleared guides in one step, and tests hold both.

**History's rows take the select list's selected treatment.** The current entry has the 3px `primaryStroke` rail and `primary-text`, and is announced as the current step. Undone entries were faded to 45%, which took their text under 4.5:1; their labels are `textMuted` now. The bin on "Initial state" is gone, and the row keeps its name, "Jump to initial state".

## One question

**Preview's on state.** In preview the eye was filled teal, a second filled primary beside Save. I made it the primary wash instead, the selected treatment, where the icon keeps its teal under the icon exception. At rest it is neutral like the rest of the bar. In the capture it reads as on, but quietly. Is that the on state you want, or should Preview stay neutral in both states and leave the mode to its icon and its name, "Exit preview"?

## Next

The media panel with your Media row, then the footer and Fit's names, then the Layers and dock tab keyboard.
