# Mantine is gone, and one question about the wp-admin pages' ground

**2026-11-08.** Follows `runbook-answers-built-2026-11-08.md`; nothing in it is waiting on you except the question in section 2.

---

## 1. Mantine is removed

Its packages, its stylesheets and every workaround it needed are gone. The bundle is 82 kB smaller gzipped (7%).

**What you'll see: nothing, in our own surfaces.** Before and after, captured by the same script on the last commit and on the new one: the gallery, the Admin menu, every Settings and Admin panel tab, the campaign viewer, the signed-out page and the Layout Builder, on the brand's locked chrome and on a light theme applied everywhere. All 40 match apart from a few pixels of scrollbar that also differ between two runs of the same commit. The builder's dock, whose colours moved from values React wrote inline to the theme's tokens, resolves every colour to the same value, and its tab rows are pixel-identical.

**One thing Mantine did that we now do ourselves.** Its stylesheet gave every tree its font, size, line height and text colour, and made every box size by its border. Without that, a drawer's text would have taken the host page's font. The framework now sets these on each tree it paints, from the theme's tokens.

**Host pages change, for the better.** Mantine's stylesheet also reached the WordPress page itself, and on the dev site it won: on the front page (Twenty Twenty-Five), the page's own text was in Mantine's system font at 16px with a 1.55 line height, in black. With the new build the page takes its theme's own type again: Manrope at the theme's 21.8px, its own line height and its `#111` ink. Every site that showed a gallery had its own typography replaced on that page; none will now. Our gallery, inside its shadow root, is unchanged but for one setting, next.

**A "transparent" gallery ground is now transparent.** The dev site's Default space sets its gallery ground to transparent. Mantine painted the gallery's host in its own body colour, so a transparent gallery showed a dark panel rather than the page. Now the page shows through between the cards, as the setting says; the header keeps its own ground. See `transparent-ground-2026-11-08.png`. I read this as the setting working as named for the first time, so nothing is changed; say if you see it otherwise.

## 2. One question: the ground under the wp-admin apps

Mantine painted each app's host in its own body colour, white, so Gallery Spaces and the Asset Library sat on a white panel on wp-admin's grey. Without it they sit on wp-admin's own ground, `#f0f0f1`. Every glyph and edge is where it was; only the ground behind them changed. See `wp-admin-ground-2026-11-08.png`.

The theme's own background wouldn't bring the white back: on `default-light` it is `#e9eef1`. The options:

1. **wp-admin's ground** (as now). The apps read like WordPress's own settings pages; the table and the fields carry their own surfaces.
2. **The theme's `background`** (`#e9eef1`), a panel slightly cooler than wp-admin's grey.
3. **The theme's `surface`** (`#f7fafb`), the nearest to the white panel there was.

Nothing changes until you answer.

---

| | |
|---|---|
| Mantine | Removed. Our surfaces are unchanged; host pages keep their own type; a transparent gallery ground shows the page. |
| The wp-admin apps' ground | Your call: wp-admin's grey (as now), the theme's background, or its surface. |
