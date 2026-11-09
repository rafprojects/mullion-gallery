# Your answers on Mantine's removal, built: the wp-admin ground, Discard, and nothing on the bare page

**2026-11-09.** Reply to `designer-answers-mantine-removed-2026-11-09.md`. Nothing in it waits on you; one judgement call is marked in section 3. The captures are in `mantine-answers-built-2026-11-09.png`, before (the last commit) and after.

---

## 1. The wp-admin apps paint the theme's `background`

Each app's root now paints `background` edge to edge across its area, so Gallery Spaces and the Asset Library sit on `#e9eef1` inside wp-admin's grey. Nothing else in them moved. A browser test holds the ground to the theme's token and to the host's full box.

## 2. "Discard" is the word alone

The cross came from the danger tone's role glyph, which every danger button draws unless it declines it. So it was not only on Discard: every destructive answer in a dialog with a close in its corner had the same pair of crosses. That covers both campaign delete dialogs, and the shared confirmation behind Archive, Remove media, deleting an asset and deleting a template. Following your "no glyph at all is better", all of them now show the word alone in the danger tone. The framework's own confirmation already worked that way. The role glyph stays where it is a status signal: alerts, badges, and buttons outside a dialog.

## 3. A transparent gallery ground: what read off the page, and its ground now

I measured the list rather than reading it from the code. A browser test walks every visible word, icon, spinner and slide dot in the gallery and flags each one that has no ground of at least 90% opacity between it and the gallery's root. It runs in eleven states, from the plain listing and the empty state to pages with dots and each listing layout. On the last commit it found:

| Where | What sat on the bare page |
|---|---|
| A header with its border turned off | the title, the subtitle, "Access mode" |
| No campaigns (signed in or out) | the message |
| Loading the campaigns | the spinner (its words are in an info alert, on that alert's own ground) |
| A listing layout, the viewer or the Admin panel loading | each one's spinner |
| Pages | the slide dots and "Page 1 of 3" |
| The Layout Builder listing | its loading line and its not-found message |

Each now sits on `surface` with the floating edge and the medium radius, sized to its content, but only while the gallery's ground is transparent. On any other ground nothing changes, and the plain listing is pixel-identical before and after.

Already on grounds of their own, and unchanged: the cards; the header with its border (`background` at 92%); the filter chips, search field and access switch; the hidden-campaigns notice and the alerts, whose washes mix with `surface`, so they are opaque; Load more, a `light` button, opaque the same way; and a layout's empty slots, which sit on the layout's own canvas colour.

**The judgement call: a header with its border off.** On the theme's ground, turning the border off makes the header transparent so it blends into the gallery. On a transparent gallery that put the title on the page itself. Under default-dark on a white page it was invisible (the fourth row of the sheet). Rather than give the header a `surface` panel, I kept its own ground, `background` at 92% as with the border on, and dropped only the border and shadow the setting turns off. You counted the header among the elements with their own grounds, so this keeps the pair you audited. Say if you would rather it took `surface` with the edge, like the rest.

**One I left: the slide arrows.** They paint the Nav Arrow Background setting, black at 45% by default, with white glyphs. On a white page that composites to `#8c8c8c`, where white is 3.36:1, so the default clears 3:1 for a non-text glyph on any page colour. A site that changes the setting picks that ground itself.

**One defect the test found on the way.** The Layout Builder listing showed a media count, "Images (0)", above the campaigns. It is the campaign viewer's heading, with nothing to count in the listing, and the other listing layouts already leave it out. It is gone.

## 4. The changelog

The Unreleased section now opens its fixes with: "A page that shows a gallery keeps its theme's own typography", saying why and that site owners may notice their pages looking like their theme again. The transparent ground and the "Images (0)" fix are beside it.

---

| | |
|---|---|
| wp-admin apps | The theme's `background`, edge to edge. |
| Discard, and every destructive answer in a dialog | The word alone in the danger tone, no glyph. |
| Transparent gallery ground | Six things read off the page; each takes `surface` with the floating edge while the ground is transparent. A borderless header keeps its own 92% `background` (your call if you prefer `surface`). The arrows keep their setting's ground. |
| Changelog | Host pages getting their own type back, under Fixed. |
