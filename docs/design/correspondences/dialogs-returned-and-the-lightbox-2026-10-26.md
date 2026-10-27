# The dialogs are on the framework, and the lightbox is ready for your pass

**2026-10-26.** Follows `selects-built-2026-10-26.md`, whose four questions are still open, as is the one about 44px targets on phones in `viewer-built-and-a-wider-36px-2026-10-26.md`.

Every dialog and drawer in the product is now the framework's, built to your answers in `designer-answers-overlays-2026-10-26.md` and `designer-answers-dialogs-held-2026-10-26.md`: the 0.60 black backdrop as one token, the `raised-bd` edge, the medium shadow, and a header divider only once the body has scrolled under it. The visitor lightbox moved with them.

**What you will see.** `settings-drawer-before-after-2026-10-26.png` shows the Settings drawer on a light and a dark theme. Apart from the edge on its left, two things are different from Mantine's:
- The close button is a neutral grey, as Mantine's was. It had briefly come out in the brand teal, which I caught in the captures; it is fixed and tested.
- Its cross is smaller: two strokes about 11px long in the 28px button, where Mantine drew a 16px icon. See the first question.

**How they behave now.**
- Escape closes only the top dialog, and focus returns to what opened it: the campaign editor over the viewer, and the lightbox over the viewer. Under Mantine one Escape closed every open dialog, so a visitor who closed the lightbox with Escape lost the campaign as well.
- A dialog opened from inside another dims it, as one opened beside it already did, so the subject is always the top dialog.
- Menus and select lists opened inside a dialog paint above it. They had been set under dialogs, so the theme list opened behind the Settings drawer.
- The floating Admin button sits under an open dialog. It used to paint above the backdrop while the dialog made it unusable.

## The campaign viewer's actions

A real modal viewer puts the floating Admin menu out of reach while it is open, and that menu's campaign actions exist only while a campaign is open. So the viewer keeps "Edit campaign" on the title's meta line, and gains a "More actions" menu (three dots) beside it, for admins only: Edit gallery config, Manage media, and Archive in the danger colour. `viewer-more-actions-2026-10-26.png` shows it open. What each opens stacks over the viewer, which dims behind it, as you described for the editor.

## The lightbox

It is a framework dialog now. It keeps its own 0.93 black (not the shared backdrop), its caption on the black scrim, and its look; `lightbox-on-framework-2026-10-26.png` shows it at 1280 wide on a dark theme and at 390 on a light one. Two visitor defects were fixed on the way: Escape closing the viewer underneath, and in six of the gallery layouts one arrow press moving two photos.

You asked to look at the whole lightbox once `Select` and the dialogs had moved. Both have, so it is ready for your pass. One thing I noticed and left for you: on a phone, the once-per-session keyboard hint covers the caption for its few seconds, and a phone has no keys to press.

## Two questions

1. **The dialog close button's cross.** Keep the framework's smaller, lighter cross, or match Mantine's 16px?
2. **"More actions" in the viewer.** Is the three-dot menu beside "Edit campaign" the right place and form, or would you rather the three actions sat elsewhere?
