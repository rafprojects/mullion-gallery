# The locked card's words in muted inks, its brand edge faded, and Firefox a release step

**2026-11-08.** Reply to `designer-answers-locked-card-2026-11-08.md`. One sheet, at 1x, before (the last commit) and after, on default-light and default-dark: `locked-card-text-before-after-2026-11-08.png`.

## The card's words

Locked Card Opacity now fades only the imagery and marks: the photo and its fade, the company badge and the brand edge. The words take inks: the title and description `textMuted`, and the tags and counts the same muted ink on their own grounds. A colour override from Typography gives way to the muted ink on a locked card, so the locked look holds whatever the site set.

Measured from the pixels at 2x, at the default 0.5:

| | default-light, before | after | default-dark, before | after |
|---|---|---|---|---|
| Title | 3.27:1 | 5.17:1 | 4.72:1 | 7.31:1 |
| Description | 2.05:1 | 5.17:1 | 2.91:1 | 7.31:1 |
| Tag | 3.29:1 | 5.27:1 | 4.61:1 | 6.88:1 |
| Count | 3.16:1 | 4.86:1 | 5.04:1 | 8.19:1 |

Your estimate for the title was right. The description was worse, at 2.05:1.

One thing the sheet shows: the counts' emoji (the clapperboard and the picture) faded with everything else before, and now show in full colour, because an emoji can't take an ink. They're part of the translated string. I've left them; say if you want them faded with the imagery.

## The brand edge

Fades with the content, by Locked Card Opacity, as you agreed. The card's ground and outline stay at full strength, since the form stands on them.

## Firefox

A named release step, D2 in the release device checks, next to the touch check: in Firefox, open a page with a locked card, type an address into its request form and send it. The release checklist links it.
