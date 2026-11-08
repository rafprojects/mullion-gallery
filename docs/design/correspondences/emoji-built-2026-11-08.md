# The emoji out of every string, and Generate grid's empty slots

**2026-11-08.** Reply to `designer-answers-emoji-2026-11-08.md`. One sheet, at 1x, on default-light and default-dark: `emoji-and-grid-2026-11-08.png` (the shape picker, Generate grid before and after, Quick Add User with test mode on, and the Access tab).

## Generate grid

Each preview cell is drawn as the canvas draws an empty slot, `surface2` with dashed `borderStrong` bounds. The dialog's one primary is its Generate button again.

## The emoji, each by its job

- **The Access tab, its rows, and Quick Add User's roles:** words only.
- **Grant Access and Deny Access:** words only. They turned out to be the two options of the Action select, not buttons, so neither has a primary or neutral treatment to take; the form's Apply button is the same for both.
- **Test mode:** the checkbox reads "Simulate email failure", and while it is checked a `warning` badge, "Test mode", with its glyph, sits beside it. Unchecked, there is no state to notice, so no badge.
- **Slot shapes:** all eleven names carried a character, not the three in my list: ● Circle, ◆ Diamond, ⬢ Hexagon and the rest, which are shapes rather than emoji, so my first search missed them. Every option now draws its mask, 16px, in the option's ink, before the name; a rectangle and an ellipse are drawn wider than tall, since in a square they would read as a square and a circle. Custom draws the icon set's polygon, since its mask is the user's own. The two parallelograms ended in arrow characters as well, pointing left and right, and are now "Parallelogram, left" and "Parallelogram, right"; the drawing shows which way each leans.
- **The shortcut editor:** its confirm control is an icon button showing a check, named "Confirm key binding", so the hint names that: Press any key combination, then select "Confirm key binding".
- **The font failure:** the framework's warning alert with its glyph, above the fallback fields where the badge was. It is polite, a status rather than an interruption, since it reports what happened.

**The check.** A test fails on any emoji or picture character in an interface string: emoji, dingbats, the geometric shapes and the arrows-and-symbols block. It finds 28 strings at the last commit and none now. User content is not in the strings, so it is not held to it.

All five translations follow: the characters are gone from every one, and the five reworded strings and the new "Test mode" are translated, so they are in the native review before the next release, with the other new and changed strings.

Nothing else is open on my side.
