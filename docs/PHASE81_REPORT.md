# Phase 81 - Consumer migration and Mantine removal

**Status:** In progress (P81-A and P81-F done; P81-B under way, the auth bar, Settings, auth bar follow-up, upload dialogs, Settings follow-up, upload follow-up, Typography follow-up, Admin panel, third Typography and Admin panel follow-up batches done)
**Created:** 2026-09-10
**Last updated:** 2026-11-03 (P81-B's Admin panel follow-up: the close set apart, Delete in a group of its own, the last two Mantine colours in the rows. Earlier, the third Typography batch: the rename, the badges' ink, the cover's fade ended above the title. Earlier, the Admin panel batch, and a manual checks runbook for the phase, `testing/PHASE81_MANUAL_QA_RUNBOOK.md`. Earlier, P81-B's Settings batch: the unit field onto the framework, the clipping measured and held, the theme selector's snapshot exact. Earlier, the auth bar batch: the four auth files moved and the floating Admin control into the overlay root; earlier the same day P81-A closed). 2026-10-25 (P81-E added from Phase 80's audit). 2026-10-02 (P80-F settled the manager hosts and the tooltip rule, and placed the 22 tooltips that break it into B; earlier the same day Phase 80's follow-ons were placed into B and D, including `useBroadcastStaleness` and the notification and confirm migration; the Settings panel clipping defect added to B on 2026-09-14)
**Manual checks:** [PHASE81_MANUAL_QA_RUNBOOK.md](testing/PHASE81_MANUAL_QA_RUNBOOK.md) lists every check this phase needs by hand, with its status. Each batch adds its own.

### Tracks

| Track | Description | Status | Effort |
|-------|-------------|--------|--------|
| P81-A | Style props and the size and variant scales: the mechanical bulk of the migration | Done 2026-11-03: every name flipped; seven files held on Mantine move with P81-B | Large |
| P81-B | Migrate the consumers, theming-critical surfaces first | In progress: the auth bar, Settings, auth bar follow-up, upload dialogs, Settings follow-up, upload follow-up, Typography follow-up, Admin panel, third Typography and Admin panel follow-up batches done 2026-11-03 | Large |
| P81-C | Test, story and e2e harness migration | Planned | Medium |
| P81-D | Remove Mantine and delete the workarounds it required | Planned | Small-Medium |
| P81-E | Small defects found during Phase 80's audit: an escaped ampersand in every interface string, a flickering admin menu at 320px, alt text lost on export, a broken CLI, and three layout faults | Planned | Small-Medium |
| P81-F | The size basis: one token step is the same physical size on every host, whatever the host's root font size | Done | Small-Medium |

---

## Rationale

1. **What this phase is.** The framework exists after Phase 80 and nothing uses it. This phase moves 142 files onto it, then deletes what it replaced. It is the largest phase by file count and the least interesting by design content, which is exactly why it is separated: mixing it into Phase 80 would have put "does this component work" and "did this screen change" in the same diff.

2. **Why the style props are their own track.** They are the single largest mechanical cost of leaving Mantine, and they are independent of which components exist.

   | Surface | Count |
   |---------|-------|
   | Mantine style props (`gap`, `c`, `fw`, `mb`, `py`) | 1,535 |
   | Literal `size`, `variant`, `radius`, `color` props | about 1,500 |
   | Files importing `@mantine/core` | 142 of 357 non-test |
   | Test files rendering through the Mantine provider wrapper | 117 |
   | Storybook stories with the Mantine decorator | 16 |
   | e2e specs using Mantine class selectors | 3 |

   This cost is identical under any replacement, including Mantine's own headless mode, which is why the evaluation treated headless Mantine as a fallback rather than a cheaper route.

3. **Why removal is a track and not a side effect.** `adapter.ts`, `chromeTheme.ts`, `chrome-portable.scss`, `AdminChromeProvider`, `adminChromeStyles()` and the `--mullion-builder-*` bridge are load-bearing until the last consumer moves. Deleting them is a deliberate step with its own verification, and several of the P77-A guards are written against a world where they exist and must be retargeted rather than deleted.

4. **The release gate.** The user decided on 2026-09-10 that release does not wait for full removal: it waits for the framework, the behavioural components and the theming-critical surfaces, with the long tail migrating behind the facade afterwards. P81-A, P81-B's first wave and P81-C are therefore pre-release; P81-B's tail and P81-D may land after. That is what the facade's ESLint boundary exists to make safe.

5. **Success.** `@mantine/*` appears in no `package.json`, or appears with a written reason and a shrinking allow-list. The theme adapter is gone. No screen changed except where the designer intended it to.

## Key Decisions

| # | Decision | Resolution |
|---|----------|------------|
| A | Does the release wait for full removal? | **No.** User decision, 2026-09-10: ship when the visible surfaces are migrated; the long tail follows behind the facade. Recorded because it is the decision that lets Phase 82 start before this phase ends. |
| B | Pixel parity or refresh? | **Refresh, with the designer.** User decision, 2026-09-10. `theme-qa` baselines are recaptured per surface as the refresh lands, so a moved pixel is evidence to review rather than an automatic failure. This is the one phase where the Phase 78 rule "a refactor moves zero pixels" does not apply, and saying so explicitly is what keeps that rule meaningful everywhere else. |
| C | Codemod or by hand? | **Codemod for the mechanical props, by hand for the rest.** `gap`, `align`, `justify`, `wrap`, `p` and the spacing props map directly and are worth automating across 1,535 occurrences. Colour and typography props (`c`, `fw`, `fz`) become `Text` variants or classes and need judgement. |
| D | What happens to the 3 e2e specs using Mantine class selectors? | **Retargeted to our own stable attributes**, not to the framework's internal class names. An e2e selector that depends on a library's generated class is the same fragility in a new costume. |
| E | Does `@mantine/hooks` go too? | **Yes, by default.** Seven hooks in 12 files, about 150 lines to own, and keeping one styling-free Mantine package for that is not worth the dependency. Reversible if the migration finds a hook that is harder than it looks. |

## Execution Priority

0. **Phase 80's P80-D, P80-E and P80-F land first.** P80-F settles two things that change what this phase migrates onto (whether `notify` and `confirm` are one store per page, and whether the overlays stay in the overlay root), and P80-D's keyboard suite is the regression net for every surface batch below.
1. **P81-A** first. It is mechanical, it touches almost every file, and doing it before the component swap means each file is touched once for props and once for imports rather than churned twice in one diff.
2. **P81-B** next, theming-critical surfaces first: the Settings panel, the Layout Builder chrome and the admin panel, because those are where Phase 76's defects lived and where a regression is most likely.
3. **P81-C** alongside B, per batch. A migrated component with an unmigrated test harness is untested.
1a. **P81-F** before P81-A's pass 2 reaches `Stack` and `Group`. Pass 2 reads numbers in the tokens' basis, so the basis has to be fixed first (designer, 2026-10-25).
4. **P81-D** last, and only when the allow-list is empty or its residue is documented.

---

## Track P81-A - Style props and the size and variant scales

### Problem

1,535 Mantine style props and about 1,500 literal `size`, `variant`, `radius` and `color` props are spread across the component tree. The framework deliberately does not reproduce Mantine's full style-prop surface, so these cannot be carried over unchanged.

### Fix

A codemod for the direct mappings onto the framework's layout primitive props, which render as inline custom properties. Colour and typography props become `Text` variants or classes. The `size` and `variant` scales are the designer's to set, and the mapping from Mantine's scale to ours is written down once and applied uniformly rather than decided per file.

**Data point from P79-B (2026-09-12).** Responsive style props were partly inert until P79-B. React 19 inserts Mantine's hoisted `__mdi__` sheet as a root's first child, so a responsive prop setting the same property as the component's core rule (`Card` with `p={{ base: 'sm', md: 'md' }}`, four sites in `AccessTab`) lost to the core rule at the base breakpoint while Mantine's sheet was a `<style>` after it. P79-B registers Mantine's sheet in the `mullion.vendor` cascade layer, so the hoisted rule now wins and those cards take `sm` padding below `md`. The codemod should carry the responsive intent (the values as written), not what painted before P79-B.

**Data point from P79-0 (2026-09-13).** The framework `Container` scale is `40rem` to `90rem` (`xs` to `xl`) where Mantine's is 540px to 1320px, so the names do not map one to one: the single `size="sm"` call site moves from 720px to 768px. The mapping document should list the container scale beside the spacing scale rather than carry the step names across unchanged. `Text` and `Title` carry no colour of their own and inherit, as Mantine's do, so `c="dimmed"` becomes `tone="muted"` and an unqualified `Text` needs nothing.

### Pass 1 (2026-10-25)

**The execution order above cannot work as written, so A runs in two passes.** Consumers render Mantine until their name flips in `src/ui/index.ts`, and Mantine ignores the framework's prop names: renaming `c="dimmed"` to `tone="muted"` ahead of the flip silently un-styles 236 `Text` sites. User decision, 2026-10-25: pass 1 moves now only the style props the framework drops entirely; pass 2 runs the renames per component name, in the commit that flips it. The mapping for both lives in [UI_SCALE_MAPPING.md](UI_SCALE_MAPPING.md).

**Pass 1 writes inline styles, not utility classes.** Utility classes were the user's first choice and were rejected on measurement. Mantine renders a style prop as an inline style, which beats everything. Mantine's own sheet sets `margin: 0` on `Text`, `Title` and about 75 other rules, and `main.tsx` loads that sheet unlayered into the document, where it beats `@layer mullion.components`. A `mullion-mt-sm` class would therefore lose on light-mount galleries and in wp-admin. Moving the prop into `style` on the same element, ahead of anything the caller wrote (Mantine's `Box` merges `style` after the style props), renders the same declaration under either library.

**Values keep Mantine's reading exactly.** A scale step becomes `var(--mullion-spacing-sm, var(--mantine-spacing-sm))`. The fallback serves the 72 `.tsx` files reachable from the wp-admin apps, which run under a bare `MantineProvider` with no `--mullion-*` tokens until P81-B. Mantine's default spacing and font-size scales equal `_base.json`'s, no theme overrides either, and `--mantine-scale` is never set, so the two variables are interchangeable wherever both exist. A number becomes rem (`4` is `0.25rem`) because Mantine's `rem()` divides by 16; pixels would match only on a host whose root font size is 16px. That exposed a discrepancy in `scale.ts`, which reads numbers as pixels while claiming to match Mantine. It is recorded as an open question in the mapping document, for pass 2.

**What moved.** `scripts/ui-codemod-pass1.mjs` moved 330 props on 280 elements in 66 files. It refuses a site whose merge order it cannot prove (a spread that might carry `style`, a non-literal `style`, an expression under a non-identity resolver). `getMullionDebugProps()` spreads are allowed because they return only `data-*` attributes. 14 sites were done by hand from that list, each checked against its type (`useTypographyStyle` returns `CSSProperties`, `SpaceSelector`'s `style` is `CSSProperties`, the badge offsets are numbers). Two responsive `h` objects stay for pass 2, since the framework has no responsive prop form. 265 colour props (`c`, `bg`, `ff`) are pass 2's by design.

**How it was verified.** `playwright.capture.config.ts` and `scripts/pixel-diff.mjs` give an exact before/after comparison with no tolerance. Two captures of the unchanged tree agreed on all 16 `theme-qa` screenshots to the pixel, so the noise floor is zero and any differing pixel after the codemod is a finding. After the codemod, three captures were taken. Two matched both "before" captures exactly on all 16. The first differed by 25 pixels at the four corners of the open popup in `theme-selector-open-default-light`, and a third capture of the same tree did not reproduce it. That snapshot is the light twin of the non-deterministic dark one filed under P81-B's Settings batch, and the light one flips too, about once in five captures. Typecheck, lint, the allow-list check, vitest (277 files, 4,469 tests) and the full Playwright suite (205 tests) all pass.

**What the pixel diff does not cover.** `theme-qa` photographs the gallery shell and the Settings drawer. The Admin Panel, the Layout Builder, the modals and the wp-admin apps have no screenshots, so their neutrality rests on the construction argument above, which is the same for every site, and on the functional suites. Pass 2 cannot lean on that argument because it changes pixels on purpose, so each surface batch needs its own captures first.

### Pass 2 mapping settled (2026-10-25)

The designer answered every open row of the mapping (`designer-answers-ui-scale-mapping-2026-10-25.md`), and [UI_SCALE_MAPPING.md](UI_SCALE_MAPPING.md) now carries them as settled: colour names map to roles by what the component is, `Badge variant="dot"` becomes an outlined toned badge whose glyph replaces the dot, field `filled` is dropped, sub-token text floors to `xs`. Numbers are read as rem in the tokens' basis, which made the size basis itself the question: measured unprotected, and filed as P81-F. The data the designer asked for went back the same day (`ui-scale-mapping-data-2026-10-25.md`) with two questions still open: whether 6px (36 of the 136 numeric gaps) gets a step, and whether the builder's one inline-rename field earns a `bare` prop. The field-variant count in the first draft was wrong (28); it is 33, because `ColorInput` was missed.

### Pass 2: Stack and Group (2026-10-25)

**The rungs first.** `4xs`, `3xs` and `2xs` joined the spacing scale as optional keys, filled from `_base.json` and from the generator for a theme that predates them, so a runtime or uploaded theme still validates. Only `spacingValue` resolves them; radius and type keep five rungs.

**The wp-admin apps needed a provider before anything could flip.** The 72 files reachable from them rendered under a bare `MantineProvider`, so the framework's `Stack` would have had no `layout.css` and no tokens there: no `display: flex`. Both apps now mount `MullionProvider` scoped to their host, on `default-light` to match the Mantine default they always rendered in. Every sheet the provider adopts into the wp-admin document was checked first: all are scoped (`.mullion-gallery`, CSS-module classes, dockview's own) or already loaded there. This was P81-B's wp-admin item; pass 2 cannot start without it. The pages still need a browser check on the dev site.

**The codemod.** `scripts/ui-codemod-pass2.mjs Stack,Group` made 303 edits in 105 files: `p`/`px`/`py` renamed, numeric gaps folded onto the rungs per the designer's table, `component="span"` turned into `render={<span />}`, and the direct `@mantine/core` imports of the two names moved to `@/ui` (joining an existing `@/ui` import where there was one, and keeping multi-line imports multi-line). Most of the app had imported them from Mantine directly rather than through the barrel, so the allow-list holds at 178: every moved file still names something else from Mantine. Six gaps went to the designer for review. `packages/shared-ui` cannot import `@/ui` and stays on Mantine until batch zero.

**Typecheck found three framework type gaps the showcase never exercised.** Layout props did not admit ordinary HTML attributes (`role`, `draggable`, drag handlers), though they always reached the DOM; `UiStyle` rejected a value typed `CSSProperties`, because an interface has no index signature; and `Justify` omitted CSS values such as `left`. All three were widened in the framework rather than cast at call sites.

**The pixel diff caught a framework defect.** The first capture after the flip moved 15 of 16 snapshots in one band: the gallery's filter chips had spread across their row. Custom properties inherit, so the inner chip `Group`, which sets no `justify`, read its parent's `space-between`; measured in a nesting fixture, it also inherited the parent's `align`, `wrap` and 20px of padding. Every layout primitive now resets the per-instance properties it reads, and inline values still win. `e2e/layout-nesting.spec.ts` failed on every property before the fix. Other families read `--mullion-radius`, `--mullion-pad` and their sizes the same way, so each gets this check before it flips; `Card.Section` reading its card's padding is the one deliberate inheritance found so far.

**Verified.** After the fix, one capture matched the original on all 16 snapshots and the other differed only at the known flaky popup corners. Lint, typecheck, vitest (278 files, 4,478 tests) and the full Playwright suite (210) pass. `Group grow` behaves differently from Mantine's when a child's content is wider than its share (37 sites, none photographed); that question went to the designer with the six review sites in `pass-two-begins-2026-10-25.md`.

### Pass 2 review round (2026-10-26)

The designer answered `pass-two-begins` the same night (`designer-answers-pass-two-2026-10-26.md`).

- **`Group grow` keeps equal columns whatever their content**, Mantine's behaviour: a panel's rows have to agree on where the columns are, and a field's width should not depend on its label. The framework's `flex: 1 1 0` let a wide child's minimum width wrap it onto its own line. `min-width: 0` fixes it. The nesting test's first version passed before the fix, because two wrapped children each fill a line and so measure "equal"; it now also asserts they share a line, and failed before the fix. Stacking a grow row that is too narrow for its fields is a P81-B panel rule, not this one.
- **A review's options are the adjacent rungs, never the old literal.** A literal needs a conversation.
- **The two sites the designer wanted looked at both take `2xs`,** the icon-and-label rung. Measured on the dev site with the gap switched inline: the campaign cover's company badge (logo then name) read detached at `xs` and crowded at `3xs`, and at `2xs` it now matches the campaign card's company badge. The section heading, with an 18px icon stood in for the one the site has switched off, read detached at `xs` and not cramped at `2xs`.
- **The deliberate inheritance is written down where the reset lives:** `layout.css`'s reset comment and `surface.css`'s `Card.Section` rule both name it.

**The wp-admin pages, checked on the redeployed plugin.** Gallery Spaces and Asset Library mount under the new provider with all 11 framework layout elements rendering as flex with token gaps, no Mantine `Group` or `Stack` left, and WordPress's chrome untouched. wp-admin's root is 16px and the user default is 16px, so the size basis there is exactly 1, which settles P81-F's open point about it. The only console errors were the service worker refusing the dev site's self-signed certificate in the test browser. The check found one unrelated defect, the `{{NAME}} (DEFAULT)` badge, filed under P81-E.

### Pass 2: Text and Title (2026-10-26)

**Parity first.** Reading the two `Text` components side by side found four differences, and each was settled in the framework before any call site moved. Mantine's line height follows the size step (1.4 at `xs` to 1.65 at `xl`), so the framework's fixed 1.55 would have re-spaced the 201 `size="xs"` sites; the rungs are now framework constants and `Text` picks the one for its size. Mantine resets an inner `Text` to regular weight, where the framework would have inherited a parent's weight through the same custom-property leak as the layout family; `.mullion-text` now resets it. The framework's `text-transform` defaulted to `none`, which blocks the natural inheritance a `Text` inside an uppercase badge relies on; it defaults to `inherit`. Size alone keeps inheriting, because Mantine's does (`--text-fz`). `Title` renders at 700, Mantine's heading weight and what every title has shown, rather than the framework's 600, until the designer decides. `e2e/layout-nesting.spec.ts` now nests a bare `Text` in a bold, large, uppercase one and asserts the inner takes size, line height and transform but not weight.

**The attribute typing moved up a level.** The layout family's fix for `role`, `id` and handlers became `UiAttributes<E>` in `element.tsx`, used by layout and typography alike, so each family that flips gets it without repeating it.

**The codemod.** `ui-codemod-pass2.mjs Text,Title` made 642 edits in 95 files with per-prop handlers: colour names to tones by the designer's table (`dimmed` and `gray` to `muted`, `dark` and `inherit` dropped), `fw`/`ta`/`tt`/`fz` renamed, `ff="monospace"` to `font="mono"`, `fs="italic"` to `italic`, `size="h3"` on a title to `size={3}`, and any pixel size under 12 floored to `xs` and listed. The allow-list fell from 178 to 175.

**By hand, seven sites.** Two conditional colours became conditional tones; `orange.4` became `warning`, the designer's own example; a drop-zone hint that turns blue while dragging over it became `primary`, since it is something the user operates; Mantine's `inherit` was dropped because the framework's inner span already inherits size and line height. The 9px white caption over a media thumbnail took `xs` on the designer's scrim, reaching 0.60 black at the caption line. **The lightbox caption was a contrast defect:** white text on a gradient of the theme's own background colour, so on every light theme it was white on near-white. It now takes the theme's text colour, which reads on that ground in every theme.

**Verified, and one regression found by looking.** Two fresh captures matched each other exactly and differed from the original only in muted text, with no glyph moving: "Access mode" and the empty-state line are slightly darker, the `muted` rung replacing Mantine's `dimmed` grey. In the open theme selector the same change was a regression: the checked option is filled with the primary colour, and its description went from a weak grey on teal to dark muted ink on teal, close to unreadable. The muted rung is measured against plain surfaces, never against that fill, so this was the README's "tint the ground or colour the ink, never both" in a transitional component. A rule in `chrome-portable.scss`, which P81-D deletes with the Mantine select, gives a toned `Text` inside a checked option the option's on-fill ink; the description now reads white on teal in both themes, better than it read before the flip. The framework's own `Select` marks the checked option with a check rather than a fill (P80-B), so the pair cannot recur once `Select` flips. Lint, the allow-list check, vitest (4,478) and the full Playwright suite (210) pass.

### The designer's Text and Title round (2026-10-26)

`designer-answers-text-title-2026-10-26.md` settled two things and asked for a CI row.

**Headings are 600.** The interface uses three weights, 400 body, 500 labels, 600 emphasis, and 700 belongs to the wordmark alone; the rule is now in `DESIGN_BRIEF.md`. `Title` moved to 600, and applying the rule found fifteen other 700s (the campaign viewer's stat figures, four builder panels' section labels, admin titles, the builder's template name and slot-number badges), all now 600.

**The caption scrim's number did not survive its own CI row.** The designer proposed that a caption over an image sit on a scrim reaching 0.60 opacity at the caption line, the theme's `background` with the theme's `text` where the surface is themed, and asked for a per-theme row proving `text` clears 4.5:1 over the worst photo. The row went into `contrastAudit.ts` (an all-white or all-black photo bounds every image, because browsers blend each sRGB channel linearly and luminance rises with every channel, so the row takes the weaker of the two). It reproduced the designer's two defaults exactly, 4.53 and 5.12, and failed 13 of the other 21 themes, worst Darcula at 2.40; theme text needs up to 0.81 (Catppuccin Latte). The scrim therefore reaches **0.85**, `CAPTION_SCRIM_OPACITY`, an engine constant that the lightbox paints through a token and the audit reads, so the gate checks what is drawn: every theme clears, the tightest at 5.01, and setting the constant back to 0.60 fails exactly the thirteen. Muted ink needs up to 0.99 on a scrim, so the lightbox's counter takes the theme's text. A browser check confirmed `color-mix()` resolves with its percentage from a custom property. Whether to keep one number or derive the opacity per theme went back to the designer with the badge question (`badges-and-the-scrim-2026-10-26.md`). The visitor-facing lightbox puts its caption below the image on a 93% black backdrop and never had this problem; its full review waits for `Select` and the dialogs, as the designer asked.

**Badges wait for a rule.** A toned badge carries its role glyph, and most of the product's 76 badges are not states: 19 categories, 18 counts, 19 tags or names and 5 roles against 15 states. The proposal sent with the full inventory: states take their role tone and glyph, everything else the neutral badge, with the two user-chosen colours (a space's, a company's) kept as data.

### Pass 2: Box, Center, Grid, SimpleGrid and Alert (2026-10-26)

**Four framework defects, found by reading before flipping.** `Box` wrote its padding as custom properties, but it has no class, so no rule read them: `<Box padding="md">` painted nothing, and the properties leaked into every descendant that does read them. It now writes `padding-block` and `padding-inline` as declarations, as Mantine's style props did. The feedback family (`Alert`, `Badge`, `Loader`, `Skeleton`) read `--mullion-pad`, `--mullion-radius` and their sizes with the same inheritance leak as the layout family, so an `Alert` inside a padded `Stack` took the stack's 32px; each now resets what it reads, and nothing in the framework relied on inheriting them (a button sizes its loader explicitly). `Alert` set `role="alert"` after the caller's props, which would have made the two `role="status"` alerts assertive; the role is now a default. `Container` read a number as pixels rather than in the size basis P81-F set up. The nesting spec gained a padded `Box` and an `Alert` inside a padded `Stack`; the alert check was proved by removing its reset, when it measured 32px.

**Three gaps for Mantine parity.** `Alert` gained `onClose` with a caller-supplied `closeLabel` (the framework has no strings of its own), rendering the framework's `CloseButton`. `SimpleGrid` gained Mantine's `xs` breakpoint. `UiAttributes` gained `ref`, which React 19 passes as a prop, and `Box`'s ref accepts any element because `render` can swap its tag.

**The codemod lost an edit and was fixed.** A file with two Mantine imports moving names into one existing `@/ui` import received two edits to the same range and came out corrupt; every moved name now lands in a single edit. The script also reports any Mantine style prop still on a flipped element instead of leaving it to reach the DOM, which is how `Box h={coverHeights}` surfaced.

**Responsive values moved into the components' CSS modules.** The gallery's empty state (`py={{ base: 60, md: 80 }}`) and three in the campaign viewer: the cover's height, which comes from site settings and so arrives as three inline custom properties with only the breakpoints in the module, the cover text's padding, and the stats grid's gap, which the module sets as `--mullion-gap` (unlayered, so it wins over the grid's own reset). The empty state is on a photographed surface and matched the previous capture to the pixel. The adapter-option strip in the gallery-layout settings used Mantine's fixed `gray.0`, near-white on every theme including the dark ones; it takes `surface2`.

**Verified.** Against the previous capture, the only change is the theme selector's checked-option description, from the ink fix made after that capture, plus the known flaky corners. Lint, the allow-list check (175 to 163), vitest (one snapshot updated, its diff five empty `class=""` attributes the framework `Box` does not print) and the full Playwright suite (210) pass.

**Not in this batch.** `Paper` and `Card` carry the elevation refresh (rule 13). `Badge` waits for the designer's rule. `Container` follows separately: it looked like a visitor-facing width change (Mantine's default is 960px with 16px inline padding, the framework's 1024px with none), but every gallery call site passes either an explicit width from `appMaxWidth` (default 1200px) or `fluid` when it is 0, and its inline padding from `appPadding`, so the defaults reach no visitor page. It flipped the same day: the one fall-through to Mantine's 960px default, the admin panel with both widths at 0, is pinned to 960, the gallery's two responsive `py` values moved into `CardGallery.module.scss`, and the photographed gallery shell, which these containers lay out, moved zero pixels. Lint, vitest (4,481) and the full Playwright suite (210) pass.

### The designer's badge and scrim round, and the Badge flip (2026-10-26)

`designer-answers-badges-scrim-2026-10-26.md` settled both questions.

**The themed caption scrim is derived per theme**, not a constant: the smallest opacity at which a theme's text clears 4.5:1 over the worst photo, floored at 0.60, below which a scrim reads as a smudge. It is the `caption-scrim` token in a new tier, `DERIVED_MEASURES`, beside the control heights, because the colour derivations' tests rightly require every value there to parse as a colour. On the bundled themes it runs 60% to 81%; the text audit reads the token as painted, a theme overriding it below its need fails (tested on Catppuccin Latte at 60%), and the registry now passes a theme's overrides to the text audit as it already did to the 1.4.11 one. The token was checked through the sanitiser into the emitted sheet.

**The visitor lightbox's caption does sit on the image sometimes.** The designer took its ground to be the 93% black backdrop, since the caption is placed below the image. Measured on the dev site at 1280 by 800, the caption block overlaps the image's band by 39px; with that photo the text happened to sit left of the image, but a wide image at the 90vw cap starts at x=64, under any caption. So the caption took the black scrim (rule 15, 0.60, white) and its `gray.4` counter took white, muted ink never going on a scrim. Both fixed overlays, the black scrim over the worst photo and the 93% backdrop over the worst page, are now audit rows, with a guard that `Lightbox.tsx` and the media picker still paint the audited opacities.

**Badges moved by the agreed split.** States take their role tone and glyph; a count that annotates a control (the active-filter count) takes `primary`; an urgent count (pending requests) is a state; categories, roles, names, tags and other counts are the neutral badge. The codemod gained an element-level hook that classifies by file and by text inside the badge, since a badge's meaning is not in its props, and spells out Mantine's defaults (`filled`, `md`) where a site left them so each badge keeps its shape. Nineteen sites whose colour was an expression were done by hand: severity and schedule helpers now return tones; media type, media source, template origin and role colours went, with their helper variables. "Unused" on the media usage badge is an urgent state and takes `danger`, listed for the designer.

**A correction to the inventory the designer ruled on.** The space-name badges' colour was not the user's data: `spaceColor()` hashes the instance id onto six Mantine palette names. So those badges went neutral like any other name, the settings drawer's P57-B machinery that read Mantine's variables back to paint them was removed, and `AdminPanel`'s `instanceId` prop, which existed only for that colour, went with it. Only the company badges carry a real user colour (`brandColor`); they keep it, with the white ink Mantine's filled badge gave them.

**The codemod's edit ordering was wrong.** An insertion and a deletion starting at the same offset (a new `tone` where the old `color` began) were applied insertion first, and the deletion ate the inserted text: two state badges silently kept their Mantine colour and three tags came out unparseable. Every badge file was reverted and the pass re-run with the wider edit applied first at a tie.

**Verified.** The badge flip moved nothing on the photographed surfaces, which carry no badges; the one differing snapshot was the theme select's four rounded corners, the antialiasing flake that snapshot has shown before. The space-badge unit test was rewritten for the neutral badge. Lint, the allow-list check (163), vitest (4,485, one unhandled teardown error from a Mantine transition timer that did not recur in two further runs) and the full Playwright suite (210) pass.

### Pass 2: Paper, Card and Card.Section, neutral first (2026-10-26)

**Split in two.** Rule 13 changes how surfaces look, and which `Paper` or `Card` counts as raised depends on its context, so the flip went first and painted exactly what Mantine did; the refresh goes after the designer has drawn the line between a panel and a raised panel (`badges-moved-surfaces-next-2026-10-26.md`).

**Framework parity, found by reading Mantine's sheet.** `Card` is padded md by default and is a positioning context; the framework's was neither, so un-propped cards would have lost 16px and absolutely positioned children (the campaign card's badges) would have positioned against the wrong ancestor. `Card.Section` conflated two values: it bled by its own padding rather than the card's and took the card's padding as its own, where Mantine's bleeds by the card's padding and has none. The card now publishes `--mullion-card-pad-*` for its sections, which nothing resets, and the "deliberate inheritance" exception recorded in the badge round is gone with the shared property. The surfaces also had the family leak (a `Paper` in a padded card took the card's padding, radius and ground) and now reset what they read. The nesting spec measured the card at 32px, the outer stack's `xl`, before the fix.

**One visible change on its own.** A bordered `Paper` used Mantine's fixed `gray-3` or `dark-4`, because the adapter set only the card's border; it now draws the theme's `border`, like the card.

**By hand.** `AccessTab`'s four responsive card paddings use the `useMediaQuery` hook at Mantine's md breakpoint, since that file has no registered stylesheet and an unregistered module would not reach the shadow root. The campaign card's responsive thumbnail band took the viewer-cover pattern in `CampaignCard.module.scss`. The campaign viewer's private notice was a `Paper` on Mantine's fixed `red.9` carrying the theme's text, dark on dark red on light themes; it is an assertive status message, now a filled danger `Alert`.

**Verified.** Photographed surfaces: only the theme selector's two corner flakes. `style-delivery.spec.ts` found the template-picker card by `.mantine-Card-root` and now finds it by a `data-testid` of ours (Decision D); its module-class assertion was tightened, because the framework's own `mullion-card` would have satisfied `/card/` alone. Lint, the allow-list check (163), vitest (4,485) and the full Playwright suite pass. The campaign card is visitor-facing and not photographed (the local data has no campaigns); it gets a look on the dev site at the next deploy.

### The designer's surfaces round (2026-10-26)

`designer-answers-surfaces-2026-10-26.md` settled the rule for surfaces: a container's ground is one rung above the ground it sits on, and where there is no rung above, it stays on that ground and takes `border` as a divider. It also made two small calls, both built: the media usage badge's "Unused" is `warning`, a nudge rather than an error, and the company badges pick black or white against the brand colour through `inkOn()` in the engine, exported from `@/ui`, whose comment says it is the better of two, not a guarantee (the test company's yellow went from white at 2.20:1 to black at 9.53:1).

**The campaign card, checked on the redeployed plugin.** Its zero padding is its own `padding={0}`; the thumbnail section sits 4px in because the site's card settings draw a 4px left accent border; the badges sit where the settings put them. The Access badge keeps its own eye icon instead of the success glyph, since the site passes one.

**The 31 surfaces were classified and sent before anything moves** (`surfaces-classified-2026-10-26.md`), with one premise of the designer's corrected: dialogs and drawers are not "already raised". The framework's `Modal` and `Drawer` paint `surface`, as the Mantine adapter did, so a card in a dialog has a rung above it and only a card inside such a card reaches the ceiling. Whether dialogs themselves should be raised went back as a question, with the table showing both outcomes. The admin panel's own card would lose its border under the rule as written, which is also flagged.

### Surfaces onto the ladder (2026-10-26)

`designer-answers-surfaces-classified-2026-10-26.md` kept dialogs and drawers on `surface`, since the backdrop is their elevation (a floating surface without a backdrop, a menu, a popover, a bar over a list, paints `surfaceRaised`), and corrected the designer's own table: a container that went up a rung carries `raised-bd` at every rung, the first included, and `border` is only a divider. So the admin panel's card keeps its edge on light themes by rule. Both clauses are now in rule 13.

**The framework needed an edge prop.** `raised` set the ground but no surface drew rule 13's edge, so `Paper` and `Card` gained `elevated`, which draws `raised-bd` (transparent on dark themes, so the box is the same size on every theme). Ground and edge stay independent because the ceiling case needs a raised ground with a divider. `e2e/surface-elevation.spec.ts` measures all three cases on `default-light` and `default-dark`.

**The batch.** 25 surfaces changed by the classified table: the admin panel's card is `elevated`; 23 panels over a panel are `raised elevated`; the one card at the ceiling (`MediaLibraryPicker.tsx:65`) is `raised withBorder`. The stat tiles in the analytics dashboard and the campaign viewer keep `border` as a divider, and the campaign card keeps the border its site settings draw. None of the 25 is on a photographed surface; the photographed set moved nothing beyond the known flake. Lint, vitest (4,489) and the full Playwright suite (212) pass. The admin panel on light and dark themes gets a look on the dev site at the next deploy.

**A numbering slip, corrected.** The caption-scrim rule was added as rule 14 of `COLOR-SPEC.md`, but rule 14 already existed (the `border` floor, 2026-10-07). It is rule 15 now, with the spec's header attribution, the phase notes and the visitor lightbox's comment corrected; the letters that called it rule 14 stand as sent, and the next one says so.

### Pass 2: the controls (2026-10-26)

**The framework's controls had drifted from Mantine's geometry.** Read off Mantine's stylesheet, an icon button is 18, 22, 28, 34 or 44px (28 by default), but the framework sized it at the input heights, 30 to 60px, which would have grown most icon buttons by 14px or more. Button side padding grows 14/18/22/26/32px with the size where the framework used 12/16/16/20/32; compact sizes have fixed heights and padding (xs is 22px with 7px) where the framework had an auto height; the default radius is `md`, not `sm`; and the label weight is 600, which the brief also asks of buttons, not 500. All are fixed in `control.css`, the icon button's default is `md`, and a numeric icon size reads in the size basis. `e2e/control-parity.spec.ts` measures every size and failed on each gap first. The controls also reset what they read, so a button in a rounded `Paper` no longer takes the paper's radius.

**API parity.** Control props admit HTML attributes (`title`, drag handlers). `FileButton` calls `onChange` with one file or null unless `multiple`, as Mantine's does, hands its render prop only the opener, and accepts `resetRef`.

**The batch.** `ui-codemod-pass2.mjs` made 240 edits in 76 files: control colours by the control table, `compact-*` to the step plus `compact`, and Mantine's `filled` default spelled out on icon buttons that relied on it. By hand: eight conditional icon-button colours (a toggled state is `primary`, its rest the neutral `default`, a lock is `warning`), `ConfirmModal`'s `confirmColor` became a typed `confirmTone` across its eleven callers, two `styles` objects became `style`, and the reset-link button's link attributes moved onto the `<a>` it renders. `Chip` stays on Mantine: the framework chip is one designed look and Mantine's had variants and a check mark, on the gallery's visitor-facing filter row, so it is the designer's review on its own. The allow-list fell from 163 to 161.

**What the captures show.** The admin's in-context settings gear went from Mantine's literal blue to the brand primary, by the rule. The Settings drawer's Cancel draws the framework's `default` variant border. **A disabled button changed character:** Mantine gave it a grey ground and a muted label; the framework draws its fill at 55% opacity, which on a light theme reads as an enabled button, faded. That went to the designer rather than being decided here. Seven unit tests asserted Mantine's `data-loading="true"` and now assert the attribute; one pinned `FileButton`'s old array-only callback. Lint, vitest and the full Playwright suite (213) pass.

### Pass 2: disabled controls and the chips (2026-10-26)

**Disabled is recessed.** The designer chose a neutral disabled state over the faded one: `background` ground, `border` edge, `borderStrong` ink, in every variant and tone, with no opacity (`COLOR-SPEC.md` rule 16). A loading button keeps its look, since it is busy rather than unavailable. `e2e/control-parity.spec.ts` reads the three colours off a disabled filled button and a disabled subtle danger icon button on both defaults; it failed on all of them first.

**The chips moved, in one look.** The designer kept the check mark as the signal that is not colour and chose one look, Mantine's `light`, for every chip (rule 17): `surface`, `border` and `text` at rest; the primary wash, a `primaryStroke` edge and the check when checked; hover moves only the edge; keyboard focus takes the inset ring, through a new `sibling-inset` focus mode for a clipped input. The framework chip took Mantine's geometry from its stylesheet (28px at `sm`, and a checked chip trades half its side padding for the check, so its width holds), lost its `tone` prop, and the codemod dropped the eight literal `variant` props across four files. The check shares the success glyph's path and takes no tone. At the designer's sign-off it went to a 2px stroke (the success glyph's 1.5px was the quietest thing on the chip, for the one signal that must survive without colour), and hovering a checked chip now deepens the wash to wash-strong and keeps the `primaryStroke` edge, where the first build swapped that edge for a neutral.

**Chip.Group defaulted the wrong way.** The framework group defaulted to `multiple`; Mantine's defaults to single choice, and the isotope filter relies on that without saying so. The default is now single choice, which kept that filter a radio group; one framework test that relied on the old default now says `multiple`.

**Two specs were measuring the old components.** The size-basis spec's gallery check measured `.mantine-Button-root` and `.mantine-Chip-label`, so after the button flip it measured only the chips, and after this one nothing past its own guard of five readings; it measures the framework's classes now. The showcase ring spec asserted the outset ring on the chip and asserts the inset one. The captures change in two places: the gallery's filter row (sent to the designer across six themes) and the settings drawer's disabled Save. Lint and vitest (4490) pass; the full Playwright run failed only on those two specs, and both pass after the fix.

### Pass 2: checkboxes, switches and segmented controls (2026-10-26)

**Geometry first, again.** A research pass compared Mantine's stylesheet with the framework's for the whole input family, and each claim used here was checked against Mantine's sheet before it was acted on. One was wrong: Mantine's segmented items are equal width only under `fullWidth`, not always, so that change was not made. What was fixed, all measured in `e2e/control-parity.spec.ts`, which failed on each first:

- **Checkbox and switch sizes.** The framework sized both in `em` off one font size, so every size step drew the same 18px box and the same 31.5 by 17.5 track. They now take Mantine's sizes per step (box 16 and 20px at `xs` and `sm`; track 32 by 16 and 38 by 20 with a 12 and 14px thumb). The switch keeps its audited border inside that outer size, and the thumb is centred in what is left, at the same inset either side.
- **The label row.** 12px from control to label, not 10, and a description now sits on the label's column as Mantine's did, where it had started under the control.
- **Segmented control.** 4px of track around the items rather than 2, an 8px radius with items and indicator 4px less, and item padding per step (6px at `xs`, 10px at `sm`) rather than 12px at every step. The 400 and 600 weights for resting and checked segments are kept: they are the framework's non-colour signal for the checked segment, where Mantine held 500 throughout.

**API.** A framework toggle hands `onChange` the boolean, where Mantine's handed it the event. The codemod rewrote 84 inline handlers that read only `e.currentTarget.checked` and lists anything else; one site passed a no-argument handler and needed nothing. 155 edits in 35 files. Three unit tests found a checkbox by label and now find it by role, because Base UI's checkbox and its hidden input share the label.

**The slider stays on Mantine for now.** Mantine's `xs` slider, 38 of the 56, is a 4px track with an 8px thumb that is all border; its default is an 8px track with a 16px thumb. The framework draws a 14px ringed thumb on a 4px track at every size. Matching Mantine would put an 8px drag target in the builder's property panels, which is a trade the designer makes, so it went to them with the fields' questions.

**What the captures showed.** Mantine's checked switch was close to invisible on both default themes in the settings drawer: a near-white track with a dot on light, a hollow ring on dark. The framework's is a filled primary track. The captures also caught a defect the parity spec had not: Base UI renders a field's description as a `<p>`, and neither the toggle nor the text field reset its margins, so each description sat 12px lower than it should and pushed the next field down. Both are reset, the spec measures the gap under a toggle's row and the text field description's margin, and it failed on both first. The described switch is still about 5px taller than Mantine's, because its description keeps the type scale's 1.4 line height where Mantine used 1.2.

**A test-harness lesson.** Readings taken straight after load landed mid-transition once the fixture grew: colours ease in from their initial values when the component sheet is adopted. The parity spec now waits for the showcase's finite animations to finish before it reads anything.

### Pass 2: the designer's toggle conditions, and the slider (2026-10-26)

The designer approved the toggles with conditions and chose the framework's one slider (`COLOR-SPEC.md` rules 18 and 19). Each change below failed `e2e/control-parity.spec.ts` first.

- **A checked switch's edge is `primaryStroke`.** The fill is 2.95:1 against `surface` on default-dark and the track is the switch's outline, so the edge takes the stroke and the fill stays the thumb's audited ground. The engine's 1.4.11 audit gained three named checks, `primaryStroke` on `surface`, `surface2` and `surfaceRaised`; all 23 themes pass, as they should, since the stroke is selected against those grounds, but a theme that overrides it now fails by name.
- **Segments reserve their 600 width.** Each label carries a hidden 600-weight copy as generated content under `visibility: hidden`, so choosing a segment moves nothing and the copy is neither read out nor found by a text query.
- **The "Items Per Page" label was muted** because the Mantine theme adapter painted `NumberInput` and `ColorInput` labels `textMuted`. Both are `text` now; the framework's labels already were.
- **The slider moved, as one slider.** A 14px thumb on `surface` with a 2px `primaryStroke` ring, the filled track `primaryStroke` and the rest `border`, recessed when disabled (rule 16) rather than faded. Its 20px row gained a band 2px above and below it as a pseudo-element, so the drag target is WCAG 2.2's 24px and no panel moves; the spec checks both edges land on the control and fails without the band. Mark labels were already centred on their values, and there are no dots. The spec reads the hit test after scrolling the slider into view, because `elementFromPoint` sees only the viewport.

### Pass 2: the fields (2026-10-26)

**Measured, not read.** The research pass left the label block unresolved, so a Mantine `NumberInput` was measured in the running settings drawer: a 36px input with 8px corners and 12px padding, a label row of 24.8px (set by the inherited 16px line box, not by the label), the description directly under it at 14.4px, then 5px to the input, and steppers 24px wide in two 17px halves with `tabIndex=-1` and `aria-hidden`. The framework's 19.6px label plus its 5px gap lands the input at 24.6px, so its gaps were kept and only the order changed; a described field is about 2px taller because the description keeps the type scale's 1.4 line height.

**What the designer decided, and what was built** (rule 19), each failing `e2e/control-parity.spec.ts` first:

- **Label, description, input, error.** The description moved above the input in the shared field shell and in `NumberInput`, which renders its own.
- **8px corners**, the same as the buttons, and the label at the field's size (12px at `xs`, 14px at `sm`), 500 and `text`. The input is padded a third of its height and takes the size's font, as Mantine's was.
- **Stacked steppers by default**, 17px at `xs` and 24px at `sm`, `textMuted` chevrons behind a `border` divider with a subtle icon button's hover, out of the tab order and hidden from assistive tech, since the arrow keys are the keyboard path. The flanking minus and plus are `controls="flank"`; `controls="none"` is Mantine's `hideControls`.
- **Disabled is recessed** by rule 16, steppers included, rather than faded.
- **One field look.** The codemod dropped `filled` from 29 fields. The builder's title is `variant="bare"`: no ground or edge at rest, both reserved so nothing moves, an edge on hover and the ordinary field once focused, which the spec checks for position as well as paint.

**A silent API gap.** `NumberInput` took no attributes beyond its props, and TypeScript accepts any hyphenated attribute on a component, so the `aria-label` on nine number fields and a test id on one would have vanished without a compile error. It now passes a named set of input attributes through to the input. `TextInput` gained `onClick`, `autoFocus` and `type="datetime-local"`, which call sites already passed.

**Two behaviour changes the first verification caught**, each with a unit test that failed first:

- **An explicit `aria-label` lost to the visible label.** Base UI's field links its input to the label with `aria-labelledby`, which outranks `aria-label`, so the media dialog's URL field, labelled "External URL" and named "External media URL", lost the more specific name and two end-to-end flows could not find it. Under Mantine the `aria-label` won; it wins again.
- **Number fields grouped their digits.** Base UI formats by locale, so a pixel width showed "1,200". Mantine showed plain digits unless asked, and so does the framework now.

Eight unit tests found a number field by its displayed value and now skip Base UI's `aria-hidden` twin input, which exists for form submission, while still requiring exactly one visible match.

**Field sections, caught by the captures.** The gallery's visitor-facing search showed its placeholder about 12px further in than Mantine's: the framework padded the section and the input both. A section is now a square the field's height wide and the input gives up its padding beside it, so the text starts 37px from the outer edge, as Mantine's did; the spec measures both sides.

**Disabled toggles follow rule 16 too.** A disabled switch or checkbox faded to 60%; it is now recessed like every other control, its label in `borderStrong`, and the spec checks off, on and checked on both defaults.

**Found in the designer's crop: the off switch has no visible thumb.** The thumb is `surface` on a `surface2` track, 1.02 to 1.23:1 across the 23 themes and ΔE00 0.75 on default-light, so an off switch reads as an empty outlined pill. Mantine drew a white thumb on a grey track. It went to the designer with a proposal rather than being changed here.

**The batch.** 138 codemod edits in 46 files, after the codemod learned to read `true` and `false` literals (it had reported `allowDecimal={false}` as "not false"). By hand: four sites carried Mantine's empty-string value for an empty number field through their own state and now carry `null`; the builder's layer rename keeps the row's 22px height by overriding the `xs` control height, in the size basis; the builder title, the layers search and the access-request form lost their `styles` overrides to the one look; and `SearchableEntityInput` lost `rightSectionPointerEvents`, so clicking its search icon no longer focuses the field. `UnitScrubField` keeps Mantine's `NumberInput`: it is the component the unit slot was built to replace, and its rewrite is P81-B's. The allow-list fell from 161 to 160.

### Pass 2: the fields' sign-off (2026-10-26)

The designer approved the fields and the slider. Two follow-ups, each failing `e2e/control-parity.spec.ts` first: an off switch's thumb is `textMuted`, so its position shows (5.27:1 on default-light, 6.88 on default-dark, and distinct from the `borderStrong` disabled thumb by ΔE00 11.4 and 17.8 in the designer's measurement); and the password reveal is the eye and eye-off in a 24px target, named "Show password" with `aria-pressed`. Rule 18 now specifies the switch's three states.

### A regression in locked chrome, found before the dialogs moved (2026-10-26)

**Moved controls painted the gallery's theme inside locked chrome.** The Settings drawer, the responsive config editor and the Layout Builder take the brand palette when chrome is locked, through `AdminChromeProvider`, which is a Mantine provider plus Mantine-only class and attribute plumbing. The framework controls moved in this track read the framework's tokens, which none of that sets, so from the buttons batch on, the drawer's Cancel and Save, its switches and its number fields painted the gallery's tokyo-night while the Mantine parts around them painted the brand. The `display settings dialog, chrome locked` capture compares at 10% and passed throughout. Found while planning the dialogs, by reading that capture rather than its result.

**The fix** is the framework's own mechanism: a nested `MullionProvider` with `mode` from the chrome setting, inside each Mantine container's title and body (it renders `display: contents`, so no layout moves). The config editor takes it through a `chromeMode` prop and a top-level `ChromeScope`, so the subtree never remounts. `theme-qa.spec.ts` gained an exact test: with a tokyo-night gallery and locked chrome, the drawer's Cancel button, its switch and its number field must resolve the brand's `surface`, and it failed on the button first. When these containers move to the framework themselves, the nested provider is how their own popups take the chrome's palette, and `AdminChromeProvider` goes with the last Mantine part inside them.

### The overlays, before they move (2026-10-26)

A research pass compared the overlay family with Mantine's stylesheet and the theme adapter. Its findings split in two. Differences of size, spacing and motion were fixed in the framework now. Differences of look went to the designer (`overlays-before-they-move-2026-10-26.md`), because some contradict what Phase 80 assumed: the framework's `overlay-bg` comment says the shipped scrim is black at 0.6 on every theme, which holds for the two drawers, but the adapter gives all 26 modals the theme's `background` at 0.75, a 1px border and a header divider. The menus' full-bleed rows with the rail are the designer's from 14 September and stay.

Fixed in the framework, each failing `e2e/control-parity.spec.ts` or `overlays.test.tsx` first:

- **A named size was a spacing step.** `Modal` and `Drawer` passed `size` through `spacingValue`, so `size="md"` was a 16px-wide dialog; 17 modals pass a name. A name is now one of Mantine's dialog widths, 320 to 780px, with 440 the default for both, where the framework had 416 and 352.
- **Placement.** A modal sits 5dvh from the top and at least 5vw from each side, and is not centred unless asked, as Mantine's was; 18 of the 26 modals relied on that. The header is at least 60px tall with the close button 5px nearer the edge.
- **Transitions users choose.** The Settings panel's animation (slide, fade, scale from the corner, none) and the campaign viewer's (pop, fade, slide up, with a duration) are user settings. A dialog now takes `transition` and `transitionDuration`, applied to its backdrop too, honours reduced motion, and calls `onExitTransitionEnd` once it has closed, through Base UI's `onOpenChangeComplete`.

The parity spec's `settle` now waits two frames and then for every shadow root's animations, since a dialog portals into the overlay root and a transition starts a frame after its starting style goes; without both, the widths read 97% of their value, mid-scale.

### Pass 2: the dialogs, built and then set aside (2026-10-26)

**Built in the framework and kept** (rule 20), each failing `e2e/control-parity.spec.ts` first: one backdrop token, `--mullion-backdrop`, black at 0.60 for modals and drawers alike (the engine's `overlay-bg` renamed, its opacity shared with the fixed caption scrim as `BLACK_SCRIM_OPACITY`, so "black over the page" is one number); a `raised-bd` edge on every dialog and none when full-screen; the medium shadow; a header divider only once the body has scrolled under it, on an edge reserved so nothing moves; and `scrollBody={false}` for content that scrolls itself, whose body then clips and drops its padding. `CloseButton` is now exported, and the codemod has rules for `Modal` and `Drawer`.

**The flip was set aside, by user decision (2026-10-26).** Moving `Modal` and `Drawer` (83 codemod edits in 27 files, with the Settings drawer, config editor, Layout Builder and campaign viewer by hand) passed typecheck and most tests, and the failures that remained showed the order was wrong. Base UI makes everything outside an open dialog inert and hidden, and every Mantine overlay still portals out of it: the builder's discard prompt (`modals.openConfirmModal`), the config editor's Reset menu, the viewer's in-context popover, and the builder's menus, popovers and selects. In the browser a pointer still reaches them; keyboard focus and a screen reader do not. So the overlays that open inside dialogs move first (menus, popovers, the select family, the colour input, tooltips and the imperative confirm), and the dialogs after them. The whole flip is saved as `~/project_bak/mullion-p81a-pixels/dialogs-flip-full.patch`, to reapply.

**What the attempt found, recorded for the reapply.**

- **Base UI stops the keys a dialog handles (Escape, the arrows) before they reach `document`**, so the Layout Builder's shortcuts, which listened on `document`, would all have died. The hook now listens on the builder's own dialog, which works for Mantine's dialog today, and its guard judges a key by the event's real origin (`composedPath()[0]`), because past a shadow root `target` is the host. It skips text fields and widgets that own the arrows; that closes the P80 follow-on about arrows in builder fields (Layout Builder row of the batch table above). Two tests cover the guard, and the arrow test fails on the old code.
- **The campaign viewer takes an "Edit campaign" action for admins** (user decision, 2026-10-26). Under Mantine an admin could open the floating Admin menu over the viewer and edit that campaign; a modal dialog rightly makes the page behind it unreachable, so the workflow moves into the viewer. Its placement goes to the designer when the dialogs return; two end-to-end flows change with it.
- **Harness changes the flip needs**, to reapply with it: test wrappers that mount only Mantine's provider need `MullionProvider`; a dialog portals into its provider's overlay root, so "inside the render tree" becomes "under a provider scope"; a dialog opened over another hides the lower one, so a role query finds only the top; one test file resets its module registry and needs the provider from the same copy of `@/ui`; and synthetic key events need `composed: true`.
- **The theme-qa focus-ring audit now paces its Tab presses**, as `ui-overlays.spec.ts` does: Base UI contains focus by redirecting from a guard over a frame or two, which back-to-back presses outrun.

**The designer's crop** was captured from the current tree and from a worktree at the commit before, on the same light-theme page with three photo campaigns and the viewer open; it is in the correspondence folder as the preview of what the dialogs will change.

### The campaign viewer's admin affordances, ahead of the dialogs (2026-10-26)

The designer placed the viewer's new admin action and settled the details the crop showed (rule 21). Built now, under Mantine's dialog, each failing a new `theme-qa.spec.ts` test first:

- **"Edit campaign"** is a subtle text button with a pencil on the title's meta line, admin-only, calling the campaign context's `onEditCampaign`; with the cover hidden there is no meta line, so it leads the content instead.
- **The cover gear** moved out of the top-left corner it shared with the company badge into a row after it, `xs` apart, so it can no longer overlap the badge.
- **The close button** is black at 0.60, stepping to 0.75 on hover, through a class rather than Mantine's inline `styles`, which cannot express hover.
- **A 24px target for small icon buttons, in the framework.** The 36px gear inside Mantine's dialog was not Mantine's sizing: `global.scss` gave every `button` in the gallery root a 36px minimum (44px on phones), a pre-framework touch-target rule that turned every 18 and 22px framework icon button in the gallery into a 36px one. The rule now skips framework controls (`:not([data-mullion-focus])`), and the framework gives its `xs` and `sm` icon buttons a band out to 24px instead, measured from outside their 1px border; `control-parity.spec.ts` checks the band reaches 24px and no further. The close button keeps its pseudo-elements for its cross and is not banded at those sizes.
- **One new string**, "Edit campaign", harvested and translated in all five locales from the existing "Edit Campaign".

**The lightbox moves before the dialogs (user decision, 2026-10-26).** The visitor lightbox listens for Escape and the arrows on `window` and portals through Mantine beside the campaign viewer rather than inside it. A framework dialog closes the top dialog on Escape wherever the key was pressed, and contains focus, so with the viewer on the framework one Escape would close both and the two would contend for focus. The lightbox joins the framework's dialog stack, which P81-B's batch zero made possible; the designer's whole-lightbox review follows the dialogs, as they asked.

It cannot move ahead of them, though: `Modal` in `@/ui` is Mantine's until the flip, and app code does not reach past the barrel. So its rewrite onto the framework dialog is saved beside the dialogs patch (`~/project_bak/mullion-p81a-pixels/lightbox-on-modal.patch`) and lands in the same batch. The framework dialog gained the three props it needs, each in `overlays.test.tsx` red first: `withBackdrop={false}` for a dialog that paints its own ground, `initialFocus`, and `onKeyDown`, since a dialog stops the keys it handles before they reach `window`.

**Two live visitor defects, found on the way**, both now in `e2e/lightbox.spec.ts`:

- **One arrow press moved two photos** in six adapters (Spotlight, Isotope, Pinterest, Scroll Snap, Stacked Deck, Coverflow). `useLightbox` and the lightbox both listened on `window`, and the carousel advances by a functional update, so both counted. In the browser, one ArrowRight went from photo 1 to photo 3. Fixed now: the hook listens for no keys, and the lightbox owns them.
- **One Escape in the lightbox closes the campaign viewer too.** Mantine's modal closes on any Escape from a capture listener on `window`, and its escape hatch is an attribute on the event target, which a shadow root retargets to its host, so nothing inside the lightbox can stop it. The test is `fixme` until the viewer and the lightbox move together.

**For the dialogs' return, added to the reapply:** the floating Admin button sits under the backdrop, with a test that nothing outside the top dialog paints above `--mullion-backdrop`; Escape closes only the editor over the viewer and focus returns to "Edit campaign" (a `test.fixme` in `theme-qa.spec.ts` until then, since Mantine closes every modal on Escape); and the patch's campaign viewer close button takes the same `.close` class.

### Pass 2: menus, popovers and the imperative managers (2026-10-26)

The overlays that open inside dialogs move before the dialogs (user decision above). This batch takes menus, popovers, and the two imperative stores; tooltips and the select family follow.

**Framework parity first**, each failing `control-parity.spec.ts` first: menus and popovers sit 8px from their trigger and tooltips 5px, as Mantine's; a popover is padded 12 by 16; a tooltip has 8px corners (rule 20). Triggers now pass through the props and ref a wrapper puts on them: a Mantine tooltip wrapped around a framework trigger hands it handlers and a ref, which the trigger had dropped, so the tooltip could never open. `Popover` gained `keepMounted`, which the builder's history list relies on, and its content takes `onClick`.

**The compound overlays** differ from Mantine's in shape, so `scripts/ui-codemod-overlays.mjs` reshapes them: the root's `position` and `width` move onto `Menu.Content` or `Popover.Content` as `side`, `align` and `width`; `Menu.Target`'s child becomes the trigger's `render`, keeping its children; `Dropdown` becomes `Content`; arrows, shadows and `withinPortal` go (rule 20, and popups mount in their trigger's root); `onOpen` and `onClose` fold into `onChange`; a red item is `danger`. 102 edits in 13 files, and the pass-2 codemod moved the imports. By hand: two triggers that toggled their popover themselves (Base UI's trigger now toggles, so they would have double-toggled), a tooltip that had become the trigger instead of wrapping it, the usage badge as a non-button trigger (`nativeButton={false}`), and two `styles` objects moved onto the content.

**The imperative stores** (the P81-B item filed 2026-10-02): `notifications.show`, `notifications.hide` and `showNotification` became `notify`, and `modals.openConfirmModal` became `confirm`, across 23 files, by renaming the callee, as Phase 80 designed. `ContextualToolbar`'s rename prompt, the one `modals.open`, is a dialog with local state. `main.tsx` and the two wp-admin apps mount the framework's `Notifications` and `Confirmations`, which are page singletons themselves, so `usePageHost('mantine-managers')` is gone, as are Mantine's notification stylesheet and every `@mantine/modals` and `@mantine/notifications` import outside the barrel. `useBroadcastStaleness` passes `autoClose: 0`, which `notify` reads as "keep it up" (the framework test `autoClose=0 keeps the toast up`), so its warning no longer vanishes on the next tick. Two local names collided with the new imports and were renamed (`notifyMessage` in the wp-admin apps, `confirmLabel` in `useAccessRows`). The toast region's name is a new string, "Notifications", translated in all five locales.

**Harness.** Ten test files mocked `@mantine/notifications` and `@mantine/modals`; they now mock `notify` and `confirm` on a partial `@/ui`. The shared render helper and the keyboard-shortcut wrapper mount the framework hosts, and the global teardown closes every confirm and clears every toast: the stores are module-wide, and a confirm one test left open made the next test's page inert. `NotificationsMount.test.tsx` tested Mantine's notification host and is removed; the framework's own manager tests and `ui-managers.spec.ts` cover the replacement.

**A flake to watch.** In one full run, `portal-mode.spec.ts`'s drawer test timed out clicking the Admin menu's Settings item, intercepted by the hostile fixture's sticky header while the newly framework menu was still settling. It passed in the same run's re-run and in four further runs alone. If it recurs, the test should wait for the menu to finish positioning before clicking. **It recurred, and was not a settling problem** (2026-10-26, the dialogs batch): see "The floating Admin menu under a host's sticky header" below. The allow-list fell from 160 to 141.

### Pass 2: tooltips (2026-10-26)

**The trigger is the child.** The framework tooltip wrapped its child in a span, while Mantine made the child itself the trigger. A wrapping box changes the layout of a full-width or absolutely positioned child, and anchors the tooltip to the box rather than the control. All 115 call sites wrap one element that takes a ref (Mantine required it), so the framework now renders that element as the trigger through Base UI's `render`, and wraps only text or several nodes in a span (`overlays.test.tsx`, red first). The pass-2 codemod renames `position` to `side` and drops `withArrow` (rule 20) and `multiline`, since the framework tooltip wraps at 288px by itself: 91 edits in 32 files.

**The 22 tooltips that carried information** (P80-F item 10, listed under P81-B) each have their own channel now:

| Kind | Where | Channel |
|------|-------|---------|
| No name | The media tab's three view-mode segments | Each segment has an `aria-label`; the framework segmented control gained one per segment |
| Explanation behind a focusable icon | The slot and mask properties' info buttons | A popover that opens on click |
| Explanation behind a focusable icon | The design assets' tag button | The current tags follow its name |
| Reason on a disabled control | "Pick a space first" on New campaign and Import | Shown as text beside them while all spaces are selected |
| Extra detail on a visible-text control | Permanently delete (mobile list and table), the exclusive-only switch | Folded into the name, which keeps the visible text (WCAG 2.5.3) |
| Extra detail on a visible-text control | Fit to viewport or canvas | The explanation is the button's description; its name is now its visible text |
| On a non-focusable element | Custom gallery icon (mobile list) | Its summary is in the icon's name |
| On a non-focusable element | Grant and pending counts, access source, role and expiry badges | The text is inside the element, visually hidden |
| On a non-focusable element | "Click to select" on the reset link field | The field's description |
| Shortcut hint | 26 controls in the builder and the admin toolbar | `aria-keyshortcuts`, Control and Meta both listed where the hint says Ctrl |
| Transient feedback | "Copied!" on the webhook secret | A polite live region beside the button |

Two of the 22 had been fixed in passing since the classification: the mobile list's grant badge reads "3 grants", and the Move button's name already says "to another space".

Three of the new names are new strings rather than two translations joined with a colon, which a translator could not reorder: "Permanently delete {{title}}", the exclusive-only switch's name, and the tag button's name with its tags, each translated in all five locales. `BuilderHistory.test.tsx` mounted only Mantine's provider, which the framework tooltip needs; it mounts both now.

**Validation.** Typecheck, lint, the allow-list (141 to 137) and both i18n checks clean. The full unit run had 4488 passing and 6 failing, all in `BuilderHistory.test.tsx` for the missing provider; with it, the file's 24 pass, and the files beside every renamed name pass after the string change (153 tests). The theme captures match the last batch's (16 compared, 0 differ), and the full e2e run passes (241, one skipped).

### Pass 2: the select family and the colour field (2026-10-26)

This batch moves `Select`, `MultiSelect`, `TagsInput`, `ColorInput` and `ColorSwatch` onto the framework, and replaces the two search fields built on Mantine's low-level `Combobox`. It carries the keyboard fix Phase 80 deferred: every Mantine dropdown put its list in the overlay root's shadow tree, where the trigger's `aria-controls` and `aria-activedescendant` named nothing, so no select in the shipped configuration could be operated by keyboard. The framework's lists mount in their trigger's own root (P80-B).

**The framework's own control names are translated.** A clear button, a chip's remove control, the colour surface and its position, the password reveal and the number steppers are named by the framework, and those names were English in every locale (the password and number fields since their batch). `MullionProvider` takes a `labels` set, merged over its parent's so nested providers inherit it; `src/frameworkLabels.ts` builds it from the catalogue and the three root providers pass it. A component's own label prop still wins. Templates keep the framework's single-brace slots by interpolating each slot with itself. Seventeen new keys: twelve are new strings translated in all five locales, and five reuse existing translations ("Hue", "Opacity", "Pagination", "Previous page", "Next page"); the close button reuses the existing "Close" key. The English defaults now spell "color" as the product does, and the surface's position reads "Saturation 95%, brightness 80%".

**What the call sites needed from the framework**, each tested before the flip:

- `renderOption` on `Select`, for the theme picker's swatches and descriptions and the adapter picker's capabilities. It draws the option's content and keeps the check mark, which is how selection is shown; the closed field still reads the label.
- `clearable` on `MultiSelect` and `TagsInput`, through Base UI's clear part, and `splitChars` on `TagsInput`: everything before a split character becomes a tag, duplicates and blanks are dropped, and the tail stays typed, so a pasted `a, b, c` arrives as three tags.
- **`Autocomplete`**, a fourth form on Base UI's: free text with suggestions, where choosing an option fills in its label and reports its value through `onOptionSubmit`. The user search and the company picker need exactly this, an identity behind free text. The text change is reported first and the choice second, which both call sites depend on (the user search clears its selection on a text change). Base UI runs an item's own click handler before its commit, so the choice is reported a microtask later; a press begun elsewhere and released on an option is covered too, as Base UI covers it.

**Defects found and fixed in the framework on the way:**

- **A plain select's label pointed at nothing.** Base UI's field aimed the label's `for` at an id no element had, so clicking "Role" did nothing and a label query found no control. The label now names the trigger (`select.test.tsx`, red first).
- **Two rings on a focused select.** The trigger and the search input carried the inset ring marker, and `focus.css`, registered last, beat the field rule that suppresses the input's own ring, so each drew a ring inside the field's. The suppression now includes the row in its selector. `ui-selects.spec.ts` checks one ring, on the field, for both forms, red first.
- **A list that did not line up with its field.** Lists were anchored to the control inside the field's border and centred on it, so a list was 2px narrower than its field, with the fields underneath showing a sliver of edge at its left, and a list wider than its field hung 4px left of it. Lists now anchor to the field's row and start-align. `ui-selects.spec.ts` checks the left edge and the width for both forms, red first.
- **A blank band at the top of a search list.** Base UI keeps the empty message mounted while there are options, as a live region, and its padding showed. An empty one now has none, and stays in the tree.
- **The colour picker repainted every display swatch.** Its swatch buttons shared `.mullion-color-swatch` with `ColorSwatch`, and its later sheet turned every display swatch into a 20px checkerboard. The picker's classes are renamed, and `componentSheets.test.ts` now fails when two sheets declare the same bare class (red against the old sheet).
- **The colour field's label was nested in another label**, the P80-F defect fixed in the chip field and missed here. It points at its input by id now.
- **24px targets (rule 21):** the clear and chevron buttons are at least 24px wide, since the field row clips anything outside it; the chip remove control, the colour swatch, its picker swatches and the dropper get bands out to 24px.

**The flip.** The pass-2 codemod gained rules for the five names: `comboboxProps` loses `withinPortal` and keeps a width as the framework's `width`; `allowDeselect={false}` states the framework's only behaviour; `withCheckIcon` goes; `searchable` on a `MultiSelect` goes, since it always takes typing; `variant="filled"` goes, per the one-field-look decision. 91 edits in 29 files. `ModalSelect` and `ModalColorInput` existed only to keep Mantine's dropdown inside the tree, which the framework always does; they and their tests are gone, and their 13 callers import the framework names. By hand: the theme selector's portal override, two status selects' `styles` (now `style`), the builder's three filled colour fields (behind `BuilderColorInput`, which the codemod cannot see), and the size types that named Mantine's. `SearchableEntityInput` takes its options as data, with a renderer and an empty message, instead of Mantine option elements; the company picker and the access tab's user search pass them. `UnitScrubField` keeps Mantine's `Select` until P81-B rewrites it onto the unit slot with the Typography redesign; the codemod lists it rather than skipping it silently. `Combobox` and `useCombobox` leave the barrel.

**Behaviour that changes for users:**

- Clicking the chosen option no longer clears a select. Mantine did that unless a call site turned it off, as 20 did; a field that may be empty has a clear button.
- Every select shows a check on the chosen option, including the two table selects that hid it.
- The search fields' lists open on click, typing or the arrow keys, not on focus, so tabbing through a form does not open each one.

**Proved in the shipped configuration.** `portal-mode.spec.ts` now opens the Settings drawer under the hostile host in overlay-root mode, finds its first select, opens it with ArrowDown, checks that `aria-controls` resolves in the trigger's own root, commits an option with End or Home and Enter, and checks focus returns. Before this batch no select in the drawer could do that. Probed in the running app too: the theme list with its swatches, and the user search driven by the keyboard to a selection.

**Harness.** 37 tests in ten files drove Mantine's select through its hidden input: they read the chosen label as an input value, found it by `{ selector: 'input' }`, and opened it and picked with `fireEvent.click`. A bare click opens a plain framework select but commits nothing, and does not open a searchable one, so `src/test/test-utils.tsx` gained `pickOption`, which goes through user-event, and `shownOption`, which reads what a select shows. Both find the control by exact name, inside a collapsed section too, as the label query did. The `ModalSelect`, `ModalColorInput` and `ThemeSelector` tests that asserted Mantine's portal flag are replaced by the framework's root assertion, and `BuilderColorInput`'s tests hold the value in a parent, since the framework field is properly controlled (Mantine's kept its own copy of the typed text).

**A slip of this batch, caught by the captures.** The autocomplete's rows have no check column, and the first rule that let their text take the row matched `.mullion-select-item-text:only-child`. Base UI unmounts the check on every row but the chosen one, so that rule also moved every unchosen row of every select 26px left of the chosen one. The rows are marked explicitly now (`data-uncheckable`), and `ui-selects.spec.ts` checks that every option's text starts at the same edge, red against the slip.

**The browser suites.** `theme-qa.spec.ts`'s two theme tests read the select's text rather than an input's value. Its tight-tolerance snapshot captures the field's row, since the framework trigger sits inside the row's border and a capture of the trigger alone lost the edge it exists to pin; rebaselined, at 534 by 37 as before. `style-delivery.spec.ts`'s P77-C test now checks the framework's chosen row inside the overlay root: `primary-text`, resolved through a probe with a sentinel fallback so a missing token cannot pass, and the check mark. Mantine's checked-option rule stays for the unit picker until it moves.

**A note on Base UI's combobox:** while a typeable combobox's list is open, Base UI hides everything outside the input and the list from assistive technology (Floating UI's `markOthers`), including the field's own chips; chips added after it opened escape the marking. That is the primitive's design, and the split-character test reads the chips with `hidden` for it.

**Validation.** Typecheck, lint, the allow-list (137 to 119) and both i18n checks clean. The full unit run passes (4516 tests); the first full run had 37 failures in ten files, all the harness changes above. The theme captures differ from the last batch's in 10 of 16, every one the theme field, its list, or the panel below them moving with the field spacing (`select-fields-before-after-2026-10-26.png` in the designer's folder). The full e2e run passes (247, one skipped). Questions to the designer in `selects-built-2026-10-26.md`: the list's alignment when wider than its field, the search rows' missing check column, white swatches on a light list, and the 24px minimum widening the smallest selects' chevron area.


### Pass 2: the dialogs, returned (2026-10-26)

Everything that opens inside a dialog had moved first (menus, popovers, tooltips, the select family, the colour field and the imperative confirm), and the visitor lightbox left `packages/shared-ui` in P81-B's batch zero. So the dialogs came back, with the lightbox in the same commit, since `Modal` in `@/ui` became the framework's only here.

**The flip.** The saved patch was older than three batches, so it was reapplied by part rather than whole: its 28 files that still applied went in as they were, the codemod made the other 38 edits on today's tree (83 in 27 files in all, as before), and the hand-made parts were ported hunk by hunk. Its framework parts, the keyboard hook and the browser checks had been kept and committed when it was set aside. By hand:

- **The Settings drawer, the config editor and the Layout Builder** take the chrome's palette from a nested provider that wraps the whole dialog, so the dialog portals into that provider's root; the Mantine parts still inside get the chrome's class, attributes and variables on the dialog element. The saved animation and blur are props, the space's accent rail sits on the drawer's edge, and `withinPortal` and `drawerProps` are gone from both components and their callers.
- **`scrollBody={false}`** where content scrolls itself: the Settings drawer keeps its tab bar fixed over a scrolled region, and the Layout Builder lays out its own columns.
- **The campaign viewer** is named by `aria-label` rather than a visually hidden title, and its close button is a `CloseButton` over the cover, with the `.close` class from the viewer's batch (black at 0.60, 0.75 on hover).
- **The settings panel's animation map** moved from Mantine's transition objects to the framework's kinds; "scale" is `scale-corner`.

**The lightbox, on the framework dialog.** It is a full-screen `Modal` with no shared backdrop (`withBackdrop={false}`), its own 0.93 black, focus on its close button (`initialFocus`), and its arrow keys on the dialog (`onKeyDown`). Escape, focus containment, focus return and the scroll lock are the dialog's, so its own `window` listener, `FocusTrap`, focus bookkeeping and scroll lock are gone. The media still grows into place a frame after it opens.

**Escape closes only the top dialog**, which is what the designer asked for and what Mantine could not do: it closed every open modal on any Escape, from a capture listener on `window`. Both pending tests are enabled and pass: the editor over the viewer closes alone and returns focus to "Edit campaign" (`theme-qa.spec.ts`), and the lightbox over the viewer closes alone and returns focus to what opened it (`lightbox.spec.ts`). The second was a live defect for every visitor.

**The floating Admin button sits under an open dialog.** It was at `z-index: 9999`, so over a dialog it painted above the backdrop while the dialog had made it inert. It takes the `overlay` layer now, below `modal`, by name, so the host offset reaches it. `theme-qa.spec.ts` checks that the point at its centre belongs to the dialog's layer while the viewer is open; red at 9999.

**Found by the first full run, and fixed:**

- **A menu or a select opened inside a dialog painted under it.** Both sat on the `dropdown` layer (300), below `modal` (500), so the Settings drawer's theme list opened behind the drawer, where the drawer's own fields took the click. The keyboard test had passed, since keys do not care what is painted on top. Menus and select lists now take the `popover` layer, as popovers already did; `overlays.test.tsx` compares the steps the engine emits, red first.
- **A dialog opened from inside another did not dim it.** Base UI skips a nested dialog's backdrop, so the config editor opened inside the Settings drawer left the drawer undimmed, while the campaign editor opened beside the viewer dimmed it. The backdrop is forced now, as Mantine gave every modal its own; red first in `overlays.test.tsx`.
- **The campaign editor opened under the campaign viewer.** It carried `zIndex={300}`, a number from when Mantine's modals sat at 200, now below the modal layer and outside the host offset; the archive dialog had 300 too, the media dialog 550 and two config editors 500. All five are gone: dialogs share the modal layer and one opened later paints on top. The media dialog's hard-coded English title is translated on the way.
- **The viewer's campaign actions** (user decision, 2026-10-26). The floating Admin menu's four campaign actions exist only while the viewer is open, and a modal viewer puts the menu out of reach, so the viewer keeps "Edit campaign" and gains a "More actions" menu beside it, admin-only, with "Edit gallery config" (the viewer's own editor, with the campaign previewed behind it), "Manage media" and "Archive". What each opens stacks over the viewer. Three new strings, translated in all five locales; `CampaignViewer.test.tsx` drives each item, and `admin-actions.spec.ts` and `mantine8-runtime-qa.spec.ts` now go through the menu.

**The floating Admin menu under a host's sticky header** (a finding for P81-B's auth bar batch). The portal-mode drawer test's click on the menu's Settings item, a flake since the menus batch, recurred under the full run's load. Measured: the item sat at y=53, under the hostile fixture's 60px sticky header at `z-index: 9999`. The menu is still Mantine's, rendered inside the gallery, and the gallery lives in the host's transformed wrapper at `z-index: 1`, so any host header outranks the whole menu whatever the button's own layer; a click got through only when the menu happened to open lower. On a theme with a sticky header, the top of a tall Admin menu cannot be clicked. When the auth bar moves to the framework its menu should portal into the overlay root, as dialogs do, which is the one place a host's stacking cannot reach; a popover in its trigger's root stays inside the wrapper. The drawer tests now open Settings by keyboard, since they are about the drawer, and pass 12 of 12 under load.

**Harness.** Six dialog tests asserted that the dialog rendered inside the render container; a dialog portals into its provider's overlay root, so they assert a provider scope above it, or the dialog itself. The builder's shortcut test fires its keys `composed`, as a real key press is, since the builder renders in a shadow root. The lightbox's unit tests press keys on the dialog rather than `window`, wait a frame for initial focus, and check the page behind leaves the accessibility tree; `lightbox.spec.ts` walks Tab in a browser. The campaign editor's test stand-in for the config editor is a framework `Modal` now, so it stacks as the real one does. The gallery test loads the gallery and the provider from one module registry, since it resets the registry and the lightbox needs that copy's provider. Five browser specs change with the dialogs: `portal-mode.spec.ts` measures the drawer itself, which has no Mantine wrapper; the runtime QA finds backdrops by class rather than by Mantine's debug attributes, and finds a dialog stacked under another with hidden elements included; the accessibility scan's region is scoped to the viewer; and the tight snapshot is 2px narrower for the drawer's edges and was rebaselined. The allow-list falls from 119 to 106.

**The dialog's close button is neutral.** It inherited the primary tone and drew the header's cross in the brand teal, where Mantine's was a quiet grey; it takes the default tone now (`overlays.test.tsx`, red first). Its cross is also smaller than Mantine's 16px icon, which went to the designer as a question rather than a guess.

**Validation.** Typecheck, lint and both i18n checks clean; the allow-list falls from 119 to 106. The full unit run passes (4519). The theme captures differ from batch zero's in 10 of 16, every one the Settings drawer or its theme list, as the drawer moved; the tight snapshot was rebaselined for the drawer's edges. The full e2e run passed 252 of 253; the one failure was the portal-mode drawer test's click on the Admin menu, diagnosed above as the host's sticky header over a Mantine menu, and that spec now passes 12 of 12 under load. Letter: `dialogs-returned-and-the-lightbox-2026-10-26.md`, inviting the designer's whole-lightbox pass.

### The designer's lightbox pass and seven answers (2026-10-27)

The designer answered three letters at once (`designer-answers-lightbox-and-seven-2026-10-27.md`): the 44px question from the viewer's batch, the four select questions, the two dialog questions, and a pass over the whole lightbox. Each answer was checked against the code before it was built; they are rules 22 to 24 in `COLOR-SPEC.md`.

**Already true, now pinned.** The 22px gallery gear had shipped with the viewer's batch, and suggestion rows already had no check column. A select's list already flips to the field's right edge at the viewport, because Base UI's positioner flips alignment by default (`collisionAvoidance.align: 'flip'`); nothing tested it, so `ui-selects.spec.ts` now moves a narrow field to the right edge and checks the list's right edge meets the field's.

**Built.**

- **The select chevron is no target.** It had been widened to 24px with the clear button; the whole field opens the list, so the chevron keeps its own width (18px at `xs`) and only the clear button keeps the 24px floor. Red first in `ui-selects.spec.ts`.
- **Every swatch takes a `borderStrong` edge.** The picker's swatches and the colour field's preview already had one; the display `ColorSwatch`, which draws the theme list's dots, used the fainter `border`.
- **The close button is the icon set's cross**, Tabler's two strokes inlined so the framework imports no icon library, in a 16px box at 28px and in proportion at other sizes, `textMuted` at rest and `text` on hover. `CloseButton` now defaults to the neutral tone and the subtle variant, so the toast's and the alert's close buttons, which had inherited the primary teal the dialog's had, follow too. Its two pseudo-elements are gone, so a small close button takes the 24px band like any other icon button.
- **Archive is neutral.** An archived campaign is restored from the admin panel, so the viewer's menu item, the floating Admin menu's item and the archive confirm's button lose the danger red; the confirm dialog stays as the friction. The admin panel's own archive buttons are `warning`, which the designer did not mention, so they are a question in the letter rather than a change.
- **"Edit campaign gallery".** The action edits the campaign's own `galleryOverrides`, in a dialog titled "Campaign Gallery Config", so both menus now name its scope.
- **The lightbox.** Its close button and arrows join the viewer close button's family, one shared module (`PhotoControl.module.scss`) for the four. The stage is a four-row grid (a spacer, the photo, the caption, a spacer) whose photo row gives way before the caption's, so a letterboxed photo carries its caption directly underneath and a photo that fills the height leaves the caption at the foot, on the black; the caption needs no scrim now it never overlaps. The media cap reaches the rule as a property, `--lightbox-media-max`, where it meets the row's 100%. The keyboard hint shows only to `(hover: hover) and (pointer: fine)` and sits above the caption's block; it moved off Mantine on the way. A photo change is announced once, politely, from one visually hidden region ("Photo 2, 2 of 3"); the visible caption and counter are hidden from assistive technology, since the photo's alt and the region already say both.
- **`VisuallyHidden` moved to the framework** in the barrel, since the announcement needed it; its six consumers pass a span's own attributes (`id`, `aria-live`), which its props now take.

**A correction to the last letter.** It said the keyboard hint covered the caption "on a phone". That capture was a desktop browser at phone width: a real phone never showed the hint, because of a touch check. The designer's media query is the better test anyway, since it also shows the hint on a touchscreen laptop with a keyboard, which the touch check hid. The phone capture in this batch emulates touch.

**Found on the way.** The three new CSS modules first rendered unstyled in the browser, because a module reaches the gallery and overlay roots only through its line in `src/appStyles.ts`. The e2e checks caught it (the stage measured as a block), and so would `styleDelivery.test.ts` in the full run. One desktop check had passed without the layout, because it bounded the caption only from above; it now also requires the caption to be on the screen.

**Left for its own batch: 44px targets under a coarse pointer.** The designer said yes to 44px, by `(pointer: coarse)` rather than width, with each band stopping at the midpoint between neighbours so none steals another's taps. CSS cannot see a neighbour, and a later sibling's band paints over an earlier button's drawn area wherever a gap is narrower than the band's reach: 11px each side for a 22px button, against gaps of 4 to 8px in most icon rows. It needs a design (a reach limit set by the containers that know their gaps) and an audit of every band, so it is the next batch rather than part of this one.

**The cross is lighter, not larger.** Measured in the captures, Mantine's mark was 11px across and the framework's first cross 8px; the icon set's cross in a 16px box is also 8px, since its strokes span the middle half of the box. The previous letter's "smaller than Mantine's 16px" compared a mark with a box. The letter says so and asks whether to keep the 16px box or size it for an 11px mark.

**A capture harness fault, not a drawer fault.** The open theme list's captures alternated between two layouts, the settings 18px higher in about half of them (6 of 10 in a probe under load). A log of every `focus`, `scrollIntoView` and scroll event showed the box scrolling before the list did anything, and Playwright's own log showed why: its first clicks on the Theme field found it "not stable", and its retry scrolls the target with a forced alignment, which takes the settings' scroll box to its 18px end. The field was moving because the drawer was still sliding in: the captures' no-animation style tag goes into the document, which the overlay root's shadow DOM never sees. A person's click does not scroll. `openDisplaySettings` now waits for the drawer to stop moving, and the same probe left the box unscrolled 12 of 12 times. The earlier dialogs batch's comment that the tab bar "stays put" was also wrong, and is now accurate: the tabs have scrolled with the settings since before the flip.

**Validation.** Typecheck, lint and both i18n checks clean; the catalogues regenerate at 2896 strings; the allow-list falls from 106 to 105 (the keyboard hint). The full unit run passed 4529 of 4530: the failure was `contrastAudit.test.ts`'s guard that the components paint the audited 0.60, which read it from the lightbox's caption scrim; it now reads it from the photo controls, and the file passes 27 of 27. The full e2e run passed 259 of 260: the failure was the tight Theme-field snapshot, 14 pixels where the chevron moved 2px right when it went back to its own width, and it was rebaselined and passes 3 of 3. After the harness fix, `theme-qa.spec.ts` passes 29 of 29, and the captures against the last unshifted set (`dlg2`) differ in 10 of 16 by what this batch drew: 155 pixels in each Settings drawer (the cross and two chevrons), 1631 in each open theme list (with the swatch edges), and the tight snapshot. New checks: the select list's flip and the chevron's width (`ui-selects.spec.ts`, 22 of 22), the lightbox's stage, hint, controls and announcement (`lightbox.spec.ts`, 9 of 9), and unit tests for the cross, the swatch edge, `VisuallyHidden`'s attributes, the neutral Archive in both menus and the confirm, the scoped label, and the lightbox. Letter: `answers-built-and-the-lightbox-again-2026-10-27.md`.

### Pass 2: Accordion and Tabs (2026-10-27)

The settings drawer's sections and every tab bar, flipped in the barrel with the codemod's new rules: 48 edits in 18 files, then hand fixes in six. Phase 80 built both components, and the designer specified both on 2026-10-26 (`designer-answers-overlays-2026-10-26.md`, sections 4 and 5), after they were built. Two contracts differ from Mantine on purpose and are not regressions (P80-B): a tab is selected by Enter or Space, not by arrowing onto it, and every accordion header is its own tab stop.

**What the consumers relied on, measured before the flip.** A tally of every prop passed to the eight parts found the ordinary ones (`value`, `defaultValue`, `chevronPosition`, `multiple`, `leftSection`, `disabled`) and five that needed a decision:

- **A single-mode accordion's `onChange`.** Mantine hands it the open item or `null`; the framework hands both modes an array, deliberately, and tests it. The codemod wraps the eight handlers named by identifier, `(open) => onChange(open[0] ?? null)`, so the call sites keep their state as it was.
- **Mantine keeps hidden tab panels mounted, through React's `Activity`.** Mantine 9's default is `keepMounted` in `activity` mode: a hidden panel holds its state, but its effects pause until it is shown, so a hidden admin tab keeps its filters without fetching. Four bars relied on it (the admin panel's nine panels, the Spaces view, the taxonomy manager and the campaign editor). The framework's `keepMounted` kept the panel fully live, which on the admin panel would have run every hidden tab's data load at once. So a kept framework panel now wraps its content in `Activity` too, with a test that a hidden panel's effects wait and pause and its state survives (red first), and those four bars keep all 19 of their panels. The settings drawer and the breakpoint editor already opted out with `keepMounted={false}`, which is the framework's default.
- **A closed accordion section is no longer in the document.** Mantine collapsed it in place. Two settings tests had been reaching controls inside a closed section, which no person can do; they now open the section first, or change a control in the one they opened.
- **Mantine's `styles`.** The settings drawer's tab bar asked to scroll rather than wrap, which is the framework's `scrollable`; the admin panel's bar asked the same through `style`. The typography editor's nested accordion asked for 8px by 12px content padding, within 4px of the framework's 10 and 12 by 12, so it takes the designer's metrics.
- **`grow` and `component`.** The breakpoint editor's bar shares its width between three tabs; the framework's tab bar now takes `grow`. Two admin panels were rendered as `section`, which their `tabpanel` role overrides, so the element was dropped.

**Brought to the designer's metrics, which Phase 80 predated.** The first full run showed the flip had changed the drawer: section labels at 14px, sections 10px apart, 12px insets, and a 10px gap between tabs, so every field in a section grew 8px wider (the tight Theme-field snapshot failed at 540 against 532px). The designer's answer is Mantine's metrics for the settings accordion, a 16px/500 label one step above the fields' 14px/500, a neutral `surface2` hover rather than the `text` at 8% it had, and for tabs Mantine's 16px padding with no gap, so a pointer between two tabs is never over nothing. The framework's sheets now say so, with sheet tests for each (red first): 16px between sections, 16px at the sides, 12px label padding, Mantine's content padding and 15px chevron, and tabs at 10px by 16px around a line of 1. The tight snapshot then passed against the Mantine baseline without a rebaseline, at 532px.

**The style delivery test checked Mantine's tab.** Its active-tab half asserted Mantine's `data-active="true"` and the rules moved to `chrome-portable.scss` for Mantine's tabs. The tabs are the framework's now, so it asserts the framework sheet paints the active tab's ink and the indicator in their tokens inside the overlay root, as its select half already did. Those `chrome-portable.scss` tab rules have no reader left; they go with P81-D's workarounds.

**Left on Mantine for the designer.** The Layout Builder's slot panel and media panel use Mantine's default accordion look, flat rows under a rule, and the slot panel a dense version of it. The designer's answer covered their size ("whatever size step their panel uses, if the accordion has sizes; if not, Mantine's numbers are fine there too") but not their flat look, and the framework has only separated cards and a contained stack, so both files stay on Mantine (the codemod's `STAYS_ON_MANTINE`, as `UnitScrubField` does) and the question goes in the next letter. Both files were already on the allow-list for other imports.

**Validation.** Typecheck and lint clean; the allow-list falls from 105 to 97. The full unit run passes (4534) and the full e2e run passes (260 of 260). The first full run had two failures, both reported above: the tight Theme-field snapshot, which found the metrics, and the style delivery test's Mantine tab half. The theme captures against the answers batch's (`ans2`) differ in 10 of 16: the Settings drawer in all seven themes (about 31,000 pixels each, the tab bar and the section labels at 500), the open theme list in both (about 3,300, the same parts showing beside the list) and 27 antialiased pixels along the tight snapshot's top edge, which the e2e check still passes at zero tolerance against its committed baseline. Measured on the captures, every section header sits on the line it held under Mantine and the fields are 532px wide; the tab bar's rule is the framework's 1px where Mantine drew 2px. Letter: `accordion-and-tabs-moved-2026-10-27.md`.

### The 44px touch band (2026-11-03)

The designer approved 44px targets on 2026-10-27, chosen by `(pointer: coarse)` rather than screen width, with each band stopping at the midpoint to its nearest neighbour so none steals another's taps; on 2026-11-03 they added that no band may be capped below 24px, that the test should fail one that would be, and asked for the list of bands that end short of 44px.

**Measured first.** A survey (`~/projects/mullion-gallery-work/research/touch-targets/`) walked the gallery, the Admin menu, the campaign viewer, the lightbox, the Settings drawer and the admin panel under touch emulation at 390 and 1024px wide, recording each reachable control's drawn size, how far its target already reached, and its gap to the nearest control on each side. About half the framework controls were under 44px; a band capped at the midpoint would bring about two thirds of those to 44.

**Measured, not published by the layouts.** The letter of 2026-10-27 proposed that a row container cap its children's bands at half its gap, and the designer approved it. Building it showed three things it cannot do: a `Group` knows its gap on one axis only, and a child's reach across the other depends on a container two levels up, which custom properties cannot pass down without a cycle; it covers only layouts the framework owns, and many controls sit in app CSS, inline flex or Mantine layouts; and it cannot see the screen's edge, where a band past the edge would widen the page on a phone. So the bands are measured, by the same rule. `src/ui/styles/touchBands.ts` runs one manager per root the provider paints, attached and released beside `adoptUiStyles`, only while `(pointer: coarse)` matches. Once the DOM settles (80ms after the last change, at most 500ms after the first, so a page that never stops changing is still measured) it reads every framework control and every other tappable thing in the root, computes each band's four reaches with `bandReaches`, and writes them as four custom properties on the element whose `::after` draws the band (`src/ui/styles/touch.css`). `bandReaches` is a pure function with its own tests: reach out to 44px, cap each pair at the midpoint along their wider separation (so diagonal neighbours stay apart too), stay inside the viewport and every scroll container, then restore the 24px floor. On a fine pointer nothing is attached and the CSS 24px bands of rule 21 stand as they were.

**Fields.** A field's row has `overflow: hidden`, which would clip a band of its own, and an input cannot carry a pseudo-element. So a field's band hangs from its wrapper, at `z-index: -1` inside the wrapper's own isolated stacking, which puts it behind the row: the input and its buttons keep their own taps, and the manager passes a tap on the band to the field's input, or clicks its trigger for a select. The overlay test's rule against z-index literals exempts that one `-1`, with the reason, since it cannot reach the host's layers.

**The tap walk** (`e2e/touch-targets.spec.ts`) checks the result, as the designer asked. On all six surfaces at phone and tablet sizes it hit-tests a 3 by 3 grid inside every tappable control's visible box and fails any point that reaches something else; fails any framework control whose target is under 24px either way; requires the viewer's close button and the lightbox's three controls to reach 44px; taps 3px above the gallery's search field and requires the input to take focus; and fails any band that widens the page. With a mouse it requires that no band is written at all. It passes 27 of 27 when repeated three times under load.

**Found by the walk: the gallery header's gear covered "Hide".** The admin gear was placed absolutely, 8px from the header's top-right corner, over whatever the header's centred content put there; at 390 and 1024px wide that was the right end of the Lock and Hide access control, so a tap on that end of "Hide" reached the gear, with or without bands. The gear now sits in the header's first row, `xs` after the access control, as the viewer's cover gear sits after its badge (rule 21). The first walk also had two faults of its own, now fixed: it sampled the corners of the round floating Admin button, which lie outside the circle, and the clipped part of a tab scrolled out of its bar.

**Where the bands end short of 44px** (the list for the designer, `short-bands-2026-11-03.txt` in the research folder):

| Where | Control | Target | What stops it |
|---|---|---|---|
| Campaign viewer | More actions | 35 x 44 | "Edit campaign", 4px away |
| Gallery header | the admin gear | 40 x 44 | "Hide", 14px away |
| Gallery header | Lock, Hide | 42, 41 x 44 | each other: segments touch |
| Settings drawer | Close | 40 x 44 | Save Changes, 12px away; on a phone, the screen edge 7px away |
| Settings drawer | switches | 44 x 40 | the field above, 16px away |
| Settings drawer | tabs | 38 tall | the tab bar scrolls sideways, so it clips its tabs on both axes |
| Admin panel | row buttons (Edit, Duplicate, Export, Archive, Delete) | 40 to 42 tall | each other, stacked 10px apart |
| Admin panel | row checkboxes | 42 x 44 | the table's scroll container |
| Gallery | search field | 36 to 40 tall | the filter row's `overflow: hidden` |

Nothing is under 24px. The stacked number steppers stay at their drawn 17px: they are `aria-hidden` and out of the tab order, typing and the arrow keys are their equivalent (rule 19), and the field's band surrounds the row they sit in.

**Validation.** Typecheck and lint clean. The full unit run passes (4544, with ten geometry tests for `bandReaches`, red first for the 24px floor), and the full e2e run passes 269 of 269, with the tap walk 27 of 27 when repeated three times under load. The theme captures (taken with a mouse, so no band is drawn) against the accordion batch's (`acc3`) differ in 9 of 16: the six gallery shells by about 4,000 pixels each at the header's top right, where the gear moved into the row, and three drawer shots by 2 to 21 antialiased pixels on the drawer's left edge. A first capture run in the verification agent (`tt1`) showed the whole drawer as Mantine's, which this branch no longer has: another app answered on the reused dev port for that one step. A fresh run (`tt3`) is the one reported here, and `tt1` is kept beside it, marked as such.

### The designer's answers of 2026-11-03

`designer-answers-cross-archive-builder-2026-11-03.md` approved the lightbox, the accordions and tabs (both behaviour changes included), the 44px plan, and the swatch edges, More actions, chevron and live region as built. Four changes, all in `COLOR-SPEC.md` rules 20 to 24:

- **The lightbox's black is opaque.** At 0.93 the viewer under it showed through: its own close cross at ΔE00 3.1 on the desktop capture, and on the phone its caption running on from the lightbox's counter, at 2.9. `LIGHTBOX_BACKDROP_OPACITY` is 1, the lightbox paints `#000`, and the audit's guard reads both. It stays a separate value from `--mullion-backdrop`.
- **The close cross takes a 22px box in the 28px button**, so its mark is Mantine's 11px: icons are sized by their mark, and this cross spans only the middle half of its grid. The stroke scales with it, to about 1.8px. The box is `control-size * 11 / 14`, so the toast's and the alert's crosses scale with their size steps by the same rule.
- **Archive is neutral in the admin panel too**: the campaign rows, the phone list and the bulk action bar, which drew it in `warning`. The bulk confirm says "Archive 12" on its button, under its "Archive 12 campaigns?" title, in primary. A source check (`archiveTone.test.ts`) holds every control that leads with the archive icon to the rule, and found a sixth: the Access tab's "Archive All Campaigns" for a company, in red. Its confirm offers "Also revoke all company-level access grants", and restoring the campaigns does not bring a revoked grant back, so the entry button is now neutral and the confirm is red only while revoking is ticked; otherwise primary. That is my reading of rule 22, and the letter asks the designer to confirm it.
- **The Layout Builder's two flat accordions stay on Mantine** until the designer reviews the builder as a whole, and the captures they asked for went with the letter: the builder at its default size on default-dark and default-light, a slot selected with its sections expanded, the media panel's asset library open, and the properties panel scrolled.

**Found while capturing the builder: adding a slot crashed it, in the dev server.** react-rnd's `Draggable` (react-draggable 4.6.0, installed since before Phase 79) reads `process.env.DRAGGABLE_DEBUG` unguarded in its debug log, and the dev server defines no `process`, so the first slot threw and the editor fell to its error screen. The production build was never affected: Rollup replaced the read with a property of an empty object, measured in `dist`. No test added a slot. `vite.config.ts` now defines `process.env.DRAGGABLE_DEBUG` as `undefined`, and the portal-mode builder test adds a slot and requires the editor to stay up (red first).

**Validation.** Typecheck, lint and both i18n checks clean (2895 strings). The full unit run passes (4549) and the full e2e run passes 269 of 269, with no other server on the dev port before either browser step. Each change was red first: the opaque lightbox, the 22px box, the neutral Archive in the bar, the phone list and the bulk confirm, the source check, the company confirm's tone, and the builder slot. The theme captures against the touch-band batch's (`tt3`) differ in 9 of 16, each by about 100 pixels at the Settings drawer's close button, where the cross grew, two of them with a few antialiased pixels on the drawer's edge. Letter: `bands-built-and-the-builder-2026-11-03.md`.

### The designer's builder pass, and the canvas (2026-11-03)

`designer-builder-pass-2026-11-03.md` approved the 44px band (measured rather than capped by the rows), the header gear's move, the opaque lightbox, the 22px cross and neutral Archive, and made the calls on the short bands. Their test: a band may end short where a missed tap lands on something harmless and easy to undo. Built:

- **Two short bands change.** Under `(pointer: coarse)` the Settings drawer's tabs are 44px tall (`tabs.css`: their bar scrolls, which clips any band, so the tab grows) and the gallery's search field is 44px tall (`CardGallery.module.scss`), its filter row growing to hold it. The tap walk checks both.
- **Close keeps its band on a condition, which already holds.** The designer kept the Settings Close's 40px band provided Close asks before discarding unsaved changes. It does not ask, but it does not discard either: the draft stays in local storage and the next open offers "Unsaved settings found: Restore or Discard". A new test pins that path, and fails when Close is made to clear the draft.
- **Text fields are 16px or more under a coarse pointer** (rule 19): iOS Safari zooms the page when a field with smaller text takes focus. `.mullion-field-input:is(input, textarea)` takes `max(16px, var(--mullion-field-fz))`; the select's trigger shares the class but is a button, which iOS does not zoom. The walk reads the gallery's search and every Settings field. The remaining Mantine inputs are admin-only and move with their batches.
- **Rule 16 revised.** A control with no ground at rest (subtle, transparent) takes only the disabled ink when disabled; boxed beside a live plain one, the builder's disabled redo read as toggled on.
- **The company archive says what revoking cannot undo.** While "Also revoke" is ticked, the confirm reads "Archive and revoke" (named "Archive and revoke access for" the company), and the checkbox's description reads "Revoked access is not restored if you restore these campaigns."

**The canvas, the brief's first item.** At 1440 wide the canvas had about 480px between two 480px panels, the artboard opened at 100% showing its middle third, a new slot at X 0 sat off its left edge, and the footer's single centred row hid both ends. Four changes, each held by `e2e/layout-builder-canvas.spec.ts`:

- **Side panels start at 320px** (`useBuilderDockLayout`), sized once the default layout is built; a saved layout keeps the user's widths. The canvas gets 800px.
- **The artboard opens fitted.** Two defects made every fit land about 150px off centre, the existing "Fit canvas to viewport" included, found by tracing the fit's numbers. react-zoom-pan-pinch injects its stylesheet into the document head, which the builder's shadow root never sees, so its content scaled about its centre rather than its origin; and the library's bounds and its re-centring of a zoomed-out box placed the content box, which is the canvas's width, while the artboard can be wider. The content now states `transformOrigin: '0 0'`, the two library behaviours are off, and the fit measures the artboard itself. On opening it refits as the canvas settles (the panels take their width, the footer wraps) until the user first works in the canvas or picks a zoom.
- **Selecting a slot from anywhere brings it into view**, keyed on the selection itself, which every select call replaces, so choosing the already-selected slot again from the Layers panel still reveals it. Slots carry `data-slot-id`.
- **The footer wraps** rather than overflowing.

**Found on the way: the 320px panel ran fields past its edge.** The Size row's two field wrappers and the properties row helper would not shrink below their inputs' natural width, so at 320px the H field and the stacking buttons sat past the screen's edge. Both shrink now, and a check holds the panel to its edge. The Border row's width and colour fields fit but are cramped; the designer's field pattern (4.4 in the brief) is their real fix.

**Validation.** Typecheck, lint and both i18n checks clean (2898 strings); the allow-list holds at 97. The full unit run passes (4553). The full e2e run passed 273 of 275, with no other server on the dev port: the two failures were `control-parity.spec.ts`'s disabled-control test on both themes, which asserted the old rule 16 on its subtle icon button; it now asserts the revision (the filled button recessed, the subtle icon button by its ink alone) and passes. The canvas spec passes 12 of 12 repeated under load, and the touch-target spec 22 of 22. The theme captures against the last batch's (`ans3`) differ in 3 of 16, by 1 to 48 antialiased pixels on the Settings drawer's edge: nothing in this batch changes a mouse-pointer capture. Letter: `canvas-landed-2026-11-03.md`, with state 2 again.

### Pass 2: the small components (2026-11-03)

Anchor, Divider, Kbd, Loader, Skeleton, Image, Collapse, Pagination and Table, flipped in the barrel with new codemod rules: 130 edits in 58 files, then five hand fixes. Phase 79 built all nine (P79-C); the work-folder helper `jsx-props.py` tallied what their consumers pass before any rule was written. Progress, ScrollArea, Portal, Transition and FocusTrap have no framework version yet and stay on Mantine.

**The framework gave three components their element's attributes.** Eight tables are named with `aria-label`, a selectable row takes a click handler and a test id, one image is its own button (`role`, `tabIndex`, a key handler), and the media usage list's links are handled in place. `Image`, `Table` and its parts, and `Anchor` now take their element's own attributes, as `VisuallyHidden` did in the answers batch. A component test covers each.

**Renamed by the codemod.** `Collapse`'s `expanded` is `in` and its `transitionDuration` is `duration`; `Image`'s `h` and `w` are `height` and `width`; `Loader`'s `aria-label` is its `label`, which it turns into the name of its `status`.

**By hand.**

- The campaign card's thumbnail and the viewer's cover passed responsive height objects. Both images sit in wrappers that already set the responsive height from custom properties (`.thumbSection`, `.cover`), so each image now fills its wrapper.
- The media tab's pagination asked for `withEdges`, first and last buttons. The framework's always shows the first and last page numbers, so it was dropped.
- An analytics table cell's `c="dimmed"` is the muted ink, inline.
- One test looked for Mantine's loader class; it now finds the status.

The Mantine allow-list falls from 97 files to 54.

**Brought back to the product's look, found by a before-and-after.** The theme captures barely show these components, so the last commit was run from a scratch worktree on its own port and the admin panel's campaign table and the settings' labelled dividers were captured on both versions. Three components had drifted from what the product's users see; the designer had specified none of them, and matching Mantine's sizes and spacing needs no asking (2026-10-26):

- **Tables.** The Mantine adapter gave every table small uppercase headers in muted ink (12px, 600, 0.03em tracking), a 2px rule under the header row, half-strength rules between rows, row hover by default and Mantine's centred cells with 10px sides. The framework table had sentence-case 14px headers, top-aligned cells, full-strength rules, 12px sides and no default hover. It now has the product's look; measured against the old capture the table matches but for scattered antialiasing.
- **Labelled dividers.** A left or right label sits flush to its edge, as Mantine's did; the framework drew a short stub before it.
- **Loaders.** Mantine's sizes were 18, 22, 36, 44 and 58px; the framework's 16 to 40, so the default shrank from 36 to 24. They are Mantine's again, and a loading button's loader is sized from the button's height (÷ 1.8), as Mantine's was, so a medium button does not hold a 36px spinner. The ring itself differs (the framework draws a thin track with a coloured arc, Mantine a thicker ring with a gap), which is a look, not a size, so it goes to the designer as a question.

Each has a sheet test, red first.

**Validation.** Typecheck and lint clean; the allow-list falls from 97 to 54. The full unit run passes (4559) and the full e2e run passes 275 of 275, with no other server on the dev port. The theme captures against the builder pass's (`bp1`) differ in 3 of 16, by 2 or 3 antialiased pixels on the Settings drawer's edge; they show almost none of these components, which is why the before-and-after above was taken. The scratch worktree was removed after its server stopped; the dependency folders it linked to were checked intact. Letter: `small-components-moved-2026-11-03.md`.

### The designer's canvas and small-components answers, and the loader (2026-11-03)

`designer-answers-canvas-and-small-2026-11-03.md` approved the canvas, the Close draft, rule 16, the touch sizes, the archive wording, the restored tables, dividers and loader sizes, and pagination's edge pages. Its new builder items join the brief in P81-B. Built now:

- **The loader's ring.** The framework's construction stays, an arc turning on a track, with the stroke a tenth of the loader's size and never under 2px (2, 2, 3.6, 4.4 and 5.8px across the steps). The arc is `primaryStroke` and the track `border`, replacing a quarter-strength wash of the arc's colour, a composite nobody had audited. Under reduced motion it turns more slowly (2.4s a turn) rather than stopping, since a still loader reads as frozen; the token sheet zeroes the duration there, so this rule is a literal.
- **A loading control's spinner has no track.** The designer's track is for a loader on a ground; on a filled button `border` is unaudited too, so the arc turns alone in the control's ink, as Mantine's ring did with its gap. Their call to overturn; it is in the letter.
- **Undo restores a deleted slot.** The designer made the slot toolbar's Delete neutral on that condition. `removeSlots` goes through the builder's history, and a hook test now deletes a slot and undoes it.

**Their question, answered: "Fit to canvas" is a third job.** It moves and scales the selected slots, or all of them, back inside the canvas bounds; on the Tablet and Mobile breakpoints it reads "Fit to viewport" and fits them into that device's band, for that breakpoint only. It edits the layout and is undoable, so it is neither the view's fit nor "Fit to container", which clears the layout's maximum width. Its place goes back to the designer.

**Found while answering: the builder's selection is not `primaryStroke`.** `COLOR-SPEC.md` §7 said it was, from the v2 rewrite (2026-09-09); the slot outline has been Mantine's `blue.5` since February. The audit pairs `primaryStroke` with the grounds, but the builder never reads it. The builder holds 33 fixed Mantine palette colours across 12 files, all of which vanish with Mantine, so the brief now lists them. §7 is corrected.

**Validation.** The three loader rules have sheet tests, red first; the undo test passed at once, since it pins a behaviour that already held. The rest is in the five components' batch below.

### Pass 2: the last five components (2026-11-03)

Progress, ScrollArea, Portal, Transition and FocusTrap were the components the barrel still took from Mantine, with `NativeScrollArea` beside them.

**Four had no consumers.** Nothing imported `NativeScrollArea`, `Portal`, `Transition` or `FocusTrap`, from the barrel or from Mantine; the framework's own overlays portal, trap focus and transition themselves. They left the barrel rather than gaining framework versions nobody would call. Progress and ScrollArea were imported straight from `@mantine/core` by their consumers, not through the barrel.

**ScrollArea, on Base UI's parts, which measure and drag.** One component replaces Mantine's two:

- **Mantine's plain form could not scroll to a maximum height.** It sized its viewport at `height: 100%`, which a `max-height` alone cannot resolve. Measured on the builder's history list with 16 entries: the root clipped at 300px around a 430px viewport that had nothing to scroll, so the five oldest entries, "Initial state" among them, could not be reached. The Access tab's grants table and the company archive's campaign list are built the same way. Here the root is a flex column and the viewport shrinks into it, so a height, a flex share and a maximum height all scroll, and `ScrollArea.Autosize` is the same component.
- **Mantine's metrics and modes.** A 12px bar with a fifth of it as gutter and a round thumb; `type` takes Mantine's five values (`hover` by default); `offsetScrollbars` pads the content by the bar while it overflows; `scrollbars` limits the axes, and an axis left out clips, its content taking the viewport's width so a wide table scrolls in its own container. A bar hides across an axis with nothing to scroll, which the captures caught: an `always` area drew a stub of a thumb on its horizontal bar.
- **Colours, a question for the designer.** Mantine drew the thumb in black or white at 0.4 alpha, which no role covers. The thumb is `borderStrong`, stepping to `textMuted` on the bar's hover, with no track.
- **Shadow roots.** Base UI hides the native bar with a class whose style element React hoists to the root; the framework sheet hides it too, so it holds in every root.
- **The history list's bar takes a gutter.** Once the list scrolled, its bar covered the end of each timestamp.
- **One tab stop where the consumer set one.** The layer list makes its root a tab stop with its own key handler, and Base UI makes an overflowing viewport a tab stop too, which Mantine's was not. A root given a `tabIndex` keeps the viewport out of the tab order.
- **jsdom.** Base UI's viewport calls `getAnimations`, which jsdom lacks; the full run's first pass passed every test but exited on four unhandled errors from it. The test setup stubs it, and sets Base UI's `BASE_UI_ANIMATIONS_DISABLED` with it: Base UI's other parts finish an exit at once only while `getAnimations` is missing, and with the stub alone the config editor's breakpoint tabs held two panels for a tick and a test found two fields.

`e2e/scroll-areas.spec.ts` scrolls the builder's history and layer lists with the wheel: the history check fails on the last commit and passes now. It also holds the layer list to one tab stop, red before that fix. The builder-opening helper moved to `e2e/helpers/layoutBuilder.ts` for it. The global `.mullion-scrollarea` rules, which targeted Mantine's and Radix's attributes, keep only the audit tabs' height caps.

**Progress, on Base UI's `Progress`.** Drawn as the slider's track (rule 18): the value in `primaryStroke` on a `border` track, at Mantine's heights (3 to 16px) and its default `md` radius. A toned bar fills with its tone's text rung. The stripes are Mantine's, drawn in the fill's own ink at 20%, and stop under reduced motion; the bar still grows, which is the progress. Both upload lists' bars were `blue` or `red` and had no accessible name; each now takes `danger` on an error and is named by its file through `aria-labelledby`, with no new strings. The colours go to the designer with the scroll thumb's.

The Mantine allow-list falls from 54 files to 44. The work folder's `captures/p81a-feedback.spec.ts` takes this batch's before-and-after captures; the showcase's `?feedback=1` section shows the loaders, bars and a scroll area at every size.

**Validation.** Typecheck, lint and both i18n checks clean; the allow-list falls from 54 to 44. The full unit run passes (4569) with no unhandled errors, and the full e2e run passes 278 of 278 with no other server on the dev port, both run again after the jsdom and tab-stop fixes. The theme captures against the small components' (`sm2`) differ in 3 of 16, by 2 or 3 antialiased pixels at one spot in the display settings; they show none of these components, so the before-and-after came from a scratch worktree of the last commit, removed after its server stopped, with its linked dependency folders checked intact. Letter: `loader-built-and-the-last-five-2026-11-03.md`.

### The designer's fit, scroll and progress answers, and the hooks (2026-11-03)

`designer-answers-fit-scroll-progress-2026-11-03.md` approved the loader with no track inside a loading control, the scroll thumb's colours and the progress bar's. The colour rule for the builder's 33 fixed colours, the "Fit … to canvas" arrange action and the history row's bin are in the brief (P81-B). Built now:

- **A scroll area shows its bar whenever it overflows.** `auto` is the framework's default, where Mantine's was `hover`: a bar shown only under the pointer hid that the history list had more. Hover-only stays available to a call site that asks; none does.
- **Every progress bar writes its percentage.** With no thumb, the fill's end is the value, and on default-dark it measures 2.69:1 against its track. The number sits beside the bar in 12px tabular figures in `text`, through Base UI's `Progress.Value`, hidden from assistive technology, which already has the bar's value. The campaign editor's upload list had written the percentage above its bar; that copy went.
- **A failed upload says so with the danger glyph.** `Text` takes an opt-in `glyph`, which leads a role-toned line with its role's glyph; opt-in, so no other text in the product changes. Both upload lists put the reason under the bar with it.
- **Three upload paths had no bar to stop; the fourth left a full one, now fixed.** The media tab's add dialog, the campaign editor and the external-media dialog clear their progress when a batch finishes or fails and keep exactly the failed files selected, each with its reason, so Upload retries just those; the full-length danger bar the designer measured was the showcase's, which now shows a failure as the product does. `MediaUploadController`, behind the Admin panel's Upload and the builder's media panel, did not: after a partial failure every file stayed selected at a full bar, with the failure only in a toast, so a failed file looked uploaded and a retry re-sent the files that had arrived. It now keeps only the failures with their reasons, removes a reason with its file, and clears the bars; a test holds it, red on the old controller. A per-file failure is the server refusing a file after it arrived in full, so no bar has a point to stop at; the reason is the signal.
- **The bin on the history list's "Initial state"** is decoration: the row jumps to the initial state, as every row jumps to its entry, and nothing is deleted. The designer decides what the row shows.

**The hooks.** `src/ui/hooks.ts` replaces the seven the app took from `@mantine/hooks`, written for the framework on React's own primitives and held by tests to what the 17 call sites rely on: `useDisclosure`'s stable handlers, `useDebouncedValue`'s settle-and-cancel, `useElementSize`'s border box a frame after each resize, `useMergedRef`. Two improve on Mantine's: `useMediaQuery` (on `useSyncExternalStore`) and `useLocalStorage` read on the first render, where Mantine's rendered the default for a frame first. Storage stays JSON, so every preference users have saved still reads. The one mock of `@mantine/hooks` in the tests now replaces the barrel's `useDebouncedValue`.

**Shortcuts in ARIA's syntax** (user decision, 2026-11-03: not Mantine's). `src/ui/hotkeys.ts` writes them as `aria-keyshortcuts` does (`Mod+Shift+A`, `?`, `Plus`, `Space`), with one token of ours, `Mod`, which Control or Cmd satisfies. Shift is held exactly for a letter or a named key; a symbol or digit matches however it was typed. That fixes two defects in Mantine's matching: the default help shortcut `?` never fired where `?` needs Shift, and the canvas's `+` zoom never parsed, a bare `+` being Mantine's separator. The admin's saved shortcuts were in Mantine's form; they are read converted and written back once, a saved key that converts to the default stops being an override, and the shortcuts dialog records and shows keys through the same module. `ariaKeyshortcuts` gives a control's attribute value, with `Mod` as the platform's key, for P81-B's tooltip row.

**`useForm` had one caller.** The login form's two fields keep their own state, with Mantine's behaviour: both checked on submit, a field's error cleared as it is edited. Three tests pin that, written against Mantine's `useForm` first. They found that the inputs' own `required` and `type="email"` stop an empty or malformed address before the form's check runs, so its messages only show for what the browser accepts (an address with no dot, a short password).

**The barrel names no Mantine package.** Mantine's `NumberInputProps` and the three vendor type names (`UiSize`, `UiTransition`, `UiPrimitiveValue`) had no importers and left with the hooks; the boundary test that pinned the barrel as Mantine's one door under `src/ui` now pins that nothing there names it. Nothing imports `@mantine/form` or `@mantine/hooks`; `@mantine/core` still depends on its hooks, so both leave `package.json` in P81-D. The Mantine allow-list falls from 44 files to 31.

**Validation.** Typecheck, lint and both i18n checks clean. On the final tree the full unit run passes (4599) and the full e2e run 278 of 278, with no other server on the dev port. An earlier full run, which overlapped edits to the upload dialog under the dev server, failed the lightbox's Tab-containment test once (it paces Tab at 50ms for a focus trap that redirects over a frame or two); it passed on its re-run, in the final run, and 45 of 45 with the lightbox spec repeated five times. The theme captures against `fb1` differ in 3 of 16, by 2 to 4 antialiased pixels at the same spot in the display settings. Letter: `bars-numbers-and-failures-2026-11-03.md`.

### Closing the track (2026-11-03)

Checked against the acceptance criteria before marking the track done.

- **One file the flips missed.** `LayoutTemplateList` took `VisuallyHidden` from Mantine, though the framework's has been in the barrel since 2026-10-27 and its other six consumers moved. That name was flipped by hand with the lightbox, and this file's import stood apart from its `@/ui` one. Nothing caught it because the allow-list exempts a whole file, so a file listed for one held component could take any flipped name from Mantine unseen. The boundary test now fails a file that takes a name the barrel exports from `@mantine/core`, its type names included, unless the file is in `HELD_ON_MANTINE` (`scripts/mantine-boundary.mjs`), which names the batch that moves each; a held file that has moved fails it too, so the list only shrinks. The codemod reads the same list. The test was red on that one file first.
- **The breakpoints are the framework's.** `useBreakpoint` read `sm` and `lg` from Mantine's theme. The grid sheet already wrote the breakpoints as constants, since a media query cannot read a token, and they are now a module as well (`UI_BREAKPOINTS`, `uiBreakpointPx`). A new test holds the module, the grid sheet's media queries and the theme definitions to one set, and pins that no theme overrides them. The hook's thresholds stay 768px and 1200px; its tests now run with no provider, and failed on Mantine's missing provider first. The theme type still accepts a `breakpoints` override, which only Mantine ever read and no theme sets.
- **Two Mantine types.** `MediaTab` typed its segmented controls' handlers with Mantine's `Primitive`, where the framework's control hands a `string`. `DimensionInput` typed a pass-through with `NumberInputProps`; it now names `UnitScrubField`'s own prop, so the Mantine type sits only in that held file.
- **A dead mock.** `useBuilderDraftRestore`'s test mocked Mantine's `Text`, which the hook has taken from `@/ui` since the Text flip.
- **A workaround for P81-D.** `MediaTab` wraps `SegmentedControl` in `memo` against Mantine's ref callbacks setting state, which the framework's control does not do (it measures in a layout effect). The comment now says so, and the workaround is listed in P81-D.

**Against the criteria.** No framework component takes a Mantine style prop, and the scale mapping is a document plus a codemod. Nine style props remain, all in the four auth bar files and all on Mantine's own components with their Mantine scale props, so they leave with those components in P81-B's auth bar batch, as the held unit field and the builder's two accordions do in theirs (listed in P81-B). The allow-list falls from 31 files to 25. The barrel's closing comment, which still described the components as not yet flipped, now says what holds them.

**Validation.** Typecheck, lint, the allow-list check and both i18n checks clean. The full unit run passes (4603, the four new tests among them) and the full e2e run 278 of 278, with no other server on the dev port. No pixel was meant to move, and the one rendered change is a visually hidden span, so no theme captures were taken.

### Acceptance criteria

- No file outside `src/ui/` uses a Mantine style prop. **Met for every framework component (2026-11-03).** The nine left are on the Mantine components of the four auth bar files, held for P81-B.
- The scale mapping is a document plus a codemod, not 3,000 individual judgements. **Met.**
- Every batch passes the full suites, with `theme-qa` diffs reviewed rather than auto-accepted. **Met**, batch by batch in the sections above.

### Validation

- `npx vitest run`, `npx playwright test`, `theme-qa` with a reviewed diff per batch.
- The P77-C lesson applies: `theme-qa` tolerates a 0.1 pixel-diff ratio, so a batch must be reviewed with an explicit pixel diff rather than trusted to a green run.

---

## Track P81-B - Migrate the consumers

### Problem

142 non-test files import `@mantine/core` across 75 symbols. Counting the other four restricted packages and the test and mock files, the P78-A allow-list starts at 178 entries, 24 of which are test files and seven of those coupled only through a `vi.mock` call that no import scan sees. The facade means they can move in any order, and the order should be risk-first.

Six of those entries are in `packages/shared-ui`, and they are not an ordering problem. Its isolated `tsconfig.build.json` overrides `paths` to resolve only `@mullion/shared-utils`, so it cannot import `@/ui` at all: those six files cannot be migrated in place by any amount of work. **Phase 78 Decision J settled this on 2026-09-11: the package is dissolved rather than kept.** It resolves to source in `vite.config.ts` and `tsconfig.json`, no workflow ever builds or publishes it, and four of its six components already keep their tests in `src/`, so the boundary had no consumer and no build while costing the blocker.

### Fix

**Batch zero: dissolve `packages/shared-ui`.** Move `LoginForm`, `Lightbox`, `KeyboardHintOverlay`, `SpaceSwitcher`, `AuthBarFloating` and `AuthBarMinimal` into `src/components/` beside the tests that already live there (`Auth/`, `Galleries/Shared/`), move `RootIdContext` and `CanvasTransformContext` into `shared-utils`, and delete the package with its build config and `prepack` chain. This clears no allow-list entries by itself, since the six files still import Mantine at their new paths, but it is the prerequisite that makes them migratable at all. Per Decision J, `LoginForm`, `SpaceSwitcher` and the `AuthBar` variants land in `src/components/` and not in `@/ui`.

**Batch zero, done (2026-10-26).** The four auth components are in `src/components/Auth/` and the lightbox with its keyboard hints in `src/components/Galleries/Shared/`, beside the tests that already lived there; `RootIdContext` and `CanvasTransformContext` are in `shared-utils`, which already takes React as a peer. The package is gone with its build config, its aliases in `vite.config.ts` and `tsconfig.json`, its ESLint glob, the codemod's special case and its two lockfile entries. Imports and eleven test mocks point at the new homes, and the two mocks of `useRootId` keep the rest of `shared-utils`. The allow-list keeps 119 entries, six under new paths, and the seven inline lengths that carried `calc()` literally now go through `uiRem`, which writes the same string. The six components still import Mantine and move with their surfaces, the lightbox first, because the dialogs wait on it (P81-A, the dialogs). Typecheck, lint, the full unit run (4516), the production build and the full e2e run (247, one skipped) pass, and the theme captures are identical to the select batch's (16 compared, 0 differ).

Then batch by surface, not by component. Settings panel, Layout Builder chrome, admin panel, then the gallery and viewer surfaces, then the wp-admin Spaces and Assets apps. Each batch shrinks the ESLint allow-list, which the P78-A test requires to be monotonic.

**Held from P81-A (2026-11-03).** Seven files still take names the barrel exports from Mantine, listed in `HELD_ON_MANTINE` with their batch; the boundary test fails any other file that does, and fails a held file once it has moved. The auth bar batch takes `LoginForm`, `AuthBarFloating`, `AuthBarMinimal` and `SpaceSwitcher`, whose nine Mantine style props (`c="dimmed"` five times, `py` twice, `px`, `p`) and Mantine `size`, `variant`, `color` and `radius` props go with their components, through the mapping. The Settings batch takes `UnitScrubField` with the Typography redesign. The builder batch takes the two flat accordions in `SlotPropertiesPanel` and `LayoutBuilderMediaPanel`, which the brief below specifies. **The auth bar files moved on 2026-11-03** (below), so three files are held.

The Settings batch carries one piece of design work with it: the **Typography panel redesign**, filed in [FUTURE_TASKS.md](FUTURE_TASKS.md) under Design & Brand from a user report on 2026-09-11. Its four problems all live in files this batch rewrites anyway (`TypographyEditor.tsx`, `CssValueInput.tsx`, `UnitScrubField.tsx`), and Decision B already permits the pixels to move here, so porting them forward and fixing them afterwards would be doing the same file twice. It depends on P80-A shipping a number field with a unit slot.

**The Settings batch also carries a live clipping defect, reported by the user on 2026-09-14.** The Settings panel is cut off on its right-hand side by roughly 20px, obscuring the right edge of the fields, the column headings and the panel's own edge. Not yet diagnosed: a static read rules out `adminChromeStyles`, which contributes only custom properties and no width, so the cause is in the drawer's own box rather than in the shared chrome helper. The two candidates worth measuring first are the `body: { overflow: 'hidden' }` style in `SettingsPanel.tsx`, which clips anything wider than the drawer content rather than scrolling it, and the scroll `Box` inside it, whose `overflowY: 'auto'` makes `overflow-x` compute to `auto` as well and whose scrollbar eats inner width that fixed-width children do not give back. Diagnose it in a browser by comparing the content box, the inner box and the viewport; do not fix it from a source read. **A lead, from P80-G's pixel review on 2026-10-07:** every `theme-qa` snapshot of the open Settings drawer had drifted about 41,000 pixels from its 2026-09-09 baseline, and the diff is the whole drawer content shifted sideways by a few pixels. The 10% tolerance hid it; P80-F's `main.tsx` change was ruled out by rendering without it. The baselines were regenerated in P80-G, so the shift is now the baseline, and the drift came in somewhere between P77-C and P80. **A second finding in the same suite:** `theme selector dropdown — default-dark` is non-deterministic, rendering one of two layouts 3px apart; two runs of identical code differed by 53,589 pixels. The 10% tolerance lets it pass either way, which is also why it went unseen. Make it deterministic when this batch touches the drawer, because a snapshot that flips cannot catch a real change. It is filed here rather than as a Phase 80 track because the panel is a consumer surface and Key Decision B forbids Phase 80 touching one, and because this batch rewrites these exact files anyway.

**The select family carries a live accessibility defect that this track fixes, and it is the reason the Settings batch cannot slip quietly.** Confirmed 2026-09-14: `use-combobox` resolves `const root = getRootElement(targetRef.current)` from the **trigger** and finds the active option with `findElementBySelector('#listId [data-combobox-active]', root)`. The shipped portal default puts the dropdown in the overlay root, a *different* shadow root, so the lookup returns null and arrow keys do nothing. `Select`, `Autocomplete`, `MultiSelect`, `TagsInput` and `TreeSelect` are all keyboard-inoperable today, across 26 files, which is a WCAG 2.1.1 failure on every dropdown in the product. Proved by `?portal=shadow`, which restores it; `?portal=document` does not, because `document.querySelector` does not pierce the overlay root either. The user chose on 2026-09-14 to fix it here rather than re-plumb Mantine portals this phase deletes.

**The binding constraint that follows: a listbox must live in its trigger's root.** Base UI uses ID-referenced ARIA the same way Mantine does, so migrating onto the framework's own `Select` does **not** fix this by itself — it reproduces it unless the popup stays in the trigger's tree. Verify the keyboard contract on a shadow-mounted gallery before the batch is called done, not after.

**Status, 2026-10-26.** Fixed for every select but one by P81-A's select batch (pass 2): the lists mount in their trigger's root, and `portal-mode.spec.ts` drives a Settings drawer select by keyboard in overlay-root mode under the hostile host. The exception is `UnitScrubField`'s unit picker, still Mantine's until this track's Typography redesign rewrites it onto the unit slot. Still to do for the acceptance criterion: hear the active option announced by a real screen reader, which no automated check here does.

**The notification and confirmation call sites (filed 2026-10-02).** 42 `notifications.show` calls in 16 files become `notify.show`, and 6 `modals.openConfirmModal` sites become `confirm`, by renaming the callee (Phase 80 Key Decision E). Three things ride along:

- **`useBroadcastStaleness` stops dismissing its own warning.** It passes `autoClose: 0`, which Mantine reads as a zero-length timer, so the "Template updated in another tab" warning, whose message tells the user to close and reopen the tab, disappears on the next tick. `notify` reads `0` as "keep it up", so the rename fixes it. The user chose on 2026-10-02 to let this phase fix it rather than patch Mantine first; it is named here so the fix is verified rather than assumed.
- **`ContextualToolbar` stops using `modals.open` and `modals.closeAll`.** It raises a rename form imperatively, which `confirm()` does not cover and should not. Render it as a `<Modal>` with local state.
- **The hosts: settled by P80-F on 2026-10-02.** Both framework hosts are page singletons: mount `<Notifications label={t(...)}>` and `<Confirmations />` in each gallery's tree if that is convenient, and only the first mounted renders, with the next taking over if it unmounts. P80-F also fixed today's Mantine hosts, which rendered every toast and opened every confirm once per gallery (confirming both ran the action twice, reproduced on a two-gallery page): `main.tsx` now renders them beside the app, in the first gallery only, behind `usePageHost('mantine-managers')`. When the sites move, replace those two lines with the framework hosts and delete that call. `e2e/ui-managers.spec.ts` asserts the two-gallery case for the framework hosts.

**What each batch carries from Phase 80 (filed 2026-10-02).** Phase 80 found these while building the components; each lives on a surface a batch below rewrites anyway, so each is fixed in that batch rather than patched first and migrated second.

| Batch | Item | Source |
|-------|------|--------|
| Settings | ~~The panel is clipped about 20px on the right (above).~~ **Not reproduced on the framework drawer, and now held by a test (the Settings batch, 2026-11-03).** | User report, 2026-09-14 |
| Settings | ~~`Show Title` and `Show Subtitle` in the Typography panel lose the focus ring's left edge. Same class as the menu row: a 6px outset ring inside a container that clips. Fix with the redesign the batch already carries.~~ **Done 2026-11-03 (the Settings batch):** they are in the header gear's in-context editor, whose scroll area cut 6px of the ring; it now has room for it. | P80 follow-on; held for this phase by user decision 2026-09-14 |
| Builder batch | **The canvas done 2026-11-04: part 1, the editor's chrome at screen scale and the selection in the ring's roles; part 2, what is drawn over the artboard. The properties panel done the same day (batch 2), with `SlotPropertiesPanel` off Mantine.** Next: the frame, with `LayoutBuilderMediaPanel` off Mantine. The brief is the table above. | `designer-builder-pass-2026-11-03.md`, `designer-answers-canvas-and-small-2026-11-03.md` |
| Layout Builder | ~~`useLayoutBuilderKeyboardHandlers` handles ArrowUp and ArrowDown on `document` with no guard for an event from an `input`, `textarea` or `contenteditable`, so typing in any builder field moves the selected slots.~~ **Done 2026-10-26 (P81-A):** the guard reads the event's real origin and skips fields and arrow-owning widgets. | P80 follow-on |
| Admin Panel | ~~Three filled controls sit flush with their container, which standing rule 8 calls a layout defect: `Add Media` and `Rescan Types` (0px clearance) and the Media sort mode (3px). Give each 6px of clearance for the outset ring.~~ **Done 2026-11-03 (the Admin panel batch):** measured at four widths, the designer's figures exactly, all to the Media tab's scroll box, which now leaves 6px of room. | Designer, live Admin Panel, 2026-09-14 |
| Gallery | Forward Tab moves backwards on screen: Typography icon, then Access Mode to its left, then the campaign filters further left. A WCAG 2.4.3 focus-order failure; fix the DOM order on the migrated surface rather than patching it twice. | P80-A manual pass, 2026-09-14 |
| Any | `link-in-text-block`: P79-0's tone probe measures an `Anchor` inside muted `Text` at 1.11:1 against its surroundings with no underline. It may be fixture-only. Confirm on the first real surface that composes the two, and if it reproduces, fix it on `Anchor` rather than in the theme. | P79-0 |
| wp-admin Spaces | `SpaceManagementView` selects a space with a bare `<tr onClick>`: no role, no tab stop, no key handling, so the primary control of the screen cannot be reached from the keyboard. Make it a real control with the ring. The rest of that screen's UX pass (master and detail, restoring archived spaces) stays in FUTURE_TASKS. | FUTURE_TASKS, Spaces UX pass item 3 |
| Every batch | Two Phase 80 contracts differ from Mantine on purpose and must not be read as regressions: tabs activate manually (arrow moves focus, Enter selects; `activateOnFocus` restores the old behaviour per bar), and the accordion has no arrow-key navigation. Both are asserted by tests. | P80-B |
| Every batch with a tooltip | **A tooltip is visual only** (P80-F item 10): the framework `Tooltip` gives assistive technology nothing, so no tooltip may carry information the control's own name or visible text does not. Of the 115 production tooltips, 90 already satisfy that. The classification put the other 25 in buckets that carry more; three of those are already conveyed by an `aria-label` (`LayoutBuilderCanvasPanel.tsx:719` and `:797`, `useCampaignsRows.tsx:93`), and the remaining 22 each need their own channel as their batch migrates, listed in the row below with two kinds of tooltip-only text found inside the 90. | P80-F, 2026-10-02 |
| (the 22) | **No name at all:** `MediaTab.tsx:276-278`, the three view-mode segments, whose only content is an icon; give each segment an `aria-label`. **Explanation only in the tooltip, on a focusable control:** `SlotPropertiesPanel.tsx:135` and `MaskPropertiesPanel.tsx:49` (info buttons) and `DesignAssetsGrid.tsx:156` (the current tag list); make the first two a `Popover` and put the tags in the label. **Reason only in the tooltip, on a disabled control:** `AdminPanel.tsx:291` and `:297` ("Pick a space first"); show the reason as text, because a disabled button takes neither focus nor hover. **Extra detail on a visible-text control:** `CampaignsMobileList.tsx:167`, `useCampaignsRows.tsx:218` and `:249`, `LayoutBuilderCanvasPanel.tsx:666`, `MediaTab.tsx:345`; fold it into the name or the description. **On a non-focusable element:** `CampaignsMobileList.tsx:97` and `:120`, `QuickAddUserModal.tsx:78`, `SpaceManagementView.tsx:456`, `useAccessRows.tsx:109`, `:129` and `:144`, `useCampaignsRows.tsx:171` and `:175` (a bare count in a badge); mouse-only today, so the text moves into the element. **Shortcut hints** in the Layout Builder toolbar and `AdminPanel.tsx:308`: add `aria-keyshortcuts`. **Transient feedback** in `WebhookSettingsSection.tsx:79` ("Copied!"): announce it with `notify` or a live region. Line numbers are from the classification of 2026-10-02 and will drift. | P80-F, 2026-10-02 |
| Every surface on a raised ground | Migrate onto the ladder Phase 80's P80-G corrects. `COLOR-SPEC.md` rule 13: on dark themes a raised element reads by lightness and needs no border; on light themes it carries a 1px `borderStrong` hairline and its shadow. Components that grew a border to stand in for a missing rung lose it on dark themes. | Designer, 2026-10-02 |
| Admin Panel | ~~The campaign table's rows carry six actions over three lines in four variants, and an archived row's Restore is filled primary, so a long list has a column of primary buttons. When the row actions move, take the campaign viewer's form: "Edit" as the one visible action and a "More actions" menu with the rest, Restore in Archive's place on an archived row.~~ **Done 2026-11-03 (the Admin panel batch),** in the table and the phone list alike. | Designer, 2026-11-03 |
| The floating Admin menu | ~~Its Mantine popover renders inside the gallery, so a host's sticky header covers the top of a tall menu and takes its clicks (measured: the Settings item at y=53 under a 60px header). Portal it into the overlay root when the auth bar moves, as dialogs are.~~ **Done 2026-11-03 (the auth bar batch):** the button and its menu moved together, since a menu portalled away from its trigger loses its name and its Tab exit (P80-D). | The dialogs batch, 2026-10-26 |
| The floating Admin menu | ~~**Open.** After a choice in its space switcher, focus returns to the switcher but the next Tab goes to the menu's first action rather than Sign out. While focus was in the switcher's own menu, Base UI's popover focus manager set every action in the popover to `tabindex="-1"`, and it does not restore them when focus comes back. Focus never leaves the popover. A non-modal switcher menu made no difference. Fix it in the framework, where a popover holding a menu can be tested, then extend `e2e/auth-bars.spec.ts` past the choice.~~ **Superseded 2026-11-03 (the auth bar follow-up):** the control is a menu, the spaces are radio items in it, and there is no popover focus manager left to strand the actions. | The auth bar batch, 2026-11-03 |
| `portal-mode` drawer test | **Open, watched.** Since the auth bar follow-up the control is a menu, not a popover, so the path that failed has changed; it stays watched. Once in three full runs (2026-11-03), the second open of Settings from the floating Admin menu did nothing. The popover stayed open with Settings in it and no drawer appeared, so the item's handler never ran, since it closes the popover. The header that took this click before is ruled out: the new test holds every item topmost at its centre. It passed 20 of 20 repeated on four workers and in two more full runs. If it recurs, run with `--retries=1`, which keeps a trace on the retry, and read where the click went. | The auth bar batch, 2026-11-03 |
| The auth bars, again | **Done 2026-11-03 (the auth bar follow-up), one button per page included, so the stopgap was not needed. Approved the same day (`designer-answers-auth-settings-typography-2026-11-03.md`), the skip link covering the corner and the muted "Signed in as" line included.** **Designer, 2026-11-03 (`designer-answers-retry-and-auth-2026-11-03.md`, section 2).** The floating button opens the same menu as the minimal bar's: the "Signed in as" line, Admin Panel, Settings, the space group, a separator and Sign out, as full-bleed 14px rows with the rail. The space group's heading becomes "Space". The space accent goes (rule 5), and the menu takes the ordinary edge. **One floating Admin button per page**, whose Space group lists every gallery; if that cannot land, the gallery's name goes in the button's name and the menu's first line. An admin-only skip link at the gallery's start, "Skip to admin menu" (WCAG 2.4.1). Sign out is neutral (rule 22). The sign-in error drops its "Error" title. Send the rebuilt floating menu beside the minimal bar's, both open, on one theme. | The auth bar batch's letter, 2026-11-03 |
| The overlay root behind a modal | **Done 2026-11-03 (the auth bar follow-up):** the modal stack makes what it hides `inert` too, and focus was measured returning to the button and into a lower modal. ~~Since the auth bar batch the floating Admin button lives in the overlay root beside the dialogs. Behind an open modal the modal stack gives it `aria-hidden`, but it still takes focus (measured: `focus()` lands on it with the Settings drawer open). Base UI leaves light-DOM content the same way and relies on its focus trap, and before the move the button sat in a gallery host marked the same way. Adding `inert` in the modal stack would close it, but focus has to return into a lower modal before that modal's `inert` is lifted. Test that order first.~~ | The Settings batch, 2026-11-03 |
| `lightbox` Tab test | **Closed 2026-11-03 (after the upload dialogs batch).** It failed again in a full run, and its message named a Base UI focus guard. A trap's guards hand focus on in the next animation frame (`enqueueFocus`, not sync), which a loaded run delays past the test's fixed 50ms wait; focus had not left the trap. The test now waits for focus to leave the guard, then asserts it is inside the lightbox; it passed 20 of 20 on four workers. ~~**Open, watched.** "Tab stays inside the lightbox" failed once in a full run (2026-11-03): Tab 3 left the lightbox, and the retry passed. It passed 20 of 20 repeated on four workers. Its message now names the element focus went to. Since the auth bar follow-up the Admin button is inert behind a dialog, so it cannot be that.~~ | The Settings batch, 2026-11-03 |
| Upload dialogs | **Done 2026-11-03 (the upload dialogs batch), in all four paths.** **Designer, 2026-11-03, same letter, section 1.** The button names what pressing it does, and Retry is offered only where retrying can work. After a dropped connection or timeout, the files that did not arrive stay selected and the button reads "Retry N files". A file the server refused (duplicate, type, size) stays listed with its reason and a remove button, not selected. When only refused files remain, the button reads "Done". | `bars-numbers-and-failures-2026-11-03.md` |
| The unit field's focus | **Done 2026-11-03 (the Settings follow-up).** **Designer, 2026-11-03 (`designer-answers-auth-settings-typography-2026-11-03.md`, section 2).** The Settings batch is approved, with one change: one ring at a time (rule 4). When the number has focus, the field's ring, as now. When the unit has focus, the unit's inset ring only, and the field shows that focus is inside it with its focus border in `primaryStroke`, not the two-tone ring. A disabled field's label stays `text` (rule 16's recess says "off"; the description gives a reason that is not obvious). | `settings-moved-2026-11-03.md` |
| Scrubbing labels | **Decided 2026-11-03: see "Scrubbing labels, decided" below.** **Open, with the designer (2026-11-03).** Measured in the Settings follow-up: Base UI's scrub area locks the pointer on every mouse press of the label, a plain click included, which in Chrome can show "Press Esc to show your cursor" (`research/p81b-settings-followup/scrub-click.md`). Making every number label scrub would put that on every label in the product, so the user asked for the designer's view first; the Settings sections still mix the two meanwhile. **Designer, same letter.** No drag mark: the resize cursor is the convention, and the arrow keys are the keyboard's way. The condition is that within a panel either every number label scrubs or none does; a panel that mixes them is the only case that would need a mark, so none is built. Audit the panels for mixed ones. | `settings-moved-2026-11-03.md` |
| Typography panel | **Done 2026-11-03 (the Settings follow-up), but for one clause:** a typed `24px` line height needs the stored type and the server's sanitiser changed, and is put to the designer. **Designer, same letter, section 3**, the redesign. An empty field shows the inherited value as its placeholder with its source (`16px · theme`, in `textMuted2`); Line Height's "e.g. 1.4" goes; an empty Color shows the inherited swatch and `Theme text`, not a checkerboard. Both resets neutral (rule 22): a subtle "Reset" at the right of the element's header row while it has overrides (named "Reset Viewer Title"), an "N set" count in `textMuted` beside the element's name, and "Reset all" at the right of the "Element Overrides" heading row while anything is set; the centred red line goes. Rows: Font family; Size and Weight; Style and Transform; Color and Decoration; Line height, Letter spacing and Word spacing; then Stroke and Shadow as the builder's flat accordion sections. Line Height has no unit slot (it shows a unit someone typed); Letter and Word Spacing default to `em`; Size keeps `px` first. A one-line specimen in the element's resolved style, on the gallery theme's ground, opens each open element. Send it with one element open and three overrides set, on both themes. | `settings-moved-2026-11-03.md` |
| Settings drawer header | **Done 2026-11-03 (the Settings follow-up); it resets the whole drawer, so "Reset" stays.** **Designer, same letter.** The teal Reset beside Save Changes is neutral (rule 22: nothing is saved until Save), and it says what it resets if that is not the whole drawer. | `settings-moved-2026-11-03.md` |
| Campaign editor | **Done 2026-11-03 (the Admin panel batch),** with three more dialogs built the same way, through the framework's `headerActions`. ~~**Open.** The editor dialog's accessible name is "Edit Campaign Cancel Save Changes": it is labelled by a header that also holds its Cancel and Save buttons, so a screen reader announces the buttons as part of the title. Name it by the title alone. Found by the upload dialogs batch's captures.~~ | The upload dialogs batch, 2026-11-03 |
| Upload dialogs, again | **Done 2026-11-03 (the upload follow-up).** **Designer, 2026-11-03 (`designer-answers-upload-dialogs-2026-11-03.md`).** The table is approved in all four dialogs, as are Retry in the light primary in the editor, "Clear all" neutral and "1 file not uploaded". Changes: the dialog footer reads "Close" in every upload dialog and state (an upload commits, so there is nothing to cancel). With only refused files left the section shows no button; the list, "Clear all" and Choose files stay. The editor's "Done" becomes "Clear all", the subtle neutral text button. The connection-failure line replaces the toast while the dialog is open and is announced (assertive live region, once); if the dialog was closed mid-upload the toast stays and offers "Open", which reopens the dialog with the list as it was. The thumbnail remove button is a photo control (rules 21 and 24): white glyph on black 0.60, 0.75 on hover, with the 24px band. The queue count shows once, as the list's heading; the top right keeps a single file's name. | `upload-dialogs-built-2026-11-03.md` |
| Typography, again | **Done 2026-11-03 (the Typography follow-up), but for two questions back to the designer:** whether the viewer's cover counts as "over a photo" for Campaign Title and Date and the card's badges, and whether "Viewer Title" should be renamed, since it styles the gallery's heading, not a campaign's (so its specimen shows the gallery title, as it should). **Designer, 2026-11-03 (`designer-answers-typography-built-2026-11-03.md`).** The panel is approved. Changes: nested flat sections inside a settings section are 14px/500, never heavier than their parent (the builder keeps 14px/600); "Theme text" takes the UI face, monospace being for a typed hex; Viewer Title's specimen shows a campaign's title where Settings knows one, "Harbour at dusk" otherwise. A colour override never applies where a rule fixes the ground (the lightbox, the caption scrims, anything over a photo) (**the lightbox done 2026-11-03**: Media Caption's colours, which the Settings follow-up let reach it, are dropped there by `fixedGroundStyle`, and a test holds it); family, size, weight, style, case and spacing still do, and Media Caption's Color says "Not applied in the lightbox, which keeps white on black." Check Auth Bar Text the same way, on the brand chrome. Line height stays unitless (the typed `24px` is withdrawn). Outside Settings, read the inherited values from the element where it is drawn (the gallery heading's gear popover sits beside its heading); "Default" only where the element is not on the page. The greyed-out Reset outside Settings is approved. | `typography-built-2026-11-03.md` |
| Typography, a third time | **Done 2026-11-03 (the third Typography batch); the cover measured and its fade ended above the title.** **Designer, 2026-11-03 (`designer-answers-typography-followups-2026-11-03.md`), which approved the Typography follow-up.** Rename "Viewer Title", "Viewer Subtitle" and the gear popover's "Viewer Header Settings" to "Gallery Title", "Gallery Subtitle" and "Gallery Header Settings", labels only, in all five languages; the saved keys stay. The general rule: a colour override applies only where the ground is the gallery's own theme, never on a scrim, a photo, or a fill whose ink is computed against it. So the card's company and Access badges keep their ink (family, size, weight and spacing still apply), with the note "Not applied on the badge's own colour." under Color. The cover depends on a measurement: if the fade reaches solid `surface` under the title's and date's lines over a white photo on the light theme, the override applies; if any photo shows, it is rule 15's case and stops there. Their preference, if cheap: end the fade above the title. Letter Spacing's placeholder reads `normal · them`, cut off and not a value the field takes; show `0 · theme`. The gear popover's fields run under its scroll bar: give its scroll area the gutter the history list got. Its Reset goes on the "Title Typography" row, at its right. | `typography-followups-built-2026-11-03.md` |
| Admin panel, again | **Done 2026-11-03 (the Admin panel follow-up), with the config editor's question from the next answer.** **Designer, 2026-11-03 (`designer-answers-admin-panel-2026-11-03.md`), which approved the Admin panel batch.** Header actions stay on the right, but the × is set apart from them: a `md` gap and a 1px `border` divider between the action group and the close. Cancel and × must do the same or say how they differ ("Discard" where Cancel throws away a draft); what each does in the four dialogs went back in the third Typography batch's letter, for the designer to confirm the labels. Delete gets a group of its own, after a third separator, still red and last. The custom-gallery icon takes `textMuted`, with "Custom gallery" as its tooltip and its name; a selected phone card's edge takes `primaryStroke`. | `admin-panel-built-2026-11-03.md` |
| Typography, a fourth time | **Done 2026-11-03 (the fourth Typography batch), the move below the photo included, so no fallback. Approved 2026-11-04 (`designer-answers-typography-fourth-2026-11-04.md`), with the popover's title raised to 14px/600 over a 14px/500 section, and the icon's name in parentheses, both built in the follow-up.** **Designer, 2026-11-03 (`designer-answers-typography-third-2026-11-03.md`), which approved the third Typography batch.** The cover: the photo keeps its full height, and the title and date sit below it on `surface`, moving the viewer's content down; the badge, the gear and the close stay on the photo. The fade shortens to 3rem and only softens the photo's last 48px. Fallback, if moving the block is more than a small change: the current layout with a 3rem fade. Narrow hosts keep one field a row, steppers kept; in the gear popovers "Title Typography" becomes a flat section, collapsed by default, with its "N set" count and its Reset on the row. A placeholder shows the inherited value in the unit the field's slot shows, without repeating the unit: `22 · theme` beside `px`, and the badges' Letter Spacing `0.02 · theme` beside `em`; it converts when the unit changes, in every number field with a unit slot. | `typography-third-built-2026-11-03.md` |
| An image takes its ancestor's radius | **Open.** Found in the fourth Typography batch. The framework's `Image` reads `--mullion-radius`, which custom properties inherit, so an `Image` given no radius takes the nearest ancestor's: a dialog's, a card's, a paper's. The cover now squares its photo's foot by hand. The fix is for `Image` to set its own radius, 0 when given none. Some call sites may rely on the inherited rounding, such as a thumbnail inside a rounded card, so it needs a sweep of the `Image`s inside rounded containers, with before-and-after captures. **Designer, 2026-11-04 (`designer-answers-typography-fourth-2026-11-04.md`): the framework sweep, with its own captures. An image takes a radius only when it is given one, or when it fills a rounded container edge to edge; a thumbnail inside a card's padding does not borrow the card's corners.** | The fourth Typography batch |
| The gallery's fallback image | **Open; the designer agrees it follows (2026-11-04), and adds that a visitor-facing fallback carries no product name, which the old one prints on the site owner's page.** Found in the builder batch, part 2. The gallery's own fallback for media that fails to load (`FALLBACK_IMAGE_SRC`) is still the grey gradient with "Mullion" in Arial, which the design brief calls undesigned. The designer delivered the brand placeholder on 2026-10-02 (`mullion-brand-assets.zip`, `placeholder/`), and the builder now draws it. The gallery should use it too, at each theme's `border` on `surface`, with before-and-after captures. | The builder batch, part 2 |
| A missing file in the properties panel | **Done 2026-11-04 (builder batch, part 3b).** The slot's Media row, at the top of Image, reads the warning glyph and "Pier at dusk: not found", with "not found" in the warning role's text ink, and Replace. The Layers row's half was done in batch 2c. | The builder canvas's follow-ups |
| The slot panel's object-fit test under load | **Done 2026-11-05.** It recurred, with the blend-mode select test beside it failing once in three runs of the file. The panel's three select tests now pick through `pickOption`, which waits for the listbox and clicks the option inside it, the fix this row named; the file then passed eight runs in eight. | Builder batch 2 |
| Media panel thumbnails | **Done 2026-11-04 (builder batch, part 3b).** A thumbnail whose file fails, or that has none, takes `BrandPlaceholder` at its thumbnail size, in the list and the grid. | `designer-answers-canvas-and-small-2026-11-03.md`, 2.3 |
| A slot's accessible name | **Done 2026-11-04 (builder batch, part 3b).** Each name is one translated string: "Slot {{n}}: assigned", "Slot {{n}}: empty" and "Slot {{n}}: {{name}}, not found". | The builder batch, part 2 |
| The asset tiles' controls | **Done 2026-11-05 (the media panel's follow-ups).** The designer's answer: one "More actions" photo control per tile, shown on hover and focus with a mouse and always on touch, with Edit tags, a checkable "Available in all spaces" and Delete…; the shared state as a globe badge that is not a control. | Builder batch, part 3b |
| Clearing every assignment | **Open, a hook change.** "Clear all assigns" in the media panel's Auto menu clears each slot through its own call, so Undo restores one slot a step. It should be one history entry, as `updateSlots` makes for a multi-slot patch. | Builder batch, part 3b |
| Guide controls by keyboard | **Done 2026-11-05 (the Layers answers): each guide a slider, a tab stop after the canvas's content, the arrows nudging it, L and Delete, and focus drawn as the ring along the line.** A guide's lock and delete controls are SVG groups with `role="button"` and no tab stop, so a keyboard reaches them only through the selected guide's Delete key. They should take focus and Enter, or move into the properties panel. | The builder batch, part 2 |
| Three editors, one behaviour | **Later, by the designer's word.** The campaign editor asks before discarding, the gallery config editor now does too, and Settings keeps a draft it offers back. The designer would give all three the Settings draft, which costs no prompt. | `designer-answers-typography-third-2026-11-03.md` |
| Upload lists, per campaign | **Done 2026-11-03 (the Admin panel batch).** **User decision, 2026-11-03:** a kept list belongs to the campaign it was started for, so each campaign keeps its own, rather than one list pinned to its campaign. | The Admin panel batch |
| Scrubbing labels, decided | **Done: Settings on 2026-11-03 (the Typography follow-up), and the builder's properties panel on 2026-11-04 (builder batch 2), where a pair drags on its letter.** **Designer, same letter.** Every number label scrubs in the Typography panel and the builder's properties panel, and none in the other Settings sections, the viewer's width fields included. And no pointer lock on a click anywhere: nothing happens on the press; a drag starts once the pointer has moved about 3px while held, and it uses pointer capture, not pointer lock (every value these labels drive is bounded). Base UI's scrub area locks on press, so this needs our own drag on the label rather than its `ScrubArea`. | `typography-built-2026-11-03.md` |

**The Layout Builder brief** (designer, `designer-builder-pass-2026-11-03.md` §4; the canvas, §4.1, is done in P81-A). For the batch that moves the builder:

| Part | Decision |
|---|---|
| Properties panel | Three levels drawn as three: the selection moves into the panel header ("Properties · Slot"); sections are the **flat accordion variant**, 14px/600 sentence case in `text`, a full-width row with the neutral hover and inset ring, a `border` rule above every section but the first; groups stay 12px/600 uppercase `textMuted` with no rule, 16px above and 6px (`2xs`) below; field labels are `text` (rule 19). The asset library takes the same section row. This is the answer to the two flat accordions left on Mantine. |
| Number pairs | Every pair takes Size's form: a leading letter inside the field in `textMuted`, the unit in the unit slot (`X 0 %`, `W 25 %`). Inside a field: value, unit, then steppers (Rotation's "°" moves before them). Fixes the Size row's overflow and the Border row's cramping. |
| Focus grid | A 3 by 3 radio group: unselected `surface` with a `border` edge and a 2px `textMuted` dot; hover `borderStrong`; selected the primary tone-wash, a `primaryStroke` edge and a 6px `text` dot; arrow keys move within it; inset ring; each cell takes the rule 21 band. No more Mantine `blue.7`. |
| Sliders | Every slider row ends in its value: a 40px column, 12px tabular figures in `text`, with the unit. |
| Booleans and segments | "Shadow: Off / On" becomes a switch labelled "Shadow", its fields shown under it when on. Aspect ratio, Height mode and Overlay take the framework's segmented control, track included. |
| Header | One primary: Save. The menu triggers and toolbar icons are neutral (`text`, subtle hover); Close is the neutral default button. The unsaved dot takes the `warning` role's text rung (it measured 1.56:1 on light) and words: an accessible name and the tooltip "Unsaved changes". |
| Media panel | The list/grid toggle is a two-segment icon segmented control reporting its state. Placeholder thumbnails take the brand asset's three-pane placeholder, if they are placeholders. The × on the "Media & Assets" and "Properties" tabs moves to the end of the tab row as its own icon button, named for what it closes. |
| Canvas chrome (first in the batch) | Editor chrome is drawn at screen scale, outside the zoom transform, and positioned from the zoomed geometry: the slot toolbar, the canvas chip, the handles, the index badge and the rotate handle are the same size at 25% as at 200%. At 63% the toolbar measured about 16px a button with 8px icons, under rule 21's floor, Delete included. The tap walk gains a check at 50% zoom holding the slot toolbar to 24px. |
| Selection | Drawn as the focus ring is: a 2px `primaryStroke` core with the `focusHalo` around it, so one tone always separates from the photo behind. Handles 8px, `surface` fill, a 1.5px `primaryStroke` edge and the rule 21 band; the index badge `primaryFill` with `primaryOnFill` figures; the rotate handle as a handle, its glyph in `text`; hover over an unselected slot a 1px `primaryStroke` outline with no halo. No Mantine blue anywhere. |
| Fixed Mantine colours | 33 uses of Mantine's palette in 12 builder files (`blue.5` to `.7` for selection, the layer and history rows, the drop line and the focus grid; `teal.5` and `red.5` guides; `green.5` drop targets; `yellow` for the unsaved dot and a warning; `dark` and `gray` grounds). Each takes a role as its part moves, and all of them vanish with Mantine. The designer's line (2026-11-03): anything drawn over the artboard's content (selection, guides, drop targets) takes the ring's two-tone construction; the layers and history rows sit on our own grounds and take the select list's selected-row treatment, the rail and `primary-text` (rule 8), not a filled ground. |
| Broken media | A slot or thumbnail whose image fails takes the brand placeholder (three panes in the theme's `border`), with the media name only in the tooltip and the accessible name, never the browser's broken-image icon and alt text. A file deleted from the library behind a layout's back shows this. |
| Footer | One row. Grid, Rulers, Measure, Guides and Indices go to the View menu as checkable items with their shortcuts; Snap and Sensitivity to Options; Max width and "Fit to container" (renamed "Use container width") to the properties panel's Canvas section, shown when nothing is selected. The breakpoint stays at the left; Hand, Fit and the zoom readout at the right. One view fit: the icon in the zoom group, named and tipped "Fit (F)". |
| Fit slots | "Fit to canvas" moves slots back inside the canvas, so it joins the Arrange group with align and distribute: the Edit menu, and the multi-selection toolbar. Named for its object: "Fit selection to canvas" with slots selected, "Fit all slots to canvas" with none, and "Fit selection to Tablet" (or Mobile, or "Fit all slots to" the breakpoint) on those breakpoints. Three jobs, three names: Fit (F) changes the view, Fit … to canvas moves slots, Use container width clears the maximum width. |
| History list | The bin icon on "Initial state" is decoration: the whole row jumps to the initial state, as every row jumps to its entry, and nothing is cleared. **Designer, 2026-11-03 (`designer-answers-retry-and-auth-2026-11-03.md`): drop the bin and put nothing in its place**; the italic, muted label already marks the start. The row's tooltip becomes its accessible name, "Jump to initial state". |
| Properties rows | At most two fields a row: Radius and Width share one as number fields, Color takes its own. |
| Layers and dock tabs | The layer rows are one tab stop, the arrow keys moving through them, Enter selecting, the selected row reported. Dockview's tabs are a real tablist with the settings tabs' keyboard behaviour. react-zoom-pan-pinch's stylesheet does not reach the shadow root (its origin is set inline); its other defaults are checked when the builder moves. |
| Slot Delete | Neutral by rule 22, since Undo restores the slot (held by a hook test). |

### The auth bar batch (2026-11-03)

The first surface batch: the four auth files held from P81-A (`LoginForm`, `SpaceSwitcher`, `AuthBarMinimal`, `AuthBarFloating`) and the floating Admin menu's row in the carried table. `AuthBar` itself moved in P81-A; its multi-space handling and its mobile menu changed here because the switcher did.

**The codemod, once more, by file.** Pass 2 ran with the four files released from `HELD_ON_MANTINE` and the fifteen names they import. It is not safe to run across the tree a second time: the badge hook would insert a tone again on badges it already moved. So its edits were applied and every file but the four restored. The next held batches do the same. It did the style props (`c="dimmed"` to `tone="muted"`, the paddings, two gaps onto rungs), the tones, `component` to `render` and the imports. The menus, the popover and the switcher were done by hand.

**The floating control lives in the overlay root, button and menu together.** The carried row asked for the menu to portal into the overlay root, as dialogs do. The overlay module forbids that for a reason P80-D measured: a menu or popover portalled away from its trigger's root loses its name, and Tab cannot leave it, because the ID references and Base UI's focus guards do not cross a shadow boundary. So the whole control renders through `createPortal` into the provider's container, and the menu still portals into its trigger's root, which is now that container. It was the button that was wrong, not only the menu. Under the hostile host's transformed wrapper the button was fixed to the wrapper, not the viewport: measured at the last commit, 524px above the viewport's bottom edge after scrolling, and outside the overlay root. A new `portal-mode` test failed on exactly that before the change. It now asserts the button sits 24px from the viewport's corner inside the overlay root, and that every item in its open menu is the topmost element at its own centre. The drawer tests open Settings by mouse again. The control's tab stop moves with it, to the end of the page; the designer has been told (letter of 2026-11-03).

**Which gallery's button wins on a multi-space page.** Every gallery's floating button sits at one viewport position, and the last in DOM order takes the click. `AuthBar` used to raise the gallery's shadow host to `z-index: 10001` when it had an open campaign (`de320fe5`), which stopped reaching the button once the button left the host. That gallery now raises its own button one step, to `calc(var(--mullion-layer-overlay) + 1)`, and the host effect is gone. Two unit tests hold it: raised with an open campaign on a two-space page, and not raised without one or on a one-space page.

**The trigger.** Mantine's controlled popover never toggled on its target's click, so the code toggled by hand, on pointer-up in draggable mode. Base UI's trigger toggles on click, so the hand toggles went and the click that ends a drag is ignored instead (a guard test drags and checks the menu stays shut). The `forwardRef` wrapper existed only for Mantine's `Popover.Target` and is gone; the framework `ActionIcon` is the trigger's `render` element. Its shadow (the drop shadow, the white ring and the space ring) moved from an inline style into `AuthBarFloating.module.scss`: inline, it replaced the focus ring's halo, on the one control that always sits over a photo. The module's focus rule draws the halo with it and is registered in `appStyles.ts`.

**The space switcher.**
- One space: the neutral badge, by the designer's ruling that a space name is a name.
- Several, standing alone (the floating menu, the classic bar's desktop row): a small neutral `Button` that opens a menu. A badge takes no focus ring, and `overlay.tsx` records that a span trigger is invalid and unannounced.
- Several, inside another menu (the minimal bar, the classic bar's mobile menu): the spaces join that menu as a group of its items. A trigger inside `role="menu"` is a child a menu may not hold, and the probe found the arrows never reached it.

Either way the spaces are radio items, so the chosen one is announced as checked rather than only drawn with a check. `Menu.RadioGroup` and `Menu.RadioItem` are new in the framework, over Base UI's parts, with the select's check mark in the leading slot; a choice inside another menu keeps it open so the check is seen to move. The button's name was "Switch targeted gallery space" while it showed only "Hero Gallery", which fails WCAG 2.5.3 (label in name). It is now "Target space Hero Gallery", from a visually hidden prefix in the existing translated string, so no new string was needed.

**Two defects found by the batch's checks, both fixed.**
- **The framework field read `error={null}` as invalid.** The before/after captures showed the sign-in form's two fields drawn red on first open. Mantine read a falsy error as none; the framework's rule was `error !== undefined && error !== false`. The same rule had drawn the Add Media dialog's External URL field invalid since P81-A's field batch, because `externalError` is `null` until something fails. `isFieldError` in `field.tsx` now reads `null` and `''` as no error, for the field shell and the number field alike. Framework tests failed before the change for both.
- **The minimal bar's user icon was a focusable button marked `aria-hidden`.** That was true under Mantine too. Axe's `aria-hidden-focus` found it once the menu was scanned open, and it is now a decorative span.

**Keyboard and axe.** `e2e/auth-bars.spec.ts` declares two spaces and drives both menus.
- **The floating menu.** Enter opens it on Admin Panel, and Tab walks to the switcher. The arrows choose a space, and focus returns to the switcher under its new name. Escape returns focus to the button.
- **The minimal bar.** The arrows walk Admin Panel, Settings, both spaces and Sign out, and a choice keeps the menu open.

Both menus pass a full-page axe scan through both shadow roots, with Base UI's focus guards excluded as in P80-A, and each scan asserts it reached the menu. One fault is left open in the carried table: after a choice in the floating menu's switcher, the next Tab restarts at the menu's first action.

**Before and after.** Captures of the floating menu with one and two spaces, the minimal bar's menu and the sign-in form, error included, are in the working folder (`research/p81b-auth-bar/pairs/`); the chrome is locked to the brand palette, so one theme shows them. Mantine's "before" was not the reference it looked like. Inside the shadow root its menu actions drew at about 16px and Sign out in white, not the red it asked for, and the sign-in error alert had no tone. The framework draws the `xs` actions, the danger tone and the danger alert with its glyph. The designer has the pairs.

**Left for P81-D.** The space accent (the floating button's ring and the menus' borders) and the minimal bar's background and border still read Mantine's variables (`--mantine-color-${color}-5`, `--mantine-color-body`, `--mantine-color-default-border`), as the classic bar's do. They are among the direct reads P81-D replaces by hand. The accent's six colours are Mantine palette names hashed from the instance id, so they need a source, or the designer's decision to drop them, before P81-D. That question is in the letter.

**Against the criteria.** The allow-list falls from 25 files to 21, and `HELD_ON_MANTINE` holds three files: the unit field and the builder's two accordions.

**Validation.** Typecheck, lint, the allow-list check (21 files) and both i18n checks are clean. Vitest: 281 files, 4,617 tests. The first full Playwright run passed 282 of 283; the `portal-mode` drawer test failed once, as filed in the carried table. The two runs after it passed 284 of 284, with the focus-halo test added; that test failed with the module's focus rule switched off. Every new test was seen failing first except the drag guard, which holds Mantine's behaviour. Nothing was left listening on the test ports. Still to do for this batch's surfaces: the dev-site check in a real WordPress theme, and a screen reader on the switcher's radio items.

### The Settings batch (2026-11-03)

The Settings panel's carried rows, the unit field held from P81-A, and the parts of the Typography redesign that are not design questions. The designer's answers of the same day (`designer-answers-retry-and-auth-2026-11-03.md`) are filed in the carried table and the builder brief. Their two field rules landed here, in rule 19: the required asterisk and the password's reveal eye are `textMuted`, and the eye is `text` on hover.

**The unit is a part of the number field.** `NumberInput` takes `units` and `onUnitChange`. With more than one unit, its unit slot holds a picker, and with one, the unit is text. The picker is a select-only listbox, the select module's own list, mounted in the trigger's root. Its trigger is the slot's text and chevron, with the inset ring inside the row's focus ring, so focus shows which part has it. It is named "Unit", a new framework label translated in the five locales. `UnitScrubField` is now that field with Base UI's scrub area on its label, where it had a Mantine field with a second field posted into its right section. It keeps the per-unit clamping its two adapters rely on, and is released from the held list, so the allow-list falls from 21 to 20. Its callers passed `numberInputProps` only for `disabled`, `error` and a 40% opacity standing in for a disabled look; they pass the first two, and the opacity went. So did a second fade wrapping a group of viewer controls that were already disabled, so a disabled field now looks disabled by rule 16 and nothing else.

**Scrubbing is checked in a browser.** Base UI locks the pointer for a mouse, which jsdom cannot drive and a headless browser hangs on, so the six unit tests that drove the hand-rolled drag became one test of the wiring. `e2e/settings-panel.spec.ts` drags a width field's label as touch input, which takes the same path without the lock, and the value rises. It also chooses a unit from the keyboard and checks the list mounts in its trigger's root.

**The clipping was not reproduced.** The drawer moved to the framework in P81-A. Measured now, every section of every tab, opened one at a time (some tabs allow one open section), at 1280px and 480px: no field row or label passes the dialog's content box, and nothing inside it scrolls sideways. A first draft opened every section at once and so measured only the last on those tabs. The new test holds this, and it does catch a fault: with one row widened to 900px, it reports that row.

**The theme selector's snapshot is exact.** Under Mantine it drew one of two layouts 3px apart. Six exact captures on the framework differ only by one colour level in one channel, at rounded corners, in two of five comparisons, which Playwright's per-pixel threshold absorbs. The two baselines had drifted about 200,000 pixels from the rendering under the 10% tolerance. They were regenerated and now allow no differing pixel, and six runs pass. The other `theme-qa` snapshots are filed under P81-C.

**P81-E's two Settings faults, and one line of copy.**
- **The unit slot.** It no longer overhangs its field: on all four of the viewer's width fields it ends inside the row, before the steppers.
- **The adapter grid.** Its selects repeated the grid's headings as visible labels ("Desktop Image Gallery Adapter"), which wrapped in a longer language. They keep that full name for assistive technology, and the headings label them on screen.
- **The copy.** The breakpoint thresholds' description said "Defaults match Mantine (768 / 1200)". It now says "Defaults: 768 and 1200.", in all five locales.

**The header gear's ring.** The carried row placed Show Title and Show Subtitle in the Typography panel; they are in the gallery header's in-context editor. Its scroll area clipped them, and 6px of the ring's left side was measured cut. The scroller now has 6px of room inside, taken back from the popover's padding so nothing moved, and `e2e/in-context-editor.spec.ts` failed before the change and passes after.

**The Typography panel's four problems** (FUTURE_TASKS, 2026-09-11):
- **Problem 4, the unit selector layered into another input.** Gone with the rewrite.
- **Problem 3, the split fields taller than their neighbours.** It had a named cause: the editor's eight unit fields now take the panel's `xs`.
- **Problem 2, Line Height in its own row.** It now scrubs like Letter Spacing and Word Spacing beside it. A new editor test failed on both before.
- **Problem 1, the reset row.** It is a design question: an unlabelled red trash that resets every override appears above the field just edited. It goes to the designer with the rest of the panel's layout, and with one thing the rewrite lost: the ↔ mark that said a label can be dragged.

The webhook's "Copied!" was already announced, by P81-A.

**Before and after.** The captures (the unit field and its list, the viewer's widths, the adapter grid, the sign-in fields and the gear's ring) are in the working folder (`research/p81b-settings/pairs/`), and the designer has them.

**Against the criteria.** The Settings panel's clipping criterion is met. The allow-list falls to 20, and `HELD_ON_MANTINE` holds the builder's two accordions. A unit list is keyboard-operable on a shadow mount (`e2e/settings-panel.spec.ts`), which is the dropdown criterion's last unmet case, apart from hearing it in a screen reader.

**Validation.**
- **Checks.** Typecheck, lint, the allow-list check (20 files) and both i18n checks (2,405 strings in each locale) are clean.
- **Unit tests.** Vitest ran 282 files and 4,623 tests. Its lint step first caught three imports left unused when the unit tests moved off `fireEvent`; they are removed.
- **Browser tests.** The full Playwright run with one retry passed 288 and was flaky on 1: "Tab stays inside the lightbox". That test passed 20 of 20 repeated, and it is filed in the carried table with the probe that followed it.
- **New tests.** Every new test was seen failing first, except the Settings width tests. Their fault does not reproduce, so they were shown to catch a widened row instead.
- **Ports.** Nothing was left listening on the test ports.
- **Still to do.** A dev-site check of the Settings panel in a real WordPress theme, and a screen reader on the unit list.

### The auth bar follow-up (2026-11-03)

The designer's answers on the auth bar batch (`designer-answers-retry-and-auth-2026-11-03.md`, section 2), all built, and the carried row on the Admin button behind a dialog.

**The floating button opens the minimal bar's menu.** `AuthMenuItems` is now the one list of signed-in items, used by the minimal bar, the floating button and the classic bar's mobile menu: Admin Panel, Settings, the Space group when the page has more than one space, a separator, and Sign out. The choice of which gallery Admin Panel and Settings open moved with it into `useSpaceTarget`; three components had each written it out. The floating menu leads with "Signed in as …", a `Menu.Label` at body weight. Because a menu announces only its items, that line is also the menu's description: `Menu.Label` now takes an `id` and `Menu.Content` an `aria-describedby`. Signed out, the menu holds the sign-in prompt, again as its description, and one Sign in item. On a one-space page the menus no longer show the space's badge, as the designer's list has it.

**The Campaign section went, and nobody could reach it.** The floating menu showed Edit Campaign, Edit Campaign Gallery, Manage Media and Archive while a campaign was open. A campaign is open only while the viewer, a modal, is, and since P81-A the button sits below dialogs. Measured in a browser (`research/p81b-auth-followup/campaign-section-reach.md`): at the button's centre the backdrop is topmost in the windowed viewer, where a click closes the viewer, and the viewer itself is topmost in full screen; the button is `aria-hidden` in both. The viewer has carried all four actions since P81-A. The `raised` layer step went with the section, since it existed to let the gallery with an open campaign win the shared corner, and so did `AuthBar`'s read of the campaign context. Ten strings no code uses any more left the English source. "Target space" and "Error" stay, as other keys use them.

**One floating Admin button per page.** Every floating bar claims the button in `floatingAdmin.ts`, a registry in a module that all of a page's galleries share, since one bundle mounts them all. The earliest claim still held draws the button, and the next takes over if its gallery unmounts. Its Space group already listed every gallery on the page, so the one button reaches all of them, and the designer's stopgap (the gallery's name in the button) was not needed. `e2e/auth-bars.spec.ts` mounts two galleries as two `.mullion-gallery` hosts and finds one button, with a root per gallery and with the shared root; with the ownership check removed, it finds two. Signing in through the one button updates its own gallery, and the others follow on their next focus refresh, as they did when the topmost of the stacked buttons took the click. Signing out reloads the page.

**The press that starts a drag.** A menu opens on the press, where the popover opened on the click. In draggable mode the button therefore keeps Base UI from seeing the press, through `preventBaseUIHandler` on the render element, whose handlers run first; Base UI's click handler then opens the menu, and the click that ends a drag is dropped. A unit test drags and finds no menu, and fails without the suppression. A browser test drags the button 120px and then opens it with a click.

**The skip link.** At each gallery's start, an admin sees "Skip to admin menu" once it has focus, and following it moves focus to the one button. It is a framework `Anchor`, for the ring. It focuses the button through the registry, because a fragment link cannot cross from a gallery's shadow root into the overlay root. It is translated in the five locales. Tab from the page's start reaches it first, Enter lands on the button, and it passes axe while focused.

**The rest of the designer's list.** The group heading and the standalone switcher's name both start "Space"; the five locales already had the word, from the space post type. The hashed accent (the button's ring and the menus' borders) is gone from all three menus, which takes the `--mantine-color-${color}-5` reads out of P81-D's list; the bars' grounds and borders still read Mantine. Sign out is neutral in every menu, recorded in rule 22 with the sign-in error, whose alert no longer has a title.

**The Admin button behind a dialog.** The modal stack now makes what it hides `inert` as well as `aria-hidden`, and lifts each only where it set it. Something hidden already, such as a Base UI focus guard, is left alone. The ordering the carried row feared did not happen. Measured in Chrome, focus still returns to the Admin button when Settings, opened from its menu by keyboard or by mouse, closes on Escape. The lightbox tests, whose Escape returns focus into the viewer underneath, all pass. A new browser test focuses the button behind the open drawer and finds focus elsewhere; without the change, focus lands on the button.

**A centred dialog stretched to its cap.** The captures showed the sign-in dialog 720px tall around a 330px form. `.mullion-modal[data-centered]` is inset on both edges with no height of its own, so it stretched to its 90dvh maximum, where Mantine's fitted its content. Every centred dialog is now `block-size: fit-content`, and none of them sizes a child against the dialog's height. The parity test checked only the dialog's centre, which a stretched dialog also satisfies. It now checks the height too, and failed at 786px before the change.

**Specs.** Ten e2e files and `App.test.tsx` opened Admin Panel, Settings or Sign in as buttons inside the floating menu; they are menu items now.

**Before and after.** In the working folder, `research/p81b-auth-followup/`: the pairs, and the two sheets the designer has, `auth-menus-side-by-side-2026-11-03.png` (both menus open, on default-dark) and `auth-followup-before-after-2026-11-03.png`.

**Validation.**
- **Checks.** Typecheck, lint, the allow-list check (20 files, unchanged) and both i18n checks are clean, with 2,401 distinct strings in each locale (2,405 before: ten keys left, some of whose texts other keys share, and one new text).
- **Unit tests.** Vitest ran 283 files and 4,635 tests.
- **Browser tests.** The full Playwright run passed 295 of 295, none flaky.
- **New tests.** Every new unit test was seen failing first, except the guard that an `inert` someone else set stays. In the browser, the one-button and behind-a-dialog tests failed with their change undone, and the centred-dialog check failed at 786px. The menu walk, skip link and drag tests were written against the new control and not run on the old one.
- **Ports.** Nothing was left listening on the test ports.
- **Still to do.** A dev-site check in a real WordPress theme with two galleries on one page, and a screen reader on the menu's description line and its radio items.

### The upload dialogs batch (2026-11-03)

The designer's answer on failed uploads (`designer-answers-retry-and-auth-2026-11-03.md`, section 1): the button names what pressing it does, and Retry is offered only where retrying can work. Their later letter (`designer-answers-auth-settings-typography-2026-11-03.md`) approved the auth bar and Settings batches and is filed in the carried table.

**Four paths, one set of rules.** Files are uploaded from the Media tab's Add Media dialog (`useMediaUpload`), the Admin panel's Upload and the builder's media panel (`MediaUploadController`), the external-media dialog (`useExternalMediaModal`) and the campaign editor (`useUnifiedCampaignModal`). Each kept its own list and its own idea of a failure. After a refusal, every path kept the refused file selected, so Upload sent it again to be refused again. After a dropped connection, the reason was only in a toast; the three dialogs offered a plain Upload, and the campaign editor offered nothing. `useUploadQueue` now holds the rules as pure functions over one state, and all four paths use it:
- a file is queued or refused, and a refused file keeps its reason and is not sent again;
- what arrived leaves the list;
- files a failure left behind stay queued with the reason as an interruption, and the button reads "Retry N files";
- when only refused files remain, the button reads "Done", which clears the list and closes the dialog;
- a choice adds to the list; choosing a refused file again queues it again, and any change to the list ends a retry, so the button reads "Upload" again.

A host closes its dialog only when nothing is left, so a refusal from an earlier attempt stays for the record until Done. The external-media dialog's choice used to replace the list; it now adds to it, as the others do, and it gained the remove button it lacked.

**The transport says how a request failed.** `useXhrUpload` rejected a dropped connection and a refused request alike with a plain `Error`. It now rejects with `UploadRequestError`, carrying the HTTP status, or 0 when no response arrived. `classifyUploadError` sorts a failure into retryable or not:
- **Retryable:** status 0 (from either transport, or a `TypeError` from fetch), 408, 429 and any 5xx. A timeout and a dropped connection get their own reasons, translated in the five locales.
- **Not retryable:** any other refusal, which refuses every file the request carried, since retrying cannot work. So is a failure it cannot place, such as a response it could not read: the files may have arrived, and the server refuses an exact duplicate anyway.

The Admin panel's general library sends one request a file, so each file is sorted on its own there.

**The campaign editor has no Upload button.** It uploads as soon as files are chosen, so its list carries the button: "Retry N files" with the reason after a dropped connection, and "Done" when only refused files remain. Each listed file has a remove button.

**Two controls to neutral, by rule 22.** "Clear all" and the remove buttons on the thumbnails were red. Removing a file from a selection destroys nothing, and the file can be chosen again, so both are neutral: "Clear all" in `text`, and the remove button the neutral filled chip.

**Found by the captures.** The campaign editor dialog's accessible name includes its header's buttons ("Edit Campaign Cancel Save Changes"). It is filed in the carried table.

**Before and after.** In the working folder, `research/p81b-upload-failures/`: the captures of both dialogs after a dropped connection, after a refusal, and with a new choice beside a refused file, and the sheet the designer has, `upload-failures-before-after-2026-11-03.png`. The before column shows the old fault directly: choosing a new file cleared the refused file's reason and queued it again ("Upload 2 files").

**Validation.**
- **Checks.** Typecheck, lint, the allow-list check (20 files) and both i18n checks are clean, with 2,407 strings in each locale.
- **Unit tests.** Vitest ran 285 files and 4,667 tests.
- **Browser tests.** The full Playwright run passed 296 of 297. The one failure was the watched lightbox Tab test, which passed on its rerun; its message named a Base UI focus guard, which is followed up below.
- **New tests.** Every new test was seen failing first. The transport, dialog, host and editor tests failed on the old code. The queue's rules were written beside their tests, so two of them were switched off instead, and three tests failed. `e2e/upload-failures.spec.ts` drops the connection for real (`route.abort`), and both of its tests failed against the last commit, served from a scratch worktree.
- **Ports.** Nothing was left listening on the test ports.
- **Still to do.** An upload on the dev site with the connection really dropped, and a screen reader on the reason line above the button.

### The Settings follow-up (2026-11-03)

The designer's answers on the Settings batch (`designer-answers-auth-settings-typography-2026-11-03.md`, sections 2 and 3), in three commits.

**One ring at a time on the unit field.** The field's two-tone ring is drawn on the whole row with `:focus-within`, so it showed whichever part had focus, and the unit picker drew its inset ring inside it. A row with a focused part that carries its own ring (the unit picker, a stepper, the reveal eye, a chip's remove) now drops its ring and keeps its `primaryStroke` border; the field's own input is excluded by `.mullion-field-input`, which every field's main control carries. A browser test tabs from the number to the unit and back, and failed on the old sheet.

**The Settings header's Reset is neutral.** It discards every unsaved edit in the drawer, so it does reset the whole drawer and keeps its word.

**Scrubbing labels: measured, and put to the designer.** The rule that within a panel every number label scrubs or none does would have meant scrubbing by default: the Settings sections mix plain number fields with unit fields whose labels scrub, and the builder's panels do not scrub at all. A probe found that Base UI's scrub area requests the pointer lock on every mouse press of the label, a plain click included, which in Chrome can show "Press Esc to show your cursor" (`research/p81b-settings-followup/scrub-click.md`). The user asked for the designer's view before every number label does that; the default stays off. Two faults the probe found are fixed whatever the answer: a scrubbing label dropped the required mark, and the scrub area's inline `touch-action: none` kept a vertical swipe that started on a label from scrolling a panel on a phone. The framework's sheets take no `!important`, so the `pan-y` goes through Base UI's `style` prop, which overrides its own. Synthetic touch events bypass `touch-action`, so a real device still has to confirm the swipe.

**Six typography elements were offered and never used.** Card Description, Card Company Name, Card Media Counts, Access Badge Text, Auth Bar Text and Media Caption have been in the panel and the server's sanitiser since P21-I, which wired only its pilot elements; a user could set them and see nothing. The user chose to wire all six. The four card elements style their parts of `CampaignCard`; Auth Bar Text reaches the classic and minimal bars through a new `textStyle` prop computed in `App` (the floating control has no bar text); Media Caption styles the carousel's caption and, through `AdapterLightbox`, the lightbox's. Only those two draw a caption as text: every other adapter uses captions for names and `alt`. Each has a test that failed first.

**The Typography panel, redesigned.**
- **An empty field shows what it inherits.** Each element's specimen has an unstyled twin, and the panel reads its computed style a frame after the nested provider has written the theme's tokens, so a field reads `16px · theme`, `600 · theme`, `1.4 · theme` (the ratio the field takes) or `0 · theme`. Selects lost their "(default)" option for a placeholder and a clear button, and an empty Color shows the inherited swatch with "Theme text", through a new `placeholderColor` on the framework's `ColorInput`. Hosts with no theme to read from (the in-context editors, the builder's text panels) show "Default".
- **The resets.** Each element's header row carries an "N set" count beside its name and, while it sets anything, a subtle neutral "Reset" named "Reset Viewer Title". The framework's `Accordion.Control` gained an `actions` slot for it, outside the header button, which may not hold another, and outside the heading, whose name it would join. "Reset all" sits at the right of the Element Overrides row, which keeps its height whether the button is there or not. The red trash and the centred red line are gone. The other hosts keep a Reset above the fields, neutral and always in its row, disabled while nothing is set, so nothing moves when it appears.
- **The layout.** Color comes before Decoration. Stroke, Shadow and Glow are the builder brief's flat sections, built here as `variant="flat"` (14px/600 rows, a rule between sections, the inset ring), each with its own "N set". The captures caught the outer accordion's card rules reaching the nested sections through a descendant selector; the item rules now use child combinators, and a browser test checks the effects draw no card.
- **Units.** Letter and Word Spacing start in `em`; Size keeps `px` first; Line Height already had no unit slot. Accepting a typed `24px` there would change the stored type, which the server clamps to a number between 0.5 and 5, so that clause went back to the designer.
- **The specimen.** An open element starts with one line of itself in its current style, on the gallery theme's ground: a nested `MullionProvider` locked to the gallery's theme (the saved one, or the one showing), so the drawer's chrome can stay locked to the brand. The text is the gallery's own where Settings knows it (the gallery title and subtitle, the About heading) and sample text otherwise. It is hidden from assistive technology, being a preview of what the fields hold. The specimens live beside the component in `TypographySpecimen.tsx`, drawn as each site draws its element; Media Caption shows the carousel's caption and Auth Bar Text the classic bar's.

Eleven strings the redesign needs are translated in the five locales; four the old panel used are gone.

**A flaky test, fixed.** "lists the units and reports the one chosen" read the unit list straight after the click; a select's list can open a tick later, which a loaded run showed twice. It now waits for it.

**Before and after.** In the working folder, `research/p81b-settings-followup/`: the probe, and Viewer Title open with three overrides set before and after, with the gallery on each theme, and the sheet the designer has, `typography-before-after-2026-11-03.png`.

**Validation.**
- **Checks.** Typecheck, lint, the allow-list check (20 files) and both i18n checks are clean, with 2,412 strings in each locale.
- **Unit tests.** Vitest ran 287 files and 4,687 tests.
- **Browser tests.** The full Playwright run passed 300 of 300, none flaky.
- **New tests.** Every new test was seen failing first. The two Typography browser tests failed against the last commit, served from a scratch worktree, and the flat-section check failed with the selector fix undone. The touch fix and the required mark failed on the old field.
- **Ports.** Nothing was left listening on the test ports.
- **Still to do.** A real touch device, to confirm a vertical swipe on a scrubbing label scrolls and a sideways drag still scrubs; a screen reader on the per-element Reset and the "N set" count; the dev site with a saved theme and with none.

### The upload follow-up (2026-11-03)

The designer's answer on the upload dialogs batch (`designer-answers-upload-dialogs-2026-11-03.md`), which approved its table in all four dialogs, and, first, a fix their Typography answer (`designer-answers-typography-built-2026-11-03.md`, filed in the carried table) showed was needed.

**The lightbox caption's colours (`01c4dd66`).** The Settings follow-up let Media Caption's override reach the lightbox, whose caption is white on the black scrim by rule 15, so a dark grey chosen for the carousel would have landed on black at about 1.5:1. `fixedGroundStyle` passes an override's type (family, size, weight, style, case, decoration, spacing) and drops its colour, stroke and shadow; `AdapterLightbox` uses it, and its test failed first. The panel's line under Media Caption's Color and the Auth Bar Text check are left in the carried row.

**Close is the one way out.** The dialog's footer read "Cancel", which was never accurate, since an upload commits when it finishes; it reads "Close" in every state. With only refused files left, the section offers no button: the list, "Clear all" and Choose files stay, and Close ends it. In the campaign editor, which has no footer, the list's "Done" became "Clear all", the same subtle neutral text button.

**A failure is said where its fix is.** While a dialog is open, the line above Retry says why the upload stopped, as an assertive alert, and no toast says it again; the editor's notice is held back the same way. A dialog may now be closed mid-upload: its list is kept and the upload goes on, and when it ends with anything left in the list, a toast says so and offers "Open", which brings the dialog back with the list as it was. The framework's `notify` gained an `action` option for it, Base UI's `Toast.Action`, which also dismisses the toast; the untitled-message rule was keyed on `:only-child`, which an action would have broken, and now asks whether there is a title. Each host needed something different:
- **The Media tab** closes through `handleCloseDialog`, which clears the list only when nothing is uploading.
- **The Admin panel** mounted its dialog only while a campaign was set, so closing unmounted it and the transport aborted the upload in flight. It now has its own open flag and keeps the dialog mounted. The controller no longer blocks Close while busy, reopens through a new `onReopen`, and re-seeds its "Add to" target only when no list is waiting, so a retry goes where its files were going.
- **Manage Media**'s open state was its campaign; closing mid-upload now hides it instead, and the upload's end clears it.

**Smaller.** The queue count is the list's heading alone; the copy beside Choose files went, and that spot keeps a single file's name. The thumbnail's remove button is a photo control (`PhotoControl.module.scss`: white on black at 0.60, 0.75 on hover), and as an extra-small icon button it already takes the rule 21 band.

**The designer's two conditions** (`designer-answers-upload-followups-2026-11-03.md`, which approved the batch). A toast with an action no longer times out, whatever `autoClose` its caller passes, since one that fades takes its button with it (WCAG 2.2.1); Base UI's F6 reaches it from the keyboard. And "Open" is not the only way back: the Media tab, the Admin panel and the builder's media panel already kept their list across an ordinary reopen, and Manage Media now does too for the same campaign, where it had reset. Each has a test that failed first.

**Before and after.** In the working folder, `research/p81b-upload-followups/`: Add Media after a dropped connection and with only a refused file, the campaign editor with only a refused file, and the toast of a dialog closed mid-upload, with the sheet the designer has, `upload-followups-before-after-2026-11-03.png`.

**Validation.**
- **Checks.** Typecheck, lint, the allow-list check (20 files) and both i18n checks are clean, with 2,413 strings in each locale.
- **Unit tests.** Vitest ran 287 files and 4,696 tests.
- **Browser tests.** The full Playwright run passed 301 of 301, none flaky.
- **New tests.** Every new test was seen failing first. The three browser tests in `e2e/upload-failures.spec.ts` failed against the last commit, served from a scratch worktree: no alert line, a button still offered for refusals, and no Open in the toast.
- **Ports.** Nothing was left listening on the test ports.
- **Still to do.** On the dev site, close each upload dialog mid-upload over a throttled connection, and a screen reader on the alert line and on the toast's Open.

### The Typography follow-up (2026-11-03)

The designer's answers on the Typography panel (`designer-answers-typography-built-2026-11-03.md`), which approved it, and the two conditions their upload answer (`designer-answers-upload-followups-2026-11-03.md`) set, which went first (`149ec253`, recorded in the upload follow-up above).

**No pointer lock on a click.** Base UI's `ScrubArea` requested the pointer lock on every mouse press of a label, which in Chrome showed "Press Esc to show your cursor" and in a headless browser hung a drag. `NumberInput` now drags its label itself (`useLabelScrub`): nothing happens on the press, so a click focuses the field through the `<label>`; past 3px of held movement the label captures the pointer, the cursor stays visible, and every 2px is one step, clamped and rounded to the step. The field holds its own value when uncontrolled, so a drag moves it as typing does. `touch-action: pan-y` is back in the sheet as a plain rule, there being no inline style left to override. Unit tests drive the press, the 3px threshold, the clamping and an uncontrolled field; a browser test counts calls to `requestPointerLock` across a click and a drag, and on the last commit the click made one.

**Where labels drag.** The designer's ruling: every number label in the Typography panel and the builder's properties panel, and none in any other Settings section. `UnitScrubField` dragged whenever it had a label; it now drags only when asked, and the Typography editor asks on all nine of its number fields, the effects' included. A browser test walks every other Settings tab, section by section, and finds no dragging label; on the last commit it found four in Appearance alone. The builder's properties panels wait for the builder batch, since `SlotPropertiesPanel` is still on Mantine.

**The panel's details.**
- **A child section never outweighs its parent.** A flat accordion nested in another section's item draws its headers at 500, so the effects under an element read lighter than the element; a flat section at the top level, as the builder's will be, keeps 600.
- **"Theme text" in the UI face.** The colour field's placeholder takes the UI face; a typed hex stays monospace.
- **Media Caption's Color says the lightbox keeps white on black.** The editor takes a `colorNote`, given as the field's description, which comes before the field by the designer's rule of 2026-10-26; the row lines its fields up at the bottom so Color's sits level with Decoration's.
- **Inherited values in the gear popovers.** The specimen's unstyled twin is now `TypographyInheritedProbe`, and the gallery heading's and About heading's popovers hold one, since they already sit in the gallery's theme; their empty fields show `22px · theme` where they said "Default". The builder's text panels, whose element is not on the page, keep "Default".

**Checked, and sent back.**
- **Viewer Title is the gallery's heading.** The designer read it as the campaign viewer's title, which is Campaign Title; `CardGallery` styles its `galleryTitleText` heading with it. So its specimen showing the gallery title is right, and the misreading is a case for renaming it "Gallery Title".
- **Auth Bar Text needs no exclusion.** The classic and minimal bars render inside the gallery on its theme, not on the brand chrome, so a colour chosen for the gallery's ground lands on it.
- **The cover and the badges.** Campaign Title and Date sit at the foot of the viewer's cover, over the photo faded into the theme's surface rather than the black scrim rule 15 fixes; the card's company and access badges sit over the photo on fills of their own. Their colours still apply, and whether they count as fixed grounds is a question in the letter.

**Before and after.** In the working folder, `research/p81b-typography-followups/`: Media Caption open and the gallery heading's gear popover, before and after, and the sheet the designer has, `typography-followups-before-after-2026-11-03.png`.

**Validation.**
- **Checks.** Typecheck, lint, the allow-list check (20 files) and both i18n checks are clean, with 2,414 strings in each locale.
- **Unit tests.** Vitest ran 287 files and 4,706 tests.
- **Browser tests.** The full Playwright run passed 303 of 303, none flaky.
- **New tests.** Every new test was seen failing first. Against the last commit, served from a scratch worktree, the no-drag walk found four dragging labels in Appearance, the click made one pointer-lock request, and the gear popover's Font Size said "Default". The drag-everywhere unit test was checked by switching one field's drag off, and it failed.
- **Ports.** Nothing was left listening on the test ports.
- **Still to do.** A real touch device for the sideways drag and the vertical swipe; Chrome headed, to see that no "Press Esc" bubble appears on a click.

### The Admin panel batch (2026-11-03)

Three items from the carried table (the row actions, the Media tab's clearance and the campaign editor's name) and one the upload follow-up left (a kept list opened from another campaign). Every Admin panel file was already off Mantine since P81-A, so this batch is the designer's rulings and the defects, not a move.

**A row's actions take the viewer's form** (designer, `designer-answers-canvas-and-small-2026-11-03.md`). `CampaignRowActions` is a subtle "Edit" and a "More actions for {title}" menu holding Add media, Clone, Move to another space, the two exports, Archive (or Restore on an archived row) and Delete, in danger and last. The table and the phone list share it, so the phone list gains Add media and Move, which only the table had. A row is one line of controls, about 57px where it was 135, and no filled button is left in the column. Edit is named "Edit {title}", a string the catalogues already translated under another key. The buttons each showed their own work in progress; the menu's trigger now shows a spinner while any action of its row runs and stays usable, and only the running item is disabled, so a five-minute ZIP export no longer blocks the row. The row takes a narrowed `CampaignRowActionHandlers`, since the actions handle is a new object on every render and depending on it would have rebuilt every row each time.

**Dialogs are named by their title alone.** The campaign editor was announced "Edit Campaign Cancel Save Changes": `Dialog.Title` held its buttons. Three more dialogs did the same: the Settings drawer (which also nested an `h3` in the heading), the gallery config editor and Keyboard Shortcuts. The framework's `Modal` and `Drawer` take `headerActions`, drawn between the heading and the close button, and the title now takes the header's free width. That moves the four dialogs' buttons from beside their title to beside the close button. The headers asked for space-between, so that was the intent, but the heading never took the width; the letter asks the designer to confirm it.

**The Media tab's toolbar keeps its rings** (designer, live Admin panel, 2026-09-14). Measured first, at 1440, 1280, 1024 and 900px: Add Media lost 6px at the top and right, Rescan Types 6px at the top and the sort select 3px, the designer's figures exactly, all to the tab's own scroll box. It now has 6px of room inside, taken back with a negative margin so nothing moves, as the in-context editor got.

**A kept upload list belongs to its campaign** (user decision, 2026-11-03). The upload follow-up let a dialog close mid-upload and keep its list, and that list could land under the wrong campaign. In the Admin panel, Add media on campaign B while A's list waited opened A's files under B's title. On the Media tab, after switching to B, Retry sent A's files to B, and an upload that finished after the switch showed its photos in B's grid until the next refresh. Manage Media reset the list when opened for another campaign, mid-upload included, and A's upload then closed B's dialog when it ended. The user chose a list per campaign over one list pinned to its campaign. `useUploadDialogs` keeps one dialog per campaign while it holds anything, only one open at a time, and each dialog asks to be released once it is closed and holds nothing. Each campaign then has its own transport, queue and toast:
- **The Admin panel** renders a `MediaUploadController` per entry, which gained `onRelease`.
- **The Media tab**'s upload moved into `MediaTabUploadDialog`, one per campaign. It adds to the tab's list only while its campaign is shown, and a near-duplicate question waits until it is. Its toast's Open shows the campaign again through the panel's selector; the handler reads the shown campaign when called, since the toast keeps the one from the render that started the upload.
- **Manage Media**'s hook is given its campaign and open state instead of holding them, and App renders a `ManageMediaDialog` per entry; the admin check moved to the opener.
- **The campaign editor** clears its list on close by design, but a request still running finished into whichever editor was open next. It now adds the photos to its media list only if the editor still shows the campaign that sent them.

**Before and after.** In the working folder, `research/p81b-admin-panel/`: the campaign table, an archived row's actions, the phone card, the Media tab's toolbar with Add Media and Rescan Types focused, and the Edit Campaign, Keyboard Shortcuts and Settings headers, with the sheet the designer has, `admin-panel-before-after-2026-11-03.png`.

**Manual checks.** From this batch on, every by-hand check of the phase is listed, with its status, in [PHASE81_MANUAL_QA_RUNBOOK.md](testing/PHASE81_MANUAL_QA_RUNBOOK.md), which also gathers the "Still to do" lines of the earlier batches and the acceptance criteria that need a browser or a screen reader. This batch adds AP1 to AP4.

**Validation.**
- **Checks.** Typecheck, lint, the allow-list check (unchanged) and both i18n checks are clean, with 2,415 strings in each locale.
- **Unit tests.** Vitest ran 289 files and 4,718 tests.
- **Browser tests.** The full Playwright run passed 306 of 308, none flaky. The two failures were theme-qa's theme selector snapshots, on both themes: the Settings drawer's Cancel and Save had moved to the right of its header, and the old and new images differ only in that band (x 830 to 1228, y 17 to 53). The two baselines were updated, and the theme suite then passed 29 of 29. If the designer wants the buttons beside the title again, they go back together.
- **New tests.** Every new test was seen failing first, most against the last commit's code. The phone list's four tests and the four dialogs' name tests failed on it; so did the table's browser test (five buttons in a row), and each of the three per-campaign browser tests, where the second campaign's dialog showed the first one's file. The Media tab's ring test failed with the measurements above before the fix. The editor's test failed with the first campaign's photo in the second campaign's media.
- **Ports.** Nothing was left listening on the test ports.
- **Still to do.** AP1 to AP4 in the runbook.

### The third Typography batch (2026-11-03)

The designer's answers on the Typography follow-up (`designer-answers-typography-followups-2026-11-03.md`), which approved it and set a general rule: **a colour override applies only where the ground is the gallery's own theme**, never on a scrim, a photo, or a fill whose ink is computed against it.

**The rename.** The designer had read "Viewer Title" as the campaign viewer's title, and said users will too. The labels now read "Gallery Title", "Gallery Subtitle" and, on the heading's gear popover, "Gallery Header Settings", in all five languages; the old catalogue entries were replaced in place. The element ids are the saved keys, so they stay and no stored value moves.

**The badges keep their own ink.** The card's company badge draws its name in the ink computed against the brand colour, and the Access badge in the success role's pairing, so a colour chosen for the gallery's ground would replace an audited pair with an unaudited one. Both badges now pass their override through `fixedGroundStyle`, as the lightbox caption does: family, size, weight, case and spacing apply, colour, stroke and shadow do not. Their specimens in Settings do the same, so the preview shows what the card will, and their Color says "Not applied on the badge's own color." The product spells "color", so the note does too, though the designer wrote "colour".

**The cover: measured, then the fade ended above the title.** The designer's rule made the cover depend on what is under the title and date. Measured on pixels, with the text made transparent, at 1280 by 900 on a 240px cover:

| Under | Photo showing |
|---|---|
| The title's line | 20% (bottom) to 31% (top) |
| The date's line | 7% to 15% |

So the text sat over a photo. The worst grounds are a black photo on the light theme (77 levels from `surface`) and a white photo on the dark (73). The designer's suggested worst case, a white photo on the light theme, is in fact the mildest, within 3 levels, since that theme's surface is nearly white. Their preference was to end the fade above the title if that was cheap, and it was. The text block now has a solid `surface` ground, and the fade (5rem, through the old curve's 60% stop) sits above it. The ground under both lines is `surface` by construction, and the override applies there as anywhere on the theme. The cost: on that 240px cover the solid block is 107px and the fade 80px, so the photo shows fully only in the top 53px. The letter offers a shorter fade.

**The gear popover.**
- **Letter Spacing reads `0 · theme`.** An inherited `normal` is no number the field can take, and the spacing it stands for is 0, which Word Spacing already showed. Measured on all 16 elements, on both default themes, `normal` reached only Letter Spacing; Line Height was always a number.
- **The fields keep clear of the scroll bar.** The popover's scroll area takes `offsetScrollbars`, the history list's gutter.
- **Reset sits on the "Title Typography" row.** `TypographyEditor` takes a `title`, drawn on its Reset's row, and the three gear popovers (the gallery heading, the cover and the About heading) use it instead of a heading of their own.
- **One field a row in a narrow host.** Measuring every placeholder against its field found worse than the designer's clipped "normal · them". In the 340px popover, Letter Spacing and Word Spacing had no room for text at all, and Font Size and Line Height clipped theirs. The gutter took the last of it. Below 26rem, a container query on the editor gives each field a row of its own. The Settings panel is wider and keeps its rows, and the builder's text panels and a phone-width drawer stack too. The popover is longer, and the letter asks the designer about it.
- **Left for the designer.** In Settings, only the two badges' `0.24px · theme` overruns its Letter Spacing field, 80px of text in 72px.

**Asked in the Admin panel's answer** (`designer-answers-admin-panel-2026-11-03.md`, which approved that batch): what Cancel and × do in the four dialogs whose buttons moved. The answer, read from the code, went in this batch's letter:

| Dialog | Cancel | × |
|---|---|---|
| Edit Campaign | Closes without saving, asking "Discard changes?" first if anything changed | The same handler |
| Settings | Reverts the theme preview and closes; the edits stay as a draft, offered back when the drawer next opens. Only the header's Reset discards. | The same handler |
| Gallery config editor | Closes without saving, without asking | The same handler |
| Keyboard Shortcuts | No Cancel: each change saves as it is made, and Done ends editing | Closes |

The rest of that answer (the ×'s gap and divider, a separator before Delete, and the two Mantine colours' roles) is filed in the carried table.

**The rule is recorded** as rule 25 of `design/COLOR-SPEC.md`, and the designer's copy is refreshed.

**Before and after.** In the working folder, `research/p81b-typography-third/`: the renamed elements, a badge's note, a card with a red override on both badges, the cover on both themes over a photo, and the gear popover's two halves, with the sheet the designer has, `typography-third-before-after-2026-11-03.png`. The scratch server for the "before" first crashed the Settings drawer with "Cannot read properties of null (reading 'useCallback')", two copies of React from a dependency pass mid-run; restarted with `--force`, it ran cleanly.

**Manual checks.** TY5 to TY7 in the runbook.

**Validation.**
- **Checks.** Typecheck, lint, the allow-list check (unchanged) and both i18n checks are clean, with 2,416 strings in each locale.
- **Unit tests.** Vitest ran 290 files and 4,724 tests.
- **Browser tests.** The full Playwright run passed 311 of 311, none flaky, with no snapshot changed.
- **New tests.** Every new test was seen failing first. The Settings tests failed on the old labels and the missing note, the card's on a red badge, and the inherited reading on "normal". The popover's browser test failed on the old header name, and its room check listed four cut-off fields, from Letter Spacing's 51px of text in 0px to Font Size's 70px in 47px. The cover's two tests failed at 77 and 73 levels from `surface`.
- **Ports.** Nothing was left listening on the test ports.
- **Still to do.** TY5 to TY7 in the runbook.

### The Admin panel follow-up (2026-11-03)

The designer's answer on the Admin panel batch (`designer-answers-admin-panel-2026-11-03.md`), which approved it, and one ruling from their answer on the third Typography batch (`designer-answers-typography-third-2026-11-03.md`): the gallery config editor asks before it discards.

**The close is set apart from the header's buttons.** Moving the buttons to the right put Save against the ×, the control people hit without looking, and Cancel beside a second way out. The framework's header now draws `md` either side of a 1px `border` divider between its actions and the close, whenever both are there. All four dialogs with header actions take it.

**Cancel and the close.** The designer confirmed both "Cancel" labels: in all four dialogs Cancel and the × do the same thing. In Settings the draft is a safety net offered back, not a hidden save. The one editor that lost work silently was the gallery config editor. Cancel, the ×, Escape and an outside press now ask "Discard changes?" there, with the campaign editor's strings, and only when its draft differs from what it opened with. It compares the draft with its own baseline rather than using `useDirtyGuard`, whose snapshot on open would be taken before the editor seeds its draft. The designer would later give the three editors one behaviour, the Settings draft; that is filed below, not built.

**Delete is a group of its own,** after a third separator in a row's More actions menu. It is the one item that destroys, and directly under Archive or Restore a pointer that overshoots by a row landed on it. It stays red and last.

**The last two Mantine colours in these rows.**
- **The custom-gallery icon** is `textMuted`, an annotation and so quiet. It was Mantine's violet. The table named it "Custom gallery overrides: …" while its tooltip said "Custom gallery: …"; both now use one string, on the phone list too. The summary stays in the name, since it is the only place that says how the gallery is custom. The designer's sign-off (`designer-signoff-admin-followup-2026-11-03.md`) asked for one colon in it, since a second reads like a path. `formatGalleryOverrideSummary` writes each entry as "Label, value" and separates entries with semicolons: "Custom gallery: Unified, masonry; Mode, unified". The campaign editor lists the same entries one a line, so its "Unified: masonry" stays. The two fallbacks became one, "Nested overrides", and the two unused strings were removed from the catalogues.
- **A selected phone card's edge** is `primaryStroke`, as a checked chip's is; it was Mantine's blue. An elevated card already has a 1px border, transparent on a dark theme, so only its colour changes.

**Before and after.** In the working folder, `research/p81b-admin-followup/`: the three dialog headers, an active row's menu, the custom-gallery icon and a selected phone card on both themes, with the sheet the designer has, `admin-followup-before-after-2026-11-03.png`.

**Manual checks.** AP5 and AP6 in the runbook.

**Signed off** by the designer the same day, with the icon's name above; "that closes the row work".

**Validation.**
- **Checks.** Typecheck, lint, the allow-list check (unchanged) and both i18n checks are clean, with 2,414 strings in each locale after the two unused ones went.
- **Unit tests.** Vitest ran 291 files and 4,732 tests, after the icon's name was built.
- **Browser tests.** The full Playwright run passed 309 of 311, none flaky. The two failures were theme-qa's theme selector snapshots: the Settings drawer's header gained its divider, and Cancel and Save moved left of it. The images differ in the header band, plus 57 pixels (dark) and 22 (light) by a single level at the drawer's left edge, which the comparison's colour threshold does not count. The two baselines were updated, and the theme suite then passed 29 of 29. The icon's one-colon name came after that run; the Admin panel spec passed 4 of 4 with it.
- **New tests.** Every new test was seen failing first. Without the change, the divider's unit test and its browser check failed (a 0px border where 1px was asked); the menu read Archive, Delete without a separator between them; the phone card's edge and icon read Mantine's blue and violet; the table's icon had its old name; the config editor closed on Cancel without asking; and the summary's formatter did not exist.
- **Ports.** Nothing was left listening on the test ports.
- **Still to do.** AP5 and AP6 in the runbook.

### The fourth Typography batch (2026-11-03)

The designer's answer on the third Typography batch (`designer-answers-typography-third-2026-11-03.md`), which approved it. The cover keeps its photo, the gear popovers fold their typography away, and a placeholder speaks in its field's unit.

**The cover keeps its photo.** The title and date moved out of the photo's box into a block that follows it, on solid `surface`, so the viewer's content moves down by the block's height. The badge, the gear and the close stay on the photo. The fade is now 3rem, overlapping only the photo's last 48px, and carries no text. On the 240px cover the photo now shows in full down to that last 48px; before, it showed in full only in its top 53px. Moving the block took a wrapper and one rule, so the designer's fallback was not needed. The phone capture shows what the old layout cost most: at 390px the cover is 161px (0.67 of the setting), and the title sat over the company badge.

**The photo's foot is square.** The framework's `Image` takes its radius from `--mullion-radius`, and a custom property inherits, so a photo with no radius of its own had the dialog's corners at all four. The text block used to cover its foot; with the block below, the rounded foot showed as a notch over a dark photo's last rows. The foot's corners are now 0 and the top keeps the dialog's. That any `Image` takes an ancestor's radius is filed in the carried table.

**The gear popovers fold their typography away.** A titled `TypographyEditor` is now a flat section, closed until opened. While anything is set, its row shows the "N set" count and a Reset named "Reset Title Typography", as an element's row does in Settings. All three popovers take it: the gallery heading's, the cover's and the About heading's "Heading Typography". Drawn in the flat section's own 14px/600, the section outweighed the popover's 12px/600 heading, against the designer's rule that a child section never outweighs its parent. Its padding also set it 10px in from the popover's fields. In a titled editor, the section and the effects inside it now take xs at 500, the old title row's size, and the section keeps the popover's left and right edges. The designer specified neither, and the letter says so.

**The cover's popover reads the title's theme values.** Every empty field said "Default", since the title sat over the photo rather than on the theme's ground. The popover now holds a probe, as the other two do.

**Placeholders in the field's unit.** The inherited lengths are read in px, together with the two sizes the units measure against: the parent's, for em and % in a font size, and the root's, for rem. In a spacing, em is the element's own size. A placeholder shows the value in the unit its slot shows, without repeating it, and converts when the unit changes. Font Size reads `22 · theme` beside px, and the badges' Letter Spacing reads `0.02 · theme` beside em, their 0.24px at 12px. em and rem keep three places (0.03125em reads 0.031), px two and % one. This covers the editor's three length fields, in Settings and in the popovers; they are the only number fields with a unit slot whose placeholder is an inherited value. The Settings dimension fields' "1200", "900" and "16" are px defaults, not inherited values, and `DimensionInput` turns an emptied field into 0, so they are not normally seen. They are left as they are, and the letter says so.

**Before and after.** In the working folder, `research/p81b-typography-fourth/`: the viewer's top on both themes and on a phone, both gear popovers closed and open, and Settings' Font Size and badge spacing row. The designer has the sheet, `typography-fourth-before-after-2026-11-03.png`.

**Manual checks.** TY5 and TY7 updated for this batch, and TY8 added.

**Validation.**
- **Checks.** Typecheck, lint, the allow-list check (unchanged, 20 files) and both i18n checks are clean, with 2,414 strings in each locale. No string was added: the section's Reset reuses Settings' "Reset {{element}}".
- **Unit tests.** Vitest ran 291 files and 4,738 tests.
- **Browser tests.** The full Playwright run passed 313 of 314, none flaky. The failure was `mantine8-runtime-qa`'s shadow DOM test, which looked for Font Family straight after opening the About heading's popover. It now opens the "Heading Typography" section first, and that spec then passed 4 of 4.
- **New tests.** Every new test was seen failing first:
  - **Cover.** On the last commit, the title started at 203px, inside a photo ending at 286px.
  - **Placeholders.** They read `22px · theme` and `0.24px · theme`.
  - **Popovers.** None had a section, and the cover's fields said "Default".
  - **Section's weight.** Drawn in the flat style, the section was 14px against the popover heading's 12px.
  - **Section's edges.** With its padding rule commented out, the chevron and the Reset were each 9.9px off the popover's edges.
  - **Photo's foot.** Its bottom corners had the dialog's radius.
- **Ports.** Nothing was left listening on the test ports.
- **Still to do.** TY5, TY7 and TY8 in the runbook, and the designer's answer on the section's size in the popovers.

### The fourth Typography follow-up (2026-11-04)

The designer's answer (`designer-answers-typography-fourth-2026-11-04.md`) approved the fourth Typography batch: the cover, the square foot, the unit placeholders with their precision and their references, and the cover popover's values. It changed one choice and one string.

**The popover's title rises, rather than its section shrinking.** At 12px/500, the section matched the field labels beside it and read as one more label with a chevron. The anomaly was the popover's own title, which at 12px was smaller than any other heading in the product. The levels inside a popover are now:

| Level | Example | Size and weight |
|---|---|---|
| The popover's title | Gallery Header Settings | 14px, 600 |
| A flat section | Title Typography | 14px, 500 |
| A nested section | Stroke, Shadow, Glow | 12px, 500 |
| A field label | Title Text, Font Size | 12px, 500 |

All four gear popovers' titles take `sm`: the gallery heading's, the cover's, the Stats section's and the About section's. A titled editor's section keeps the flat section's 14px at 500, and the effects inside it take `xs`. The alignment stays: the section lines up with the popover's fields on both sides, and its Reset ends where they end.

**The icon's name puts its summary in parentheses.** "Label, value" read like a list, so each entry keeps the colon the campaign editor writes and the summary goes in parentheses: "Custom gallery (Unified: masonry; Mode: unified)". The fallback is "Custom gallery (nested overrides)", lower case inside the parentheses. Both strings changed in place in the five catalogues, in each language's own form (Chinese takes full-width parentheses), and `formatGalleryOverrideSummary` now only joins the entries. The fallback is reached by a unified adapter saved while the mode is not unified, since the summary reads only the scopes the mode uses; a unit test now covers it.

**Left as they are,** by the designer's word: the four px defaults. **The image-radius rule** is recorded on its row in the carried table, for the framework sweep.

**Before and after.** In the working folder, `research/p81b-typography-fourth-followup/`: both gear popovers closed, the heading popover open at its effects, and the icon's tooltip. The designer has the sheet, `typography-fourth-followup-before-after-2026-11-04.png`.

**Manual checks.** TY7 updated, and TY9 added.

**Validation.**
- **Checks.** Typecheck, lint, the allow-list check (unchanged, 20 files) and both i18n checks are clean, with 2,414 strings in each locale.
- **Unit tests.** Vitest ran 291 files and 4,739 tests.
- **Browser tests.** The full Playwright run passed 314 of 314, none flaky, with no snapshot changed.
- **New tests.** Every changed test was seen failing first:
  - **The levels.** Both popover tests failed on the old title, at 12px/600 where 14px/600 was asked.
  - **The name.** The formatter's tests and both icon tests failed on the old "Label, value" form.
  - **The fallback.** Its new test, run on the old code, found only "Custom gallery: Nested overrides".
- **Ports.** Nothing was left listening on the test ports.
- **Still to do.** TY7 and TY9 in the runbook.

**Signed off, with one rule** (`designer-signoff-typography-fourth-followup-2026-11-04.md`): a count describes its section, so it sits beside the section's name at every level, and the right end of a row is for the section's Reset. Stroke, Shadow and Glow drew theirs at the right end. All three levels now draw the count with one helper, beside the name, in Settings and the popovers alike. A unit test, seen failing first, holds the count inside the effect's label with no right section. The builder's flat sections take the same rule. The sheet is `typography-count-before-after-2026-11-04.png`.

The full run for this change was clean, but for one flaky test: the Typography panel's label drag, which failed once and passed on retry. It predates the change, failing 3 times in 30 on the code without it. A probe of one failure found the Font Size label 86px lower after the drag than when the test measured it, so the press landed above it; the content above the fields was still settling. The test now hovers the label first, which waits for it to stop moving, and then passed 30 of 30. Validation: typecheck, lint, the allow-list and both i18n checks clean (2,414 strings); Vitest 291 files and 4,740 tests; Playwright 313 of 314 with that one flaky; nothing left on the test ports.

### The builder batch, part 1: the canvas chrome (2026-11-04)

The Layout Builder brief, filed above, is too large for one batch. It goes in three: the canvas, the properties panel (with `SlotPropertiesPanel` off Mantine), and the frame (the header, the media panel with `LayoutBuilderMediaPanel` off Mantine, the footer, the Fit names, the History list, and the layers' and tabs' keyboard). The canvas goes first, as the designer asked, in two parts. This first part covers the editor's chrome at screen scale and the selection's look. The second covers the guides, the drop targets, the marquee, the empty slot's outline and broken media.

**Measured first.** The designer's figures from the fitted 63% (`designer-answers-canvas-and-small-2026-11-03.md`, 2.1) were right, a little generous:

| Chrome | At 63% (fitted) | At 100% | At 165% |
|---|---|---|---|
| Slot toolbar button | 13.8px | 22px | 36.3px |
| Its icon | 8.8px | 14px | 23.1px |
| The chip's line | 11.7px | 18.6px | 30.7px |
| A corner handle | 5px | 8px | 13.2px |
| The rotate handle | 13.8px | 22px | 36.3px |

Zoomed out to 50% or a little below, the walk found the toolbar's targets 9 to 10px across.

**Counter-scaled, not moved out of the transform.** The designer's wording is "drawn outside the zoom transform", and the result they ask for is chrome the same size at every zoom. The handles belong to `react-rnd`, which resizes from them, so drawing them in a layer outside the transform would mean rebuilding its resizing. Instead the canvas sets `--lb-inv` to 1 / zoom, and each piece of chrome is either sized by it (`screenPx(n)`: the ring, the handles' bands and dots, the badges' offsets) or scaled by it about its anchor (`atScreenScale(origin)`: the toolbar, the chip, the badges, the rotate handle, the live size readout). On screen the result is the same, and the slot keeps its resizing. The toolbar's placement does its arithmetic in screen sizes over the zoom.

**The chip left the flow.** Sized in the flow at screen scale, the chip's row changed the transformed content's size on every zoom step. Every zoom animation then stopped part way: Reset reached 65% rather than 100%, and each zoom step moved 2 or 3%. Taken out of the flow, so that it hangs above the artboard, the zoom steps cleanly again (100%, 165%, 272%, 400%). A fit by height now leaves it room above the artboard: in a 1440 by 640 window the fitted artboard had cut it off. The fit measures the chip and moves the artboard down only when centring would not leave that room, so the centred fit the designer approved at 1440 by 900 is unchanged.

**The selection, in the ring's roles.**
- **The ring** is the focus ring's construction: `focusHalo` out to 2px, the 2px `primaryStroke` core, then `focusHalo` out to 6px, all at screen scale. It was Mantine's blue at 2px of the canvas, 1.5px on screen when fitted, with a blue glow.
- **The corner handles** are 8px dots of `surface` with a 1.5px `primaryStroke` edge, each centred in a 24px target (rule 21's band). They show on a selected slot and on one under the pointer; elsewhere they are hidden but still work. Before, every slot showed Mantine's dark-4 dots at 30%. Showing them on hover is my choice, put to the designer. The edges' resize strips are 8px on screen.
- **The rotate handle** is a handle: a 22px `surface` disc with the 1.5px `primaryStroke` edge and its glyph in `text`, in a 24px target. It was a blue disc with a white edge.
- **The selected slot's index badge** is `primaryFill` with `primaryOnFill` figures. The fill's property is `--mullion-color-primary`. A first attempt used `--mullion-color-primary-fill`, which the theme does not emit, and the badge drew transparent; the framework's own test already names it as a name that does not exist.
- **An unselected slot under the pointer** shows a 1px `primaryStroke` outline and no halo.

No Mantine blue is left in a slot; a browser test checks every element in the artboard.

**Test helpers.** The zoom steps animate, so the readout trails a key. `settledZoom` waits until two reads 200ms apart agree. Its first version compared two reads taken back to back, which always agree, so it did not wait at all. `zoomUntil` steps the zoom with a key until a condition holds.

**Before and after.** In the working folder, `research/p81b-builder-canvas/`: the canvas fitted, at 25% and at 165% with a selected slot, close-ups, and a hovered slot. The designer has the sheet, `builder-canvas-before-after-2026-11-04.png`. A photo dragged onto the slot in the capture showed as a broken image with its alt text, which is the broken-media case in part 2.

**Manual checks.** BC1 and BC2 in the runbook.

**Validation.**
- **Checks.** Typecheck, lint, the allow-list check (unchanged, 20 files) and both i18n checks are clean, with 2,414 strings in each locale; no string was added.
- **Unit tests.** Vitest ran 291 files and 4,740 tests, the builder's 389 among them, unchanged.
- **Browser tests.** The full Playwright run passed 318 of 318, none flaky.
- **New tests.** Every new test was seen failing first:
  - **Sizes.** Fitted, a toolbar button measured 14px with a 9px icon, and the rotate handle 14px.
  - **The 50% walk.** It found the four toolbar targets 9 or 10px across.
  - **The ring.** It read Mantine's blue at 1.5px.
  - **The short window.** The chip was outside the view.
  - **The badge.** Its fill read transparent while it used a property the theme does not emit.
- **Ports.** Nothing was left listening on the test ports.
- **Still to do.** BC1 and BC2 in the runbook, and the designer's two answers: dots on hover, and the ring's weight.

**Approved, with three changes** (`designer-answers-builder-canvas-2026-11-04.md`):
- **The toolbar's Delete is neutral,** for one slot and for several, by rule 22: Undo restores a deleted slot with everything it had. It was still red.
- **The ring is 4px:** the 2px `primaryStroke` core with its inner edge on the slot's edge, and a 2px `focusHalo` outside only. The inner halo covered the outer 2px of whatever the slot held, and one halo is enough to keep a tone apart from what is behind. The hover outline is unchanged.
- **A corner resizes only where its dot shows.** An unselected slot's corners resized with no dot showing, which made a drag-select started near a corner resize that slot. Resizing is now enabled only on the selected slot and on a slot under a mouse. Hover is taken from pointer events of type `mouse`, so on a touch screen, which has no hover, a press on an unselected slot's corner selects it; its corners resize once it is selected and its dots show. The dots no longer fade, since a corner without one cannot resize.

Every changed test was seen failing first. The Delete test found `danger` on both buttons, and the ring test found three shadows. On a touch screen, an unselected slot's four corners could still be pressed. A first touch test drove a resize with synthetic touch events and passed on the old code. A control showed why: the same drag did not resize even a selected slot, though a mouse drag does. So the test checks the handles a press can reach instead, and a real touch screen is BC2 in the runbook. The sheet is `builder-canvas-answers-2026-11-04.png`. Validation: typecheck, lint, the allow-list and both i18n checks clean (2,414 strings); Vitest 291 files and 4,741 tests; Playwright 319 of 319, none flaky; nothing left on the test ports.

### The builder batch, part 2: what is drawn over the artboard (2026-11-04)

The rest of the canvas from the brief: the guides, the drop targets, the marquee, an empty slot's outline and broken media. The designer's line governs it: anything drawn over the artboard's content takes the ring's two-tone construction, at screen scale.

**Two pairs.** Selections, guides, drop targets, the marquee, the breakpoint band and the measurements take the ring's `primaryStroke` in `focusHalo`. An object's bounds when it is not selected need a pair that is not the selection's, and that still holds on whatever ground the user gives the layout. They take `borderStrong` in `surface`, as a 1px dashed core with a 2px halo. `borderStrong` is the spec's 3:1 edge on `surface`, 3.81 on the dark default. A test holds that only where the engine derives it; an authored value overrides the derivation, and v1's authored one measured 2.58. This is my choice, put to the designer.

**One place for the canvas's drawing.** `canvasChromeStyles.ts` holds the roles and the handles' sizes. `CanvasChrome.tsx` holds the pieces: the handle dot, a two-tone SVG line, a label pill, and the brand placeholder. The slots, the text and graphic layers, the guides and the measurements all draw from them. The two files are named apart because names differing only in case collide on a case-insensitive file system.

**By part.**
- **Smart guides.** The edge, centre and spacing kinds were red, blue and green hexes, and they already differed by dash (solid, 6 3, 4 2). They now share the two tones and keep their dashes. Their labels sit on a `primaryFill` pill with `primaryOnFill` figures.
- **Persistent guides.** They were Mantine teal. Each guide is now a 1px core in its halo, 2px when selected, and dashed when locked. The lock and delete controls are drawn as the rotate handle is: a 16px `surface` pill with a `primaryStroke` edge and a glyph in `text`, each in a 24px target, and the targets meet without overlapping. The delete was Mantine red. It is neutral by rule 22, because removing a guide is undone with the layout (the guides hook's test proves it).
- **Measurements.** They were a light blue at 1px of the canvas. They now take the two tones, with endpoint dots and labels on the pill, and their label offsets are measured on screen.
- **The marquee.** It was Mantine blue with a blue wash. It is now a dashed 1px core with the halo outside only, over a 12% `primaryStroke` wash. A first version put the halo either side, which buried the dashes in a pale frame, the heaviness the designer removed from the selection ring.
- **Drop targets.** They were Mantine green. They are now a 2px dashed core with the halo just inside it, since the slot clips anything outside.
- **The breakpoint band.** It was Mantine blue. Its edges now take the two tones, and its label sits on the pill at screen scale.
- **Text and graphic layers.** A selected text layer was a violet outline; it now takes the slot's ring. An unselected layer, text or graphic, shows the neutral bounds, and the hover outline under a mouse. Their corners follow the slot's rule: dots, and resizing, only where selected or under a mouse. Before, an unselected layer's corners resized with no handle showing.
- **The mask overlay.** It was Mantine violet. Its dashed edge and handles now take the ring's roles at screen scale.
- **The ground round the artboard.** It was Mantine's dark-8 as the theme recolours it. It is now `--mullion-builder-background`, the builder's own ground.

**Broken media.** The designer delivered the "no image" placeholder on 2026-10-02 (`mullion-brand-assets.zip`, `placeholder/`); the brand mark's three panes, here at `border` on `surface` as their answer asks. A slot whose file fails now draws it, in the editor and the preview, in place of the browser's broken image and alt text. Its accessible name is "Slot 1: Pier at dusk, not found", one new string in all five locales, and the media's name is its tooltip. The failure is keyed on the file's URL, so a new file clears it.

**A capture harness fault, found on the way.** The builder helper never routed `campaigns/101/media`, so the media panel built an item from the campaign list: "Harbour at dusk", with no file. That is why part 1's capture showed a broken image named for the campaign. The helper now routes it, and takes a `media` list whose files answer 404, and a `pro` flag, because per-breakpoint editing and text layers are Pro features.

**Before and after.** In the working folder, `research/p81b-builder-canvas-part2/`: each part above, before and after. The designer has the sheet, `builder-canvas-part2-before-after-2026-11-04.png`.

**Manual checks.** BC3 in the runbook.

**Validation.**
- **Checks.** Typecheck, lint, the allow-list check (unchanged, 20 files) and both i18n checks are clean, with 2,415 strings in each locale after the one new string.
- **Unit tests.** Vitest ran 291 files and 4,743 tests. Seven older builder tests that asserted the replaced design, one red, blue or green line per guide, now assert two lines per guide in the two tones.
- **Browser tests.** The full Playwright run passed 326 of 326, none flaky.
- **New tests.** Every new test was seen failing first. The slot's unit tests found Mantine's dark-3 and green, the violet mask, and the browser's broken image. The seven browser tests were run against the last commit's code with the new helper: four failed on the old styling (the surround's ground, the guide's single teal line, the measurements' colours, and "Slot 1: assigned" for a broken file); three failed on markers the change adds (the smart guides, the band and the text layer).
- **Ports.** Nothing was left listening on the test ports.

**Approved** (`designer-answers-builder-canvas-part2-2026-11-04.md`), which closes the canvas on the designer's side. They kept the bounds pair and called the marquee's outside halo and the drop target's inside halo the ring rule applied correctly. Four follow-ups, built or filed below: a release checklist step for touch resizing, an engine guard for an authored `borderStrong`, a warning for a missing file in the editor, and the gallery's fallback without a product name.

### The canvas's follow-ups (2026-11-04)

**Touch resizing is a named release step.** `docs/testing/RELEASE_DEVICE_CHECKS.md` holds the check (D1: select a builder slot on a real phone or tablet and resize it from a corner) and a log of who ran it, on which device and browser, and when. The release checklist in `docs/guides/PACKAGING_RELEASE.md` links it, so it is not skipped once nobody remembers why it is there.

**The engine guards an authored `borderStrong` (rule 26).** `guardBorderStrong` is rule 14's guard given to the affordance border. An authored value under 3:1 against `surface`, `surface2` or `surfaceRaised` is stepped in lightness away from them, holding hue and chroma, until it clears all three. Where no lightness does, the value is left, and a new sweep over the bundled themes fails the theme by name. The sweep passed on every bundled theme before the guard existed, so no shipped theme's colours change; the guard catches a theme that sets its own value. The hue test allows 3 degrees, because at low chroma, rounding to 8-bit hex moves the hue about 2 degrees. Rule 27 records the canvas's two-tone construction as the designer approved it, and rule 25's note on the cover now describes the photo kept whole.

**A missing file says so in the editor.** A slot whose file is gone now shows the warning glyph in the corner opposite its index badge, at screen scale, in `warning-text` on a small `surface` disc, with the tooltip "File not found" (one new string, in all five locales). It is hidden from screen readers, whose slot name already ends "not found". The preview shows the placeholder alone. `resolveRoleGlyph` is now exported from `@/ui` for this. The properties panel's half of the ruling, the media field reading "not found" with a Replace action, goes with that panel's batch, filed below.

**The gallery's fallback** gains the designer's reason on its row: a visitor-facing fallback carries no product name, and the old one prints "Mullion" on the site owner's page.

**Validation.** Typecheck, lint, the allow-list check (unchanged, 20 files) and both i18n checks are clean, with 2,416 strings in each locale. Vitest ran 291 files and 4,772 tests, the new per-theme `borderStrong` sweep among them. The full Playwright run passed 326 of 326, none flaky. Every new test was seen failing first: the guard's tests on a missing function, and its resolver test on an authored `#3d5a66` passed through unchanged; the missing-file test on no mark. Nothing was left listening on the test ports.

### The builder batch, 2: the properties panel (2026-11-04)

The brief's §4.2 to §4.7 and its properties rows (`designer-builder-pass-2026-11-03.md`), with the missing-file follow-up for Layers (`designer-signoff-builder-canvas-followups-2026-11-04.md`). In three parts: the panel's levels, its fields, and the missing file.

**Part 2a, three levels drawn three ways.** The selection, its sections and its groups had all been 12px uppercase in muted ink, and only the groups carried a rule.
- **The selection** moves into the panel's dock tab, "Properties · Slot", set through the panel's dockview API as the selection changes. The six in-panel headings, "SLOT PROPERTIES" and the rest, are gone, and their strings with them.
- **Sections** are the framework's flat accordion: 14px/600 rows in `text`, sentence case, with a rule above all but the first. "Stacking & Interaction" and "Shape & Border" became sentence case. `SlotPropertiesPanel` leaves Mantine with this, so the allow-list drops to 19 files and its held-on-Mantine entry goes. The graphic layer's panel had separated cards inside the panel, which the brief rules out, and takes the flat variant too.
- **Groups** are a new `PropertiesGroupLabel`: 12px/600 small capitals in `textMuted`, with no rule. Its margins subtract the stack's own gap, read from `--mullion-gap`, so it sits 16px below what precedes it and 6px above what follows, whatever stack holds it. The text and graphic panels' labelled dividers became group labels.
- **Field labels** are 12px/500 in `text`, rule 19's, in all six contexts.
- **The listing-mode note** takes the warning role's light Alert, where it was Mantine's yellow.

**Found: the slot panel's labels named nothing.** `PropRow` drew its label as text beside the field, so the slot's Name field had no accessible name, and the same was true of every row. The canvas spec's "Name" query had been matching the layout's "Template name" field in the header, which is why no test noticed. `PropRow`, and the background panel's `GRow`, now give their field the label as its name, unless it already has one.

**Part 2b, the fields.** Built in the framework first, so other panels can use it:
- `NumberInput` takes `labelPosition="start"`. Its own `<label>` sits at the row's start, still naming the field and still dragging it.
- A scrubbable field with no label drags on its left section. That is the letter of a pair, which in this form is the label.
- `Slider` takes `readout`. The value ends the row, formatted by the slider's own `label`, in a 40px column of 12px tabular figures in `text`, and no bubble is drawn over the thumb as well.
- Two public hooks, in `UI_HOOKS`: `--mullion-segmented-track` and `--mullion-field-label-inline-size`. The sheet guard rejects a `--mullion-*` name that nothing in `src/ui` writes, which caught both on the first pass. Declaring them where the guard reads keeps it able to tell a hook from a typo.

Then the builder:
- **Number pairs** take one form, through a `PairField`: the letter inside in `textMuted`, then the value, the unit in its slot, and the steppers (`X 0 %`, `W 25 %`). This covers the slot's, text layer's, graphic layer's and mask's position and size, and the shadows' offsets. The pairs are named for what they are: "X position", "X offset", "Mask X position". Rotation's "°" moved into the unit slot, before the steppers.
- **Every number label drags** in the properties panel, as the designer decided on 2026-11-03: a pair on its letter, a single number field on its start label, and Rotation on its group label as before.
- **The focus grid** is a `FocusGrid` radio group in the brief's roles. An unselected cell is `surface` with a `border` edge and a 2px `textMuted` dot, and hover gives it `borderStrong`. The selected cell takes the primary wash, through `data-mullion-tone="primary"`, with a `primaryStroke` edge and a 6px `text` dot. It has one tab stop: the arrow keys move by column and by row, choosing as they go, and Home and End take the corners. The ring is the inset one. It was Mantine's blue.7, and its cells were toggle buttons.
- **Every slider** in the builder (33) ends in its value.
- **A yes or no is a switch:** Shadow and 3D tilt on the slot, and the graphic layer's Drop shadow. Each heads its group and shows its fields under it when on. The Off and On segments, "Enable", "Off X" and "Off Y" went, with their strings.
- **Segments had no track in the builder.** Measured: the segmented control's track was rgb(16, 37, 48), exactly the panel's ground, because the framework's track is `surface` and so are the builder's panels. The builder's shell now sets the track hook to its own `surface2`; elsewhere nothing changes.
- **At most two fields a row:** Radius and Width share one, and Color has its own.

**Part 2c, a missing file in Layers.** The canvas's warning can be covered where slots overlap, so a missing file is now found from the list too. A small context, `missingMedia.ts`, holds the slots whose file failed. The slot reports it, and clears it when a file loads. A slot's row in Layers shows the warning glyph in `warning-text`, as an image named, and tipped, "File not found". The context's default does nothing, so a slot or a row drawn outside the builder still works.

**Put to the designer: the properties panel's media field.** The designer's answer reads "the media field reads 'Pier at dusk: not found', with the warning glyph and Replace". The panel has no media field: media reaches a slot from the Media panel, by choosing with the slot selected or by dropping, or in automatic order. A field would be new, with behaviour the answer does not cover when nothing is missing, and Replace's behaviour is not specified. The letter proposes a Media row in the Image section, with the file's name and a Replace that brings up the Media panel to choose, reading "Pier at dusk: not found" with the glyph when missing.

**Strings.** New: "Properties · {{selection}}", "Background", "Graphic layer", "Text layer", the pair and offset names, "Border width", and the mask's four names. Removed: the six headings, "X %", "Y %", "W %", "H %", "Off X", "Off Y" and "Enable", with "Off" and "On" kept because other keys use them. Each removed msgid was first checked absent from the regenerated template, so no PHP string loses its translation.

**Before and after.** In the working folder, `research/p81b-builder-properties/`: the tab, the slot's panel at each section, a text layer's panel, and a missing file in Layers. The "before" is from the commit before the batch. The designer has the sheet, `builder-properties-before-after-2026-11-04.png`. Outside this batch, the capture shows the selected Layers row still in Mantine's blue and its delete still red, both for batch 3's Layers work.

**Manual checks.** BP1 and BP2 in the runbook.

**Validation.**
- **Checks.** Typecheck, lint, the allow-list check (19 files, down from 20) and both i18n checks are clean, with 2,416 strings in each locale.
- **Unit tests.** Vitest ran 291 files and 4,780 tests. The slot, text and graphic panels' older tests now find their fields by name, the focus grid's cells as radios, and Shadow and 3D tilt as switches. The slot panel's object-fit test failed once in a whole-folder run under load. It passed alone, in three runs of its file and in the full run, so I have filed it as flaky under load, not fixed it.
- **Browser tests.** The full Playwright run passed 335 of 335, none flaky.
- **New tests.** Every new test was seen failing first:
  - **2a.** On the old code the tab read "Properties", and a section measured 16px/400 with 12px uppercase text inside.
  - **2b.** The six field tests failed for want of the named pairs, the Shadow switch, the radio cells, the readouts, the Radius field and a slot field named "Name". The framework's tests failed for want of the readout, the letter's drag and the start label.
  - **2c.** The Layers and slot tests failed for want of the shared state.
  - **Fixed in the tests themselves.** The canvas spec's panel-fit test was matching the header's "Template name". It now matches the slot's Name field, as it was always meant to.
- **Ports.** Nothing was left listening on the test ports.
- **Still to do.** BP1 and BP2 in the runbook, and the designer's answer on the media field.

**Approved, with four changes** (`designer-answers-builder-properties-2026-11-04.md`). The designer called the unnamed labels the largest accessibility fix in the batch. Part 2d builds the four changes:
- **The stacking icons are neutral.** The slot's, the text layer's and the graphic layer's four arrows are `tone="default"`, named by their tooltips; they were teal, which is for the one primary action and for selection.
- **The text and graphic layers' groups sit in sections.** On the text layer, groups followed the Stroke, Shadow and Glow section rows, so Position read as part of Glow. The text layer now has three sections:
  - **Text**, with the name, content, style, alignment and the typography group. Stroke, Shadow and Glow nest in it at 14px/500, under the framework's child rule.
  - **Layout**, with Position, Size and Transform.
  - **Stacking.**

  The graphic layer takes the same shape for what applies to it: Image (name and preview), Layout, Appearance, Shape & border, Mask, Effects and Stacking. It had the same fault, its Stacking group after the Effects section row.
- **Rotation is a number field in degrees** on both layers, with a start label that drags, as on the slot. Opacity stays a slider.
- **No "Danger zone".** Removing a layer is undone with the layout, so by rule 22 Remove is a neutral subtle button at the end of Stacking, and acts at once. Two hook tests now prove a removed text layer and a removed graphic layer come back on Undo. The confirmation's four strings went.

**The Media row, answered:** shown for every slot at the top of Image, with a thumbnail and the name, "not found", "Automatic: next in order" or "None", and Replace or Choose that opens the Media panel, "Choosing for Slot 2". It goes with the media panel's move in the frame batch, since it works through that panel. **Layers, for the frame batch:** a row's actions show on hover and keyboard focus, active states and the warning always show, and the delete is neutral.

**Validation (part 2d).** Typecheck, lint, the allow-list check (19 files) and both i18n checks pass, at 2,412 strings in each of the five locales. Vitest passes 4,785 tests in 291 files, and the full Playwright suite 335, none flaky. BP2 in the runbook gains the text layer's Rotation label. Letter: `builder-properties-followups-built-2026-11-04.md`, with `builder-properties-followups-2026-11-04.png`.

### The builder batch, 3: the frame (2026-11-04)

The brief's §4.8 and §4.9, the carried rows for the footer, Fit slots, History, and Layers and dock tabs, and the designer's answers of 2026-11-04 on the Media row and the Layers rows (`designer-answers-builder-properties-2026-11-04.md`, 3 and 4). In four parts: the header (3a), the media panel with the Media row (3b), the footer with Fit's names (3c), and the Layers and dock tab keyboard (3d).

**Part 3a, the header: one primary.** Every control in the bar was teal, because a `subtle` button or icon takes the framework's default tone, primary.
- **Neutral controls.** The File, Edit, View and Options triggers, Undo, Redo and the history trigger are `tone="default"`: `text`, with the subtle hover. Close is the `default` variant, the neutral default button the brief names. Save is the only filled control.
- **Preview** is neutral at rest. In preview it was filled teal, a second filled primary beside Save; it now takes the primary wash (`light`), whose icon keeps the tone under the framework's icon exception. That is my reading of "teal for selection", and the letter asks the designer.
- **Rule 16's revision** was already in the framework (`control.css`), so a disabled Redo shows only the disabled ink.
- **The unsaved dot** paints the `warning` role's text rung and names itself: `role="img"`, "Unsaved changes", with the same words in a tooltip. Measured from the painted pixels, it is 7.83:1 on the dark header and 6.25:1 on the light one. Mantine's yellow measured 1.53:1 on the light header in the same test, close to the designer's 1.56:1.
- **Delete and Clear guides** in the menus lose the danger tone by rule 22. Undo restores deleted slots (a hook test since part 2) and cleared guides, in one step (`useLayoutBuilderGuides.test.ts`).
- **History's rows** are one `HistoryList`, shared by the header's dropdown and the history dock panel, which a saved dock layout can still show.
  - The current row takes the select list's selected treatment, a 3px `primary-stroke` rail and `primary-text`, and reports itself with `aria-current="step"`. It had Mantine's `blue-light` ground.
  - An undone entry's label is `textMuted`. The row was faded to 45% opacity, which took its text under 4.5:1.
  - The initial state's bin is gone, as the designer ruled, and its name stays "Jump to initial state".
  - The rows take the inset focus ring, and the two files' last Mantine colours went with the rows.

**Tests.** `HistoryList.test.tsx` holds the rows: their order, one current step, no filled ground or fading, muted undone labels, no bin, and the jump. The menu bar, dropdown and panel tests check the neutral tones and the shared rows' wiring. `e2e/layout-builder-header.spec.ts` checks in a browser that Save is the only filled control and that every other live control has the text ink, while editing and in preview, and it measures the dot on a dark and a light header. It checks the ground's lightness first, so a run that lands on the wrong theme fails instead of measuring it; the first light run did exactly that. Both checks were proved by mutation: Undo in teal and the yellow dot each fail. The builder helper gains a `settings` option, which also injects the theme id as WordPress does, since the settings route alone left the builder dark.

**Validation (part 3a).** Typecheck, lint, the allow-list check (19 files) and both i18n checks pass, at 2,412 strings in each of the five locales; the part adds and removes none. Vitest passes 4,798 tests in 292 files, and the full Playwright suite 338, none flaky. BF1 in the runbook covers the dot and the history list with a screen reader. Letter: `builder-header-built-2026-11-04.md`, with `builder-header-before-after-2026-11-04.png` and `builder-history-menu-before-after-2026-11-04.png`.

**Approved, with two changes** (`designer-answers-builder-header-2026-11-04.md`, answering both 3a and part 2d's letter). Built at once:
- **Preview is a toggle,** and its on state is the checked chip's: the primary wash and a 1px `primaryStroke` edge. Hover deepens the wash and keeps the edge (rule 17), and the eye-off icon is the signal that isn't colour.
- **One departure, put to the designer.** They asked for "Exit preview" as the name while on, with `aria-pressed`. A toggle's name must not change with its state (the ARIA practices' toggle button pattern), or a screen reader reads "Exit preview, pressed". So the name stays "Preview", `aria-pressed` reports the state, and the tooltip reads "Exit preview" while on. The old tooltip, "Edit mode", went from the strings and the five locales.
- **A layer's Stacking lines up with its fields.** The arrows sit in an `OrderRow` that both layers share: a group named "Order", its label in the fields' label column, so the first arrow starts where the field boxes do. Remove's icon starts on the fields' edge, the button pulled back by its own padding so its hover ground reaches into the gutter. "Order" reuses the media sort's string, whose five translations also mean a stacking order.
- **Tests.** The header spec's toggle test measures the edge and the wash at rest and on hover against the resolved tokens, and failed with the edge removed. The properties spec measures "Order", the first arrow and Remove's icon against the Rotation field. Unit tests check the named group in both panels.

**Validation (the follow-ups).** Typecheck, lint, the allow-list check (19 files) and both i18n checks pass, at 2,411 strings in each of the five locales: "Edit mode" went, and "Order" was already one. Vitest passes 4,800 tests in 292 files, and the full Playwright suite 340, none flaky. Letter: `builder-followups-built-2026-11-04.md`, with `builder-followups-2026-11-04.png`.

**Part 3b, the media panel (first half).** The brief's §4.9, the asset library's section row, and what reading the panel found. The Media row and its choosing flow are the second half.
- **The list and grid toggle** is a segmented control with two icon segments, "List view" and "Grid view", in a group named "View". It was a filled teal square beside a plain icon.
- **Thumbnails.** One whose file fails, or that has none, shows `BrandPlaceholder`, which gains a `thumb` size. At a slot's proportions its panes were about 6px across in a 40px thumbnail, so the thumbnail crops to them, filling about 55% of the box. It also takes a `border` edge, since a thumbnail stands on a `surface` panel. Before, these were the browser's broken image.
- **No fading.** Items were faded to 70% while no slot was selected, taking their text under 4.5:1; the hint above the list already says to select a slot.
- **Our colours.** An assigned grid tile takes a 2px `primaryStroke` edge (it was Mantine's `blue-5`), and the asset tiles take `primaryStroke` when active and `border` otherwise (Mantine's `violet-5` and default border). The checkerboard behind transparent assets takes the theme's ground and `border`, where it was Mantine's body colour and a fixed `gray-4`. That helper is shared with the admin's per-space asset library, which changes with it.
- **Names.** Each item is one translated sentence, "Pier at dusk, assigned to Slot 1, Slot 3" or "Gull, unassigned". It was English template text, and the fallback "Media #5" is translated too.
- **Clear all assigns** is neutral by rule 22, since Undo restores the slots, though one slot a step (filed in the carried table).
- **The asset library** is the framework's flat section row, "Asset library", with a rule above it because it follows the list. It is pulled out by its own padding so its text starts with the panel's, which a browser test measures. This was the last Mantine import held for a batch: `HELD_ON_MANTINE` is empty, and the allow-list is down to 18 files.
- **The dock's ×.** No tab has one now. Each group closes from its own button at the end of its tab row, named for the panel: "Close layers panel", "Close media panel", "Close properties panel". The canvas has none, as before.

**Found on the way: deleting a library asset took one click.** The tile's faded 16px × deleted the asset from the library at once, from every campaign, with no question, and Undo cannot restore it. By rule 22 it now asks, in the words the admin's asset manager already uses: "Delete asset?", 'Delete "Sun disc"? This cannot be undone.', with a danger Delete. The tile's three controls, at 16px and faded over the asset, go to the designer.

**Tests.** The media list's unit tests cover the segmented control, the names, no fading, the placeholder on a failed thumbnail, the neutral Clear all, and the styles' roles. A new panel test covers the flat section and the delete question, confirmed and cancelled. `e2e/layout-builder-media.spec.ts` checks the dock's close buttons (none in a tab, one per group at the end of its row, named for the active panel, and closing it), the placeholder on files that answer 404 in both views, and the section's alignment. The builder helper gains an `assets` option and a route for `/admin/asset-library`, which no route matched before, so the library's request went to the dev server.

**Validation (part 3b, first half).** Typecheck, lint, the allow-list check (18 files) and both i18n checks pass, at 2,418 strings in each of the five locales. Vitest passes 4,811 tests in 293 files, and the full Playwright suite 343, none flaky. The letter waits for the second half, which the designer asked to see with it.

**Part 3b, the Media row and choosing (second half).** The designer's answer of 2026-11-04, §3.
- **The row** is first in the slot's Image section, labelled "Media" like the rows below it. It reads what the canvas shows, from the same assignment the canvas uses:
  - a slot's own file is a 24px thumbnail and its name, with Replace;
  - that file failing to load is the warning glyph and "Pier at dusk: not found", with "not found" in the warning role's text ink, and Replace;
  - a slot filled in automatic order reads "Automatic: next in order" in `textMuted`, with Choose;
  - a slot with nothing left to fill it reads "None" in `textMuted`, with Choose.

  A name may be cut to fit the panel, but "not found" may not: that line wraps, and the phrase stays together. In a 320px panel it was cut to "not f…". A slot bound to a file the current campaign lacks reads as automatic, since the canvas fills it that way.
- **Choosing.** Replace or Choose brings the Media panel forward, reopening it if it was closed, with "Choosing for Slot 2" and a Cancel at its top, announced as a status. Focus moves to the panel's first file. Choosing a file assigns it and returns focus to the row's button. Escape, or Cancel, returns focus with nothing changed. Escape is caught by a native listener on the panel itself, because the builder's own key listener sits on its dialog, which the key reaches next, and would deselect the slot; a mutation test shows that happening without it. Choosing ends if the selection leaves the slot, since the row's button goes with it.
- **One addition to the answer:** Cancel. Escape alone left a pointer user no visible way out of the mode.
- **Shared on the way.** The thumbnail is its own `MediaThumb`, used by the list and the row. Reopening a side panel where the default layout keeps it is `addSidePanel` in `dockPanels.ts`, used by the View menu and by choosing. The canvas slot's accessible name is one translated string per state, which closes its carried row.

**Tests.** `MediaRow.test.tsx` covers the four states, the warning ink, the neutral button and the trigger it hands back. The panel and list tests cover the status line, Escape caught before the builder's listener and let through when not choosing, Cancel, and a choice going to the slot being chosen for. In the browser, `e2e/layout-builder-media.spec.ts` checks each state, that "not found" ends inside its line, the whole keyboard round trip with focus going in and coming back, Escape leaving the slot selected and unchanged, and Choose reopening a closed Media panel.

**Validation (part 3b, second half).** Typecheck, lint, the allow-list check (18 files) and both i18n checks pass, at 2,424 strings in each of the five locales. Vitest passes 4,824 tests in 294 files, and the full Playwright suite 349, none flaky. BF2 in the runbook covers choosing by keyboard and with a screen reader. Letter for the whole part: `builder-media-built-2026-11-04.md`, with `builder-media-before-after-2026-11-04.png`, `builder-media-tabs-2026-11-04.png` and `builder-media-row-2026-11-04.png`.

**Approved, with three changes** (`designer-answers-builder-media-2026-11-05.md`). The designer accepted the Preview correction, kept Cancel, and answered the asset tiles. Built at once:
- **The dock's close is centred on its tab row,** at 24px. It sat 6px above the tabs' centre line at 22px, since dockview's actions box held it at the top. The media spec now measures both.
- **A missing file is marked in the list you choose from,** with the Media row's warning glyph and "Pier at dusk: not found", and it stays choosable. A thumbnail can fail on its own, so when an image's thumbnail fails the list probes the file itself, and only a file that fails is marked. A video cannot be probed that way and is never marked. In the grid, the glyph sits over the placeholder's `surface`, which the warning ink is chosen against; the caption over the scrim says it in white. Its accessible name is "Pier at dusk: not found, unassigned".
- **An asset tile's actions are one "More actions" photo control** at its top-right: white on black at 0.60, at 24px, out of sight with a mouse until the tile is hovered or holds focus, and always shown on touch. Its menu reads Edit tags (a dialog of its own, "Tags for Sun disc"), Available in all spaces as a checkable item, a separator, and Delete…, which leads to the question. An asset in all spaces shows a globe badge beside its type, which is not a control. The tile stays the drag source, and a press on its control does not start a drag. It was three faded 16px buttons over the picture.
- **The framework gains `Menu.CheckboxItem`,** on Base UI's, with the radio item's check and slot, so a setting reads as checked to assistive tech. The View menu's own checkable items are plain items with a check drawn in, which say nothing; they move to it with the footer in part 3c.

**Found on the way.** The slot panel's flaky select test recurred, and a second beside it; both now go through the listbox (the carried row is closed).

**Validation (the media follow-ups).** Typecheck, lint, the allow-list check (18 files) and both i18n checks pass, at 2,426 strings in each of the five locales. The full Playwright suite passes 351, none flaky. The first Vitest run failed two tests in `GlobalAssetManager.test.tsx`: the admin's global asset manager draws the same tile, so its Delete is now in the More actions menu too, as the designer's ruling covers the tile wherever it appears. With those two tests going through the menu, Vitest passes 4,832 tests in 294 files. The mask and background panels pass the grid only `onSelect`, so they show no menu. Letter: `builder-media-followups-built-2026-11-05.md`, with `builder-media-followups-2026-11-05.png` and `builder-media-choosing-missing-2026-11-05.png`.

**Part 3c, the footer and Fit: three decisions first** (user, 2026-11-05).
- **Snap sensitivity waits for the designer.** The brief moves Snap and Sensitivity into the Options menu, but sensitivity is a 2 to 30px slider, and a menu holds only menu items. The letter asks how it should work; until then snap stays in the footer.
- **The grid's cell size goes to the Canvas section** of the properties panel, with Max width and "Use container width", since Grid itself becomes a checkable item in View.
- **The free build gets canvas fit.** "Fit … to canvas" lived only in the footer's breakpoint switcher, which is Pro, so the free build had no way to fit slots. Both builds now get "Fit selection to canvas" and "Fit all slots to canvas"; the tablet and mobile versions stay Pro, as editing those breakpoints is.

**Part 3c, built.** The footer wrapped onto three rows with eleven groups.
- **The footer is one row:** the breakpoint at the left, then snap for now, and the hand tool, Fit and the zoom readout at the right. A browser test measures it as one row at 1440 in the Pro build.
- **View holds the view toggles as checkable items:** the three panels; Show grid, Show rulers, Show measurements and Show slot numbers; and a Guides group with Add vertical guide, Add horizontal guide and Clear guides. The items had been plain items with a check drawn in, which reported nothing, and they now use the framework's `Menu.CheckboxItem` from the media follow-ups. "Indices" became "Show slot numbers", in the menu's own words. The slot-numbers setting moved from the canvas panel to the builder, since the menu sets it.
- **Options' workspace scope is a radio group,** one of two, reporting which.
- **The properties panel's Canvas view** gains a Width group (Max width, and "Use container width", disabled while the width is already the container's) and a Grid group (Grid size). Both fields take start labels that drag, as the slot's do.
- **One view fit.** The footer's fit icon is named "Fit", with the tooltip "Fit (F)". The hand tool is a toggle with the checked chip's look and a fixed name, as Preview is; both now use one `pressedToggle` helper.
- **Fit … to canvas moves slots, so it left the footer** for an Arrange group in Edit and the multi-slot selection toolbar, named for what it moves: "Fit selection to canvas", "Fit all slots to canvas", and on tablet or mobile "Fit selection to Tablet" and so on. Its fitting and its announcement moved into one `useFitSlots` hook, so the menu and the toolbar say and do the same thing, and the history entry takes the same name.

**Found on the way: Escape on a header menu could close the builder.** With nothing selected, the builder takes Escape as "close", and an Escape that closed a header menu reached that listener whenever focus was still on the menu's trigger. Measured at the commit before this part, Edit and Options closed the builder on every try and File on one try in two. The builder's listener now leaves an Escape from an expanded trigger to its popup. A unit test and a browser test over all four menus hold it; the browser test failed before the change.

**Not built, and why.** The brief puts Fit "in the Arrange group with align and distribute" in Edit and the toolbar, but align and distribute live in the Layers panel's bar, shown with two slots selected; neither Edit nor the toolbar had them. Fit went where the brief names, and the letter asks whether align and distribute should follow. Snap stays in the footer until the designer answers how sensitivity should work in a menu.

**Strings.** Fourteen added, among them the four fit names. Seventeen footer strings the move left unused went, with the two "Fit slots to …" strings that nothing had used since before this phase. "Fit" reuses the object-fit string, whose translations also read as an action.

**Tests.** The menu bar's unit tests cover the checkable items and their state, the guide items, the scope radio group and the Arrange group; `fitSlots.test.ts` covers the names and the band. `e2e/layout-builder-footer.spec.ts` checks the footer as one row with the right ends, the hand tool's toggle, View showing the grid, the Canvas view's fields, and Fit's names in Edit and on the toolbar on desktop and tablet. Three older specs reached for the footer's switches and guide buttons and now go through View.

**Validation (part 3c).** Typecheck, lint, the allow-list check (18 files) and both i18n checks pass, at 2,419 strings in each of the five locales. Vitest passes 4,843 tests in 295 files, and the full Playwright suite 356, none flaky. BF3 in the runbook covers the footer, View's items and Fit's names with a screen reader and on a narrow window. Letter: `builder-footer-built-2026-11-05.md`, with `builder-footer-before-after-2026-11-05.png` and `builder-menus-before-after-2026-11-05.png`.

**Approved, with four answers** (`designer-answers-builder-footer-2026-11-05.md`, which also approved the media follow-ups). Built at once:
- **Snap stays in the footer,** mode and sensitivity together: snap is changed in the middle of a drag, so it belongs where the task is. The slider ends in its value, as every builder slider does, and while snap is Off it stays in view but disabled, its track, thumb, value and label in rule 16's ink. It had been hidden when off. To hold one row in the Pro build at 1440, the slider is 112px with its 40px value column, and the gaps inside the footer's left half went from `md` to `sm`; a test measured two rows (89px) before that. The row has about 6px to spare at that width and wraps below it.
- **The teal "63%"** on the sheet was the "before" side: the edit footer's readout was already neutral in part 3c. The preview bar's Fit and zoom were still primary, and are neutral now; its fit is the one Fit, named "Fit" with the tooltip "Fit (F)", so its two older strings went.
- **Escape already asks.** With nothing selected, Escape calls the same `handleClose` as Close and File's Close editor: "Discard changes?" when something has changed, and straight out when nothing has. The builder has no ×. A browser test now holds both cases.
- **Align and distribute left the Layers panel** for Edit's Arrange group, as Align and Distribute submenus before the fit, and for the selection toolbar, as one menu button just before Fit. Nothing is left in Layers.
  - **The framework gains `Menu.Submenu`,** on Base UI's submenu: the arrow key toward it opens it, the arrow key back returns, and its item keeps the rail while it is open. It also gains `Menu.Note`, a muted line in a menu that items point at.
  - **The count differs from the letter.** The Layers bar had six aligns and four distributes, by centre and by gap in each direction, not two. All four are kept, and the letter asks.
  - **Distribute needs three.** Below three, the helpers fall back to aligning left or top edges, so "distributing" two slots silently lined up their left edges. A group whose members are all selected moves as one, so it counts as one.
  - **One departure, put to the designer.** The brief has the disabled distributes say why in their tooltip. A tooltip on a disabled menu item reaches neither the keyboard nor touch, and this phase's criterion is that no tooltip carries what its control does not. So the reason is a line in the menu, "Select three or more slots to distribute.", which each disabled item names as its description. In Edit, Distribute opens with two slots selected so that line can be read.
  - **The toolbar button is named "Align and distribute",** as is its tooltip: a screen reader cannot see that a button named "Align" holds the distributes too.
  - Each action is one undo step named like the action, where all ten were "Align slots". The group-aware code moved unchanged into `arrangeSlots.tsx` (`useArrangeSlots`), with the items in `ArrangeMenuItems.tsx`, and gained the unit tests it never had.
- **A disabled menu item takes the disabled ink.** Items were faded to 50%, against rule 16. This reaches every menu.
- **A menu fits the window.** The toolbar's menu, opened below the toolbar, ran 25px past the bottom of a 900px window, since `.mullion-menu` had no height limit. It now takes Base UI's `--available-height` as its maximum and scrolls, as the select's list does. Found in the sheet's capture; the arrange spec now holds it.

**Found on the way: a key typed into an open menu reached the builder.** A menu's popup sits inside the builder's dialog, where the builder listens, so N in an open Edit menu added a slot, and Delete would have deleted the selection. A plain key from inside a menu is now the menu's; shortcuts with Control or Command still reach the builder. The browser test failed before the change.

**Noted for part 3d.** "Add Slot" in the Canvas view disappears as it adds the slot, so focus falls to the builder's dialog itself. After the discard question's "Keep editing", focus goes to the name field rather than back where it was.

**Strings.** Four added: "Align", "Distribute", "Align and distribute" and the note. Seven keys went: "Align slots", the four distribute tooltips and the preview bar's two fit strings. One of those, "Fit canvas to viewport", stays in the catalogues under another key.

**Tests.** The framework's menu tests cover the submenu (its popup, the arrow key, disabled), the note as an item's description, and the disabled ink; the toggle tests cover the disabled value. `arrangeSlots.test.ts` covers the group-aware moves, the unit count, and the helpers' fallback below three. The menu bar, toolbar, Layers and canvas panel tests cover the submenus and their order, the toolbar's menu beside Fit, no bar in Layers, and the sensitivity disabled with snap off. In the browser, `e2e/layout-builder-arrange.spec.ts` aligns from the toolbar, opens Align by keyboard and distributes three from Edit, and checks that N in an open menu adds nothing. The footer spec checks the slider's value and disabled ink and the preview bar's neutral controls, and the header spec checks Escape's question both ways. The unit tests were seen failing first. In the browser, the menu-key test failed before its fix and the preview bar's when the zoom's primary tone was restored; the Escape test holds behaviour that was already right.

**Validation (the footer follow-ups).** Typecheck, lint, the allow-list check (18 files) and both i18n checks pass, at 2,417 strings in each of the five locales. With the menu height fix, which the captures found after a first full run, Vitest passes 4,862 tests in 296 files and the full Playwright suite 363, none flaky. BF4 in the runbook covers the submenus and the reasons with a screen reader, and snap with it off. Letter: `builder-footer-followups-built-2026-11-05.md`, with `builder-footer-followups-2026-11-05.png` and `builder-arrange-menus-2026-11-05.png`.

**Part 3d, the Layers rows (first half).** The carried row for the layer list's keyboard, and the designer's Layers answer of 2026-11-04 (`designer-answers-builder-properties-2026-11-04.md` §4). The dock's tabs and the guide controls are the second half.
- **The rows are a treegrid** named "Layers", multi-selectable, with one tab stop. It sits on the selected row, or the first, and follows focus while the list holds it. Before, the list's scroller was its tab stop and every row's four buttons were tab stops after it, so ten layers made about forty.
- **The arrows move focus, and Enter selects.** Up and Down move between rows, Home and End go to the ends, and none of them selects. Enter selects the focused row; with Control or Command it adds a slot to the selection or takes it out, and with Shift it selects the range, as the clicks do. The arrows used to select as they moved, and each row reports its state with `aria-selected`.
- **Right and Left** move into a row's actions and back, expand and collapse a group, and go from a child row to its parent, as the Authoring Practices' treegrid does. The row's buttons take no tab stop.
- **F2 renames** the focused row, Enter or Escape ends the rename, and focus returns to the row. Double-click was the only way before, and the field had no name; it is "Layer name".
- **Space, L, F and B** still hide, lock, raise and lower, now the focused row rather than the selection.
- **Each row is named with its states,** joined as the reader's language lists things: "Media Layer 1, Hidden, Locked, File not found". The group rows' English-only "Select group …" names went.
- **The look, as the designer asked.** A row's actions show on hover and while focus is in the row; a hidden layer's eye and a locked layer's lock always show, and so does the missing-file glyph. On touch, the actions always show. The name takes the width the actions leave, which a browser test measures uncut. The delete is neutral by rule 22, and the eye and lock are neutral where they were teal and yellow.
- **The selected row** takes the select list's treatment, the 3px `primary-stroke` rail and `primary-text`, on no ground of its own, as the history rows do. It was Mantine's blue ground, rail and name. A hidden layer's name is `textMuted` where the row was faded to 45%, and the drop line is `primary-stroke`. The group rows lose their blue rail, ground and icon. The rows' styles are one module, `LayerRow.module.scss`, registered in `appStyles.ts`. No Mantine colour is left in the two files.
- **The rows fill the panel.** The list was held to 220px inside a 320px panel.
- **The panel's toolbar is neutral too:** add, text, mask, duplicate and delete were teal washes and a red one, and the filter's clear was teal.

**Tests.** `LayerPanel.test.tsx` replaces the tests that held the arrows to selecting. It covers the treegrid and its tab stop, focus moving without selecting, Enter with its modifiers, the actions by arrow, groups opened, closed and left, the four letter keys on the focused row, F2, the rows' names, and the active states and neutral delete. The builder's key tests hold the treegrid's arrows out of the nudge, and the panel test holds its toolbar neutral. `e2e/layout-builder-layers.spec.ts` checks in a browser the one tab stop and that one Tab leaves the list, focus moving without selecting or moving a slot, the actions by keyboard, F2 and focus coming back, actions shown on hover and focus with an active lock always shown, the uncut name, the neutral delete, the rail, ink and ground measured against the tokens, and the rows' width. All four failed against the commit before the part. `e2e/scroll-areas.spec.ts` now holds the tab stop on a row, with the scroller out of the order.

**Strings.** Three added ("Layer name", "Hidden", "Locked"); "Expand group" and "Collapse group" went, since the chevron is now a pointer target and the row's `aria-expanded` carries the state.

**Found by the full run: the menu-key fix was half done.** The follow-ups' browser test for N in an open Edit menu failed once. A click on a menu's button can leave focus on the button while the menu opens: in 8 runs, focus was on the button 5 times, and each of those added a slot. A plain key from an open popup's button (`aria-haspopup` with `aria-expanded="true"`) is now the popup's too. An expanded accordion header has no popup, so it keeps the shortcuts, which a unit test holds. The browser test then passed 10 runs in 10.

**Validation (part 3d, first half).** Typecheck, lint, the allow-list check (18 files) and both i18n checks pass, at 2,418 strings in each of the five locales. Vitest passes 4,861 tests in 296 files. The full Playwright suite passed 366 of 367, the one failure being the menu-key test above. With its fix, every builder spec passes (56), and the builder and hook unit tests (1,035) pass with the new case.

**Part 3d, the dock's tabs and two focus slips (second half).**
- **Each tab row is a tablist,** with the settings tabs' behaviour. Dockview draws a tab as a focusable div with no role and handles no keys, so every tab was a tab stop and Enter on one did nothing. Now the chosen tab is the row's one tab stop, the arrows (wrapping, and reversed right to left) with Home and End move focus, and Enter or Space chooses. The group's content is the chosen tab's tabpanel and, like the settings tabs' panels, a tab stop. `useDockTabSemantics` in `dockTabs.ts` sets the roles from the class dockview puts on its chosen tab, which a `MutationObserver` follows, and the dock's tab component calls it.
- **Add Slot no longer drops focus.** In the Canvas view, the button goes as it adds the slot, since the panel turns to the new slot, and focus fell to the builder's dialog. Moving focus after the change lost a race: the dialog takes focus back when a focused element disappears. So the button moves focus to its panel first, and then adds the slot.
- **"Keep editing" hands focus back where it was.** It went to the layout's name field. Base UI returns focus only to a tab stop: given the dialog or a `tabindex="-1"` element, it takes that element's first tab stop instead, which was the name field. With focus now on a tab stop to begin with, it comes back. The header's Escape test no longer needs a Tab to leave the name field.
- **Actions show on keyboard focus, not after a click.** A click focuses its row, which kept the row's actions in view after the pointer left. They follow `:focus-visible` now, as the designer's "on keyboard focus" reads. Found in the sheet's capture. The group's count was drawn at the panel's size, larger than the names, and is `xs` now.

**react-zoom-pan-pinch's other defaults, checked.** Its stylesheet goes to the document's head, so none of it reaches the builder's shadow root. Measured in the builder, the wrapper is `position: static`, `overflow: visible` and `user-select: auto` where the library sets `relative`, `hidden` and `none`, and images inside are not set to `pointer-events: none`. Our own styles cover each: the wrapper's parent clips, the artboard is `user-select: none`, and the canvas's images are `draggable={false}`. The library places the content from measured boxes, so the static wrapper does not move it. Nothing changed, and the carried row is closed.

**Guide controls by keyboard: put to the designer.** A guide's lock and delete appear only once a pointer has selected the guide, and a keyboard cannot select one. My proposal is to make each guide a slider on the canvas: one tab stop per guide, the arrows moving it as they nudge a slot, L locking it and Delete removing it, its position and lock in its name. The SVG controls would stay for the pointer. That changes how the canvas works by keyboard, so the letter asks before it is built.

**Tests.** `e2e/layout-builder-dock-tabs.spec.ts` checks the three tablists and their one tab stop, the panel named by its tab, the arrows, Home and End moving focus without choosing, Enter and Space choosing, one Tab leaving the row, and focus landing on the Properties panel after Add Slot with Escape and Keep editing working after. All four failed first. The Layers spec now moves focus by keyboard to show a row's actions, and checks that a click leaves none behind once the pointer goes.

**Validation (part 3d, second half).** Typecheck, lint, the allow-list check (18 files) and both i18n checks pass, at 2,418 strings in each of the five locales. Vitest passes 4,862 tests in 296 files, and the full Playwright suite 371, none flaky. BF5 in the runbook covers the treegrid and the tablists with a screen reader, and the rows on touch.

**The Arrange answers** (`designer-answers-arrange-2026-11-05.md`, replying to the footer follow-ups). Approved: snap, the preview bar, Escape, the Arrange move, the reason line in place of a tooltip, and "Align and distribute" as the toolbar's name. Two changes, built at once:
- **Two distributes, both by gap,** named "Distribute horizontally" and "Distribute vertically". By gap is what even spacing means, and by centre leaves unequal slots unevenly spaced; for equal slots the two agree. A hook test runs both on three unequal slots, where by centre would have put the middle one at 37.5% and by gap puts it at 30%. The by-centre helpers stay in `shared-utils` with their tests, unused by the builder. Four strings went and two came.
- **Add Slot puts focus in the new slot's Name field,** as the designer asked for that slip, rather than on the panel. The button still moves focus to its panel first, so the dialog never takes it, and the Name field takes it once the slot's view is drawn. If the Layout section is closed, focus stays on the panel. "Keep editing" returning focus where it was is unchanged, and the dock-tab spec now checks it returns to the Undo button.
- **The browser specs' slots.** Twelve specs click Add Slot, and five then pressed N, which now types into the Name field. They share one `addSlots` in `e2e/helpers/layoutBuilder.ts`, which adds the rest with focus on the header's Undo button, and the header's Escape test starts from Undo. All twelve pass (80 tests).

**Validation (the Arrange answers).** Typecheck, lint, the allow-list check (18 files) and both i18n checks pass, at 2,416 strings in each of the five locales. Vitest passes 4,863 tests in 296 files. The full Playwright suite passed 370 of 371. The failure was the Settings unit picker's keyboard test, which nothing here touched; it passed 10 runs in 10 alone. Under the full run's load, End once arrived before the list was ready, so Enter kept "px". The test now waits for the last option to be highlighted before Enter, and the Settings spec passed three runs with it.

**The Layers answers** (`designer-answers-builder-layers-2026-11-05.md`). Part 3d approved, which closes the builder's third batch on the designer's side apart from the guides. Two details on the group row, and guides as sliders.
- **The group's count sits beside its name,** "Group 2" in `textMuted`. At the row's far end it was where hover and focus now put the actions. A browser test measures the count against the end of the name's text rather than its box, since the box stretches across the row; measured against the box, the test passed before the change.
- **The group's "visibility glyph" was a misread, and goes back to the designer** (user decision, 2026-11-05: ask the designer first). The crossed glyph on the focused group is Ungroup, a crossed-layers icon, and group rows have no eye or lock; hiding or locking a group is on the selection toolbar only. The designer's reading shows the icon is easily taken for a hidden state. The letter explains, and nothing on the group row's actions changes until they answer.
- **Guides are sliders by keyboard,** as proposed and specified. Each guide is a focusable SVG group with `role="slider"`, beside its pointer controls rather than around them, so no control nests in another. Its name is "Vertical guide" or "Horizontal guide", with ", locked" when locked, and its value text is the position, "40%"; layouts store guides in percent only, so the designer's px case does not arise. It sits in the tab order after the canvas's content, vertical guides first, each set in position order. The arrows along its axis move it as they nudge a slot (1%, Shift 10%, Alt 0.1%), and do nothing on a locked guide. L locks and unlocks it, and Delete removes it, one undo step, handing focus to the next guide or to the canvas first. The builder's own Delete leaves a focused guide's Delete alone, which would otherwise have deleted the selected slots too.
- **Focus is drawn as the ring, not as selection** (rule 4): the halo band to the ring's 6px reach on each side of the line, and the 2px core 2px off its edges, at screen scale. Focus shows the guide's lock and delete as a selection does, and leaves the guide unselected. A pointer press on a locked guide focuses it too, but draws no ring.

**Tests.** The overlay's unit tests cover the sliders' names, values, orientation and order, the nudges, a locked guide, L, Delete and the focus it hands on, and the ring and controls on focus without selection; the builder's key tests hold Delete on a guide away from the slots. `e2e/layout-builder-guides.spec.ts` reaches the guides by Tab from the Canvas panel, vertical first, checks the ring, the controls and the unselected core, the nudges along each axis, L, Delete with the selected slot kept, and Undo. The Layers spec checks the group's count. The unit tests were seen failing first.

**Strings.** Four added, the guides' names, with and without ", locked".

**Validation (the Layers answers).** Typecheck, lint, the allow-list check (18 files) and both i18n checks pass, at 2,420 strings in each of the five locales. Vitest passes 4,869 tests in 296 files, and the full Playwright suite 374, none flaky. BF6 in the runbook covers the guides with a screen reader and the ring on light and dark layouts. Letter: `builder-guides-built-2026-11-05.md`, with `builder-guides-group-2026-11-05.png`.

### Acceptance criteria

- **Every migrated dropdown is operable by keyboard on a shadow mount**, verified in a browser rather than jsdom: arrow keys move the highlight, Enter selects, and a screen reader announces the active option.
- **The Settings panel is not clipped on any axis**, measured in a browser at more than one viewport width rather than eyeballed, since the reported symptom is the panel's own right edge being cut off. **Met 2026-11-03:** every section of every tab, opened in turn, at 1280px and 480px (`e2e/settings-panel.spec.ts`).
- **`useBroadcastStaleness`'s stale-tab warning stays on screen until dismissed**, checked in a browser after the notification sites move.
- No call site uses `modals.open`, `modals.closeAll` or `modals.openConfirmModal`.
- **On a page with two galleries, one `notify.show` renders one toast and one `confirm()` opens one dialog**, checked in a browser on the product rather than only on the showcase.
- **No tooltip carries information its control does not**: each of the 22 sites in the carried table has its own channel.
- Every row of the "carried from Phase 80" table is closed, or re-filed with its reason.
- The allow-list shrinks with every batch and never grows.
- ✔ `packages/shared-ui` is gone, its eight modules rehomed, and the allow-list paths updated to match before the first surface batch (2026-10-26).
- Per batch: full suites green, axe gate green, and a keyboard pass on any surface whose interaction changed.
- The wp-admin apps work with WordPress styles present and without a global reset, which is the P77-E criterion C10.

### Validation

- Full suites per batch, plus the manual wp-admin pass from P77-B's validation for any batch touching admin surfaces.

---

## Track P81-C - Test, story and e2e harness migration

### Problem

117 test files render through a wrapper that mounts `MantineProvider` and `ModalsProvider`, 16 stories use the Mantine decorator, and 3 e2e specs select on Mantine class names. None of these is production code, and all of them block removal.

### Fix

Re-point `src/test/test-utils.tsx` at `MullionProvider`, keeping the global `CloseButton` accessible-name default the axe tests mirror. Re-point the Storybook decorator. Retarget the e2e selectors at our own stable attributes.

**Regenerate and tighten the `theme-qa` snapshots (found 2026-11-03, P81-B's Settings batch).** The two theme-selector baselines differed from the rendering by about 200,000 pixels, roughly 17% of the frame, and passed at the 10% tolerance. That tolerance is what hid P80-G's 41,000-pixel drift. The Settings batch regenerated those two and holds them at `maxDiffPixelRatio: 0`, which six runs passed. The other 14 snapshots are probably as stale. Regenerate them once P81-B's visual batches settle, measure the noise with the exact capture, and tighten each to the least tolerance it needs.

### Acceptance criteria

- No test utility, story or spec imports `@mantine/*`.
- The axe gate covers the same surfaces as before, at minimum.
- The structural a11y gate's existing coverage does not shrink.

### Validation

- `npx vitest run`, `npx playwright test`, `npm run build-storybook`.

---

## Track P81-D - Remove Mantine and delete the workarounds

### Problem

Six pieces of this codebase exist only to make Mantine fit: `adapter.ts` (601 lines, 31 override blocks), `chromeTheme.ts` (162 lines), `chrome-portable.scss` (117 lines), `AdminChromeProvider`, `adminChromeStyles()`, and the `--mullion-builder-*` inline bridge. Several P77 guards are written against their existence.

### Fix

Delete them, drop `@mantine/core`, `@mantine/hooks`, `@mantine/modals`, `@mantine/notifications` and `@mantine/form` from `package.json`, and remove Mantine's stylesheet imports from `main.tsx` and `shadowStyles.ts`.

Strip the `--mantine-*` fallbacks P81-A's pass 1 wrote into inline styles (`var(--mullion-spacing-sm, var(--mantine-spacing-sm))` becomes `var(--mullion-spacing-sm)`), once the wp-admin apps have a provider. A grep for `var(--mantine-` outside `src/themes/` finds them, along with 146 direct `--mantine-*` reads in `.tsx` files that predate this phase and need tokens chosen by hand.

Retire `option-checked-bg` and `option-checked-color` from the component-token tier. The framework's select marks a selected option with a check and `primary-text` rather than a fill (P80-B, under standing rule 8), so the only readers left are the Mantine adapter and `chrome-portable.scss`, and both go in this track.

Delete the `memo` around `MediaTab`'s `SegmentedControl` (found closing P81-A, 2026-11-03). It stopped Mantine's control looping on state set in its ref callbacks; the framework's measures in a layout effect, so the wrapper has no subject.

`@mantine/dates` goes too, and it can go at any time: P78-A found it has zero importers anywhere in `src/`, `packages/`, `e2e/` or the stories, so it is a dependency the tree already does not use. It is excluded from the P78-A lint rule for the same reason, a rule with no subject being noise.

Retarget rather than delete the guards that still describe something true: the style-delivery tests, the P77-F ring walk and the 1.4.11 audit all continue to hold, against framework tokens instead of Mantine variables. Delete only the guards whose subject is gone, such as the `styles`-prop flatness tests, and say so in this document so their absence is not later read as a gap.

### Acceptance criteria

- No `@mantine/*` in `package.json` or in any import, or a written reason and a shrinking allow-list for any residue.
- The P77-A delivery guards, the P77-F ring walk and the 1.4.11 audit all still pass, retargeted.
- Every deleted guard is listed here with why its subject no longer exists.
- Bundle measured before and after, so the change is a number rather than an expectation.

### Validation

- Full suites twice, `npm run build`, `npm run size-check`, and a rebuilt plugin checked on the dev site.

---

## Track P81-F - The size basis

### Problem

Every framework token is a rem value from `_base.json`, and so is every Mantine token, and `rem` resolves against `<html>` however deep the shadow root is. A WordPress theme that sets `html { font-size: 62.5% }` therefore shrinks the whole product to 62.5% of its design size: menus, inputs, the focus ring's reach, the badge glyphs. Measured on 2026-10-25 by mounting the dev page at both roots and reading bounding rectangles: a `Stack` at `lg` went from 20px to 12.5px, a `Group` at `md` from 16 to 10, at `xs` from 10 to 6.25. Nothing sets `--mantine-scale`, and the framework has no scale of its own.

Found while answering P81-A's question about numbers. The designer's reply (`docs/design/correspondences/designer-answers-ui-scale-mapping-2026-10-25.md`, section 1) sets the invariant: one token step is the same physical size on every host, and numbers are read in the same basis as tokens.

### Fix

The provider measures the document's root font size at mount and sets a scale on its scope that brings one step back to design size, and the token sheet multiplies every rem token by it, as Mantine's `rem() * var(--mantine-scale)` does. Until P81-D removes Mantine, the same value goes to `--mantine-scale`, so both libraries keep agreeing (P81-A's pass 1 relies on that). Open points to settle in the track: whether to re-measure when the root changes after mount, and whether the wp-admin apps need it at all. The second was settled on 2026-10-26: wp-admin's root measures 16px, so its scale is 1.

### Implementation (2026-10-25)

**Priority.** The designer called this a shipping defect rather than a sequencing item (`designer-answers-scale-data-2026-10-25.md`, section 1): every install on a theme that sets its root to 62.5% shows the gallery at 62.5% of its design size today. It also cannot move a colour, so it shipped ahead of the rest of the phase.

**The scale is the user's default font size over the root's, not 16 over the root's.** `measureRootScale()` reads a probe at `font-size: medium !important`, which resolves to the browser's default whatever the host's stylesheets say, against `<html>`'s computed size. On a host that leaves the root alone the result is exactly 1, so nothing moves, and a reader who raised their browser's default keeps that preference; only the host's override is cancelled. One measurement per page, shared by every provider through `useRootScale()`, repeated on `resize` (a root that follows a media query) and on `load` (a late stylesheet).

**One multiplier, four routes.** Rem lengths live in four places, and each needed its own route to the same variable:

| Where | Count | Route |
|---|---|---|
| Theme tokens (spacing, radius, type and heading scales, control heights) | every rem the engine emits | `scaleRem` at the end of `generateCssVariables`, so a theme or `defineTheme` override is covered without a list to maintain |
| Stylesheets under `src/` and dockview's | 66 framework, 90 app, 11 dockview | a PostCSS step in `vite.config.ts`; Mantine's sheet is excluded because it already multiplies by `--mantine-scale` |
| Inline styles | 165 literals in 45 files, 4 template strings | `uiRem(n)` from `@/ui`; `packages/shared-ui` cannot import `@/ui`, so its 7 carry the `calc()` literally until batch zero dissolves the package |
| Mantine | its 650 `var(--mantine-scale)` uses, plus the theme's own rems | `theme.scale` in `main.tsx`, and the adapter multiplies the rems it hands Mantine by `--mantine-scale` |

`--mullion-scale` is declared on each scope beside the tokens that read it, in the token sheet. Outside a provider every route falls back to 1, so the wp-admin apps read plain rem, as before, until P81-B gives them a provider; their root size was not measured, and does not need to be until then.

**`scale.ts` now reads numbers as sixteenths of a design rem, and rem strings in the basis.** That was P81-A's open discrepancy, settled by the designer as "read numbers the way Mantine does, because that is the way the tokens are read". A rem inside a string prop (`paddingInline="1rem"`) takes the scale too, so a caller cannot opt a value out of the basis by spelling it.

**How it was verified.** `e2e/size-basis.spec.ts` serves the dev page with `html { font-size: 62.5% }` injected into `<head>`, where a theme's stylesheet puts it, asserts the root really measures 10px, and compares bounding rectangles against a 16px root: the framework showcase in shadow and light mounts (stack and group gaps, button, action icon and chip heights) and the product gallery (Mantine group and stack gaps, button and chip heights). Before the fix it failed on every box, a 36px button measuring 22.5. The first draft of the spec passed before any fix, because an init script sets the font size on a document element the parser then replaces; the root-size assertion is what keeps that from recurring. The chip's height comes from rem literals in `control.css`, and with the PostCSS step removed the two showcase cases fail on it, so the build-time route is proved, not assumed. At a 16px root, two exact `theme-qa` captures against the original "before" set: one matched on all 16, the other differed by 28 pixels at the corners of the open popup in `theme-selector-open-default-dark`, the snapshot already known to flip. Lint, typecheck, the allow-list check, `npm run build`, vitest (278 files) and the full Playwright suite pass. The tests that changed pinned raw rem text and now pin the scaled form: the engine's type-scale tests, the adapter's size tests, the layout and overlay number readings, two `select.css` sheet assertions, the carousel viewport strings, and the showcase's token-to-pixel check, which now reads the rem out of the `calc()`.

**Left for later.** Lengths a user types into the settings in rem (the unit pickers in the Settings panel offer `rem` for radii, heights, spacing and offsets, emitted raw by `toCss()` in `shared-utils`) are content, not tokens, and still resolve against the host's root. Whether they should follow the basis is a question for the designer, filed under Follow-On Candidates.

### Acceptance criteria

- On a page with `html { font-size: 62.5% }`, a token gap, a field's height and the focus ring's reach measure the same as on a 16px root, in both shadow and light mounts.
- A pass-1 inline style (`0.25rem`) and a token gap scale together, so P81-A's numbers stay in the tokens' basis.
- An e2e test mounts at both roots and compares bounding rectangles.

### Validation

- The new e2e test, the full suites, and the exact `theme-qa` diff at a 16px root, which must not move.

---

## Track P81-E - Small defects found during Phase 80's audit

### Problem

The user's partial pass of `ACCESSIBILITY_MANUAL_AUDIT.md` on 2026-10-25, and the work of seeding a site for it, turned up defects in today's product. Each is small. None is a framework defect, so none belonged in Phase 80.

| Defect | What is known |
|---|---|
| **`&` arrives as `&#038;` in interface strings** ("Open Mode &#038; Sizing" in the Settings panel) | Cause found. `class-mullion-embed.php` prints the `window.__MULLION_I18N__` script inline in the shortcode's output, and on a block theme the shortcode block runs before WordPress's `the_content` filters, so `convert_chars` rewrites every bare `&` in it. Confirmed on wordpress.lan's home page. It probably reaches every string with an ampersand, in every locale, and any `&` in the config payload. |
| **The admin menu flickers indefinitely at 320px** | Reported in Brave on Windows with the menu open. Not reproduced in headless Chromium, logged in, menu open or closed: zero DOM mutations over three seconds. The user's screenshot shows a classic vertical scrollbar, which headless Chromium does not draw, so the leading hypothesis is a loop: the open popup toggles the scrollbar, the viewport width changes, the popup repositions, and so on. |
| **NVDA reads list items twice** in the Admin Panel's and the Settings panel's category lists | Observed in NVDA's Speech viewer as two entries per item, the first cut off after its first word. It may be NVDA's own behaviour or our markup; inspect the accessibility tree of both lists first. |
| **Alt text is lost on campaign export and import** | The gallery's alt text is each media item's `caption`, and neither the JSON nor the ZIP export writes it, nor does `Mullion_Campaign_IO::import_entry` read it. A round trip silently drops every image's alt text. |
| **The gallery ignores WordPress's attachment alt text** | Alt is `caption`, falling back to `title`. Alt text set in the Media Library never reaches the gallery. Decide whether an upload's caption defaults from the attachment's alt, or alt becomes its own field. |
| **Most `wp mullion` subcommands are unreachable** | `@subcommand campaign list` and its siblings contain a space, which WP-CLI does not support, so each group collapses to its last registered command. `campaign list`, `archive`, `restore`, `duplicate`, `export` and `media list` cannot be run, and the documented `wp mullion campaign import file.zip` reads the word `import` as the file name. |
| **The Default space's badge reads `{{NAME}} (DEFAULT)`** in wp-admin's Gallery Spaces table | Cause found 2026-10-26. One key, `admin_space_default`, has two meanings: `AdminPanel.tsx:202` uses it as "{{name}} (default)" with a `name`, `SpaceManagementView.tsx:339` as plain "default" without one. The generated catalogue keeps the first, so the badge prints the raw placeholder. Since P60-I. Give the badge its own key. |
| **Three layout faults in the Settings and Admin panels** | The `px` unit slot spills out of its number field (Campaign Viewer, Fullscreen Content Max Width); a wrapped label ("Desktop Image Gallery Adapter") pushes its select out of line with its neighbour in Per-Type Breakpoint Adapters; and `Add Media` is filled and flush, already in P81-B's carried table. |

### Fix

- **The ampersand:** encode the inline payloads with `JSON_HEX_AMP | JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_QUOT`, so they contain nothing a content filter rewrites and no `</script>`. A PHP test renders the shortcode through `the_content` and asserts the string survives.
- **The flicker:** reproduce with classic scrollbars, in Brave or Chrome on Windows, or by forcing them, before changing anything. Then stop the loop, likely with `scrollbar-gutter: stable` or by keeping the popup from changing the document's overflow.
- **The doubled list items:** compare the accessibility tree of both category lists with NVDA's output, and fix our markup if it is the cause; otherwise record it as an NVDA behaviour.
- **Alt text on export and import:** carry `caption` both ways, with a round-trip test.
- **The attachment alt:** a decision for the user, then the change.
- **The CLI:** register each group's commands as real subcommands (a `Mullion_CLI_Campaign` class per group, or the `campaign` command dispatching on its first argument), with a test that runs each documented example.
- **The layout faults:** fix with the P81-B surfaces they sit on, if that batch lands first; otherwise here. **Two of the three were fixed by P81-B's Settings batch (2026-11-03):** the unit slot is a part of the number field and stays inside it, and the adapter grid's selects no longer repeat its headings as visible labels. `Add Media` stays with the Admin panel batch.

### Acceptance criteria

- Every defect in the table is fixed, or decided and recorded, with a test where one can prove it.
- `wp help mullion campaign` lists every campaign command, and each documented example runs.

### Validation

- The new PHP and browser tests, the full suites, and a re-check of the ampersand and the flicker on wordpress.lan.

---

## Follow-On Candidates

| Candidate | Why it is deferred |
|-----------|--------------------|
| Publishing `@mullion/ui` | A product decision, and it converts an internal API into a public commitment. Worth deciding after the framework has shipped in the product, not before. |
| Dropping `@mantine/dates` | Listed in Phase 80's follow-ons; confirm it is genuinely unused before removing. |
| The visitor lightbox, reviewed whole | The designer's request, 2026-10-26: the one surface a site's visitors see, built from `Select` and the dialogs, so it is reviewed once their flips land rather than twice. |
| The media picker's "already added" tile | `MediaLibraryPicker.tsx` fades a tile that is already in the campaign to 50% opacity. It is out of the tab order, so it is not the focus bug rule 16 names, but it is a disabled state drawn with opacity. The designer's answer (2026-10-26) is neither: a photo wants a non-colour mark, a check or an "Added" label on a scrim (rule 15), because opacity on an image is a composite nobody audited. It lands with the media picker's batch. |
| Small field differences left after the fields batch | Mantine's label row is 24.8px at every size because the inherited 16px line box sets it, so an `xs` framework field sits about 3px tighter, which suits the dense panels. The textarea keeps the framework's padding where Mantine's was 4.5 and 5.5px at `xs` and `sm`. The designer accepted both as they are (2026-10-26). ~~The password reveal~~ **done**: eye and eye-off icons, "Show password" with `aria-pressed`, in a 24px target, since a control inside a field has no spacing exception. |
| Clicking a field's section focuses the field | Mantine laid sections over the input with `pointer-events: none`, so clicking a decorative icon focused the field; `SearchableEntityInput` relied on it. The framework's sections sit beside the input, so the click lands on the row. A row-level handler that focuses the input when the click is not on an interactive element would restore it everywhere. |
| A dialog's name includes its header buttons | The Settings drawer and the config editor pass a title that holds their Cancel, Reset and Save buttons, so the dialog, named by its title, reads "Responsive Gallery Config Reset Cancel Apply Gallery Config". It was the same under Mantine. A header slot for actions, beside the title rather than inside it, would leave the name as the title alone. Found 2026-10-26 by the runtime QA's snapshot. |
| User-entered rem lengths and the size basis | P81-F put every rem the product owns on one basis, but a value a user picks in rem in the Settings panel goes out through `toCss()` in `shared-utils` as plain rem and still shrinks with a host's 62.5% root. Whether a user's `1rem` means a design rem is the designer's call; if it does, `toCss()` emits it through the same multiplier. |
| ~~Row-selection keyboard support in `Table`~~ | **Moved into P81-B 2026-10-02.** The gap is `SpaceManagementView`'s `<tr onClick>`, and migrating that screen while keeping it would fail this phase's own per-batch keyboard pass. Only the keyboard fix moved; the screen's wider UX pass stays in FUTURE_TASKS. |

## Implementation Notes

_None yet, phase is Planned._

## Outcome

_Pending._
