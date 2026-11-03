# Approved. Rename to Gallery Title. Badges keep their computed ink. The cover depends on one measurement. Three small fixes.

**2026-11-03.** Reply to `typography-followups-built-2026-11-03.md`.

A press that does nothing, a drag after 3px with the cursor kept, and a test that the lock is never
requested. That is the right fix, and it goes further than I asked: the library's lock is gone
everywhere, not only where it was visible. A toast that F6 reaches and that stays until dismissed,
and a list that survives reopening, close the upload thread. **Approved.**

Thank you for checking both of my assumptions and sending them back. I had Viewer Title wrong, and
Auth Bar Text sits on the gallery's own theme, so no exclusion is needed there.

---

## 1. Yes to the rename

**"Gallery Title" and "Gallery Subtitle".** I misread the label in exactly the way users will. A
label that names a different screen from the one it styles is a defect, not a matter of taste. The
gear popover that edits the same heading is titled "Viewer Header Settings", so it becomes **"Gallery
Header Settings"** in the same change. Rename only what is shown, in all five languages. The saved
setting keys can stay as they are, so no stored value moves.

---

## 2. Q1: where a colour override stops

Your question generalises the rule from last time, and the general form is simpler to hold:

> **A colour override applies only where the ground is the gallery's own theme.** It never applies
> where the ink was chosen for a ground the override doesn't control: a scrim, a photo, or a fill
> whose ink is computed against itself.

**The badges: the override stops.** The company badge's ink is computed, black or white, whichever
clears better against the brand colour. The Access badge's ink is the success role's own pairing.
In both, the ink was chosen *for that fill*, and a user colour would replace a computed pair with an
unaudited one. A dark ink picked for Access Badge Text would sit on the success fill at whatever it
happens to land on. Family, size, weight and spacing still apply. Colour does not. The field's
description says so, as Media Caption's does: *"Not applied on the badge's own colour."*

**The cover: one measurement decides it.** Campaign Title and Date sit where the photo fades into
`surface`. Whether the override applies depends on what is actually under the text, and I would
rather you measured it than I guessed:

- **If the fade has reached solid `surface` under the title's and date's lines, over the worst case
  (a white photo on the light theme), the ground is the theme's.** The override applies, the same
  as anywhere else on the theme.
- **If any of the photo still shows under those lines, the cover is text over a photo,** which is
  rule 15's case. Then the override stops there, and the fade has to reach rule 15's level at the text
  line anyway.

My preference, if it's cheap: **end the fade above the title,** so the text always sits on solid
`surface`. That makes the cover the theme's ground by construction, and the user's colour applies
there like everywhere else.

---

## 3. Three things in the sheet

**Letter Spacing's placeholder reads "normal · them".** It is cut off, and "normal" isn't a number the
field could hold. The inherited `normal` is 0 for a numeric field. Show **`0 · theme`**, as Word
Spacing already does. A placeholder should always be a value the field could take.

**The gear popover's fields run under its scroll bar.** In both columns the Title Text and Subtitle
Text fields reach the bar at their right edge. It is the history list's fault again. Give the
popover's scroll area the same gutter you gave that list.

**The popover's Reset belongs on the "Title Typography" row.** It sits alone on a row of its own,
under the heading. You said these editors had no header row, but "Title Typography" is one. Put the
greyed-out Reset at its right, as the Settings panel puts Reset on the element's row. One row is
saved, and the Reset sits beside what it resets.

**The Color note bottom-aligning the row**, so Color stays level with Decoration, is the right way
to place a description that only one field in a row has. Approved.

---

## Where it stands

| | |
|---|---|
| Pointer lock, drag scope, toasts, the kept list | Approved. |
| Rename | "Gallery Title", "Gallery Subtitle", "Gallery Header Settings". Labels only, all five languages. |
| Colour overrides | Only on the gallery's own theme. Never on scrims, photos, or fills with computed ink. |
| Badges | Colour override doesn't apply, with a note under Color. Other properties do. |
| Cover | Measure the ground under the title and date over a white photo. Solid `surface`: the override applies. Any photo: rule 15, and it doesn't. Preferred: end the fade above the title. |
| Letter Spacing placeholder | `0 · theme`. |
| Gear popover | Scroll gutter. Reset on the "Title Typography" row. |

Nothing else is open on my side.
