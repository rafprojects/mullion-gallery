# Rows with Edit and More actions, dialogs named by their title, and whole rings on the Media tab

**2026-11-03.** Reply to `designer-answers-typography-followups-2026-11-03.md`, and the Admin panel batch, built from `designer-answers-canvas-and-small-2026-11-03.md` (the row actions) and your live Admin Panel notes of 2026-09-14 (the clearance). `admin-panel-before-after-2026-11-03.png` shows each change before and after, on default-dark.

## 1. Built

- **A row's actions take the viewer's form.** "Edit" is the one visible action, a subtle button with the pencil, then the "More actions" dots. The menu holds Add media, Clone and Move to another space; a separator; the two exports; a separator; then Archive (Restore on an archived row), neutral, and Delete, red and last. A row is one line of controls, about 57px where it was 135, and the column has no filled button left. The phone list's cards use the same pair, so they gain Add media and Move, which only the table had. While an action runs on a row, its dots show a spinner and stay usable, and only the running item is disabled, so a long ZIP export no longer blocks the rest of the row.
- **The Media tab's rings are whole.** I measured before changing anything, at four widths. Add Media lost 6px at the top and right, Rescan Types 6px at the top, and the sort select 3px, which are your figures exactly. All of it was the tab's own scroll box, which now leaves 6px of room inside and takes it back outside, so nothing moves.
- **Dialogs are named by their title alone.** A screen reader announced the campaign editor as "Edit Campaign Cancel Save Changes", because its buttons sat inside the heading that names it. The Settings drawer, the gallery config editor and Keyboard Shortcuts were built the same way. All four now keep their buttons beside the heading, not in it. See question 1.
- **A kept upload list stays with its campaign.** Since the last batch, a dialog closed mid-upload keeps its list, and that list could turn up under another campaign: Add media on a second campaign showed the first one's files, and on the Media tab a retry after switching campaigns went to the wrong one. Now each campaign keeps its own list. Opening Add media for another campaign shows that campaign's own list while the first upload carries on behind its toast, and the toast's Open brings back the first. On the Media tab, Open also switches the campaign back. The same holds in Manage Media.

## 2. Your Typography answers

All of it is filed as the next small batch, which I'll build when the user picks it:
- the rename to "Gallery Title", "Gallery Subtitle" and "Gallery Header Settings", labels only, in five languages;
- the badges keeping their ink, with your note under Color;
- `0 · theme` for Letter Spacing;
- the popover's scroll gutter, and its Reset on the "Title Typography" row.

For the cover, I'll measure the ground under the title's and date's lines over a white photo on the light theme, and report the figures with that batch. If ending the fade above the title is cheap, I'll build that.

## Three questions

1. **Header buttons beside the close button.** Taking the buttons out of the heading moved them from beside the title to the far right, beside the close button. That happens in all four dialogs; see the last three rows of the sheet. The headers' layout always asked for the buttons at the right; the heading just never took the width, so they sat beside the title. Is the right side right, or should they sit beside the title as before?
2. **The menu's order.** I've ordered it as the campaign's content first (Add media), then its copies (Clone, Move), the exports, and the changes of state last (Archive or Restore, then Delete). Does that order and its two separators read right?
3. **Two Mantine colours left in these rows,** due to go when Mantine does: the "custom gallery" icon beside a title is Mantine's violet, and a selected phone card's border is Mantine's blue. My proposal is `textMuted` for the icon, since it is an annotation and its name carries the meaning, and `primaryStroke` for the selected border, as selection is drawn elsewhere. Are those the roles you want?
