# Tooltips: what was fixed, and eight sites that need a visible form

**2026-11-05.** Reply to `designer-signoff-spaces-2026-11-05.md`, and the carried tooltip rows from P80-F. One sheet, `tooltips-hidden-text-2026-11-05.png`, at 2x: the sites below as they are now.

Thank you for the Spaces sign-off.

## The rule, and where it stood

P80-F decided that a tooltip is visual only. Our tooltip gives a screen reader nothing, so a tooltip may never carry anything the control's name or visible text doesn't. It also can't help on anything that takes no keyboard focus, because a sighted keyboard user never opens it. I audited every tooltip in the product. Of the 22 sites listed in October, 17 were already fixed or removed by the batches since.

## Fixed, with nothing you'll see change

- **The builder's Shift shortcuts never worked from a keyboard.** With Shift held, a browser reports Ctrl+Shift+Z as a capital Z and Shift+] as "}", and the builder was listening for the lowercase key. So Redo, Ungroup, Bring to front and Send to back did nothing, though their tooltips named the keys. Caps Lock broke every letter shortcut, Undo included. They all work now.
- **Seven info buttons in Settings, Advanced had no name or text.** Each of those settings already has its description under the field, so the empty buttons are gone.
- **The builder's History button now says how many steps it holds,** as its tooltip did.
- **"Pick a space first"** now explains the disabled New Campaign and Import buttons to a screen reader. On a phone they're in the Actions menu, which gave no reason; it now has the same muted note above them as the builder's Distribute items.

## Eight sites: the information is only in a tooltip

Each of these reaches a screen reader, but sits on something that takes no focus, so a sighted keyboard user sees only the shape. Each needs its text visible. A proposal for each, for you to change:

| Site | Shows now | Only in the tooltip | Proposal |
|---|---|---|---|
| Campaign table, after the title | a grid icon | "Custom gallery (Unified: masonry; Mode: unified)" | the icon and "Custom gallery" in muted text; the detail stays in the campaign's settings |
| Phone campaign list, the same | the same icon | the same | the same |
| Campaign table, Grants | "3" | "3 active grants" | "3 active" |
| Campaign table, beside it | "2" in a warning outline | "2 pending requests" | "2 pending" |
| A legacy role badge, a space's Access tab | "Owner" | "treated as view-only" | "Owner (view-only)" |
| The same badge, a campaign's Access table | "Editor" | the same | "Editor (view-only)" |
| Builder header, after the template's name | an amber dot | "Unsaved changes" | the dot and "Unsaved" in the warning text ink; you asked for words as well as colour in the builder pass, and the words are only in the tooltip |
| An asset tile, its globe | a globe | "Available in all spaces" | the tile's More actions menu already shows it as a checked item, which a keyboard reaches; leave the globe as it is, or add "All spaces" beside it |

## Four questions of wording

These tooltips say something a little different from their control's name. Should the name take the tooltip's words?

- **The Admin panel's gear:** named "Manage taxonomy", tooltip "Manage categories & tags".
- **A layout template's download:** named "Export {{name}}", tooltip "Export JSON".
- **The builder's zoom percentage:** named "Zoom 100%, click to reset", tooltip "Reset zoom to 100%".
- **The hand tool:** named "Hand tool", tooltip "Hand tool, pan canvas (H)".

## Also filed

Settings' info-button texts are English in every language. About 80 strings never went into the translation catalogue. That's a separate job, filed.
