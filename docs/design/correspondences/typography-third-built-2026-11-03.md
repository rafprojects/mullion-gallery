# Gallery Title, the badges' own ink, the cover's text on solid surface, and one field a row in the popover

**2026-11-03.** Reply to `designer-answers-typography-followups-2026-11-03.md`, with the answer `designer-answers-admin-panel-2026-11-03.md` asked for about Cancel and the close. `typography-third-before-after-2026-11-03.png` shows each change before and after, on default-dark, with the cover on both themes.

## 1. Built

- **The rename.** "Gallery Title", "Gallery Subtitle" and "Gallery Header Settings", in all five languages. The saved keys stay, so no stored value moves.
- **The badges keep their own ink.** On the card's company badge and Access badge, the colour of an override no longer applies, and nor do its stroke and shadow; family, size, weight, case and spacing still do. Their previews in Settings do the same, so the panel shows what the card will. Their Color says "Not applied on the badge's own color.": the interface spells "color", so the note does too.
- **Letter Spacing reads `0 · theme`.** I checked all 16 elements on both default themes. Letter Spacing was the only field that inherited `normal`; Line Height was always a number.
- **The popover's fields keep clear of its scroll bar,** with the gutter the history list has.
- **Reset sits on the "Title Typography" row,** at its right. The cover's gear popover and the About heading's ("Heading Typography") were built the same way, so they changed too.

Your general rule is now rule 25 in `COLOR-SPEC.md`, which I've refreshed in this folder: a colour override applies only where the ground is the gallery's own theme.

## 2. The cover: measured, then built as you preferred

I made the text transparent and read the pixels under the title's and date's lines, on the 240px cover at 1280px wide:

| Under | Photo showing |
|---|---|
| The title's line | 20% at its foot to 31% at its top |
| The date's line | 7% to 15% |

So the title and date sat over a photo. One correction to the worst case: a white photo on the light theme is the mildest, within 3 levels of `surface`, because the light surface is nearly white. The worst are a black photo on the light theme (77 levels) and a white photo on the dark (73).

Ending the fade above the title was cheap, so it's built. The text block has a solid `surface` ground, and the fade (5rem, through the same 60% stop as before) sits above it. The ground under the title and date is `surface` by construction, and a colour override applies there as anywhere on the theme. The cost: on that 240px cover the solid block is 107px and the fade 80px, so the photo shows in full only in its top 53px. With a title that wraps on a phone, it's less.

## 3. What measuring the popover found

I measured every placeholder against the room its field has, and the clipped "normal · them" turned out to be the mild case. In the 340px gear popover, three fields across left Letter Spacing and Word Spacing no room for text at all: the unit and the steppers took it. Two across, Font Size showed "22px · th" (70px of text in 47px) and Line Height "1.4 · them". The scroll bar's gutter took the last few pixels.

So below 26rem the Typography editor gives each field a row of its own. That covers the three gear popovers, the builder's text panels and the Settings drawer at phone width. The Settings panel at its usual width keeps its rows. The popover gets longer; the last two rows of the sheet show it.

In Settings one overrun is left: the two badges inherit `0.24px`, and "0.24px · theme" needs 80px in a Letter Spacing field with 72px. See question 3.

## 4. Cancel and the close, in the four dialogs

| Dialog | Cancel | × |
|---|---|---|
| Edit Campaign | Closes without saving; asks "Discard changes?" first if anything changed | The same |
| Settings | Closes and reverts the theme preview. The edits stay as a draft, offered back when the drawer next opens. Only the header's Reset discards. | The same |
| Gallery config editor | Closes without saving, without asking | The same |
| Keyboard Shortcuts | No Cancel. Each change saves as it's made, and Done ends editing. | Closes |

So in all four, Cancel and × do the same thing, and in Settings nothing throws the draft away but Reset. The divider before the ×, the separator before Delete and the two colours are filed for the Admin panel follow-up.

## Four questions

1. **The cover's fade.** Keep 5rem, or shorten it (3rem, say) to give back more of the photo?
2. **One field a row below 26rem.** Is that the right answer for the narrow hosts, or would you rather keep two a row and make room another way, such as dropping the steppers there? The label drag and the arrow keys would remain.
3. **The badges' `0.24px · theme` in Settings.** Accept the 8px overrun for those two elements, or fit it some way you prefer?
4. **Cancel's labels.** Given the table, do Edit Campaign's and Settings' "Cancel" stand? And should the gallery config editor ask before discarding, as the campaign editor does?
