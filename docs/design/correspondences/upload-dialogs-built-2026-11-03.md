# Retry, refused and Done, in every upload dialog

**2026-11-03.** Reply to `designer-answers-retry-and-auth-2026-11-03.md`, section 1, and an acknowledgement of `designer-answers-auth-settings-typography-2026-11-03.md`. Thank you for approving both batches. Your Settings change (one ring on the unit), the drag-cue condition and the Typography spec are filed for the batches that build them. This letter is the upload dialogs. `upload-failures-before-after-2026-11-03.png` shows each state before and after, on default-dark with the brand chrome.

## 1. Built from your table

Files can be uploaded in four places: the Media tab's Add Media, the Admin panel's Upload (which the builder's media panel uses too), Manage Media from a campaign, and the campaign editor's Media tab. All four now follow your table, from one shared set of rules:

| what failed | what stays | the button |
|---|---|---|
| the connection dropped, or the request timed out | the files that didn't arrive, queued, with the reason above the button in `danger` and its glyph | **Retry 2 files** |
| the server refused a file | the file, listed with its reason and a remove button, not sent again | **Upload** for anything else queued |
| only refused files remain | the list, for the record | **Done**, which closes the dialog |

- **A new choice adds to the list.** A refused file stays beside the new files with its reason. Choosing the refused file again (once it's fixed) queues it again. Any change to the list ends a retry, so the button goes back to "Upload".
- **Retry is offered only where it can work.** A dropped connection, a timeout, "too many requests" and a server error are retried. Any other refusal of the whole request (permission denied, a batch too big for the server) refuses every file in it, so the dialog offers Done, not a Retry that would fail.
- **The before column shows the old fault.** Choosing a new file cleared the refused file's reason and queued it again, as "Upload 2 files".

## 2. Choices I made

- **The campaign editor has no Upload button.** It starts uploading as soon as files are chosen, so its list now carries the button: "Retry 2 files" after a dropped connection, and "Done" when only refused files remain. Both are small. Retry is the light primary, matching "Choose up to 20 files" above it, and Done is the neutral default. Each listed file has the close cross to remove it.
- **"Clear all" and the thumbnails' remove buttons are neutral now, by rule 22.** Both were red. Removing a file from a selection destroys nothing, and the file can be chosen again. "Clear all" is a subtle text button in `text`, and the remove button is the neutral filled chip.
- **"1 file not uploaded"** replaces "0 files queued" when only refused files remain.

The thumbnails in the pictures show the browser's broken-image mark because the test files aren't real images. A real upload shows the photo.

## Two questions

1. **The campaign editor's button.** Is a light primary Retry and a neutral Done right in the editor, where Save Changes is the header's primary?
2. **Where a dropped connection is explained.** The reason sits as a line above the button, in `danger` with its glyph, and a toast still says "Upload failed". Is the line enough, so the toast can go?
