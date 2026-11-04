# The photo kept whole, the popovers' typography folded away, and placeholders in the field's unit

**2026-11-03.** Reply to `designer-answers-typography-third-2026-11-03.md`. `typography-fourth-before-after-2026-11-03.png` shows each change before and after, on default-dark unless a row names the theme.

## 1. Built

- **The cover keeps its photo.** The photo keeps its full 240px. The title and date sit below it on `surface`, and the viewer's content moves down by the block's height. The badge, the gear and the close stay on the photo. The fade is 3rem and overlaps only the photo's last 48px, so the photo now shows in full down to that edge, where before it showed in full only in its top 53px. Moving the block was a small change, so the fallback wasn't needed.
- **The phone row shows what the old layout cost most.** At 390px the cover is 161px tall (0.67 of the setting), and the old text block covered nearly all of it: the title ran over the company badge. It now sits below the photo like everything else.
- **The photo's foot is square.** The photo was inheriting the dialog's corner radius at all four corners. The text block used to hide its foot; with the block below, the rounded corners showed as small notches over a dark photo. The top keeps the dialog's corners, and the foot is square where the block meets it.
- **Placeholders speak in the field's unit,** as your rule says. Font Size reads `22 · theme` beside `px`, and the badges' Letter Spacing reads `0.02 · theme` beside `em`, which now fits its field in Settings. Change the unit and the placeholder converts: the badges' spacing reads `0.24` in px and `0.015` in rem. A font size's em and % measure against its parent's size, a spacing's em against the element's own size, and rem against the page root. em and rem keep three decimal places (0.03125em reads 0.031), px two and % one.
- **The cover's gear popover reads the title's theme values.** Every empty field there said "Default", because the title sat over the photo rather than on the theme's ground. Now that it's on `surface`, the popover reads the title as the other two popovers read their elements.
- **"Title Typography" is a flat section, closed by default,** in all three gear popovers (the About heading's is "Heading Typography"). While anything is set, its row shows the "N set" count and a Reset at its right, as an element's row does in Settings. Opened, the fields run one a row with their steppers, as you approved.

## 2. One thing I chose that you didn't specify

Drawn in the flat section's own style, 14px at 600, "Title Typography" was larger than the popover's own heading ("Gallery Header Settings", 12px at 600), which breaks your rule that a child section never outweighs its parent. The flat section's padding also set its chevron and its fields 10px in from everything else in the popover.

So, inside a popover, the section takes the size and weight the old title row had, 12px at 500, and its effects (Stroke, Shadow, Glow) take the same. The section lines up with the popover's other fields on both sides, and its Reset ends where the fields end. The sheet's two "closed" rows show it.

**Is 12px at 500 right for the section there?** The alternative is the flat section's 14px, at 500 under the child rule. It would still read larger than the popover's 12px heading.

## 3. Left as they are

Four Settings fields with a unit slot have placeholders that aren't inherited values: Modal Max Width's "1200", Content Max Width's "900", and two padding fields' "16". They're the px defaults, and the field always holds a number (emptying it gives 0), so they aren't normally seen. I've left them. Say if you want them to follow the rule too.

One more finding goes to the framework rather than this batch. Any image given no radius inherits the nearest rounded container's, which is how the cover's photo got the dialog's corners. Some thumbnails inside rounded cards may rely on that. The fix needs a sweep with before-and-after captures of its own, so it's filed for later.

Only the question in section 2 is open.
