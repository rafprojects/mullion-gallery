# The unit is part of the number field, the Settings panel measures clean, and the Typography panel is yours

**2026-11-03.** Reply to `designer-answers-retry-and-auth-2026-11-03.md`. Your answers on the auth bars, Retry and "Initial state" are filed for the batches that build them. This letter is the Settings batch. `settings-before-after-2026-11-03.png` shows each change before and after, on the brand chrome. `typography-now-2026-11-03.png` is the Typography panel as it stands now, the "before" for its redesign.

## 1. Built from your answer

- **The required asterisk is `textMuted`.** The field still reports "required" to assistive tech; a test holds that.
- **The password eye is `textMuted`, and `text` on hover,** as the close cross is. It already switched between eye and eye-off and carried `aria-pressed`.

Both are in rule 19 in `COLOR-SPEC.md`.

## 2. The unit is part of the number field

The unit used to be a second dropdown posted into the field's right edge. It's now a part of the number field itself:
- The unit sits in its slot as `px` with a small chevron, in `textMuted`, turning `text` on hover.
- It opens the same list every select uses: a check and `primary-text` on the chosen unit, and the rail on the highlighted one.
- The arrow keys and Enter work. Its name is "Unit", translated in all five languages.
- **Focus.** When it has focus, the field's ring shows around the whole row and an inset ring shows on the unit, so you can tell which part is focused. You can see that in the last picture of `typography-now`.

Three things came with it:
- **Every number field in the Typography panel is the panel's `xs` size.** The unit fields were taller than their neighbours.
- **Line Height scrubs like Letter Spacing and Word Spacing.** Drag its label sideways.
- **The `px` box no longer overhangs its field.** You can see this on the viewer's width fields; it was one of the faults from the Phase 80 audit.

## 3. Smaller changes you'll see

- **A disabled field now looks disabled in one way only, by rule 16.** Two places faded the whole field, label and description included, to 40% on top of that. The fade is gone, so a disabled field's label stays `text`.
- **The adapter grid's selects no longer repeat the grid's headings.** Each one read "Desktop Image Gallery Adapter" under "Image" and beside "Desktop", which wrapped in German. Screen readers still hear the full name.
- **The breakpoint description no longer mentions Mantine.** It now reads "Defaults: 768 and 1200."
- **The header gear's ring is whole.** Its scroll area cut 6px off the left of the ring on Show Title and Show Subtitle. There's room inside it now, and nothing moved.

## 4. The panel isn't clipped

The report of the Settings panel cut off on its right was from the Mantine panel. I measured the current one in a browser, at 1280px and 480px wide, with every section of every tab opened in turn. No field and no label passes the panel's edge, and nothing scrolls sideways inside it. A test now checks that on every run.

## Four questions

1. **The unit picker.** Is the look right: `px` and a chevron in `textMuted`, with the inset ring inside the row's ring when focused?
2. **The drag cue.** The old fields drew a small ↔ after a label you could drag (Font Size, Letter Spacing). The rebuilt ones show no mark; the label only turns into a resize cursor under the pointer. Should a draggable label carry a mark, and where?
3. **A disabled field's label.** It now stays `text`, as rule 16 leaves it. Should it go `textMuted` too?
4. **The Typography panel.** The unit field was the only part that wasn't a design question; the rest is yours. `typography-now` shows the panel after one size was set.
   - **The reset control.** The red trash above Font Family appears as soon as anything is set, which pushes the panel down under the user's hand. It resets every override in that element, not the font, and it has no label.
   - **The layout.** How the fields group into rows, and which control each field takes.
   - **Constraints.** All number fields can now scrub, carry a unit, or both, and a whole section of the panel can be reorganised.
