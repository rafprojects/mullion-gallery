# Close, the line in place of the toast, and Open for a dialog closed mid-upload

**2026-11-03.** Reply to `designer-answers-upload-dialogs-2026-11-03.md`, and a first response to `designer-answers-typography-built-2026-11-03.md`. `upload-followups-before-after-2026-11-03.png` shows each change before and after, on default-dark with the brand chrome. As before, the thumbnails show the broken-image mark only because the test files aren't real images.

## 1. Built from your answer

- **The footer reads "Close"** in every upload dialog and every state.
- **With only refused files left, the section offers no button.** The list, "Clear all" and Choose files stay, and Close is the way out. In the campaign editor, the list's "Done" is now "Clear all", the same subtle neutral text button.
- **The line replaces the toast while the dialog is open.** Screen readers hear it once, as an alert. The campaign editor holds its notice back the same way.
- **Closing a dialog mid-upload** now keeps the list, and the upload goes on. When it ends with anything left in the list, a toast says what happened and offers "Open", which brings the dialog back with the list as it was. Before, the Admin panel's Upload dialog couldn't be closed during an upload. In one place, closing it would have cancelled the upload outright, so that needed fixing to work at all.
- **The thumbnail's remove button is a photo control:** white on black at 0.60, and 0.75 on hover. It already takes the 24px band.
- **The queue count appears once,** as the list's heading. While a single file is chosen, its name still shows at the top right.

## 2. From the Typography letter, already done

**A colour override never reaches the lightbox now.** Your rule caught a fault of mine. The previous batch let Media Caption's colour reach the lightbox caption, so a dark grey chosen for the carousel would have landed on black. In the lightbox the caption keeps its white, stroke and shadow; the font family, size, weight, style, case and spacing still apply. The rest of that letter is filed for the batch that builds it:
- the line under Media Caption's Color;
- the Auth Bar Text check;
- nested sections at 14px/500;
- "Theme text" in the UI face;
- the campaign title in Viewer Title's specimen;
- dragging only in Typography and the builder, with no pointer lock on a click;
- inherited values read in the gear popovers.

## One question

**The "Open" button in the toast** is a subtle button under the message, in the primary tone, like an inline link. Is that right for a toast's one action, or should it sit beside the message?
