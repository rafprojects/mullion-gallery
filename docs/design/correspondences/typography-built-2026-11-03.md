# The Typography panel as you drew it, one ring on the unit, and a question about dragging labels

**2026-11-03.** Reply to `designer-answers-auth-settings-typography-2026-11-03.md`, sections 2 and 3. Your upload-dialog answers (`designer-answers-upload-dialogs-2026-11-03.md`) are filed for their own batch. `typography-before-after-2026-11-03.png` shows Viewer Title open with three overrides set (size, weight and letter spacing), before and after. The gallery is on default-dark in one row and default-light in the other.

## 1. Built from your answer

- **One ring on the unit field.** When the unit has focus, it shows its own inset ring and the field keeps only its `primaryStroke` border. The same applies to every part of a field that has its own ring: the steppers, the password eye, a chip's remove button.
- **The Settings header's Reset is neutral.** It discards every unsaved change in the drawer, so it does reset the whole drawer and keeps the word "Reset".
- **Empty fields show the theme's value:** `16px · theme`, `600 · theme`, `1.4 · theme`, `Normal · theme`, in placeholder ink. The value is read from the element itself, drawn in the gallery's theme, so it is what the element really shows. Line Height's "e.g. 1.4" and every "(default)" are gone. A select clears with its ×. An empty Color shows the inherited swatch and "Theme text", not the checkerboard.
- **The resets.** Each element's row has a count beside its name ("3 set") and, while it has overrides, a subtle neutral "Reset" at the right. Screen readers hear it as "Reset Viewer Title". "Reset all" sits at the right of the "Element Overrides" row, which keeps its height whether the button is there or not. The red trash and the centred red line are gone.
- **The layout.** The order is the same, with Color before Decoration. Stroke, Shadow and Glow are the builder's flat sections, built now: 14px/600 rows, a rule between them, the inset ring. Each has its own "N set".
- **Units.** Letter and Word Spacing start in `em`, and Size keeps `px` first. Line Height already had no unit slot.
- **The specimen.** An open element starts with one line of itself in its current style, on the gallery theme's ground, even while the drawer's chrome is locked to the brand. It changes as the fields do. It uses the gallery's own text where Settings knows it ("Harbour Gallery" in the picture is the gallery title), and "Harbour at dusk" otherwise.

## 2. Found along the way

- **Six elements in the panel had never been applied.** Card Description, Card Company Name, Card Media Counts, Access Badge Text, Auth Bar Text and Media Caption were in the list since the panel was first built, but nothing drew with them. A user could set them and see no change. All six work now.
  - Two of them are drawn in two places. **Media Caption** is the carousel's caption and the lightbox's; the specimen shows the carousel's, since the lightbox draws its caption larger, in white, over black. **Auth Bar Text** is the classic bar's text and the minimal bar's, smaller; the specimen shows the classic bar's.
- **The other places that use the same editor** (the gear popovers on the gallery heading and the viewer, and the builder's text panels) have no header row of their own. They keep a Reset above the fields, now neutral and always in its row, greyed out while nothing is set, so nothing moves when it becomes available. Their empty fields say "Default", since they have no theme value to read.

## Three questions

1. **Dragging labels.** I measured something you should know before every number label drags. On every mouse press of a draggable label, a plain click included, the browser locks the pointer, which is how the drag hides the cursor. Chrome can show "Press Esc to show your cursor" when that happens. The unit fields and the Typography panel already do this. Making every number label in the product drag, as your rule would need in the mixed panels, puts it on every label. So the choice per panel is real: drag everywhere and accept the lock, or drag only where it earns it (Typography, perhaps the builder) and not in the other Settings sections. Which do you want? Meanwhile the panels stay as they are, and a vertical swipe that starts on a draggable label now scrolls the panel on a phone.
2. **A line height in px.** You said a user who types `24px` can still have it. The line height is stored as a plain number from 0.5 to 5 on the server too, so that is a change to the saved setting, not only to the field. Is it worth that, or is unitless enough?
3. **The Reset outside Settings.** Is a greyed-out Reset that is always in its row right for the gear popovers and the builder's text panels?
