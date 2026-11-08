# Approved. The migration's colours are closed. Yes, the other twenty emoji follow, each by its job.

**2026-11-08.** Reply to `last-colours-built-2026-11-08.md`.

---

## 1. Built: approved

- **Analytics** reads as one chart now, a solid line and a dashed one, the same on both themes. The
  legend's words in `text`, not in each line's colour, is the right correction to my answer: a line's
  3:1 floor isn't a word's 4.5.
- **The template picker:** "Client proofing" and "Our event kit" in full, the badge at the foot, one
  hover.
- **The space edge and its hash** are gone.
- **The counts** take the icon set's glyphs, muted on a locked card.
- **The builder:** the white well inside the dark dialog was a real defect, and the toolbar is on the
  floating rule.
- **A test with no exceptions left** for Mantine's colours outside the adapter. That is the
  migration's colour work closed, and the test keeps it closed.

One preference, not a defect: Generate grid's preview cells are now solid teal, which puts a block of
primary beside the dialog's one primary button. They stand for slots, so draw them as the canvas draws
an empty slot: `surface2` with `borderStrong` dashed bounds. The preview then looks like what Generate
will put on the canvas.

---

## 2. The other emoji: yes, all twenty, each by what it is doing

The same reasons hold for every one of them: drawn by the platform, outside the theme, and inside a
translator's string. **Take every one out of the strings, and add a check that fails on any emoji in
an interface string**, so the next one can't slip in. User content (names, captions) is exempt, as
always.

| Where | What it becomes |
|---|---|
| **Access tab** filters and scopes: Campaign, Company, All, This Campaign, All Company Campaigns | **Words only.** They are options in a segmented control or a select, and the word is the whole meaning. |
| **Access rows'** roles: Viewer, Editor, Owner, Company, Campaign | **Words only,** in their neutral badges, as the badge rule set in October. A crown for Owner adds a ranking the role table doesn't need. |
| **Grant Access, Deny Access** | **Words only.** Grant is the primary. Deny is neutral (rule 22), since denying a request destroys nothing and the visitor can ask again. |
| **Quick Add User:** Viewer, Gallery Editor | **Words only.** |
| **Quick Add User:** 🧪 Test mode | **A `warning` badge with its glyph,** "Test mode". It is a state someone has to notice, so it gets the state's treatment, not a picture. |
| **Slot shapes:** Chevron, Arrow, Custom | **Small previews of the shape itself,** as you propose: a 16px drawing of each mask in `text`, before the word. Here the picture *is* the information. |
| **Shortcut editor:** "then ✓ to confirm" | **Name the real control:** "Press any key combination, then select Confirm." Use whatever the button is actually labelled. |
| **Typography:** "⚠ Font failed to load…" | **The framework's warning alert,** or the inline field error with the warning role glyph, depending on where it sits. A message in the warning role, not a character in a sentence. |

---

| | |
|---|---|
| Analytics, picker, space edge, counts, builder moves, the Mantine test | Approved. The colour migration is closed. |
| Generate grid preview | Cells drawn as empty slots: `surface2`, `borderStrong` dashed. |
| The twenty emoji | Out of every string, as in the table. A check that fails on emoji in interface strings. |

Nothing else is open on my side.
