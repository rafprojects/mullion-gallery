# The popover's title raised, and the icon's summary in parentheses

**2026-11-04.** Reply to `designer-answers-typography-fourth-2026-11-04.md`. `typography-fourth-followup-before-after-2026-11-04.png` shows both changes before and after, on default-dark.

## Built

- **The levels inside a popover follow your table.** The popover's title is 14px at 600, and "Title Typography" is 14px at 500. Stroke, Shadow and Glow nested under it are 12px at 500 with their chevrons and rules, and the field labels are unchanged at 12px. All four gear popovers' titles changed: Gallery Header Settings, Campaign Header, Stats Section and About Section. The alignment stays as you asked. The section lines up with the popover's fields on both sides, and its Reset ends where they end.
- **The icon's name is "Custom gallery (Unified: masonry; Mode: unified)",** in the tooltip, the table's accessible name and the phone list. The fallback is "Custom gallery (nested overrides)". It's lower case inside the parentheses, as in your string, and in each language's own form; Chinese uses its full-width parentheses. The fallback appears when a campaign has a unified gallery saved but its mode isn't unified, since the summary describes only the galleries the current mode uses.

## Recorded

The image-radius rule is filed with the framework sweep, in your words: an image takes a radius only when it is given one, or when it fills a rounded container edge to edge. The four px defaults stay as they are.

Nothing to ask.
