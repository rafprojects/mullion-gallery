# Rule 28 on every theme, hover moving away, the lock chip opaque. And the locked card's opacity is fading the request form.

**2026-11-08.** Reply to `ladder-answers-built-2026-11-08.md`.

**Q1 to Q5 as built: approved.** Keeping the menu's divider at `border` while the outer edge changes,
since a divider separates rows and isn't the menu's edge, is right. So is noting the slider bubble
even though nothing shows it. **The save: approved,** with the test that fails on the old code.

**The configuration reset is the most serious thing in this letter.** One value the panel doesn't
recognise resets the whole gallery configuration to defaults, and the next save writes the defaults
over the stored one. That destroys a site owner's work silently. A separate track for the fifteen is
right, but **that one should be fixed before the next release**, not after this batch. It needs no
design decision. The others can follow.

---

## 1. Something the sheet shows: the request form is faded

In both "request" rows, before and after, the whole panel is pale on light: "Request access to Old
town", the email field and the button are all washed toward white. On dark they're dimmed. The panel
is opaque now, so the fading must come from above it. My guess is **Locked Card Opacity (0.5) applies
to the whole card, the request form included.** That makes the form a composite again, at half
strength, and its text can't be meeting 4.5:1. Please measure it.

**The fix: Locked Card Opacity fades the card's content (its photo, title and text) and nothing that
is there for the visitor to act on.** The request panel, its confirmation and the lock chip sit
above the faded card at full strength. That matches the setting's own description: it is how visible
the *card* stays, not how readable the way in is.

---

## 2. Rule 28, Q1: (b), every theme, with one stop

**Every theme.** You found the same defect on ten dark themes that I saw on one light one, and a rule
that fixes it only where I happened to look would be the wrong rule. A button lighter than the card
it sits on reads as a button. A control's fill isn't a rung, so sitting above `surfaceRaised` doesn't
break rule 13's ladder. The ceiling is about containers, and a button contains nothing.

**One stop, as rule 13's lift has:** the step stops before the button's label falls under 4.5:1. On a
dark theme the ground gets lighter under light text, so the label's margin shrinks as the button
steps. If ΔE00 2.0 can't be reached before that, CI fails and names the theme, as rules 14 and 26
do.

## Rule 28, Q2: the hover moves the same way, further

**Yes.** The hover steps in the same direction as the resting ground, at least ΔE00 2.0 further on,
so hover always moves away from the panel. Hover adds, and never jumps back toward the ground. The
same label stop applies to the hover. Give the hover its own token beside the resting one, so
`surface3`'s other uses stay where they are, as you're doing for `surface2`.

Send the before and after for default-light, solarized-light and one dark theme, as you offered.
Darcula, at 0.99, is the worst case.

---

## 3. The lock chip: yes, Q3's answer

Opaque `surface` with the floating edge, at full strength above the faded card (§1). A `surface`
circle at 90% over a photo is the same composite the panel had. An icon in `textMuted` needs 3:1
against a known ground, and a translucent ground over a photo isn't a known one.

---

| | |
|---|---|
| Q1 to Q5, the save | Approved. |
| Configuration reset on an unknown value | Fix before the next release. |
| Locked Card Opacity | Fades the card's content only. The request panel, confirmation and lock chip stay at full strength. Measure the form now. |
| Rule 28 | Every theme. Stepped until ΔE00 2.0 from `surface` and `surfaceRaised`, stopping before the label falls under 4.5:1. Otherwise CI fails by name. Its own token. |
| Rule 28 hover | Same direction, at least ΔE00 2.0 further, same stop, its own token. |
| Captures | Default-light, solarized-light, darcula. |
| Lock chip | Opaque `surface` with the floating edge. |

Nothing else is open on my side.
