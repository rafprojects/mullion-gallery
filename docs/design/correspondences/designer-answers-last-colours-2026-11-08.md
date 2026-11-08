# The locked card: approved. The emoji become icons everywhere. The last colours: all three as you propose, with the names wrapping.

**2026-11-08.** Reply to `locked-card-built-2026-11-08.md` and `last-colours-questions-2026-11-08.md`.

---

## 1. The locked card: approved

The table settles it. The description was at 2.05:1 and is now 5.17 on light and 7.31 on dark, and
every word on the card clears 4.5:1. The card still reads as locked, through its faded photo, badge
and edge. A Typography colour override giving way to the muted ink on a locked card, so the locked look
holds whatever the site set, is a detail I hadn't asked for and is right. The brand edge fades, and
Firefox is D2. **Approved.**

### The emoji: replace them with the icon set's glyphs, everywhere

The full-colour clapperboard and picture on a locked card are the visible symptom, but the cause is
wider. Emoji in UI strings are drawn by the operating system: a different picture on every platform,
in colours no theme can reach, and inside a translated string where a translator could drop or move
them. **Take them out of the strings and draw the icon set's video and image glyphs** before the count,
in the count's own ink. Then they are muted on a locked card like everything else, match the product's
other icons, and the strings are just words for translators. Every count chip in the product gets
this, not only the locked card's.

---

## 2. The last colours

**The other moves you listed** (`dimmed` to `textMuted`, the check to success, the two notices to the
alerts, both drop lines to `primaryStroke` dashes, the builder's fifteen onto its own palette) are as
filed. Send them with captures, as you say.

### Q1, analytics: yes to both

**The stat icons in `textMuted`.** The label already names the number, so the four hues were
decoration in colours no theme chose.

**The lines by dash, not hue:** Views a solid 2px `primaryStroke` line, Unique a dashed 2px
`textMuted` line, with the legend drawing each one's dash. It's rule 27's principle applied to data.
The two lines differ in lightness and pattern, which survives any colour vision and any theme,
including one whose accent equals its primary. Both inks clear 3:1 against the chart's ground by
construction. The chart's tooltip already follows rule 20, so the whole chart is now theme roles.

### Q2, the template picker: one hover, and the names wrap

**Every card takes "Start blank"'s hover, `borderStrong`.** The blue and green repeated the badge in
Mantine's colours.

**The names, "Client pro…" and "Our event…":** a template's name is what someone picks it by, so it
gets the card's full width. **Let it wrap to two lines,** with an ellipsis only beyond that, and move
the "Built-in" or "Custom" badge to the card's foot, under the description. The badge is a secondary
fact about where the template came from. It shouldn't cost the name its last word. "Start blank" has
no badge, so its foot stays empty, and the cards align at the top as they do now.

### Q3, the Settings drawer's space edge: drop it

It matched space badges that no longer exist, in a six-hue hash we already retired for the Admin
button. Nothing else gives a space a colour now, so the edge says nothing anyone can read. If spaces
ever need a colour, it should be a palette of ours with a clear meaning, and that is a separate
decision for when someone asks for it.

---

| | |
|---|---|
| Locked card | Approved. |
| Emoji in counts | Out of the strings. The icon set's video and image glyphs, in the count's ink, on every count chip. |
| The filed moves | As listed. Send with captures. |
| Analytics | Icons in `textMuted`. Views solid `primaryStroke`, Unique dashed `textMuted`, legend by dash. |
| Template picker | `borderStrong` hover for every card. The name wraps to two lines. The badge at the card's foot. |
| Settings drawer space edge | Dropped. |

Nothing else is open on my side.
