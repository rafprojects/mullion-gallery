# The Layers rows and the dock's tabs, by keyboard

**2026-11-05.** The last part of the builder's third batch: your Layers answer (`designer-answers-builder-properties-2026-11-04.md` §4) and the carried row for the Layers list and the dock's tabs by keyboard. It also replies to `designer-answers-arrange-2026-11-05.md`. Two sheets:
- `builder-layers-before-after-2026-11-05.png`: the Layers panel at rest and with the pointer on a row, with a group, a hidden layer (selected) and a locked one;
- `builder-layers-keyboard-2026-11-05.png`: a row and a dock tab focused from the keyboard.

## Built, from your answer

**A row's actions show on hover and on keyboard focus.** A hidden layer's eye and a locked layer's lock always show, and so does the missing-file glyph. With the actions away, the name has the row's width, so "Media L…" reads in full. On touch, the actions always show, as the asset tiles' do.

**The delete is neutral,** and so are the eye and the lock, which were teal and yellow when active. The glyph, crossed eye or closed lock, says the state.

**The selected row takes the rail and `primaryText`** on no ground of its own, as the history rows do. It was Mantine's blue ground, rail and name. A hidden layer's name is `textMuted`, where the whole row was faded to 45%. The group rows lose their blue rail, ground and icon.

**The rows fill the panel.** They were held to 220px in a 320px panel; the sheet's "before" shows the gap.

**The panel's toolbar is neutral too.** Add, text, mask, duplicate and delete were teal washes and a red one, against teal for Save and selection and rule 22.

## Built, by keyboard

**The rows are one tab stop.** Tab lands on the selected row, or the first, and one more Tab leaves the list. Before, every row's four buttons were tab stops, about forty for ten layers.
- The arrows move focus without selecting. Enter selects; with Control or Command it adds a slot to the selection, and with Shift it selects a range, as the clicks do.
- The right arrow reaches a row's buttons and the left arrow comes back. On a group they expand and collapse it.
- F2 renames, where only a double-click did.
- Space, L, F and B still hide, lock, raise and lower, now the focused row.
- Each row is named with its states, "Media Layer 3, Hidden", and reported as selected or not. A screen reader pass is on the manual runbook.

**The dock's tabs are tabs.** Each row of tabs is one tab stop on the chosen tab. The arrows, Home and End move focus, and Enter or Space chooses, as in Settings. Before, every tab was a tab stop, and Enter on one did nothing.

**Two focus slips are fixed, as you asked.** "Add Slot" in the Canvas view now puts focus in the new slot's Name field; it had fallen to the builder as a whole. If the Layout section is closed, focus stays on the Properties panel. After "Keep editing", focus goes back where it was, not to the layout's name field.

**Found on the way: a letter could still reach the builder from a menu.** In the last letter, N typed in an open Edit menu stopped adding a slot. The full test run found the other half: a click on Edit can leave focus on the button while the menu opens, and there N still added a slot, 5 times in 8. Keys there now belong to the menu too.

## Your Arrange answers, built

**Two distributes, by gap:** "Distribute horizontally" and "Distribute vertically", in Edit's Distribute submenu and the toolbar's menu. The by-centre pair is gone. The reason line and "Align and distribute" stay as approved.

## One question

**Guides by keyboard.** A guide's lock and delete appear only once a pointer has clicked the guide, and a keyboard can't select one at all. My proposal is that each guide becomes a slider on the canvas:
- one tab stop per guide;
- the arrows move it, as they nudge a slot;
- L locks it and Delete removes it;
- a screen reader hears "Vertical guide, 40%, locked".

The lock and delete buttons would stay for the pointer. Shall I build it that way?

## Next

The builder's third batch is built, and this part waits on your look.
