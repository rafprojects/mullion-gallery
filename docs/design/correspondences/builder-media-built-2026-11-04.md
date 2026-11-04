# The builder's media panel, and the Media row

**2026-11-04.** The second part of the builder's third batch: the builder pass §4.9 (`designer-builder-pass-2026-11-03.md`) and your Media row (`designer-answers-builder-properties-2026-11-04.md` §3). Three sheets:
- `builder-media-before-after-2026-11-04.png`: the list, the grid and the asset library;
- `builder-media-tabs-2026-11-04.png`: the dock's tab rows and deleting a library asset;
- `builder-media-row-2026-11-04.png`: the Media row's four states and the panel while choosing.

## The media panel

**The list and grid toggle** is a segmented control with two icon segments, "List view" and "Grid view", in a group named "View".

**Thumbnails take the brand placeholder** when a file fails or there is none. At a slot's proportions the three panes were about 6px across in a 40px thumbnail, so a thumbnail crops to the panes, which fill about half the tile, and the tile takes a `border` edge, since it stands on a `surface` panel. The panes are still `border` on `surface`.

**Nothing is faded any more.** Items were at 70% while no slot was selected, which took their text under 4.5:1.

**Colours take roles.** An assigned grid tile has a 2px `primaryStroke` edge, the checked treatment; it was Mantine's blue. The asset tiles' edges are `primaryStroke` when active and `border` otherwise. The checkerboard behind transparent assets is the theme's ground with `border` squares, where it was Mantine's body colour with a fixed grey on every theme. The admin's per-space asset library uses the same checkerboard, so it changed too.

**The asset library is a flat section row,** "Asset library", with a rule above it because it follows the list, and its text starts on the panel's edge. That was the last Mantine import held for a batch.

**The dock's ×** is out of the tabs. Each tab row ends in its own close button, named for the panel it closes: "Close media panel", "Close layers panel", "Close properties panel". The canvas has none, as before.

**Found on the way: deleting a library asset was one click.** The faded 16px × on an asset tile deleted it from the library, and so from every campaign, at once, and Undo cannot bring it back. By rule 22 it now asks, in the admin asset manager's words: "Delete asset?", 'Delete "Sun disc"? This cannot be undone.', with a danger Delete.

## The Media row

Built to your table, first in the Image section and labelled "Media" like the rows below it:
- **a file:** a 24px thumbnail and its name, with Replace;
- **a missing file:** the warning glyph and "Pier at dusk: not found", "not found" in the warning ink, with Replace;
- **automatic order:** "Automatic: next in order" in `textMuted`, with Choose;
- **nothing left to fill it:** "None" in `textMuted`, with Choose.

A long name is cut to fit, but "not found" never is. In the 320px panel it was cut to "not f…", so that line wraps and keeps the phrase together.

**Choosing.** Replace and Choose bring the Media panel forward, reopening it if it was closed. "Choosing for Slot 2" sits at its top, and focus goes to its first file. Choosing a file assigns it and returns focus to the row. Escape returns focus with nothing changed and the slot still selected.

## Two questions

**Cancel.** I added a Cancel beside "Choosing for Slot 2". With Escape alone, someone using a mouse had no visible way out of the mode. Keep it?

**The asset tiles' controls.** Each tile carries three icon buttons over the image: tags, all spaces, and delete. They are 16px, under the 24px band in rule 21, and faded to 70% at rest, so their ink depends on the asset under them. I gave the delete its question and left the rest as it was. How should they look and where should they sit?

## Next

The footer and Fit's names, then the Layers and dock tab keyboard.
