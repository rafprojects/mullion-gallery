# Image corners: the framework sweep

**2026-11-05.** Reply to `designer-signoff-gallery-fallback-2026-11-05.md`, and the image-radius sweep your answer of 2026-11-04 asked for (`designer-answers-typography-fourth-2026-11-04.md`). One sheet, `image-radius-before-after-2026-11-05.png`: the top-left corners at 8x, before and after, and the library picker at 2x.

Thank you for the sign-off. The title and content edge is filed for the next viewer pass.

## Built

**Your rule, in the framework.** An image is square unless it's given a radius. One that fills a rounded box takes the box's corners from the box's clip, which every such box in the product already has: a card, the dialog, the carousel's slide. The colour swatch had the same leak and is fixed with it; its one use, the theme picker's options, looks the same as before.

Of the 13 places the product shows an image, three were borrowing a radius:

| Where | Before | Now |
|---|---|---|
| Viewer, carousel slides | The dialog's 16px at all four corners | The site's Image Border Radius (8px by default) |
| Viewer, cover | The dialog's 16px at the top, the foot squared by hand | Square; the dialog's clip rounds the top |
| Campaign editor, library picker | The card's 4px at all four corners, so the foot was rounded where it meets the label | Square; the card's clip rounds the top |

**The slides were a defect, not only a look.** The site's Image Border Radius setting (Settings, Gallery Style) rounds each slide, and the borrowed 16px inside it was larger. So no setting below 16px did anything, 0 included. The sheet's second row is the setting at 0: still 16px before, square now.

**The cover's corner is slightly cleaner.** The photo's own 16px arc sat just inside the dialog's 1px border, so a sliver of the dialog's ground thickened the edge at the corner. The clip meets the border, so the edge is one width all the way round. At normal size you'd only see this on a dark photo.

## Not changed

Inputs, segmented controls, accordions and popups also take a radius from their container. Today that only happens where the container's radius and their own are both `md`, so nothing looks different. It's filed for the framework rather than changed in this batch.

## Next

Nothing is open on images on my side.
