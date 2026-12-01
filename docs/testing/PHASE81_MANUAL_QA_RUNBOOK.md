# Phase 81: manual checks

**Companion to** [PHASE81_REPORT.md](../PHASE81_REPORT.md). The report says what each batch changed and why; this file lists what has to be checked by hand, because the automated suites cannot reach it: a real WordPress theme around the gallery, a screen reader's actual output, a touch screen, a connection that is really slow, and desktop Chrome with a window.

**How it grows.** Each batch adds its checks here when it lands, in the same commit as its report section. A check names the batch it came from, so its rationale can be found in the report.

**Recording a result.** Set the status to ✔ (passed) or ✘ (failed), with the date and the build or commit checked. A failure gets a line under the check saying what was seen; it is then filed in the report's carried table, or in `FUTURE_TASKS.md` if it belongs to no batch.

---

## Setup

| Need | How |
|---|---|
| The dev site | A build of this branch, deployed to the local WordPress (the `/see-wp` skill locates it). Checks marked "real theme" need it rather than the Vite dev server, which has no WordPress styles around the gallery. |
| A page with two galleries | A page holding two `[mullion-gallery]` shortcodes, for different spaces. |
| An admin | Signed in as an administrator. |
| A slow connection | Chrome DevTools, Network, a custom throttling profile with an upload of about 50 kbit/s, so a few megabytes of photos take a minute. "Offline" in the same menu drops the connection. |
| A screen reader | NVDA with Firefox or Chrome on Windows. VoiceOver on macOS or iOS where a check says so. |
| A touch screen | A phone or tablet on the dev site, or a touch laptop. Chrome's device emulation is not a substitute: it fakes the pointer type, not the gestures. |
| Real Chrome | Desktop Chrome in a normal window. The browser suites run headless, which shows no permission bubbles. |

The gallery mounts in a shadow root, so its styles are not in `document.styleSheets`; see §0 of [ACCESSIBILITY_MANUAL_AUDIT.md](../guides/ACCESSIBILITY_MANUAL_AUDIT.md) before inspecting anything.

### What a browser checks on the dev site

Much of a check here can be run by a browser against the dev site itself, in its real theme, so a person is left with what only a person can do: hear a screen reader, use a touch screen, look. `e2e-devsite/` holds those parts (P81-B, "The runbook on the dev site"). It is not part of `npm run test:e2e`; it needs a build deployed to the dev site.

```bash
export MULLION_DEVSITE_USER=... MULLION_DEVSITE_PASSWORD=... MULLION_DEVSITE_WP_PATH=...   # the /see-wp skill has them
export DEVSITE_OUT=~/projects/mullion-gallery-work/research/p81b-devsite/shots            # screenshots for review
npx playwright test -c playwright.devsite.config.ts                       # every check, Chromium
npx playwright test -c playwright.devsite.config.ts --project=firefox     # LD4's second browser (D2)
```

Run it in parts (a spec or two at a time) after a deploy has warmed the site: one long run straight after a deploy timed out a few checks that each passed alone (2026-11-08). It makes its own test data once and reuses it: pages titled "Mullion QA: ...", campaigns of the same name, the "Mullion QA Archive" space, a layout template, and two users, `mullion-qa-editor` (granted that space) and `mullion-qa-editor-no-grant`, whose passwords it resets on every run. Whatever a check changes (the settings, a space's overrides, the template) it puts back exactly. A check's status below says which part the browser settled; the rest of the check is still a person's.

---

## Status

**The sittings by hand (2026-11).** "By hand" below is the user, working through [PHASE81_MANUAL_QA_CHECKLIST.md](PHASE81_MANUAL_QA_CHECKLIST.md) on build ba4517b5; the item in brackets holds their notes. Sitting 1 (NVDA) and Sitting 3 (Chrome and Brave) recorded no date and fall between 2026-11-16 and 2026-11-30; Sitting 2 (touch) was 2026-11-22; Sittings 4 and 5, 2026-11-30. Two faults of the dev site, not of the product, stopped a dozen items, which stay Open to redo: Pro was off for every sitting (the fake licence still hooked the filter's name from before P74-H), and from 2026-11-27 no upload could be written (an Apache update made the home folder read-only to the web server). The checklist's "Before any sitting" now checks both.

| ID | Check | From | Status |
|---|---|---|---|
| AC1 | A screen reader announces a select's active option on the shadow-mounted gallery | Acceptance criteria | ✔ by hand, NVDA (R1) |
| AC2 | The "Template updated in another tab" warning stays until it is dismissed | Acceptance criteria | ✔ 2026-11-08, build 3a4a7d02, by the browser (`builder.spec.ts`): still up after 12 seconds, gone on its close |
| AC3 | On a page with two galleries, one toast and one confirm dialog | Acceptance criteria | ✔ 2026-11-08, build a03a0800, by the browser (`two-galleries.spec.ts`): one question, Restore restores once, one toast. Failed first on build 3a4a7d02 (below) |
| WP1 | The wp-admin apps: dialogs, drawers and selects, with WordPress's styles present | P77-B's pass, criterion C10 | ✔ 2026-11-08, build eff93815, by the browser (`wp-admin.spec.ts`) on Gallery Spaces and the Asset Library, after P81-H. Failed first on build 3a4a7d02 (below) |
| AB1 | Two galleries on one page in a real theme: one Admin button and the skip link | Auth bar follow-up | ✔ 2026-11-08, build 3a4a7d02, by the browser (`two-galleries.spec.ts`), every part |
| AB2 | A screen reader on the Admin menu's "Signed in as" line and its space items | Auth bar follow-up | ✘ by hand, NVDA (R3): "Signed in as" is not read when the menu opens (below). The space items and Sign out ✔; After P81-I (I1): ✔ 2026-12-01, build c0ee0bdd, by hand, NVDA (S2-R): "Signed in as" read as the menu's description |
| ST1 | The Settings panel in a real theme, at desktop and phone widths | Settings batch | ✔ 2026-11-08, build a03a0800, by the browser (`settings-walk.spec.ts`) at both widths: nothing cut off, no sideways scroll, every ring inside its clip. Failed first on build 3a4a7d02 (below); the phone header with a change is with the designer; on the review sheet, build ba4517b5, by hand 2026-11-30 (S2): every tab ✔ at both widths, but the foot of the "g" in the header's Save Changes is cut ✘ (below) |
| ST2 | A screen reader on the unit list | Settings batch | ✔ by hand, NVDA (R2) |
| TY1 | The Typography panel with a saved theme and with none | Settings follow-up | ✔ 2026-11-30, by hand (M1) |
| TY2 | A screen reader on an element's "N set" count and its Reset | Settings follow-up | ✘ by hand, NVDA (R4): the header is not read with "2 set" (below). Reset ✔; After P81-I (I2): ✔ 2026-12-01, build c0ee0bdd, by hand, NVDA (S2-R) |
| TY3 | A touch screen: a vertical swipe on a number label scrolls, a sideways drag changes the value | Settings and Typography follow-ups | ✔ 2026-11-22, by hand on a phone (T1) |
| TY4 | Real Chrome: a click on a number label shows no "Press Esc" bubble | Typography follow-up | ✔ by hand in Chrome (C1) |
| TY5 | The viewer's cover with real photos: the photo whole, title and date below it on surface | Third and fourth Typography batches | ✔ 2026-11-08, build 1f951631: the designer, from the review sheets on four themes |
| TY6 | A screen reader on the badges' note under Color | Third Typography batch | ✘ by hand, NVDA (R5): the note is not read, on either field (below); After P81-I (I3): ✔ 2026-12-01, build c0ee0bdd, by hand, NVDA (S2-R), on both fields |
| TY7 | The three gear popovers: the typography closed under its row, fields one a row, clear of the bar | Third and fourth Typography batches | ✔ by hand: the popovers 2026-11-30 (M2), and Reset's name with NVDA (R6) |
| TY8 | A placeholder converts when its field's unit changes, in Settings and a popover | Fourth Typography batch | Settings half ✔ 2026-11-08, build 3a4a7d02, by the browser (`typography.spec.ts`); the gear popover half Open; the gear popover half ✔ 2026-11-30, by hand (M3) |
| TY9 | A screen reader on the custom-gallery icon's name, with its parentheses | Fourth Typography follow-up | ✘ by hand, NVDA (R7): the icon is never named, and hovering it shows no tooltip, in the row or on the card (below); After P81-I (I4): ✔ 2026-12-01, build c0ee0bdd, by hand, NVDA (S2-R). Nothing on screen shows where browse mode reads: that is NVDA's own cursor, which a page cannot see (the follow-up checklist's F9) |
| UP1 | Each upload dialog when the connection really drops | Upload dialogs batch | The row's Add media ✔ 2026-11-08, build 3a4a7d02, by the browser (`uploads.spec.ts`); the other three dialogs Open. Not run by hand (M4): the dev site could not write uploads from 2026-11-27 |
| UP2 | Each upload dialog closed mid-upload over a slow connection | Upload follow-up | Open: not run (M5); the dev site could not write uploads from 2026-11-27 |
| UP3 | A screen reader on the reason line and the toast's Open | Upload dialogs and follow-up | Open, to redo once uploads work (R8). Seen: no reason line and no Retry, and the toast's Open many Tab presses away (below); After P81-I (I5): ✔ 2026-12-01, build c0ee0bdd, by hand, NVDA (S2-R): the reason line, and the toast reached with F6 |
| AP1 | A kept upload list stays with its campaign, in all four places | Admin panel batch | Open: not run (M6); the dev site could not write uploads from 2026-11-27 |
| AP2 | Keyboard and screen reader on a campaign row's Edit and More actions | Admin panel batch | ✔ by hand, NVDA (R9); the ZIP export works since I22 and I27 (checked by WP-CLI, below); its spinner and disabled item to check by hand; The spinner and the unavailable item by hand: the export finished too fast to check (S2-R); redo with Slow 3G (the follow-up checklist's N1) |
| AP3 | Dialogs are announced by their title alone | Admin panel batch | ✘ by hand, NVDA (R10): each of the four dialogs is read with its whole content (below); After P81-I (I6), 2026-12-01, build c0ee0bdd, by hand, NVDA (S2-R): Keyboard Shortcuts still reads its tables whole, and its two header buttons twice. The user's decision (D2): the whole reading stays, the doubled buttons are a fault (P81-L) |
| AP4 | The campaign list on a phone | Admin panel batch | Layout ✔ 2026-11-08, build 3a4a7d02, by the browser (`admin.spec.ts`); tapping on a real phone Open; tapping ✔ 2026-11-22, by hand on a phone (T2) |
| AP5 | The gallery config editor asks before discarding a change | Admin panel follow-up | ✔ 2026-11-08, build 3a4a7d02, by the browser (`admin.spec.ts`); its other answer reads "Cancel", not "Keep editing" (see the check) |
| AP6 | The four dialog headers and the row menu on a phone and with a screen reader | Admin panel follow-up | The reader half ✔ by hand, NVDA (R11); the phone's headers ✔ 2026-11-22 (T3; the phone offers no Keyboard Shortcuts); the row menu on a phone Open, since the viewer's menu was checked in its place (below) |
| BC1 | The builder's chrome at every zoom, with a mouse and on a touch screen | Builder batch, part 1 | Mouse ✔ 2026-11-30, by hand (M8); touch Open: the checklist asked for zoom buttons the footer does not have (T4), to redo with a pinch |
| BC2 | Resizing and rotating a slot from its screen-sized handles | Builder batch, part 1 | ✘ by hand (M9, T5): with a mouse the handles ✔ at every zoom, but the live size readout shows only from about 155% and half cut off; on a touch screen a corner drag does not resize (below) |
| BC3 | What the builder draws over the artboard, on light and dark layouts and over photos | Builder batch, part 2 | Open: not run (M10, R14). Pro was off, uploads failed, and the checklist pointed to the wrong place for the background |
| BP1 | The properties panel's levels, names and focus grid, by keyboard and with a screen reader | Builder batch 2 | Open: not run (R12), Pro was off on the dev site; 2026-12-01 (S2-R): not run, as R12's steps were out of date; rewritten as the follow-up checklist's N3 |
| BP2 | Dragging the panel's number labels and letters, with a mouse and on a touch screen | Builder batch 2 | Open: not run (M11, T6), Pro was off on the dev site |
| BF1 | The header's unsaved dot and the history list, with a screen reader | Builder batch 3a | ✘ by hand, NVDA (R13): the dot is read as "unsaved" only, and one undo removes an auto-filled slot whole (below); 2026-12-01, build c0ee0bdd, by hand, NVDA (S2-R) ✘: "Unsaved" is not read with the name, and the first undo after a double-click add moves the layer (both P81-L) |
| BF2 | Choosing a slot's media from its Media row, by keyboard and with a screen reader | Builder batch 3b | ✘ by hand, NVDA (R14): the Media row's button is read as "Open Dialog" and the file names (below); the rest not run (M12), uploads failed; 2026-12-01 (S2-R): not run, as the Media row's Choose was not found; the follow-up checklist's N5 says where it is |
| BF3 | The footer, View's checkable items and Fit's names, with a screen reader and on a narrow window | Builder batch 3c | The reader half ✔ by hand, NVDA (R15); the rest Open (M13), Pro was off on the dev site |
| BF4 | Align and distribute in Edit and on the toolbar, with a screen reader; snap's sensitivity while snap is off | Builder batch 3c, the designer's answers | Mouse ✔ 2026-11-30, by hand (M14); the reader half ✘ (R16): with Snap off the slider's value is not read, and a click on it reads the whole footer (below); The reader half, after P81-I (I15): ✔ 2026-12-01, build c0ee0bdd, by hand, NVDA (S2-R) |
| BF5 | The Layers treegrid and the dock's tablists with a screen reader, and a row's actions on touch | Builder batch 3d | Touch ✔ 2026-11-22, by hand (T7); the reader half and the mouse ✘ (R17, M15): Right Arrow on the group's row does not reach its buttons, and the rows' options menus chase the pointer (below); The reader half, after P81-I (I16): ✔ 2026-12-01, build c0ee0bdd, by hand, NVDA (S2-R); the mouse Open (the follow-up checklist's C3) |
| BF6 | Guides by keyboard with a screen reader, and the focus ring along a guide on a light and a dark layout | Builder batch 3d, the Layers answers | The reader half ✔ by hand, NVDA (R18), with a follow-up on its key hints (below); the ring on a light and a dark layout Open (M16), the checklist pointed to the wrong place for the background; The key hints, after P81-I (I18): ✔ 2026-12-01, build c0ee0bdd, by hand, NVDA (S2-R); the ring on light and dark Open (C4) |
| FB1 | The gallery's fallback image on the real site, on a light and a dark theme | The fallback image row | Open: not run (M7); the dev site could not write uploads from 2026-11-27 |
| IR1 | The viewer's slides follow the site's Image Border Radius, and the picker's thumbnails | The image-radius row | Slides and thumbnails ✔ 2026-11-08, build 3a4a7d02, by the browser (`viewer.spec.ts`); the cover's corners are on the review sheet; the cover's corners ✔ 2026-11-30, by hand from the review sheet on four themes, build ba4517b5 (S1) |
| SP1 | Choosing a space by keyboard on the wp-admin Spaces page, with a screen reader | The Spaces row | ✔ by hand, NVDA (R19) |
| SP2 | Archiving and restoring a space on the real site, as a system admin and as a granted editor | The Spaces answers | ✔ 2026-11-08, build 3a4a7d02, by the browser (`spaces.spec.ts`), every part |
| LD1 | The surfaces moved onto the ladder, on a light theme and a dark one, in a real theme | The ladder row | ✔ 2026-11-08, build 1f951631: the designer, from the review sheets on four themes |
| LD2 | Floating edges, the drop zone, the request panel, the adapter list and the auth bar's buttons, after the designer's answers | The ladder answers | ✔ 2026-11-08, build 1f951631: the designer, from the review sheets on four themes |
| LD3 | A settings save keeps a value this build does not know | The ladder answers | ✔ 2026-11-08, build 3a4a7d02, by the browser (`settings.spec.ts`) |
| LD4 | The neutral light button on three themes, and a locked card's request form in a second browser | The rule 28 answers | Chrome ✔ 2026-11-08, build 1f951631: the designer, from the review sheets; the locked card in Firefox and the reader half Open. By hand (R20, R21): a signed-out visitor is not sent private campaigns, so neither part could run; the user's decision of 2026-11-30 changes that (below); After P81-I (I21): the reader half ✔ 2026-12-01, build c0ee0bdd, by hand, NVDA (S2-R), and the locked card in Firefox ✔ the same sitting; the Hide toggle ✔ too |
| G1 | A setting from a newer version survives a save on the dev site | P81-G | ✔ 2026-11-08, build a03a0800, by the browser (`settings.spec.ts`), the panel and the classic page. Failed first on build 3a4a7d02 (below) |
| E1 | Why NVDA reads each item twice in the Admin and Settings category lists | P81-E | The tree ✔ 2026-11-08, by the browser: one name per tab in both lists (`research/p81e-nvda/`), the Settings tabs' icons now hidden; NVDA's reading Open; NVDA's reading ✔ by hand (R22): one entry per tab |
| E2 | The Admin menu at 320px does not flicker, with classic scrollbars | P81-E | ✔ 2026-11-08, by the browser with classic scrollbars, on the dev server and the dev site (P81-D's deployed build): no change in three seconds; Brave on Windows Open; Brave on Windows ✔ by hand (C2) |
| CJ1 | The card gallery's cards even in width and row height, their counts aligned, and a hovered top-row card whole | P81-J | Open: by hand on the dev site (the follow-up checklist's C6). The widths, heights, counts and hover ✔ 2026-12-01 on the dev server, by the browser (`card-gallery-cards.spec.ts`) |
| CK1 | The Layout Builder keeps one selection at a time; Escape clears a selection before it closes the builder | P81-K | Open: by hand on the dev site (the follow-up checklist's C7). Each way of selecting and Escape ✔ 2026-12-01 on the dev server, by the browser (`layout-builder-selection.spec.ts`) |
| CL1 | The second round's NVDA findings fixed: "Unsaved" read with the layout's name; one undo per layer added by a double-click or a drop; the builder's media campaign remembered only on save; each shortcut sheet read once; a signed-out gallery showing a change without a hard reload | P81-L | Open: by hand on the dev site (the follow-up checklist's N2, N4, C5 and C8). Each fix's test ✔ 2026-12-01, by the unit suite or the browser |

### What is left for a person, by sitting

With the browser's parts done, the rest falls into a few sittings, each needing one thing set up once. Each sitting is written out as a checklist, with its setup and a place for notes, in [PHASE81_MANUAL_QA_CHECKLIST.md](PHASE81_MANUAL_QA_CHECKLIST.md). Since the second round's NVDA sitting (S2-R, 2026-12-01), every check still open is written out in full in [PHASE81_MANUAL_QA_FOLLOWUP.md](PHASE81_MANUAL_QA_FOLLOWUP.md), with what that sitting found.

| Sitting | Needs | Checks, or the part of them still open |
|---|---|---|
| A screen reader | NVDA with Firefox or Chrome | AC1, AB2, ST2, TY2, TY6, TY9, UP3, AP2, AP3, AP6's reader half, BP1, BF1 to BF6's reader halves, SP1, LD4's reader half, E1 |
| A touch screen | a phone or tablet on the dev site | TY3, AP4's tapping, AP6 on a phone, the touch halves of BC1, BC2, BP2 and BF5 |
| Real Chrome | a desktop window | TY4; E2 in Brave on Windows |
| The review sheet | the screenshots in `DEVSITE_OUT`, laid out with `compose-sheet.py` | LD1, LD2 and LD4 on their themes, TY5, IR1's cover corners, ST1's tabs at both widths |
| Not yet given to the browser | the dev site | TY1, TY7, the other three dialogs of UP1, UP2, AP1, FB1, and the builder's BC1 to BC3, BP2 and BF2 to BF6 by mouse: each could be, in a later session |

---

## Acceptance criteria

**AC1. A select's active option is announced.** On the dev site, open Settings, Appearance, and Tab to Default Layout. Open it with Alt+Down, then move with the arrow keys and choose with Enter. Expected: each option is read as it is highlighted, and the chosen value when the list closes. Repeat on a unit field's unit (Settings, Campaign Viewer, any width with a `px` slot). The browser suite proves the list is operable by keyboard inside the shadow root; only a screen reader proves the announcement.

**AC2. The stale-tab warning stays.** Open the Layout Builder on the same template in two tabs. Save a change in the first. Expected: the second shows "Template updated in another tab", and it stays until its close button is pressed, however long you wait. Mantine read the hook's `autoClose: 0` as a zero-length timer, so it vanished at once.

**AC3. One toast and one dialog on a two-gallery page.** On the page with two galleries, raise a toast (archive a campaign from its viewer: "Campaign archived."). Then raise a confirmation: open Settings, change a field, reload the page without saving, and open Settings again, which asks "Unsaved settings found". Expected: one toast and one dialog, not one per gallery, and Restore restores once.

*2026-11-08, build 3a4a7d02:* "Unsaved settings found" opened under the Settings drawer, which the modal stack made inert, so neither Restore nor Discard could be pressed. The panel now asks before its drawer opens (d811e07f, P81-B "The runbook on the dev site").

## The wp-admin apps

**WP1. Dialogs, drawers and selects under WordPress's styles.** In wp-admin, open Gallery Spaces and the Asset Library. Exercise P77-B's list: a drawer over the admin menu, a modal opened from inside the drawer, a select's list inside the drawer, and Escape and a click outside to dismiss each. Expected: nothing is covered by the admin bar or menu, every list opens above its dialog, focus returns to what opened it, and WordPress's form styles do not leak into ours. Repeat after any batch that changes the framework's dialogs; the Admin panel batch did (the header's actions slot), so check that the dialogs' titles and buttons still sit as before.

*2026-11-08, build 3a4a7d02:* on Gallery Spaces the wp-admin apps are not in a shadow root, and WordPress's unlayered admin rules beat the framework's layered ones. Inside the Settings drawer every `h2` and `h3` takes WordPress's ink, #1d2327, on the drawer's dark ground (about 1.2:1, the title and section names unreadable), and its 1em heading and paragraph margins. The title also read "Settings Space 15", now the space's name (1c48c471). How to keep WordPress's rules out is a decision with the user (P81-B "The runbook on the dev site").

## The auth bar

**AB1. Two galleries, one Admin button.** On the two-gallery page in a real theme: one floating Admin button for the page, its Space group lists both galleries' spaces, and picking the other space opens that gallery. Tab from the top of the page: "Skip to admin menu" appears before the first gallery and moves focus to the button. Drag the button somewhere else and check the menu still opens beside it.

**AB2. The menu with a screen reader.** Move to the Admin button. Expected: it is read with "Signed in as" and the account's name, as its description. Open the menu: the space items are read as radio items with the current one checked, and Sign out is read as an ordinary item. *Changed 2026-11-30 (P81-I, I1): the line was the menu's description only, which NVDA never speaks, since opening a menu moves focus to its first item.*

*By hand, build ba4517b5 (R3):* NVDA does not read "Signed in as" and the account's name when the menu opens. The space items and Sign out read as expected.

## Settings

**ST1. The panel in a real theme.** On the dev site, open Settings and walk every tab and every section, at a desktop width and at a phone width. Expected: nothing cut off at any edge, no sideways scrolling, and every focus ring whole. The suite measures this in its hostile-host fixture; a real theme can bring rules the fixture lacks.

*2026-11-08, build 3a4a7d02:* no section header showed a focus ring: the separated accordion item clips, and the control's outset ring lay wholly outside it, so focusing one changed no pixel. The control takes the inset ring now (13eda796). The tab strip scrolls sideways by design and is not counted. At the phone width the walk also found the panel marked changed after tabbing through Arrow Color untouched (the colour field committed on blur; fixed), and with a change made the header no longer fits 390px: the title vanishes behind Cancel and the Close runs half off the screen (with the designer).

*2026-11-30, build ba4517b5, the review sheet (S2):* every tab passes at both widths, but the foot of the "g" in the header's Save Changes is cut off. The user's decision: fix the clipping, which would cut other labels and translations too, and relabel the button "Save".

**ST2. The unit list with a screen reader.** Tab to a unit field's unit slot and open it. Expected: the units are read as options, and the chosen unit when the list closes.

## Typography and number labels

**TY1. With a saved theme and with none.** On a space with a saved theme, open Settings, Typography, and open an element. Expected: its specimen shows the theme's face, and its empty fields show the theme's values with "· theme". Repeat on a space whose theme was never saved.

**TY2. The counts and resets with a screen reader.** Set two fields on Gallery Title, then move through the element list. Expected: Gallery Title's header is read with "2 set", and its Reset button is read as "Reset Gallery Title".

*By hand, build ba4517b5 (R4):* moving through the element list's headers, Gallery Title's is not read with "2 set". Its Reset is read as "Reset Gallery Title".

**TY3. Dragging and swiping on a touch screen.** In Typography, open an element. Start a vertical swipe on a number label (Font Size): the panel scrolls and the value does not change. Drag sideways on the same label: the value changes, about one step per 2px. A tap focuses the field.

**TY4. No "Press Esc" bubble.** In desktop Chrome, click a number label in Typography. Expected: the field takes focus, the cursor stays, and no "Press Esc to show your cursor" bubble appears. Drag the label: the value changes and the cursor stays visible. No other Settings section's labels drag at all.

**TY5. The cover over real photos.** On the dev site, open a campaign whose cover is dark on the light theme, then one whose cover is light on the dark theme. Expected: the photo shows at its full height, softened only along its bottom edge, and the title and the date sit below it on the theme's plain surface, where a colour set on Campaign Title shows. The company badge, the gear and the close stay on the photo. Repeat at a phone width with a title long enough to wrap: the title wraps below the photo and never runs over the badge.

**TY6. The badges' note with a screen reader.** In Settings, Typography, open Card Company Name and Tab to Color. Expected: "Not applied on the badge's own color." is read as the field's description. The same for Access Badge Text.

*By hand, build ba4517b5 (R5):* on both fields, NVDA reads Color without the note.

**TY7. The gear popovers.** Open the gallery heading's gear, the cover's and the About heading's. Expected: in each, "Title Typography" (the About heading's "Heading Typography") is a closed row under the popover's larger, bolder title, lined up with the fields above it. The Stats popover's title is the same size. Open it: the fields run one a row, none of them under the scroll bar, and every placeholder reads in full ("22 · theme" beside px, "0 · theme"); the cover's fields show the title's values, not "Default". Set a field and close the row: it reads "1 set" with a Reset at its right, which a screen reader names "Reset Title Typography", and which clears the field.

**TY8. Placeholders follow the unit.** In Settings, Typography, open Access Badge Text. Expected: Letter Spacing reads "0.02 · theme" beside em. Change its unit to px: it reads "0.24 · theme"; to rem, "0.015 · theme". Open Gallery Title and change Font Size's unit from px to em: the placeholder converts to em. Type a value and clear it: the placeholder returns in the unit showing. Do the same in a gear popover.

**TY9. The custom gallery's words.** In the Admin panel, give a campaign a unified masonry gallery in its gallery settings. Expected: its row shows "Custom gallery" under the title, and a screen reader moving through the title cell reads "Custom gallery (Unified: masonry; Mode: unified)" as one phrase, not as a path. The icon beside it is decoration, with no name and no tooltip: an unfocusable element's tooltip may only repeat what is on screen (the tooltip rule, approved 2026-11-05, built in a6b949b6). The same on the phone list's card. *Rewritten 2026-11-30 (P81-I, I4): it asked for the icon's name and tooltip, which the rule removed.*

*By hand, build ba4517b5 (R7):* the icon shows in the row, but in browse mode NVDA moves along the row from its checkbox and never reaches or names it, and hovering it shows no tooltip. The same on the card at a narrow width.

## Upload dialogs

The four dialogs: the Admin panel's Media tab (Add Media), a campaign row's Add media in the Admin panel, the builder's media panel, and Manage Media from the campaign viewer's More actions. The campaign editor's Media tab uploads as soon as files are chosen and follows the same rules for its list.

**UP1. A dropped connection.** In each, choose two or three photos and upload over the slow profile, then switch DevTools to Offline before it finishes. Expected: the line above the button says the connection dropped, the files stay listed, and the button reads "Retry 3 files". Back online, Retry finishes, and the photos appear once each.

**UP2. Closed mid-upload.** In each, start an upload over the slow profile and press Close. Expected: the dialog closes and the request carries on (the Network panel shows it). When it ends with nothing left, a toast says how many arrived. When anything is left, the toast offers "Open", stays until it is dismissed, and Open brings the dialog back with the list as it was. Opening the dialog the ordinary way for the same campaign shows the same list.

**UP3. With a screen reader.** Repeat one dropped connection with the dialog open: the reason line is read once, as an alert. Repeat one close mid-upload that ends with a failure: F6 reaches the toast, and its Open button is read.

*By hand, build ba4517b5 (R8), on a date not recorded and possibly after the dev site stopped writing uploads:* after Offline there was no line above the button and no "Retry 3 files"; "3 files not uploaded" under Choose Files was read. If the server had already refused the files, that is not a dropped connection, so this is to redo once uploads work. Separately, the toast's Open was reached only after Tab passed through the whole Admin panel and WordPress's footer.

## The Admin panel

**AP1. A kept list stays with its campaign.** User decision, 2026-11-03: a list kept behind a closed dialog belongs to the campaign it was started for. Over the slow profile:
- **The Admin panel's rows.** Start an upload from campaign A's More actions, Add media, and close the dialog. Open B's Add media: its list is empty. When A's upload ends with a failure, its toast's Open shows A's list.
- **The Media tab.** Start an upload for campaign A, close, and choose campaign B above the list. Add Media for B is empty, and B's grid never shows A's photos. A's toast's Open switches the tab back to A with its list, and a retry adds the photos to A.
- **Manage Media.** The same from A's viewer and then B's viewer.
- **The campaign editor.** Start an upload in A's editor, close it (discarding), and open B's editor before the upload ends. A's photos do not appear in B's Media tab, and they are in A's when its editor is opened again.

**AP2. A row's actions, by keyboard and screen reader.** Tab along a campaign row. Expected: "Edit" is read as "Edit" and the campaign's title, the dots button as "More actions for" the title, and Enter or Space opens a menu read item by item: Add media, Clone, Move to another space (when moving is allowed), the two exports, Archive or Restore, and Delete. Escape returns focus to the dots button. Start a ZIP export: while it runs the dots button shows a spinner and stays usable, and its ZIP item is disabled.

*By hand, build ba4517b5 (R9):* every part passes but the export, which answered with a 404 toast. The user's decision: "Edit" followed by the title passes as it is.

*2026-11-30, build ba4517b5, by a browser probe after the dev site could write again:* the export still fails. The job is built by WP-Cron, and `ZipArchive::close()` fails with "Failure to create temporary file: No such file or directory", since `uploads/mullion-exports/` is never created. The engine does not check `close()`, so the job reads "complete" and the download answers 404 "Export file not found". Apache's log has the same failure on 2026-11-22, when uploads worked, so it is not the dev site's write fault. P81-I, I22. The spinner and the disabled ZIP item are to check once the export works.

*2026-11-30, the build with I22 and I27, by WP-CLI and the site's own WP-Cron:* the export works. Campaign 172's archive holds its manifest and all four photos, none skipped; before I27 it held the manifest alone, every photo refused over the self-signed certificate. The spinner and the disabled ZIP item remain to check by hand.

**AP3. Dialogs named by their title.** Open the campaign editor, the Settings drawer, the Keyboard Shortcuts dialog and a gallery config editor. Expected: each is announced by its title alone ("Edit Campaign, dialog"), not with its buttons. Settings is announced with the space's name when it has one.

*By hand, build ba4517b5 (R10):* as each of the four dialogs opens, NVDA reads every button and field in it, not its title alone. The report's follow-on candidate "A dialog's name includes its header buttons" is part of this.

**AP4. The campaign list on a phone.** On a phone, open the Admin panel. Each campaign's card shows Edit and the dots button, the menu fits on screen, and every item can be tapped without hitting its neighbour.

**AP5. The config editor's question.** Open a gallery config editor (a campaign viewer's More actions, Edit campaign gallery), and close it without changing anything: it closes at once. Change one field, then try each way out (Cancel, the close, Escape, a click outside): each asks "Discard changes?". Keep editing returns to the editor with the change; Discard closes it and the change is gone.

*2026-11-08:* the question's other answer read "Cancel" here and in the campaign editor, "Keep editing" in the Layout Builder. The designer's answer: "Keep editing" and "Discard" everywhere, one shared question; built.

**AP6. Headers and the row menu.** On a phone, open the campaign editor, Settings and Keyboard Shortcuts: the buttons and the close fit on the header's row, with the divider between them, and Save is not hard against the close. With a screen reader, the divider is not announced. Open a row's More actions: Delete is in a group of its own, after a separator, and the separators are not read as items.

*2026-11-22, build ba4517b5, by hand on a phone (T3):* the headers pass; the phone layout offers no Keyboard Shortcuts. The menu checked was the opened campaign's own More actions, which has no Delete, because the checklist did not say which card; the Admin panel card's menu is still to check.

## The Layout Builder

**BC1. The chrome at every zoom.** Open a layout, add a slot and select it. Zoom from 25% to 400% with the zoom keys and the readout. Expected: the slot toolbar, the size chip above the artboard, the index badge, the rotate handle and the corner dots stay the same size on screen at every zoom; only the layout grows and shrinks. The chip is never cut off, including in a short window where the artboard fits by its height. Repeat on a touch screen: each toolbar button takes a tap at any zoom.

**BC2. The handles still work.** At 25%, 100% and 200%, drag a corner dot to resize the slot, an edge to stretch it, and the rotate handle to turn it. Expected: each starts on the first press within about 12px of the dot's centre, and the live size readout under the slot stays legible. Hover an unselected slot with a mouse: it shows a thin outline and its corner dots, and a drag on a corner resizes it. Move away: the dots go, and a drag started near that corner selects or marquees rather than resizing. On a touch screen, press an unselected slot's corner: it selects the slot and resizes nothing; then drag a corner dot of the selected slot: it resizes (synthetic touch in the browser tests never resized, so this is the first real check).

*By hand, build ba4517b5 (M9 2026-11-30, T5 2026-11-22):* with a mouse every handle works at every zoom, and the hover passes. The live size readout appears during a drag only from about 155% zoom, half cut off by the slot's bottom edge and nearer its centre as the zoom grows; below 155% it does not appear. On a tablet a drag on the selected slot's corner dot does not resize it. Also on the tablet: with a slot selected, a tap on another slot or on empty canvas moves the selected slot to that spot, where only a press and drag should move it.

**BC3. Over the artboard.** On a layout with a white background, then a black one, then a photo filling the artboard, check that each of these stays visible against what is behind it:
- a selected slot and a text layer;
- an empty slot's dashed bounds;
- a smart guide while dragging;
- a guide and its two controls, with its delete neutral;
- the marquee;
- the tablet band and its label;
- the measurements;
- a drop target, while dragging media over a slot.

Then delete a slot's file from the WordPress media library and reopen the layout. Expected: that slot shows the three-pane placeholder with the warning glyph in its bottom-right corner, whose tooltip reads "File not found"; the slot's own tooltip is the file's name, and a screen reader reads "Slot 1: (name), not found". In the preview, the placeholder shows without the warning.

**BP1. The properties panel.** Select a slot, then a text layer, then nothing. Expected: the panel's tab reads "Properties · Slot", "Properties · Text layer" and "Properties · Canvas". With a screen reader, Tab through the slot's panel: every field is announced by its label ("Name", "X position", "Fit", "Radius"), and each section's row is announced as a button with its expanded state. Tab to the focus grid: it is announced as a radio group, "Focus", with the centre checked; the arrow keys move the selection by column and by row, and Home and End go to the corners. Every slider is announced with its value, and the value is printed at the row's end.

**BP2. Dragging labels and letters.** With a mouse, drag sideways on "X" inside the X position field, on the "Radius" label, on the "Z-Index" label and on a text layer's "Rotation" label: each changes its value about one step per 2px, and a plain click only focuses the field. On a touch screen, a vertical swipe that starts on one of them scrolls the panel, and a sideways drag changes the value.

**BF1. The header and the history list.** Change something in a new layout. Expected: an amber dot and the word "Unsaved" appear after the layout's name, and a screen reader reads "Unsaved"; the dot is decoration (the tooltip rule, 2026-11-05; *rewritten 2026-11-30, P81-I, I11*: it asked for a tooltip and an image named "Unsaved changes", which the rule replaced with the word). Make three changes, undo one, and open the history from its clock icon. Expected: the current entry is drawn in the primary ink with a rail at its start, and a screen reader announces it as the current step (NVDA: "current step"); the undone entry reads in the muted ink; "Initial state" has no bin and is read as "Jump to initial state". Tab into the list: each row shows the focus ring inside its edges.

*By hand, build ba4517b5 (R13):* the dot is read as "unsaved" alone, not as an image named "Unsaved changes". Where a new slot comes filled with a campaign's photo, adding it writes two history steps, "Add slot" and "Update slot"; one Ctrl+Z removes the slot whole, yet "Add slot" stays as the current step and takes the next undo. "Initial state" reads "Jump to initial state, button", and the rows' focus rings pass. The current step's reading and the history's inks were not checked. Found the same day: renaming the layout writes one history step per character typed.

**BF2. Choosing a slot's media.** Add a slot and, with the keyboard only, Tab to Replace or Choose in its Media row and press Enter. Expected: the Media panel comes forward with "Choosing for Slot 1" at its top, which a screen reader reads out, and focus is on the first file. Press Enter on a file: the slot shows it, the row names it, and focus is back on the row's button, now Replace. Do it again and press Escape instead: focus comes back with nothing changed and the slot still selected. Close the Media panel from its tab row first and try once more: Choose brings it back. Then delete the slot's file from the WordPress media library and reopen the layout: the row reads the warning glyph and "Pier at dusk: not found", the last two words in amber, and a screen reader reads the slot on the canvas as "Slot 1: Pier at dusk, not found"

*By hand, build ba4517b5 (R14, M12):* Enter on the Media row's button is read as "Open Dialog" and then the file names, not "Choosing for Slot 1". The rest needs an upload, which the dev site could not write. The user's decision on the names: the builder says "layer" everywhere, never "slot" ("Add layer", "Layer 1", "Properties · Layer"), and the icon before each layer's name tells a media layer from a text layer and any other kind.

**BF3. The footer and the View menu.** Open the builder in the Pro build. Expected: the footer is one row, the breakpoint at the left and the hand tool, Fit and the zoom at the right. Narrow the window until the canvas panel is about 600px wide: the footer wraps whole groups onto a second row and hides nothing. Open View with a screen reader: each panel and each canvas item is read with its state ("Show grid, not checked"), and pressing one changes it. Open Options: the two workspace choices are read as radio items, one checked. Select a slot and open Edit: the Arrange group offers "Fit selection to canvas"; with nothing selected it reads "Fit all slots to canvas"; on Tablet it reads "Fit selection to Tablet". Press Escape on each header menu with nothing selected: the menu closes and the builder stays open.

**BF4. Align and distribute, and snap.** Add three slots and select them. Open Edit with a screen reader, move to Align and press the right arrow: the submenu opens on "Align left edges", and the left arrow returns to Align. Choose one and check the slots move and Undo reverses it in one step named for the action. Select only two, open Distribute: each item is read as unavailable with "Select three or more slots to distribute." as its description, and the line is in view. Tab to the selection toolbar's "Align and distribute": it is read as a menu button, and its menu holds the same items under "Align" and "Distribute". With a menu open, type N and Delete: no slot is added or deleted. Set Snap to Off: the sensitivity slider stays in view with its value, cannot be moved, and is read as unavailable.

*By hand, build ba4517b5 (R16, M14 2026-11-30):* everything passes by mouse, and the menus with a screen reader. With Snap off, NVDA reads the sensitivity slider's label but not its value, and a click on the greyed slider makes it read every control in the footer.

**BF5. The Layers rows and the dock's tabs.** Add four slots, group two, hide one and lock one. Tab into the Layers list with a screen reader on: it is read as a tree grid named Layers, and the focused row with its states ("Media Layer 3, Hidden, selected"). The arrows move without selecting; Enter selects and is announced; Right reaches the row's buttons and Left returns; Left and Right on the group collapse and expand it, read as collapsed and expanded. F2 renames, and Escape or Enter returns to the row. On the group row, the same four controls are read with the group's name ("Hide group", "Group options"); Group options holds Ungroup and Rename, and Rename leaves focus in the name field. Hide the group: its members' names go muted, and each is read as "Hidden with its group". Tab out of the list in one press. On a phone or tablet, each row shows its eye, lock, more and delete without hover. Then Tab to the dock's tabs: each row of tabs is read as a tab list, the chosen tab as selected, the arrows move without choosing, and Enter chooses; the panel below is read as the tab's panel.

*By hand, build ba4517b5 (R17, M15 2026-11-30, T7 2026-11-22):* the tree grid, its rows and states, Enter, F2, and collapse and expand pass, and on a tablet every row shows its buttons. On the group's row, Right Arrow does not move to its buttons. Every Layers row's options menu opens, but moving the pointer onto it moves the selection among the rows and the menu with it, so no item can be chosen with a mouse; by keyboard it could not be used either. The steps after it were not reached.

**BF6. Guides by keyboard.** Add a vertical and a horizontal guide from View. With a screen reader, Tab from the Canvas panel until a guide takes focus: the vertical one first, read as "Vertical guide, slider, 50%". The arrows across it move it 1% a press and Shift 10%; along it they do nothing. Its lock and delete appear beside it, and it is not drawn as selected. L reads it as locked, and the arrows no longer move it; Delete removes it and focus goes to the next guide. Check the ring along the line can be seen on a light layout and a dark one.

*By hand, build ba4517b5 (R18):* passes, with one follow-up: after "Vertical guide, slider, 50%" NVDA reads "L delete", the key hints without their meaning. They should read as words ("L to lock, Delete to remove") or not at all. The ring on light and dark is still to check: the layout's background is set from the Background row in Layers, not from the canvas's properties as the checklist said.

**FB1. The fallback image.** On the dev site, make a campaign with no media and no cover, and give another a cover whose file you then delete from the media library. On a light theme and a dark one: both cards show the three panes in the theme's border colour on its surface, with no "Mullion" text and no broken-image icon. Open each: the viewer has no photo band, and the badge and an ordinary close sit in a row above the title. Edit the second campaign: its thumbnail field shows the warning glyph and "Thumbnail: not found", with Replace. Save the first without touching the cover: it still has no cover afterwards, not the placeholder.

**IR1. Image corners.** On the dev site, open a campaign whose photos are 3:2 (the viewer's slide is 3:2, so the photo fills it). Expected: each slide's corners are rounded by Settings, Gallery Style, Image Border Radius, 8px by default. Set it to 0 and save: the slides' corners are square. Before the sweep they stayed at 16px. The cover's top corners follow the dialog's, with one even border round them. Edit the campaign, open Media and press Load Library: each thumbnail's top follows its card's corners and its foot, above the label, is square.

**SP1. Choosing a space by keyboard.** In wp-admin, open Spaces under the campaigns menu (the "Gallery Spaces" page) with NVDA on. Tab from the Spaces tab: after its panel, focus goes to the first space's name, read as "<name>, button". Press Enter on a space other than the default: it is read as current, a rail appears at its row's start and its name turns the accent colour, and the Settings, Access and Library tabs become available. Tab on: focus moves to the next control, and the chosen row keeps its rail. The default space's badge reads "default". Repeat from the admin panel's Manage spaces dialog.

**SP2. Archive and restore.** On the dev site, create a space with a campaign in it and grant an editor access. As the system admin, archive it from Gallery Spaces: the button is a neutral archive box, the space leaves the list, and "Space "…" archived" appears. Turn on "Include archived": it is listed, muted, with an "Archived" badge and a Restore, and its name cannot be chosen. Restore it: it lists as an ordinary space again, with its slug, its campaign and the editor's grant intact. Log in as the editor, archive it, and restore it again. Log in as an editor with no grant: the space is not listed at all. Check the audit log for "Space restored".

**LD1. The surfaces moved onto the ladder.** On the dev site, with "Apply gallery theme to editor" on (Settings, General), check each on default-light and default-dark, then on solarized-light. Set the auth bar to Bar, then Minimal: the bar's ground is the page's own colour, slightly see-through, with a thin divider under it, not white. Select two campaigns in the Admin panel: the bulk-actions bar is a raised panel (white with a grey hairline on light, a lighter panel with no edge on dark), with no blue edge. Drag a media tile on the Media tab: the copy under the pointer matches the tiles. Open Keyboard shortcuts: each key is a small cap with a heavier foot. In Add Media, choose two files where the server refuses one: the refused thumbnail's edge is the danger red of the theme, the other the ordinary divider. Drag a file over the drop zone: its dashed edge and ground take the theme's primary. In Settings, add a webhook: the secret shows in a recessed well, readable. Open Analytics and hover the chart: its tooltip looks like the product's other tooltips. In wp-admin's Gallery Spaces, open a space's Library: a chosen asset is edged in the theme's primary with a check on primary, the rest in the divider colour.

**LD2. The ladder answers.** On the dev site, on default-light, default-dark and solarized-light. Open the floating Admin menu, a select list inside a raised card (Admin panel, Access, Select Campaign), and hover any icon with a tooltip: on a light theme each has a thin darker hairline; on a dark theme each has the divider-coloured edge, and the list opened over the raised card is still clearly separated from it. Raise a toast (change a setting, close Settings without saving, reopen it and choose Discard): it is the raised ground (white on default-light) with the same edge and its coloured rail on the left. Press Tab on a gallery page as an admin: the skip link is the raised ground with that edge. Open Add Media: the drop zone is on the dialog's own ground, with darker grey dashes; drag a file over it and the dashes and ground take the primary. Sign out and open a page with a private campaign: the request-access panel on its card is solid, not see-through, with the edge. In Settings, Gallery Layout, open an adapter select: the names sit on the list's ground with no darker chip. With the auth bar in Bar mode, hover Admin Panel and Settings: they behave like any other neutral button, with no lift and no coloured edge.

**LD3. A save keeps what this build does not know.** On the dev site, with WP-CLI: `wp option patch insert mullion_settings a_future_setting kept`. In the Settings panel change one setting and save. `wp option pluck mullion_settings a_future_setting` still prints `kept`. Then `wp option patch insert mullion_settings modal_close_button_size 40`, save again, and `wp option pluck mullion_settings modal_close_button_size` prints nothing: a retired setting goes.

**LD4. Rule 28 and the locked card.** On the dev site, on default-light, solarized-light and darcula: select a campaign in the Admin panel; the bulk bar's Archive has a visible ground of its own, and hovering it moves further from the bar, never back toward it. Then sign out, or use a subscriber, on a page with a private campaign, in Firefox as well as Chrome (Firefox is also release step D2): the request form on the locked card is at full strength; the photo, company badge and brand edge are faded, and the title, description, tags and counts are muted but plainly readable, not see-through; click the email field, type an address and press Request Access; the confirmation replaces the form. With a screen reader, the card is announced as a group, "Campaign ... is locked", and the email field and the button are reachable inside it.

*By hand, build ba4517b5 (R20, R21):* signed out, "Mullion QA: access" does not appear at all: the campaigns route sends a signed-out visitor no private campaign. The user's decision, 2026-11-30: each private campaign gets a Hide toggle. Hidden, only people with access ever see it. Not hidden, the default for new and existing campaigns, everyone sees it as a locked card, signed-out visitors included, as a teaser. The gallery-wide Access mode (Lock or Hide) only filters what the server sends. The reader half and Firefox wait for the toggle.

**G1. A newer version's settings survive a save.** On the dev site, with WP-CLI, give the gallery a theme and an adapter this version does not have: `wp option patch update mullion_settings theme a-newer-theme`, and `wp option patch update mullion_settings gallery_config breakpoints tablet image adapterId a-newer-adapter`. Open the gallery: it draws with the default theme, and at tablet width with the classic adapter, with no error (`getTheme` and `resolveAdapter` fall back). Open Settings, change any one setting and save, then `wp option get mullion_settings --format=json` still shows `a-newer-theme` and `a-newer-adapter`. Save once more from the classic settings page (Settings, Mullion in wp-admin) and check again.

*2026-11-08, build 3a4a7d02:* the panel's save kept both values; the classic page's save did not, since its theme list had no option for the stored one and the browser sent the first. Each of its lists now offers the stored value (bfa2b969).

## The card gallery (P81-J)

**CJ1. Even cards and a whole hover.** On the dev site's gallery, with the card settings as shipped (Auto columns, no card width, Aspect Ratio Auto). Expected: every card in a row has its column's width and the row's height, whatever its cover or description; the photo and video counts sit along each card's foot; a hovered card in the top row lifts with its top edge whole. The same signed out, with a locked card among them. In paginated mode a page still slides inside the gallery's edges.

*2026-12-01, the user on the dev site:* cards took their cover image's width, and a hovered top-row card lost its top edge. Measured there: 221 to 372px cards in 372px columns, and 6px cut by the pagination shell. P81-J.

## The Layout Builder's selection (P81-K)

**CK1. One selection at a time.** On the dev site, open the Layout Builder on a layout, add a layer and a text layer. Expected: choosing either one's row in Layers leaves only that row selected, and the canvas and Properties follow it, whichever was added first. Then, with the text layer selected each time: Ctrl or Cmd and a layer on the canvas, the Layers panel's Add layer, N, and the Background row each leave only what they chose selected. Ctrl or Cmd and Shift still add layers to a selection of layers. With the text layer selected, Escape clears it and the builder stays open; a second Escape closes it.

*2026-12-01, the user on the dev site:* a selected text layer held its selection when another layer was chosen in the Layers list; only a click on the canvas's empty area cleared it. P81-K.

## The second round's NVDA findings (P81-L)

**CL1. What S2-R found, fixed.** On the dev site, with NVDA. Expected: Tab to the layout's name in the builder reads "Layout name", the name, and "Unsaved" while a change is unsaved; one undo takes away a layer added by a double-click on the canvas; the Media panel opens a layout on the campaign it was saved with, or none; Keyboard Shortcuts and the builder's shortcut sheet are each read once as they open, no button twice; after a campaign is made private and hidden, signing out and reloading normally shows it gone. The follow-up checklist's N2, N4, C5 and C8 write out the steps.

*2026-12-01, the user's NVDA sitting S2-R, build c0ee0bdd:* "Unsaved" never read; the first undo after adding layers moved the last one; the Media panel's campaign kept without a save; Keyboard Shortcuts' two buttons read twice; the gallery stale after signing out until a hard reload. P81-L.

## Carried from P81-E

**E1. Doubled list items.** NVDA's Speech viewer showed two entries for each item of the Admin panel's and the Settings panel's category lists, the first cut off after its first word (2026-10-25, when both were Mantine's tabs). The tree today, read by the browser (2026-11-08): each list is a tab list of buttons, each tab named once by its text, and the Settings tabs' icons are hidden from assistive technology. With NVDA's Speech viewer open, Tab into each list and arrow through it. Expected: one entry per tab, "<name>, tab, n of m", the selected one "selected". If the doubled entry remains, note NVDA's version and browser: our markup holds nothing that repeats.

**E2. The Admin menu at 320px.** In Brave or Chrome on Windows, with the system's classic scrollbars (Settings, Accessibility, Visual effects, "Always show scrollbars" on), open the dev site's front page signed in, narrow the window to 320px (or use device mode at 320px), and open the gallery's Admin menu. Expected: the menu stays still; the page's scrollbar goes once while the menu is open and comes back when it closes. Reported 2026-10-25 as flickering without end, under Mantine's menu; the browser could not reproduce it on 2026-11-08 in any of the three auth bar modes.
