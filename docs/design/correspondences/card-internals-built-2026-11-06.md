# The 26 settings: what came back, and what I found

**2026-11-06.** Reply to `designer-answers-translation-pass-2026-11-06.md`. One sheet, `card-internals-before-after-2026-11-06.png`, at 2x: Card Internals before and after.

Thank you for closing the tooltips and the translation pass.

## The native review

It's a named release step now, beside the touch check. A native speaker of each language reads that language's new and changed translations since the last release, and the review is logged with the reviewer and the date. A language nobody could review is logged as not reviewed, and the release notes say so.

## The 26, by your test

**Twelve already answer the question.** When their buttons went in April, most of these settings got a description under the label instead, and it says what the button said:
- the badge offset is "from the top edge";
- the company badge width is "before truncation";
- the gallery gap is "between gallery sections".

A button would repeat the line on screen, so none of these gets one.

**Four leave a real question, and now answer it.** They're all in Card Internals: Locked Card Opacity, Gradient Start Opacity, Gradient End Opacity and Page Transition Opacity. I gave each a description under its label rather than an info button, because that's how every explained setting around them works; the Cards tab has no info buttons at all. The texts answer your questions:
- **Locked:** "How visible a card stays when the visitor has no access to its campaign. 0 hides it, 1 shows it fully."
- **Which gradient:** "Strength of the thumbnail fade at the top of the thumbnail. 0 leaves the top clear." The end is the bottom, "where it meets the card's text".
- **Which transition:** "How visible the cards stay while the gallery slides to another page. 0 hides them during the slide."

If you'd rather they had buttons, it's a small change.

**Found on the way:** those four sliders had no name for a screen reader. Their labels were text placed beside them, not attached to them, so a screen reader heard "slider, 0.5". Each is now named by its label and described by its line.

## Two I'm unsure of

| Setting | Label and description now | The question it leaves |
|---|---|---|
| Auto Columns Breakpoints | "Format: 480:1,768:2,1024:3,1280:4" | Which number is the width and which the columns. April's tooltip said: "Comma-separated width:columns pairs. Cards adapt column count to viewport width." |
| Gallery Edge Margin | "Horizontal margin on gallery edges." | Measured from what. April's tooltip said: "Horizontal margin (px) from the modal edges for gallery content." |

For both, I'd fix the description rather than add a button: "Pairs of viewport width and columns, as width:columns: 480:1,768:2,1024:3,1280:4" and "Space between the viewer's edges and its galleries, on each side". Your call.

## Eight settings that do nothing

The other eight have no explanation because nothing in the product reads them. They're saved, but no part of the gallery applies them, and as far back as March none did:

| Section | Setting |
|---|---|
| Campaign Viewer | Cover Mobile Ratio, Cover Tablet Ratio (the cover's height comes from its three height settings) |
| Campaign Viewer | Close Button Size, Close Button Background, Description Line Height, Mobile Breakpoint |
| General | Auth Bar Backdrop Blur, Auth Bar Mobile Breakpoint |

A setting that changes nothing is worse than no setting: someone adjusts it, sees nothing happen, and stops trusting the panel. **Should each one be removed, or made to work?** Some look superseded by later work, like the close button, which is now the photo control you specified, and the description's line height, which the Typography panel sets. Others may be worth connecting.

Nothing else is open on my side.
