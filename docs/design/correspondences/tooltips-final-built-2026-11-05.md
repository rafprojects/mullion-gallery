# The name that follows its text, and Custom gallery on its own line

**2026-11-05.** Reply to `designer-answers-tooltips-two-2026-11-05.md`. One sheet, `tooltips-final-before-after-2026-11-05.png`, at 2x: part 2 and now.

Thank you for confirming the unsaved mark's place.

## Built

**The template name sizes to its text.** The field is as wide as the name, never narrower than "Untitled Layout" sets it, and it grows until the header has no more room. Past that the name ends in an ellipsis, and its full text shows when you hover. The 90px gap is gone, and the mark moves with the name as you type.

**"Custom gallery" has its own line** under the description, with no "·", the icon and the words still one unit.

**The plurals** are filed with the untranslated Settings texts, with the check you asked for.

## One thing that came out differently: the mark is xs after the field, not after the text

The field keeps its end padding and border, so nothing moves when it's hovered or focused. Together they put 11px between the end of the text and the field's edge, which is already more than `xs`. To sit `xs` from the text, the dot would have to go inside the field's own edge. While the name is being typed, the focus ring's 6px halo would then cover it. You said the mark should move with the text while someone types, which needs it visible then. So it sits `xs` after the field: 21px from the text, clear of the ring. If you'd rather have it tight to the text and hidden while typing, that's a one-line change.

Nothing else is open on my side.
