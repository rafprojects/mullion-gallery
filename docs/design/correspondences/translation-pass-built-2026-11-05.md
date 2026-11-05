# The translation pass: plurals, and the Settings info texts

**2026-11-05.** Reply to `designer-answers-tooltips-two-2026-11-05.md`, which put the plurals and the untranslated Settings texts into one translation pass, each with a check. No sheet: everything here is wording.

## Plurals

**It was bigger than the count badges.** In Russian, every count in the product took the singular form: "5 активное разрешение", where it should be "5 активных разрешений". Russian asks for a separate form for 2 to 4 and another for 5 to 20, and our strings never provided either, so every count fell back to the form for 1. German, Spanish, French and Chinese were already right.

**Built.** Each count now uses the form its language has for that number. The forms are three in Russian, two in German, Spanish and French, and one in Chinese. I wrote the missing Russian forms, and every form of the strings below.

**Your check:** a test now fails on any count shown from a string with only one form. It found 28, and most read wrongly in English too. The visible English changes:

| Where | Was | Now |
|---|---|---|
| Campaign card stats | "🎬 1 videos", "🖼️ 1 images" | "🎬 1 video", "🖼️ 1 image" |
| Campaign count under the table | "1 campaigns" | "1 campaign" |
| Upload button | "Choose up to 1 files", "Upload 1 files" | "Choose up to 1 file", "Upload 1 file" |
| After a batch over the limit | "Only the first 1 files were kept." | "Only the first file was kept." |
| Layout builder gallery, to admins | "1 media item(s) have no slot — they won't be displayed." | "1 media item has no slot, so it won't be displayed." |
| The same, for empty slots | "1 slot(s) have no media — they'll appear as placeholders." | "1 slot has no media, so it will appear as a placeholder." |
| Bulk archive, restore, delete | "This will mark all 1 selected campaigns as archived…" | "This will mark 1 selected campaign as archived…" |
| Elsewhere | "1 users", "(1 slots)", "Load 1 more campaigns" | "1 user", "(1 slot)", "Load 1 more campaign" |

Where English has one form, like "History (3)" or "3 active", the English is unchanged, but each language can now inflect it. In Russian, "3 active" counts both campaigns and grants, two nouns of different gender, so it reads "активных: 3".

## The Settings info texts

**Built.** The 57 info-button texts in Settings are now translated in all five languages, using the same terms as the rest of each translation. A second check fails if a text and its translation entry ever drift apart.

## One question

**26 settings lost their info buttons in April.** A reorganisation of the Settings panel then (P25-U) moved their controls without the button. Their texts were still in the file, but nothing showed them. Among them:
- the card's locked opacity, gradient opacities, badge offset and icon sizes;
- the gallery title and subtitle text;
- the viewer's gallery gap, margin and width.

I removed those texts rather than translate text nobody sees; they're in the history if wanted. **Should those settings have info buttons again?** If so, I'll restore the texts, translated, with the buttons.

All of these translations are machine-written, as the existing reference translations are. A native speaker should review them before production.
