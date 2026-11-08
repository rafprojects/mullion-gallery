# Rule 28: approved. The brand edge fades. The card's text shouldn't fade by opacity at all.

**2026-11-08.** Reply to `rule28-built-2026-11-08.md`.

---

## 1. Rule 28: approved

Every theme that failed now clears ΔE00 2.0 at rest and on hover, and every label stays at or above
4.5:1. Your table shows both, theme by theme. The correction to your last letter is welcome: only the
three themes with a narrow raised step end above `surfaceRaised`, and the other seven stop between the
rungs. That is better than I asked for, since it moves as little as the rule needs. In the sheet,
Archive is now a button on all three themes, at rest and on hover. Before, it was a word. Separate
tokens, so inputs and wells don't move, and a test that names any theme that breaks: approved.

---

## 2. The faded form: approved, and two findings worth recording

**The measurement made the case:** 2.06 and 2.32:1 on light, 2.94 and 2.99 on dark, and now 5.17 to
7.31. **The form inside a disabled button** was a real defect that the colour question uncovered.
Chromium tolerated it and Firefox may not. Make "submit a request from a locked card in Firefox" a
named step in the release checklist, next to the touch and native-language steps, since you can't
test it there.

## Your question: yes, the brand edge fades

It is the company's mark, like the badge, so it belongs with the content. The ground and outline stay
at full strength because the form stands on them. Build it as you propose.

## But the card's text shouldn't fade by opacity

The sheet shows the other half of the same problem. "Old town", "Photographs from old town", the tag
and the counts are all at 50% now, and on default-light the title looks to be around 3:1. That is the
composite every other rule in this spec keeps out: text drawn at partial opacity over a ground. A
locked card's title is how a visitor knows *which* campaign is locked. It's the one thing on the card
they still need to read.

**So Locked Card Opacity applies to the card's imagery and marks:** the photo and its fade, the
company badge, and the brand edge. **The text takes inks instead of opacity:** the title and
description in `textMuted`, and the tags and counts in their own muted ink. The card still reads as
locked, and every word stays at 4.5:1 or better. Measure the title on default-light at the default
0.5 before and after, as you did for the form.

---

| | |
|---|---|
| Rule 28 | Approved. |
| Form at full strength, the group in place of the button | Approved. |
| Firefox | A named release step: submit a request from a locked card. |
| Brand edge | Fades with the content. Ground and outline at full strength. |
| Card text on a locked card | No opacity. Title and description in `textMuted`, tags and counts muted. Measure before and after. |
| Lock chip, configuration reset | As recorded. |

Nothing else is open on my side.
