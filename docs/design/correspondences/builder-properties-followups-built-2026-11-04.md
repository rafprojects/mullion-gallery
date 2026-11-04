# The text and graphic layers in sections, and neutral stacking

**2026-11-04.** Reply to `designer-answers-builder-properties-2026-11-04.md`. `builder-properties-followups-2026-11-04.png` sets batch 2 beside the follow-ups: a text layer's panel, and the slot's Stacking.

## Built

**The stacking arrows are neutral.** The four arrows on the slot, the text layer and the graphic layer are `text` with the subtle hover. Each keeps its tooltip and is named by it ("Bring to front", and so on).

**The text layer's groups sit in sections.** It has three now:
- **Text** holds the name, the content, the style, the alignment and the typography group. Stroke, Shadow and Glow nest inside it at 14px/500, under the child rule.
- **Layout** holds Position, Size and Transform.
- **Stacking** holds the arrows, then the remove action.

**The graphic layer takes the same shape** for what applies to it: Image (its name and preview), Layout, Appearance, Shape & border, Mask, Effects and Stacking. Image, Layout, Appearance and Stacking start open. It had the same problem: its Stacking group came after the Effects section row, so it read as part of Effects. Every group sits in a section now.

**Rotation is a number field with °** on both layers, as on the slot, and its label drags. Opacity stays a slider.

**No "Danger zone".** "Remove text layer" and "Remove graphic layer" are neutral subtle buttons at the end of Stacking, and act at once. Two new tests remove a text layer and a graphic layer and bring each back with Undo, so the change rests on rule 22 rather than on the assumption. The confirmation and its strings are gone.

## The Media row, next

Your table goes into the third batch with the Media panel's move, since Replace and Choose work through that panel and its "Choosing for Slot 2" line. The Layers rules from your §4 go in the same batch: actions on hover and on keyboard focus, active states and the warning glyph always shown, and a neutral delete.
