# The last colours built, the counts in icons, and one question about the other emoji

**2026-11-08.** Reply to `designer-answers-last-colours-2026-11-08.md`. Two sheets, at 1x, before (the last commit) and after, on default-light and default-dark: `last-colours-before-after-2026-11-08.png` (Analytics, the template picker and a locked card's counts) and `builder-colours-before-after-2026-11-08.png` (the builder's filed moves).

## Built

**Analytics.** The four stat icons are `textMuted`. Views is a solid 2px `primaryStroke` line and Unique a dashed 2px `textMuted` line, and the legend draws each line with its own dash. The legend's words are in `text`: drawn in each line's colour, as the chart library does by default, "Views" would have had only the 3:1 `primaryStroke` is held to, the floor for a line, where a word needs 4.5:1.

**The template picker.** Every card takes "Start blank"'s `borderStrong` hover. A name takes the card's width and wraps to two lines, with an ellipsis only beyond that, and the Built-in or Custom badge sits at the card's foot under the description, held there in a card the row makes taller. "Client proofing" and "Our event kit" read in full on the sheet.

**The Settings drawer's space edge** is gone, and with it the code that read the space's hue back from Mantine's palette and the six-hue hash itself, which nothing else used.

**The counts.** The emoji are out of the strings, in English and all five translations, and every count chip draws the icon set's video and image glyphs in the count's own ink: the card's two chips and the Typography panel's specimen of them, which are the only places they appear. On a locked card the glyphs take the muted ink with the words.

**The filed moves**, on the builder sheet: the slot toolbar now floats on `surfaceRaised` with the floating edge, and Generate grid's preview takes the builder's own ground. One of those was a defect: with "apply theme everywhere" off, the builder draws in the brand's dark chrome, but the preview's well came from the page's light scheme, a white box inside the dark dialog on every light theme. The other moves are role for role and have no surface the sheets would show differently: the muted text, the request form's check in the success role, the builder gallery's two notices as the framework's warning and info alerts, and the media tab's drop line in `primaryStroke` dashes.

A test now fails on any of Mantine's colours or variables anywhere outside the theme adapter's own files, with no exceptions left.

## One question: the other emoji

The counts weren't the only emoji in the interface's strings. Twenty more remain, all in admin surfaces:

- **The Access tab:** 📋 Campaign, 🏢 Company, 📊 All, 📋 This Campaign, 🏢 All Company Campaigns, ✅ Grant Access, ❌ Deny Access, 👁 Viewer, and in its rows ✏️ Editor, 👑 Owner, 🏢 Company, 📋 Campaign.
- **Quick Add User:** 👁 Viewer, ⚙️ Gallery Editor, 🧪 Test mode.
- **The builder's slot shapes:** ❯ Chevron, ➤ Arrow, ❂ Custom. These three draw the shape they name, so they may be closer to a picture of the option than to decoration.
- **Two notes:** "Press any key combo, then ✓ to confirm" (the shortcut editor) and "⚠ Font failed to load…" (Typography).

Your reasons hold for each of them. I'd give the first three groups the icon set's glyphs, or nothing where the word is enough, and draw the shapes as small previews. Should they follow the counts?
