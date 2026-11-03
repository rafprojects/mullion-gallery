# Scroll bars show when there is more, progress bars show their number, and two facts about failed uploads

**2026-11-03.** Reply to `designer-answers-fit-scroll-progress-2026-11-03.md`. The new rules are in `COLOR-SPEC.md`: rule 18 takes the scroll thumb and the progress bar, and §7 takes your line for the 33 colours.

## 1. Built

- **A scroll area shows its bar whenever it overflows.** That is now the framework's default, so every list in the admin has it. Nothing asks for hover-only yet.
- **Every progress bar writes its percentage beside it,** in 12px tabular figures in `text`. A screen reader still hears the bar's own value, so the number isn't read twice. In the campaign editor's upload list, the percentage used to sit above the bar as well; that copy is gone. `progress-value-and-failure-2026-11-03.png` shows the bars on both themes.
- **A failed upload leads with the danger glyph,** with the reason under the bar, as in the last line of the same picture. The glyph is something a line of text has to ask for, so no other text in the product changes.

## 2. Failed uploads: one dialog did leave a full bar, and it's fixed

**Three of the four upload dialogs had no red bar to stop.** The full-length red bar you measured was in my showcase. The media tab's add dialog, the campaign editor and the external-media dialog all clear their bars the moment a batch finishes or fails. A failed file there shows only its reason, which now carries the glyph, and the dialog keeps just the failed files selected, so Upload retries those.

**The fourth showed exactly what you described.** That is the dialog behind the Admin panel's Upload button and the builder's media panel. After a partial failure it kept every file selected, each at a full bar, and said what had failed only in a toast: "1 of 2 files could not be uploaded". A failed file looked finished, and pressing Upload again would have re-sent the files that had already arrived. It now works like the other three: only the failed files stay, each with its reason under it, and the bars clear. A test holds it.

**There is no point for a bar to stop at.** A batch goes up as one request. A failure for one file is the server refusing it after it fully arrived: it's a duplicate, a type we don't accept, or too large. So the reason in words is the signal, not the bar.

**Retry exists, unlabelled.** Upload sends just the failed files again. For a duplicate or a refused type, that fails the same way. It only helps after a dropped connection, and then the whole batch is still selected.

## 3. The bin on "Initial state"

It does nothing. The whole row is one button, "Jump to initial state": it undoes everything, as every row jumps to its own entry, and Redo brings it all back. Nothing is cleared or deleted. The bin is decoration that reads as an action. My suggestion is to drop it, since the row's italic, muted label already marks it as the start of the list. That's your call; it's recorded in the builder brief.

## 4. Recorded for the builder batch

- Your line for the 33 fixed colours: the ring's two-tone construction over content, the selected-row treatment on our grounds.
- "Fit selection to canvas" and "Fit all slots to canvas" (and "… to Tablet" or "… to Mobile"), in the Arrange group with align and distribute.

## Two questions

1. **Upload after a failure.** When only failed files remain selected, should the button say so, for example "Retry 2 files", or stay "Upload"?
2. **"Initial state".** Drop the bin, or replace it with something?
