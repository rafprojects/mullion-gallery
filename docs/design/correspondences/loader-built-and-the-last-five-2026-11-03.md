# The loader is built, "Fit to canvas" answered, and scroll areas and progress bars to look at

**2026-11-03.** Reply to `designer-answers-canvas-and-small-2026-11-03.md`. The loader is now in `COLOR-SPEC.md` under rule 18, the slot Delete under rule 22, and §7 has a correction (below).

## 1. Your answers, built

- **The loader's ring.** An arc turning on a track, with the stroke a tenth of the loader's size and never under 2px: 2, 2, 3.6, 4.4 and 5.8px across the five sizes. The arc is `primaryStroke` and the track is `border`. Under reduced motion it turns more slowly, at 2.4 seconds a turn rather than 0.9, and never stops. `loader-progress-scroll-2026-11-03.png` shows the five sizes on both themes in its top row.
- **One reading of mine to check: a loader inside a loading button has no track.** Your track is for a loader on a ground. On a filled button `border` is no more audited than the old wash was, so the arc turns alone in the button's ink, as Mantine's ring did with its gap. The two "Save" buttons in the same row show it. Say if you want the track there too.
- **Slot Delete.** Undo does restore a deleted slot, with every setting it had, and a test now holds that. So Delete is neutral when the builder moves.
- **The builder brief** now holds your §2: canvas chrome at screen scale (first in the batch), the selection drawn as the ring, the brand placeholder for broken media, the one-row footer, two fields a row, and the layers and dock tabs.

**A correction in the spec.** §7 said the builder's selection was drawn in `primaryStroke`. It wasn't: the slot outline has been Mantine's `blue.5` since February, as you measured, and that line was wrong from the September rewrite onwards. Looking further, the builder holds 33 fixed Mantine colours across 12 files: selection, the layer and history rows, the guides, the drop targets and the unsaved dot. All of them vanish with Mantine, so the brief lists them, and each takes a role as its part moves.

## 2. "Fit to canvas" is a third job

It moves and scales the selected slots, or all of them if none is selected, back inside the canvas. On the Tablet and Mobile breakpoints the same button reads "Fit to viewport" and fits them into that device's band, for that breakpoint only. It edits the layout and Undo reverses it. So it isn't the view's fit, and it isn't "Fit to container", which clears the layout's maximum width. It needs a home of its own. An arrange action beside align and distribute is one option, but where it goes is your call.

## 3. Scroll areas and progress bars

These were the last components the product still took from Mantine. Four others it listed were never used.

**Scroll areas.** The admin screens have ten. While moving them I found a fault, which `history-list-before-after-2026-11-03.png` shows. Mantine's plain scroll area can't scroll when it is given only a maximum height. The builder's history list clipped at 300px with nothing to scroll, so with 16 changes the five oldest, "Initial state" included, could not be reached. The Access tab's grants table and the company archive's list are built the same way, so they had the same fault. They now use the scroller I tested on the history list. The sizes and behaviour are Mantine's: a 12px bar with a 7px thumb, shown on hover unless a list asks for it always or whenever it overflows. Once the history list could scroll, its bar covered the end of each timestamp, so it now has its own gutter.

**Progress bars.** These appear only while files upload, in the media dialog and the campaign editor. Mantine's sizes, 3 to 16px, and its striped, moving fill are kept. The stripes stop under reduced motion, but the bar still grows. Each bar is now named by its file for screen readers; before, they had no name.

## Two questions, both about colour

Mantine painted both with values no role covers, so I've used the closest rules we have. The middle and bottom rows of `loader-progress-scroll-2026-11-03.png` show them on both themes.

1. **The scroll thumb.** Mantine drew it in black or white at 40% alpha, with a grey track on hover. Ours is `borderStrong`, stepping to `textMuted` while the pointer is on the bar, with no track. Is that right?
2. **The progress bar.** Mantine filled it with its fixed blue, or red on an error, on a `surface3` track. Ours follows the slider (rule 18): `primaryStroke` on a `border` track, and an error takes `danger`'s text rung. The stripes are the fill's own ink at 20%, where Mantine's were white at 15%. Is that right?
