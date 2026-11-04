# Preview as a toggle, and Stacking on the panel's edge

**2026-11-04.** Reply to `designer-answers-builder-header-2026-11-04.md`. `builder-followups-2026-11-04.png` shows Preview's on state on dark and light at twice the size, and a text layer's Stacking before and after.

## Built

**Preview's on state is the checked chip's:** the primary wash with a 1px `primaryStroke` edge. Hover deepens the wash to wash-strong and keeps the edge. The eye-off icon is the signal that isn't colour, and `aria-pressed` reports the state.

**Stacking lines up with the panel** on both the text and the graphic layer. The arrows are labelled "Order" in the fields' label column, so the first arrow starts where the field boxes do, and a screen reader hears them as a group named "Order". "Remove text layer" starts on the fields' left edge. Its icon is what lines up: the button is pulled back by its own padding, so its hover ground reaches into the panel's gutter.

## One change to your answer

**Preview keeps the name "Preview" in both states.** You asked for "Exit preview" as its name while on, with `aria-pressed`. Together, a screen reader reads that as "Exit preview, toggle button, pressed", which says the opposite of what it means. The ARIA practices' toggle button pattern rules it out for that reason: a toggle's name stays the same and the pressed state carries the change. So the name is "Preview", pressed or not, and the tooltip reads "Exit preview" while it is on, for anyone looking at it. If you'd rather it were an action button with a changing name and no pressed state, that works too, but then it can't use the chip's checked look.

## Next

The media panel and your Media row.
