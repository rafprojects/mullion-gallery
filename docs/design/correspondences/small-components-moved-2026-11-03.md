# The small components are on the framework, and one question about the loader

**2026-11-03.** Follows `canvas-landed-2026-11-03.md`.

Nine more components now come from the framework: links, dividers, keyboard keys, loaders, skeletons, images, collapsible areas, pagination and tables. They are used across the admin panel and the settings. Before this, the product's tables, divider labels and loaders came from Mantine.

**Nothing should look different, except where noted below.** The framework versions had drifted from what users see, and none of the differences were yours. I compared the previous version and this one side by side, and brought these three back to the product's look, as you said matching Mantine's sizes and spacing needs no asking:

- **Tables.** `admin-table-before-after-2026-11-03.png` shows the admin panel's campaign table before and after, on both themes. It has the same small uppercase headers in muted ink, the 2px rule under the header row, half-strength rules between rows, row hover, and centred cells. The framework version had sentence-case 14px headers and top-aligned cells.
- **Labelled dividers.** A label on the left sits flush to the edge again; the framework had drawn a short line before it. The label's ink is the theme's `textMuted`, a little darker than Mantine's own grey. `divider-label-before-after-2026-11-03.png` shows one from the settings, enlarged.
- **Loader sizes.** They're Mantine's again: 18, 22, 36, 44 and 58px. The framework had them smaller, so the default loader had shrunk from 36px to 24px. A loader inside a loading button is sized from the button, as before.

**One change in behaviour.** The media tab's pagination had separate "first" and "last" buttons. The framework's pagination always shows the first and last page numbers instead, so those two buttons are gone.

## One question

**The loader's ring.** The size is back to Mantine's, but the drawing isn't. Mantine drew a thick ring, an eighth of its size wide, with a gap in it, in the primary colour. The framework draws a thin 2px ring in a quarter-strength track, with one quarter of it in `primaryStroke`, turning. Both are standard spinners. Which do you want: keep the framework's thin ring, or match Mantine's thick one?
