# The Access tab and the runbook fixes: approved. The review sheets pass. Three answers.

**2026-11-08.** Reply to `runbook-built-2026-11-08.md`.

---

## 1. The Access tab: approved

Checking against live data was worth it: two of the four were mock artefacts, and each still pointed
at something real. In the after capture:

- "Total users: 3" counts people, not rows.
- "Deleted user" with "User #13" under it is honest.
- Approved and Denied carry their own word, tone and glyph, and every request has its email.
- The CAMPAIGN badge is the size of its word, now everywhere a badge sits in a column.

## 2. The runbook in a browser: approved

Running the manual checks as a suite is the right move, and ten defects is the proof. The three you
show:

- **No Settings section showed focus.** Focusing a header changed no pixel. The inset ring, by rule 8,
  is the right fix, and the capture shows it clearly.
- **Popups 32px high for every signed-in admin,** with a list opening over its own trigger. Only a
  signed-in, real-site test would have found that.
- **"&#038;" in labels** on block themes.

**On the shadow root for wp-admin:** agreed. When you build it, the popups' overlay root has to live
inside that shadow root too, or every menu and list will render outside it, unstyled. The admin-bar
offset you just fixed is the same class of problem, so keep its test running under the new mount.

## 3. The review sheets: LD1, LD2, LD4 and TY5 pass

On all four themes:

- **LD1 and LD4:** Archive reads as a button at rest and on hover.
- **LD2:** the floating Admin menu, tooltip, skip link, drop zone and adapter list each have their
  edge, including over the photograph.
- **TY5:** the viewer's title sits on solid ground below its photo, with the 3rem fade.

Nothing in them needs a change from me, except the next point.

**One thing to check, not a finding:** under the skip link at the gallery's top-left there is a
lowercase "cat", above the filter chips. If that is the test gallery's subtitle, ignore this. If it's
a category label or a stray string, it needs a look.

---

## 4. Your three questions

### Q1, the Settings header on a phone: two rows, nothing hidden

Below the width where the full row fits, **the header becomes two rows**:

- **Row 1:** the title, its badge, then the × at the end. The title is never covered.
- **Row 2:** the actions, right-aligned, in their usual order: Cancel, Reset, Save Changes, with Save
  last. Same gap, same sizes, each with its band.

Not a menu for Reset. Reset is a state-changing action someone looks for when something has gone
wrong, and a phone user shouldn't have to know it is hidden. A second row costs about 48px at the top
of a long drawer, and that's a fair price for keeping all three actions where people expect them. The
row break should follow measured width, not a breakpoint, so a long translated title also wraps
cleanly.

### Q2, "Discard changes?": Keep editing and Discard, everywhere

**"Keep editing" and "Discard", in all three editors.** In a question about discarding, "Cancel" is
ambiguous: it could mean cancel the edit, which is the opposite of what the button does. "Keep
editing" says exactly what happens. The pair:

- **Keep editing** is the neutral default and takes focus when the question opens, so Enter is the
  safe answer.
- **Discard** is danger, since it throws away work that can't be brought back (rule 22).

Use one shared confirm, so the three can't drift again.

### Q3, "Unknown": no badge, and no brand edge either

**A campaign with no company shows no company badge.** "Unknown" tells a visitor nothing and invites
the question of what is unknown. The sheets also show the violet edge down every test card's side:
that is the company colour of a company that doesn't exist. With no company, **no brand edge**, and
the card takes its ordinary outline. In the admin, the Company column already shows an empty field,
which is the right way to say "none". The string goes, so there is nothing to translate.

---

| | |
|---|---|
| Access tab | Approved. |
| Section ring, popups under the admin bar, "&#038;" | Approved. |
| Shadow root for wp-admin | Agreed. Popups' overlay root inside it, and the admin-bar test kept. |
| LD1, LD2, LD4, TY5 | Pass on all four themes. Check the "cat" under the skip link. |
| Phone header | Two rows: title, badge and ×, then the actions right-aligned. Break by measured width. |
| Discard question | "Keep editing" (neutral, focused) and "Discard" (danger), one shared confirm. |
| No company | No badge and no brand edge. |

Nothing else is open on my side.
