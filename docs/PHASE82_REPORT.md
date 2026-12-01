# Phase 82 - Release pipeline hygiene

**Status:** Planned — no code yet. P82-F starts with a letter to the designer.
**Created:** 2026-08-25
**Last updated:** 2026-12-01 (P82-F added at the user's request: campaign status at a glance and filters by status and access, from Phase 81's checks by hand; it needs the designer first). 2026-10-24 (P82-E added at the user's request: adopt the standalone theme package that raftools extracts from `packages/theme-engine`). 2026-10-02 (P82-D added from Phase 80's follow-ons: recover from a stale chunk after a deploy)

### Tracks

| Track | Description | Status | Effort |
|-------|-------------|--------|--------|
| P82-A | Single-source the distribution exclude list — `release.yml`'s inline `zip -x` consumes `.distignore` instead of duplicating it | Planned | Small-Medium |
| P82-B | Add `actionlint` to CI so the four workflow YAMLs are linted, closing Phase 75's "manual review substitutes for tooling" gap | Planned | Small |
| P82-C | Make `mullion_fs()`'s no-op result actually cache — `isset()` is false for `null`, so the credential-less path re-runs on every entitlement check | Planned | Small |
| P82-D | Recover from a stale chunk after a deploy, instead of showing an error to every tab that was open when the release landed | Planned | Small |
| P82-E | Adopt the standalone theme package in place of `packages/theme-engine`, with byte-identical token output on every bundled theme | Planned, blocked on P81-D and on the package's first release | Medium |
| P82-F | Campaign status at a glance (admin-only icons for private, hidden and draft; the Access badge as an icon) and filters by status and access, in the gallery and the Admin panel. **Reach out to the designer first.** | Planned, waits on the designer's answers | Medium |

---

> **Renumbered 2026-08-28.** This phase was Phase 77 until the Phase 76
> retrospective inserted two phases ahead of it: **Phase 77** (architecture
> spikes and hardening) and **Phase 78** (the UI facade). Nothing about the
> scope, tracks or decisions below changed — only the number. The reordering
> was deliberate: the user chose to settle the visual architecture *before*
> release rather than ship on top of it, so pipeline hygiene now runs last,
> immediately ahead of the release itself.

## Rationale

1. **What triggered it.** The [Phase 75 branch review](archive/phases/PHASE75_REPORT.md#branch-review-2026-08-25) left three items with no owner once its own findings were placed into Phase 76. None is blocked on anything: the packaging exclude list is duplicated between `.distignore` and `release.yml` and has already drifted, and Phase 75 shipped ~160 lines of new workflow YAML across `release.yml` and `svn-deploy.yml` with its own validation section conceding *"No `actionlint`/`yamllint` tooling exists in this repo today; out of scope to add it here — manual review plus the local dry-run substitute for automated YAML linting."* The third is a caching bug in the Freemius bootstrap that the review's R3 finding uncovered and then partly masked.

2. **Why they belong together, and why not Phase 76.** Phase 76 is already a container spanning gettext catalogs, listing identity, admin chrome, theme CSS, and a dead script; adding release packaging and CI tooling would make it incoherent rather than merely mixed. A and B share an actual subject — the correctness of the pipeline that produces and ships the two release ZIPs. C is the odd one out by domain (it is PHP, not CI) but belongs by *origin and size*: it is the last unowned item from the same review, it is small, and Phase 76 has no track it fits under. Filing it here beats a `FUTURE_TASKS` entry it would outlive, and beats leaving it in a conversation.

3. **Success.** There is exactly one list of files that do not ship, and both the GitHub Release ZIPs and the WordPress.org SVN package are built from it. A malformed workflow YAML fails a PR instead of a `workflow_dispatch` run. `mullion_fs()` resolves once per request instead of once per entitlement check.

4. **P82-E has a different origin.** On 2026-10-24 the user chose to move the theme engine into its own repository, as one package that Mullion and raftools (a local tool suite) both consume, instead of two copies that drift. raftools extracts and publishes it first. Mullion adopts it here, after Phase 81 has deleted the Mantine adapter, so the extraction never has to carry adapter-only fields. It belongs in this phase because it is a dependency and packaging change, and the acceptance criteria make it invisible to users.

5. **P82-F has a different origin too.** The user's notes on the Hide toggle in Phase 81's second round of checks by hand (2026-12-01) asked for campaign status at a glance and for filters. It is the only user-facing track here: the user placed it in this phase on 2026-12-01, ahead of the release, rather than in `FUTURE_TASKS.md`. It needs the designer before any code.

## Key Decisions

| # | Decision | Resolution |
|---|----------|------------|
| A | Which list is canonical — `.distignore` or the `zip -x` args? | **`.distignore`.** P62-K already designated it canonical, its own header says so, and `10up/action-wordpress-plugin-deploy` honours it natively for the SVN path. The `zip -x` list is the copy, so the copy is what gets eliminated. |
| B | Translate `.distignore` into `zip -x` patterns, or stage the payload and zip the staged tree? | **Decide at implementation; prefer staging.** `.distignore` is gitignore-syntax (comments, blank lines, leading `/` anchoring, directory semantics) and `zip -x` takes glob patterns rooted at the archive path — the translation is the whole difficulty of this track, and getting it subtly wrong ships a file. `rsync -a --exclude-from=` into a staging directory (or building the list from `git ls-files` plus the two gitignored-but-required directories, `vendor/` and `assets/`) sidesteps the translation entirely. Whatever is chosen must be asserted, not assumed — see the acceptance criteria. |
| C | Fix the known drift by hand now, or only via single-sourcing? | **Only via single-sourcing.** Hand-patching `zip -x` to add `phpunit`, `.distignore`, `.DS_Store`, and `Thumbs.db` would close today's gap and leave the mechanism that produced it. The drift is the bug; the four missing entries are the symptom. |
| D | `actionlint` only, or also a markdown link checker? | **`actionlint` only.** Phase 75's Follow-On Candidates row bundles the two, but they are unrelated tools solving unrelated problems, and the link checker has a much worse signal-to-noise profile against ~200 cross-linked docs with historical phase reports that intentionally reference moved paths. Keep the link checker as a Follow-On here rather than pulling it in. |
| E | P82-C: is the missing cache also load-bearing? | **Settle it explicitly, do not just add a cache.** Because `mullion_fs()` re-reads the `mullion_freemius_config` filter on every call, credentials registered *after* the bootstrap call currently start working on the next entitlement check. Caching freezes that. The documented injection paths (a `wp-config.php` constant, or an mu-plugin — both of which load before regular plugins) are unaffected, so the track should cache and say so; but a filter added on `init` or `plugins_loaded` would change behaviour. Name it in the code comment rather than discovering it from a support ticket. |
| F | P82-E: adopt before the first release, or after? | **Before, as a no-op.** The user placed it in this phase. The swap is held to byte-identical CSS variable output on every bundled theme, so users see nothing change. If the package is not ready when A to D are, P82-E moves to the first phase after the release rather than holding the release. |
| G | P82-E: where do the themes live? | **The generic bundled themes ship in the package; the two brand themes stay here.** `Mullion` (`default-dark`) and `Mullion Light` (`default-light`) are this product's identity and register through `src/ui/provider/registry.ts`. The homage themes (Nord, Catppuccin, Tokyo Night and the rest) are useful to any consumer. The catalogue order the WordPress settings field shows must not change. |

## Execution Priority

All six are independent of each other. **P82-B** is the smallest and validates itself on its own PR, so land it first if they are split. **P82-C** touches PHP only and cannot collide with A or B. **P82-D** touches only the front end's loading path and must land before the first public release, since the first release is also the first deploy a real user's open tab will meet. **P82-E** waits on P81-D and on the package's first tagged release; it does not block the release (Key Decision F). **P82-F** starts with the letter to the designer, which can go at once, so the answers are back by the time A to D are done.

---

## Track P82-A - Single-source the distribution exclude list

### Problem

Two lists say what does not ship, and they disagree.

`wp-plugin/mullion-gallery/.distignore` is the canonical one (P62-K), honoured by `10up/action-wordpress-plugin-deploy` for the SVN package. Its own header states the duplication as a temporary condition:

> Canonical exclude list: mirrors the inline `zip -x` excludes in `.github/workflows/release.yml`. **Keep the two in sync until the release workflow consumes this file directly.**

They are not in sync. Measured against the current tree:

| Entry | `.distignore` | `release.yml` `zip -x` | Effect |
|---|---|---|---|
| `phpunit` (the root PHAR) | excluded | **not excluded** | ships if present |
| `.distignore` | excluded | **not excluded** | **currently ships** — it is a tracked file, so both Release ZIPs contain it today |
| `.DS_Store`, `Thumbs.db` | excluded | **not excluded** | ship if present |
| `phpunit/*` | — | excluded | **matches nothing**; `phpunit` is a file, not a directory |
| `admin/` | **neither** | **neither** | 1.1 MB of stale pre-rebrand build output ships from any tree that has it |

Both ZIPs are built by the same `zip -x` block (P75-B copied it verbatim for the lite channel), so every divergence applies to the premium *and* the WordPress.org-bound artifact.

Severity today is low and worth stating honestly: `phpunit` and `admin/build/` are gitignored, so a CI run from a fresh checkout never sees them and the released ZIPs are clean of both. `.distignore` is the one that actually ships. The exposure is a **manual** package built from a working tree — precisely the path `PACKAGING_RELEASE.md` documents, whose zip snippet P75-C copied from `release.yml` and which therefore inherits every gap above.

P75-B saw the `phpunit` half and scoped it out (*"P75-C can call it out; this track does not retune the exclude list"*), and P75-C did document it. Documenting a drift is not fixing the mechanism that produces it.

### Fix

- Make `release.yml` derive its exclusions from `wp-plugin/mullion-gallery/.distignore` rather than restating them. Prefer staging the payload (`rsync -a --exclude-from=…` into a scratch directory, then `zip -r` that tree) over translating gitignore syntax into `zip -x` globs — see Key Decision B.
- Add `admin/` to `.distignore`. Nothing in the repo produces it: `vite.config.ts` writes `dist/`, `copy-wp-assets.js` copies into `assets/`, no PHP references the path, and `git ls-files` shows zero tracked files under it. It is a leftover from a pre-Vite admin bundle.
- Delete the orphan `'wp-plugin/mullion-gallery/admin/build/**'` ignore entry from `eslint.config.js` (line ~29) in the same change — it exists only to ignore output nothing generates.
- Update `PACKAGING_RELEASE.md`'s manual-zip section to point at the single source instead of carrying a third copy of the list, and drop the `phpunit`-drift caveat P75-C added, which this track resolves.

### Acceptance criteria

- `release.yml` contains no literal list of excluded paths; changing `.distignore` alone changes what both ZIPs contain.
- **Asserted, not assumed:** a workflow step fails the run if the packaged tree contains any path `.distignore` excludes. A three-line `unzip -l | grep` guard over the produced archive is enough, and it is what makes Key Decision B safe to get wrong once.
- Neither ZIP contains `.distignore`, `phpunit`, `admin/`, `.DS_Store`, or `Thumbs.db`.
- Both ZIPs still contain `mullion-gallery.php`, `includes/`, `assets/` (with `mullion-edition.json`), `vendor/freemius/wordpress-sdk`, `languages/`, and `readme.txt` — the P75-B list.
- The lite ZIP's file set differs from the premium ZIP's only in `assets/`, as P75-B verified (3234 vs 3232 files).
- `eslint.config.js` has no ignore entry for a directory the build does not produce.

### Validation

- Local dry-run mirroring P75-B's: build premium, package, build lite, package, `unzip -l` both, diff the file lists. P75-B's numbers are the baseline to compare against.
- `10up/action-wordpress-plugin-deploy` already honours `.distignore` for SVN, so after this track the GitHub ZIP and the SVN payload should have **identical** file sets. Diffing them is the strongest single check available and did not previously pass.
- The new in-workflow guard, exercised by deliberately un-excluding one entry and confirming the run fails.

---

## Track P82-B - Lint the workflow YAML

### Problem

The repo has four workflows — `ci.yml`, `e2e.yml`, `release.yml`, `svn-deploy.yml` — and no tooling that reads them. Phase 75 added roughly 160 lines to two of them (dual-channel packaging, the lite-ZIP download path, two embedded `node -e` marker assertions) and recorded the gap in its own validation section:

> No `actionlint`/`yamllint` tooling exists in this repo today; out of scope to add it here — manual review plus the local dry-run substitute for automated YAML linting.

That was the right call for a track already changing packaging behaviour, but the substitute is weak in a specific way: `release.yml` and `svn-deploy.yml` are `workflow_dispatch`-only, so a syntax error, a bad `steps.<id>.outputs` reference, or a shell quoting mistake surfaces during an actual release attempt rather than on the PR that introduced it. `ci.yml` at least runs on every push; the two release workflows have no such feedback.

P75-B's own Implementation Notes name step ordering as the genuine footgun in the new YAML ("a future reorder that runs the free build before the premium zip would silently ship a stripped-down 'premium' ZIP"). `actionlint` does not catch that specific hazard — no linter would — but it does catch the class of mistake that would otherwise be found by a failed release: undefined outputs, invalid `if:` expressions, unknown context fields, and, via its bundled `shellcheck` pass, quoting bugs in `run:` blocks.

### Fix

- Add an `actionlint` step to `ci.yml`. It fits naturally in the existing `lint-typecheck` job rather than as a new job — no extra runner, and workflow YAML is lint, not test.
- Pin the action or the binary version, consistent with how the repo pins `actions/*` and `10up/*`.
- Fix whatever the first run reports. Expect noise from the `node -e` heredocs P75-B embedded in `run:` blocks; if `shellcheck` objects to those specifically, prefer extracting them to a small script under `scripts/` over adding a blanket disable — a real script is testable and the inline version is duplicated across `release.yml` and `svn-deploy.yml` today.

### Acceptance criteria

- `actionlint` runs on every PR and fails the build on a workflow error.
- All four existing workflows pass with no suppressions, or each suppression carries an inline comment saying why.
- The duplicated inline edition-marker assertion is either extracted to one script used by both workflows, or explicitly kept inline with a reason.

### Validation

- The PR that adds it is its own test: it must pass against the current four workflows.
- Deliberately break a `steps.<id>.outputs` reference in a scratch commit and confirm CI fails.

---

## Track P82-C - Make the Freemius bootstrap's no-op result actually cache

### Problem

`mullion_fs()` memoizes through a global guarded by `isset()`:

```php
function mullion_fs() {
    global $mullion_fs;

    if (isset($mullion_fs)) {
        return $mullion_fs;
    }
    …
    if (empty($config['id']) || empty($config['public_key'])) {
        $mullion_fs = null;
        return null;
    }
```

`isset()` is `false` for `null`. The credential-less path assigns `null` and then can never short-circuit on it, so the guard is dead precisely in the state every install is in today, and the state Phase 62 designed for (*"with no Freemius credentials configured, `mullion_fs()` returns null and every check below falls back to the `mullion_license_is_pro` filter"*).

Every call therefore re-runs the body: an `apply_filters('mullion_freemius_config', …)` dispatch with whatever callbacks are hooked, the config array construction, and two `empty()` checks. Callers are `Mullion_License::is_sdk_active()` → `can_use_premium_code()` → `can_use_feature()`, reached from `class-mullion-embed.php:85` (once per rendered embed) and `class-mullion-layout-templates.php:562,565` (twice per template write).

Found during the [Phase 75 branch review](archive/phases/PHASE75_REPORT.md#branch-review-2026-08-25). Finding R3 fixed the expensive half — P75-A had added a marker file read inside that body, so the missing cache meant an `is_readable()` + `file_get_contents()` + `json_decode()` per entitlement check — by memoizing `mullion_is_premium_package()` per resolved path. That was the right scope for a review pass, but it also **masked the underlying bug**: the remaining per-call work is now cheap enough that nothing will ever prompt a second look. This track is the reason it does not get forgotten.

### Fix

Distinguish "not yet resolved" from "resolved to `null`" with a function-static flag, keeping the global for Freemius's own convention:

```php
function mullion_fs() {
    global $mullion_fs;
    static $resolved = false;

    if ($resolved) {
        return $mullion_fs;
    }
    …
```

set `$resolved = true` on **every** return path, and document the late-registration consequence from Key Decision E on the static.

Nothing else in the plugin reads `global $mullion_fs` (grep confirms the only occurrence is this function's own declaration), so the change is local. `Mullion_License_Test::test_get_config_from_filter` adds a `mullion_freemius_config` filter but reaches it through `Mullion_License::get_config()`, not `mullion_fs()`, so it is unaffected — verify that rather than assume it, since it is the one test in the suite that could plausibly break.

### Acceptance criteria

- `mullion_fs()` executes its body at most once per request in the credential-less state; a second call returns the cached `null` without re-running `apply_filters`.
- `Mullion_License::can_use_premium_code()` / `can_use_feature()` behaviour is unchanged in both the unlicensed default and under `add_filter('mullion_license_is_pro', '__return_true')`.
- The code says, at the cache, what happens to credentials registered after bootstrap.
- Full PHPUnit suite green (1312 tests as of Phase 75), `Mullion_License_Test` in particular.

### Validation

- `php -l` on `mullion-gallery.php`.
- wp-env PHPUnit: `Mullion_License_Test`, `Mullion_Package_Edition_Test`, `Mullion_Layout_Templates_Test` (the licence-gate consumer), then the full suite.
- A throwaway assertion that the body runs once — e.g. a counter on the `mullion_freemius_config` filter, called twice, expecting one dispatch. It fails against the current implementation, which is what makes it worth writing.

---

## Track P82-D - Recover from a stale chunk after a deploy

### Problem

Found 2026-09-14 during Phase 80 testing, filed in that phase's follow-ons as a FUTURE_TASKS entry and never actually written there; placed here on 2026-10-02.

A tab that was open before a deploy holds the previous build's entry bundle. When the user then opens something loaded lazily, the entry asks for a hashed chunk that the new build has deleted, the import rejects, and the error boundary shows "Something went wrong" over an "error loading dynamically imported module" message. The deployed build was verified self-consistent and the service worker correctly declines to cache hashed assets, so nothing is broken on the server: the client is simply stale, and a reload fixes it.

It reaches every lazy boundary: `AdminPanel` and `SettingsPanel` in `App.tsx`, `CampaignViewer` in `CardGallery.tsx`, the gallery config editor in two places, `ArchiveCompanyModal`, and the two wp-admin apps `main.tsx` imports dynamically. Nothing in `src/` handles a failed dynamic import today.

It belongs in this phase because it is about what a release does to a running client, and because the first public release is the first time a stranger's open tab meets a deploy.

### Fix

Catch the failure where it happens and reload the page once before showing an error. Vite fires `vite:preloadError` on `window` when a chunk's preload fails, and the import itself rejects when the chunk is gone; handle both. Guard the reload with a flag in `sessionStorage` so a chunk that is genuinely missing after a reload falls through to the error boundary instead of looping.

One constraint is specific to this product: a reload discards whatever is on screen. The Settings panel and the Layout Builder already autosave drafts and offer to restore them, so a reload there loses nothing; anything else that holds unsaved input when it triggers a lazy import should be checked before the reload is made unconditional.

### Acceptance criteria

- With the entry bundle from one build and the chunks of the next, opening a lazily loaded panel reloads the page once and the panel opens.
- If the chunk is still missing after that reload, the error boundary shows, and the page does not reload again.
- Both failure paths are covered: the preload event and the rejected import.

### Validation

- A browser test that serves a fresh entry, deletes or renames a chunk, and opens a lazy panel, asserting one reload and then success; and the same with the chunk kept missing, asserting the error boundary and no second reload.
- A manual check on the dev site: deploy twice with a tab left open in between.

---

## Track P82-E - Adopt the standalone theme package

### Problem

`packages/theme-engine` has been framework-neutral since P51-L: theme definitions, the OKLCH colour generator, validation, the contrast audits, the component-token tier and the CSS variable emitter, with `chroma-js` as its only outside dependency. raftools needs the same engine for its own theming (light, dark and black modes, a user-chosen accent, density). On 2026-10-24 the user chose one standalone package for both projects over a second copy.

raftools extracts the package in its Phase 08, starting from this directory as it stands when Phase 81 closes. Two copies would drift: a derivation fix such as P80-G's elevation ladder would land in one product and not the other. The extraction drops the definition fields that only the Mantine adapter reads (`components` and the `dark` tuple), which is why adoption waits for P81-D. Everything else, including the ten-step ramp and the `--mullion` prefix as a parameter, is carried unchanged.

### Fix

- Replace `packages/theme-engine` with the package as a dependency pinned to an exact version or tag.
- Repoint the three places that resolve the engine from source today: the `@mullion/theme-engine` alias in `vite.config.ts`, the path mapping in `tsconfig.json`, and the coverage `include` in `vite.config.ts`'s test block. The nine source files that import `@mullion/theme-engine` change only their import specifier, and only if the package's name differs.
- Repoint `scripts/theme-catalog.mjs` and `scripts/validate-themes.mjs`, which read `packages/theme-engine/src/definitions/` directly. Retire `validate-themes.mjs` if the package's own validation covers what it checks.
- Move the two brand themes out of the package's definitions into this repo, registered through the registry (Key Decision G).
- Delete `packages/theme-engine` and its workspace entry. The engine's own tests (validation, colour generation, both contrast audits) live in the package; this repo keeps the tests for its registry, provider and token sheet. `@mullion/shared-utils` keeps its sanitisers for its other users.
- **Then, once the package is integrated, settle P80-G's open lift-branch item** (filed in the PHASE80 report's P80-G reversal note, 2026-10-07). When a dark theme has no rung ΔE00 2.0 above `surface`, `resolveElevation()` lifts `surfaceRaised` (`liftRaised()`), but keeps the theme's authored `surface2` and `surface3` instead of re-deriving them from the lifted ground. The designer assumed they are re-derived, which is consistent with the reversal. Make the change in the package with a test for that branch, then archive `COLOR-SPEC.md` and add *authored* `surface3` and the re-derivation to the engineering note under rule 13. No bundled theme takes the branch, so no bundled theme's output moves; that is part of the check.

### Acceptance criteria

- For every bundled theme, `generateCssVariables` with the `--mullion` prefix gives byte-identical output before and after the swap. The output is captured as a fixture on the commit before the swap.
- The theme-qa baselines and `e2e/ui-showcase.spec.ts`'s contrast measurements pass unchanged on every bundled theme.
- The generated catalogue the WordPress settings field reads lists the same themes in the same order.
- No path under `packages/theme-engine` remains, and nothing outside archived docs refers to one.
- `tsc -b`, ESLint, Vitest with the coverage thresholds, and the e2e suite pass.
- The lift branch re-derives `surface2` and `surface3` from the lifted ground, proved by a test on a theme with no rung of its own, and the CSS variable fixture is still byte-identical for every bundled theme afterwards.

### Validation

- Diff the captured CSS variable fixture for all bundled themes against the post-swap output.
- Run the theme-qa and showcase e2e suites.
- Package both release ZIPs as in P82-A's dry run and confirm the file sets are unchanged: the engine is bundled into the built assets, and no package sources or `node_modules` ship.

---

## Track P82-F - Campaign status at a glance, and filters by status and access

> **Reminder: reach out to the designer before any code.** Write to them with the three questions under "First, the designer" below, attaching captures of today's cards (signed in and signed out), the Admin panel's campaign list, and the gallery's search and sort bar. Nothing here is built until their answers are in.

### Problem

From the user's notes on the Hide toggle (P81-I's I21), checked by hand on 2026-12-01 (Phase 81's S2-R sitting, filed as H1, H3 and H4 in `testing/PHASE81_MANUAL_QA_FOLLOWUP.md`). The toggle works, but an admin cannot tell, without opening a campaign, which campaigns are private, hidden or drafts: not on the gallery's cards, and not in the Admin panel's campaign list. The list sorts but does not filter, and a space may hold hundreds of campaigns. The user: "Say an admin wants to see only the private ones, or only the active ones, or only the hidden ones, or only active + hidden. We don't have any ability to do that."

### First, the designer

1. **H1, the cards.** Small, unobtrusive icons, not badges, on the gallery's cards for private, hidden and draft, seen only by admins. Which glyphs, where on the card, and in which ink? And the "Access" badge (`CampaignCard.tsx`), which visitors see too: the user suggests its icon alone, with its words in a tooltip. Does the designer agree, and how is it named for a screen reader?
2. **H3, the Admin panel's list.** The same at a glance in the Campaigns table and its phone cards: a column, or the same icons beside the title?
3. **H4, filters.** Where filters sit in the Admin panel's list and in the gallery's admin view, and how they combine: status (active, draft, archived) and access (public, private, hidden), with several chosen at once ("active and hidden"). Chips, a menu of checkable items, or something else, and how the active filters show and clear.

### Fix

As the designer answers. The fields exist already: a campaign's `status`, `visibility` and `hidden` (the Hide flag) are on its type, so H1 and H3 should be presentation; check that each list's payload carries `hidden` before relying on it. H4 filters the lists the Admin panel and the gallery already hold; whether the server filters too, for a space with hundreds of campaigns, is settled with the list's paging when the UX is.

**Files, as far as known:** `src/components/CampaignGallery/CampaignCard.tsx` (the cards and the Access badge), `src/components/Admin/CampaignsTab.tsx` (the Admin panel's list), the gallery's search and sort bar in `src/components/CampaignGallery/CardGallery.tsx`, and `src/components/Campaign/UnifiedCampaignModal.tsx` for the Hide toggle's wording if it changes.

### Acceptance criteria

- The designer's answers to the three questions are recorded here, with the letter's date.
- Signed in as an admin, each card that is private, hidden or a draft shows its icon, each named for a screen reader; a visitor sees none of them.
- The Admin panel's list shows the same at a glance, on desktop and on a phone.
- An admin can filter both lists by status and by access, several at once, and see and clear the filters in force.

### Validation

- Unit tests for each icon's presence and name, by role (admin and visitor), and for the filters' combinations.
- A browser test on the dev site's fixtures: a private, a hidden and a draft campaign, each shown and filtered as expected.
- The designer's review of captures on a light and a dark theme.

---

## Follow-On Candidates

| Candidate | Why it is deferred |
|-----------|--------------------|
| Automated markdown link-checking across `docs/` | Different tool, different problem, much worse signal-to-noise (see Key Decision D). ~200 cross-linked docs, and the archived phase reports deliberately reference paths that have since moved — a naive checker would report those as errors forever. Needs an ignore policy designed first. |
| `yamllint` in addition to `actionlint` | `actionlint` already covers GitHub Actions schema plus shell. Generic YAML style linting on four files is not worth a second tool. |
| Have `10up/action-wordpress-plugin-deploy` build the GitHub ZIP too (`generate-zip: true`) | Would collapse the two packaging paths into one by construction rather than by shared config. Larger change to the release flow than P82-A, and it would move ZIP naming out of `release.yml` where P75 Key Decision F put it. Worth revisiting only if P82-A's staging approach proves awkward. |

## Implementation Notes

Not started. A, B and C are the residue of the [Phase 75 branch review](archive/phases/PHASE75_REPORT.md#branch-review-2026-08-25) after its findings were placed into Phase 76: the items that were not blocked on a human gate and had nowhere else to go. With P82-C filed, every item that review surfaced has an owner. P82-D came later, from Phase 80's follow-ons (2026-10-02). P82-E was added on 2026-10-24 from raftools' planning, where the standalone theme package is created. P82-F was added on 2026-12-01 from Phase 81's checks by hand, at the user's request; it waits on the designer.

## Outcome

**Planned.** No track blocks a release. P82-A closes a correctness gap that currently only bites a manual packager, and removes the mechanism that produced it; P82-B replaces "manual review substitutes for tooling" with tooling; P82-C makes a cache that never fired actually fire, and settles whether late-registered credentials are a supported path or an accident. P82-E replaces an in-repo copy of the theme engine with the shared package, without changing a single emitted token.
