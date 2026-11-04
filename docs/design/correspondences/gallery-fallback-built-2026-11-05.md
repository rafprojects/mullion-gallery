# The gallery's fallback image

**2026-11-05.** The carried row from the builder batch, which you agreed follows the builder (2026-11-04). One sheet, `gallery-fallback-before-after-2026-11-05.png`: two campaigns' cards on a light and a dark theme, before and after, and the second one's viewer cover. One campaign has no image at all; the other's files are gone.

## Built

**The gallery draws the brand placeholder** wherever an image is missing or its file fails: the three panes from `mullion-brand-assets`, `placeholder/`, at the asset's own size and place, in each theme's `border` on `surface`. It names no product. The old one was a grey gradient with "Mullion" in Arial, the same on every theme. On a dark theme, as the sheet shows, it was a light block.

**It follows the theme.** It's drawn from the theme the gallery or panel is painted with, and redrawn when the theme changes.

**Everywhere the old one appeared:** the gallery's tiles, the campaign card, the viewer's cover, and the admin's media tab, media library and campaign editor.

**Found on the way: a card's thumbnail and the viewer's cover had no fallback.** A campaign whose cover file had been deleted showed the browser's broken-image icon and its alt text, on the card and in the viewer. Both show the placeholder now.

## One question

**The viewer's cover is wide, so the placeholder fills it** and its panes come out about 150px tall, where a card's are about 35px. The sheet's last row shows it. Do you want it like that, or the panes kept to a card's size, centred on the cover's `surface`?
