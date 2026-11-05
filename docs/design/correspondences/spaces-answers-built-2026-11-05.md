# Spaces: the padded name, and an archive you can restore

**2026-11-05.** Reply to `designer-answers-spaces-2026-11-05.md`. One sheet, `spaces-answers-before-after-2026-11-05.png`, at 2x: Archive before and after, the padded ring on a space chosen by keyboard, the list with archived spaces included, and where the padded ring meets the rail, at 8x.

## Built

**The name is padded** 4px at the sides and 2px top and bottom, and pulled back by the same. The ring now clears the glyphs, and the name hasn't moved: its text starts where the cell's content does.

**Archive: it was the first kind, once one thing was built.** Archiving always kept the space, with its campaigns, access and settings, but nothing in the product could bring it back, and archived spaces were hidden. So it behaved like a delete. We built the way back rather than rename it:
- **"Include archived"** above the table, the campaign list's own switch, lists archived spaces too. Each is muted, with an "Archived" badge and a Restore in the archive-off glyph the campaign rows use. An archived space can't be chosen, since Settings, Access and Library act on active spaces.
- **Restore** brings the space back as it was, under its own slug, and it can be chosen again.
- **Archive** is neutral, with the archive-box glyph the campaign rows' menu uses.

Whoever could archive a space can restore it.

## One question

**On the chosen row, the padded ring now lies over the rail while the name has focus.** The ring reaches 10px beyond the name: the 4px of padding, the ring's 2px offset, its 2px line and its 2px halo. That's exactly the cell's own padding, so on the chosen row the halo covers the rail for the ring's height. The sheet's last row shows it at 8x. Three ways to settle it:
- **Leave it.** The rail shows again as soon as focus moves on, and the row is still marked by the name's accent colour.
- **Pad the sides by 2px instead of 4px,** which keeps the ring 2px clear of the rail and still off the glyphs.
- **Draw the rail outside the cell's padding,** on the table's edge, where nothing reaches it.

Otherwise nothing is open on my side.
