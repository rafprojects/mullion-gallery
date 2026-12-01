# Phase 81: checklist for the checks left to a person

This is the working checklist for the part of [PHASE81_MANUAL_QA_RUNBOOK.md](PHASE81_MANUAL_QA_RUNBOOK.md) that only a person can do. It takes the runbook's table "What is left for a person, by sitting" and writes each sitting out as steps to tick, with its setup. The runbook stays the record: when the sittings are done, an agent reads the results and notes here and updates the runbook's status table (see [For the agent afterwards](#for-the-agent-afterwards)).

---

## How to use this checklist

- There are five sittings. Each needs its own equipment, so each starts with what you need and a setup to do once. Do them in any order, but do [Before any sitting](#before-any-sitting) first.
- Each item starts with **Closes:**, the runbook check (or part of one) it settles.
- Tick a box when what it describes happened. If something differs, leave the box empty and write what happened in the item's notes.
- Set each item's **Result** to one of these words:
  - **Pass**: every box is ticked.
  - **Fail**: at least one thing did not happen as described.
  - **Partly**: some boxes could not be checked. Say which, and why, in the notes.
  - **Not done**: the starting value. Leave it if you did not get to the item.
- Notes are optional for a pass. For anything else they are what the agent works from: say what you did and what you saw or heard. For screen reader items, paste NVDA's exact words from its Speech viewer.
- Where an item repeats the same steps in several places, it has a table instead of boxes. Put ✔ or ✘ in each cell.
- **See:** marks what should be on screen. **Hear:** marks what the screen reader should say.

---

## Before any sitting

**You need:** this repository, the dev site (https://wordpress.lan, served by Apache in this PC's WSL), and WP-CLI in WSL.

- [x] **The build to check is deployed.** If the dev site does not run the branch's latest commit, run `npm run build:wp` and then `./update_dev_plugin.sh` from the repository (the script asks for your sudo password). Write the commit (`git log -1 --format=%h`) in each sitting's record.
- [x] **It is the Pro build.** `cat ~/wordpress/wp-content/plugins/mullion-gallery/assets/mullion-edition.json` shows `"premium": true`. `npm run build:wp` builds Pro unless `MULLION_PREMIUM=false` is set. BF3 needs the Pro build.
- [ ] **Pro is switched on.** The Pro build is not enough on its own: the site also needs a licence, which on the dev site is a fake one. This command prints `bool(true)`:
  ```bash
  wp --path=$HOME/wordpress eval 'var_dump(Mullion_License::can_use_premium_code());'
  ```
  If it prints `bool(false)`, check that `~/wordpress/wp-content/mu-plugins/mullion-fake-pro.php` holds `add_filter( 'mullion_license_is_pro', '__return_true' );` (see `docs/guides/PRO_FEATURES.md`). Text layers (R12, T6, M10, M11) and the breakpoints (M13) need it. (Added 2026-11-30: the old switch still used the filter's name from before the rename, so Pro was off for every sitting.)
- [ ] **The web server can write to wp-content and make folders there.** Since the Apache updates of 2026-11-20 and 2026-11-27, Apache's service makes the home folder read-only, where WordPress lives, and refuses to create anything with the set-group-ID bit, which every new folder under uploads inherits (`drwxr-sr-x`). Without the exception every upload fails, and so does anything that needs a new folder: the ZIP export, the asset library, and each month's first upload. This command prints `RestrictSUIDSGID=no` and a `ReadWritePaths` that lists `/home/pointer/wordpress/wp-content`:
  ```bash
  systemctl show apache2 -p ReadWritePaths -p RestrictSUIDSGID
  ```
  If it does not, add the exception and restart Apache:
  ```bash
  sudo mkdir -p /etc/systemd/system/apache2.service.d
  printf '[Service]\nReadWritePaths=/home/pointer/wordpress/wp-content\nRestrictSUIDSGID=no\n' | sudo tee /etc/systemd/system/apache2.service.d/wordpress-home.conf
  sudo systemctl daemon-reload && sudo systemctl restart apache2
  ```
- [x] **The database is backed up,** so anything a check changes can be put back:
  ```bash
  mkdir -p ~/projects/mullion-gallery-work/research/p81-manual-qa
  wp --path=$HOME/wordpress db export ~/projects/mullion-gallery-work/research/p81-manual-qa/db-before-$(date +%F).sql
  ```
- [x] **You can sign in** at https://wordpress.lan/wp-login.php as the administrator. The `/see-wp` skill has the credentials.
- [x] **The browser suite's test data is there.** The front page (https://wordpress.lan/) lists the campaigns "Mullion QA: 3:2 photos", "Mullion QA: uploads" and "Mullion QA: access" (the last is private), and the page "Mullion QA: two galleries" (https://wordpress.lan/mullion-qa-two-galleries/) shows two galleries. If any is missing, run the devsite suite once, as the runbook's "What a browser checks on the dev site" describes. It creates them.
- [x] **Two campaigns of your own exist,** for the upload and gallery checks, so the suite's data stays as it expects. Open the Admin menu (the floating Admin button), choose **Admin Panel**, then **Campaigns**, then **New Campaign**. Title it "Mullion QA: manual A", leave it in the default space, and save. Do the same for "Mullion QA: manual B". Give each one photo: in its row, **More actions**, then **Add media**.
- [x] **Photos are ready** on each computer or device you will upload from:
  - three JPEG photos of about 1 MB each, for the upload checks;
  - two throwaway JPEGs named `qa-throwaway-slot.jpg` and `qa-throwaway-cover.jpg`, for the checks that delete a file. Any small photo will do.

### Ground rules for every sitting

- Never delete a file that a "Mullion QA" campaign or layout uses. Only the two throwaway photos get deleted.
- Leave Settings with **Cancel** (it appears once something has changed) or its close, without saving. If Settings later opens with "Unsaved settings found", choose **Discard**. Save only when a step says so; a later box then puts the change back.
- Leave the campaign editor, the gallery config editor and the Layout Builder without saving. When they ask "Discard changes?", choose **Discard**.
- Photos you upload to "Mullion QA: manual A" or "B" can stay there.
- If you change anything a box does not put back, say what in that item's notes, so the agent can restore it.

### The slow connection (Chrome DevTools)

Several items need an upload slow enough to act on before it ends. Set this up once in Chrome:

- [ ] Open DevTools (F12), then its Settings (the gear icon, or F1), **Throttling**, **Add custom profile**. Name it "Slow upload", with download 5000 kbit/s, upload 400 kbit/s and latency 20 ms. Save it.

To use it: in DevTools' **Network** tab, open the throttling menu (it reads "No throttling") and choose "Slow upload". **Offline** in the same menu drops the connection, and **No throttling** brings it back. At 400 kbit/s, three 1 MB photos take about a minute. (The runbook says about 50 kbit/s; at that rate the same photos take about eight minutes, which is longer than any step needs.)

---

## Sitting 1: a screen reader

**You need:** a Windows PC with NVDA (free from nvaccess.org) and Chrome with the "Slow upload" profile. Item R21 also needs Firefox. Use Chrome for everything else, or Firefox if you prefer, and write which in the record.

**Sitting record**

- Date:
- Build (commit deployed):
- NVDA version (NVDA menu, Help, About):
- Browser and version:

**Setup**

- [ ] NVDA is running, with its Speech viewer open beside the browser: NVDA menu (NVDA+N), **Tools**, **Speech viewer**. It lists every phrase NVDA speaks, which you can copy into notes.
- [ ] The browser is signed in to the dev site, in a window at least 1280px wide.
- [ ] The builder layout for R12 to R18 exists: Admin Panel, **Layouts**, **New Layout**, named "Mullion QA: manual layout". Later items say "open the manual layout": Admin Panel, Layouts, then its Edit.

**Keys used below.** The NVDA key is Insert (or Caps Lock, if NVDA is set up that way). Tab and Shift+Tab move between controls. Inside a menu, list, grid or tree, the arrow keys move. NVDA+Space switches between browse mode and focus mode: if the arrow keys or a letter key (L, N, F2) read the page instead of acting on the control, press NVDA+Space once and try again.

**How to judge what NVDA says.** The wording varies a little with NVDA's version and the browser: the order of name, role and state, or an added position such as "2 of 7". That still passes. These fail: a missing or wrong name, the wrong role (a button read as plain text, for example), something read twice, and a dialog announced together with its buttons' names.

### R1. AC1: a select's options are read as you move

**Closes:** all of AC1.

- [x] Open the Admin menu, choose **Settings**, then the **Appearance** tab.
- [x] Press Tab until **Default Layout** has focus. **Hear:** "Default Layout", its role and its current value.
- [x] Press Alt+Down Arrow. **See:** its list opens.
- [x] Press Down Arrow three times. **Hear:** each option's name as it is highlighted.
- [x] Press Enter. **Hear:** the chosen value, as the list closes.
- [x] Choose the **Campaign Viewer** tab. Tab to a width field that shows a "px" unit, then Tab once more to its unit slot. Repeat the three steps above on it. **Hear:** each unit as it is highlighted, and the chosen unit when the list closes.
- [x] Leave Settings without saving.

**Result:** done

**Notes:**

```text

```

### R2. ST2: the unit list is read as options

**Closes:** all of ST2. It uses the same field as R1's last step.

- [x] In Settings, **Campaign Viewer**, Tab to a width field's unit slot ("px") and press Alt+Down Arrow.
- [x] Press Down Arrow through the units. **Hear:** each unit's name, read as an option (with "option" or its position in the list).
- [x] Press Enter. **Hear:** the chosen unit, as the list closes.
- [x] Leave Settings without saving.

**Result:** done

**Notes:**

```text

```

### R3. AB2: the Admin menu

**Closes:** all of AB2. It uses the two-gallery page, so the menu lists more than one space.

- [x] Open https://wordpress.lan/mullion-qa-two-galleries/.
- [x] Press Tab from the top of the page. **Hear:** "Skip to admin menu". Press Enter: focus moves to the Admin button. Press Enter again to open the menu.
- [ ] **Hear,** as the menu opens: "Signed in as" and the account's name, read as the menu's description.  - DOES NOT READ THIS AS THE MENU IS OPENED
- [x] Arrow down to the space items. **Hear:** each is a radio item, and the current space is "checked".
- [x] Arrow to **Sign out**, without pressing it. **Hear:** an ordinary menu item, with no "radio" and no "checked".
- [x] Press Escape. **See:** the menu closes and focus is back on the Admin button.

**Result:** Not done

**Notes:**

```text

```

### R4. TY2: Typography's counts and Reset

**Closes:** all of TY2.

- [x] In Settings, **Typography**, open **Gallery Title** in the element list.
- [x] Set two of its fields, for example Font Size to 30 and Line Height to 1.4.
- [ ] Tab (or Shift+Tab) through the element list's headers. **Hear:** Gallery Title's header is read with "2 set".  - DID NOT HAPPEN
- [x] Tab to Gallery Title's Reset. **Hear:** "Reset Gallery Title", button.
- [x] Leave Settings without saving.

**Result:** Not done

**Notes:**

```text

```

### R5. TY6: the badges' note under Color

**Closes:** all of TY6.

- [ ] In Settings, **Typography**, open **Card Company Name** and Tab to **Color**. **Hear:** "Not applied on the badge's own color." read as the field's description, after its label.  - DIDNT HAPPEN
- [ ] Open **Access Badge Text** and Tab to **Color**. **Hear:** the same sentence.  - DIDNT HAPPEN
- [x] Leave Settings without saving.

**Result:** Not done

**Notes:**

```text

```

### R6. TY7, screen reader part: the popover's Reset

**Closes:** TY7's line "a screen reader names Reset Title Typography". This line is not in the runbook's summary table; the rest of TY7 is M2.

- [x] On the front page, open the gear beside the gallery's heading.
- [x] Open its **Title Typography** row, set one field (Font Size to 30, for example), and close the row. **See:** the row reads "1 set", with a Reset at its right.
- [x] Tab to that Reset. **Hear:** "Reset Title Typography", button.
- [x] Press it. **See:** the field is empty again and "1 set" is gone.
- [x] Close the popover. If it asks, choose Discard.

**Result:** done

**Notes:**

```text

```

### R7. TY9: the custom-gallery icon's name

**Closes:** all of TY9.

- [x] Open "Mullion QA: manual A" from the gallery. In the viewer's **More actions**, choose **Edit campaign gallery**. Copy its current settings into the notes below, so they can be put back.
- [x] Give it a unified masonry gallery (Mode **Unified**, layout **Masonry**) and save.
- [ ] Open Admin Panel, **Campaigns**. In "Mullion QA: manual A"'s row, move to its gallery icon (in browse mode, arrow along the row). **Hear:** "Custom gallery (Unified: masonry; Mode: unified)", voiced as one phrase. It fails if NVDA spells out the punctuation or reads it like a file path.  - "whole row" can't be selected, it starts at the checkbox, but talks about the checkbox.  At no point is "custom gallery" anything mentioned
- [ ] Hover the icon with the mouse. **See:** a tooltip with the same text.  - doesnt work
- [ ] Press Ctrl and + until the campaign rows turn into cards (about 300% in a 1280px-wide window). Browser zoom narrows the page like a phone and keeps the mouse, so hover still works.
- [ ] On "Mullion QA: manual A"'s card, move to the same icon. **Hear:** the same phrase. Hover it. **See:** the same tooltip.  - doesn't work
- [x] Press Ctrl+0 to reset the zoom. Put the campaign's gallery back as the notes say, and save.

**Result:** Not done

**Notes:**
- Agent, 2026-11-30, from the interview: the gallery icon was visible in the row. NVDA never reached or named it, and hovering it showed no tooltip.

```text

```

### R8. UP3: the upload's reason line and the toast's Open

**Closes:** all of UP3. Needs Chrome, the "Slow upload" profile and the three photos.

- [x] In Admin Panel, **Campaigns**, open "Mullion QA: manual A"'s **More actions**, choose **Add media**, and choose the three photos.
- [x] In DevTools' Network tab, choose "Slow upload". Press the button that starts the upload.
- [ ] Before it finishes, choose **Offline**. **Hear:** the line above the button (it says the connection dropped) is read once, as an alert, while focus stays where it was. It fails if the line is read twice or not at all.  - above the button, if you mean the Choose Files button which is the only one remaining after the upload failure, there is no line at all, let alone one mentioning connection failure.  Below that button, however is "3 files not uploaded", which is read
- [ ] Choose **No throttling**, press **Retry 3 files** so the upload finishes, and close the dialog.  - There is no "Retry 3 files" button!
- [x] Open **Add media** for the same campaign again, choose the three photos, choose "Slow upload", start the upload, and press the dialog's **Close** while it runs.
- [x] Choose **Offline** before the upload ends. **See:** a toast saying files were left, with an **Open** button.
- [x] Press F6 until focus reaches the toast. **Hear:** its message. Press Tab to its Open. **Hear:** "Open", button.   - though this works, we have to tab through dozens and dozens of spots throughout the Campaigns Admin Panel, then the Wordpress footer parts, in order to reach it.  Is that expected?
- [ ] Choose **No throttling**, press **Open**, then **Retry**, so the photos arrive. Close the dialog.  - Again, there is no Retry

**Result:** Not done

**Notes:**
- Agent, 2026-11-30: the sitting's date is not known, so this may have run after 2026-11-27, when the server stopped being able to write uploads. The missing reason line and Retry may come from that, since the server refused the files. Redo once uploads work. The long Tab path from the toast to its Open is a fault either way.

```text

```

### R9. AP2: a campaign row by keyboard

**Closes:** all of AP2.

- [x] In Admin Panel, **Campaigns**, Tab to "Mullion QA: 3:2 photos"'s row.
- [ ] On its Edit button. **Hear:** "Edit" with the campaign's title, as a button.  Works, but edit is said so quickly prior to the campaign title that it's not intuitively obvious that edit is said at first
- [x] Tab to the dots button. **Hear:** "More actions for Mullion QA: 3:2 photos", button.
- [x] Press Enter. **See:** a menu opens. Arrow through it. **Hear,** each as a menu item and in this order: Add media, Clone, Move to another space (only when moving is allowed), the two exports, Archive (or Restore), Delete. Do not press any of them.
- [x] Press Escape. **Hear:** focus is back on "More actions for Mullion QA: 3:2 photos".
- [x] Press Space on the same button. **See:** the menu opens again. Press Escape.
- [ ] Open the menu and choose the ZIP export. While it runs: **See:** the dots button shows a spinner. Press Enter on it. **See:** the menu still opens. **Hear:** the ZIP item read as unavailable. Press Escape. If the export ends too quickly to check this, say so in the notes.  - The option gives a 404 toast, doesn't work

**Result:** Not done

**Notes:**
- Agent, 2026-11-30, from the interview: the Edit button's reading passes as it is (the user's decision). The ZIP export's 404 is a fault of the product, not the dev site: a browser probe on 2026-11-30, after uploads worked again, saw the same 404, and the server's log shows the ZIP failing to build (P81-I, I22). Redo that step once I22 is fixed.

```text

```

### R10. AP3: dialogs are announced by their title alone

**Closes:** all of AP3. For each dialog, listen to the first thing NVDA says as it opens, then close the dialog without changes.

- [ ] The campaign editor (a campaign row's **Edit**). **Hear:** "Edit Campaign, dialog", without its buttons' names.  - literally starts to recite every button and field
- [ ] Settings (Admin menu, **Settings**). **Hear:** "Settings", the space's name if it has one, and "dialog", without its buttons' names.  - everything being recited here too
- [ ] Keyboard Shortcuts (the Admin Panel's **Keyboard shortcuts** button). **Hear:** "Keyboard Shortcuts, dialog", without its buttons' names.  - everything being recited here too
- [ ] A gallery config editor (open a campaign from the gallery; in the viewer's **More actions**, **Edit campaign gallery**). **Hear:** its title and "dialog", without its buttons' names.  - everything being recited here too

**Result:** Not done

**Notes:**

```text

```

### R11. AP6, screen reader part: header dividers and menu separators

**Closes:** AP6's screen reader half. Its phone half is T3.

- [x] Open the campaign editor. Move through its header, from the title through the buttons to the close (Tab, or the arrow keys in browse mode). **Hear:** the buttons and the close, with nothing read for the divider between them (no "separator").
- [x] The same in Settings' header.
- [x] The same in Keyboard Shortcuts' header.
- [x] Open a campaign row's **More actions** and arrow down to Delete. **Hear:** only the items. No separator is read, and the arrow goes from the item before the separator straight to Delete. Press Escape.

**Result:** done

**Notes:**

```text

```

### R12. BP1: the builder's properties panel

**Closes:** all of BP1.

- [ ] Open the manual layout. Add a slot (**Add Slot**) and a text layer (**Add text**, in the Layers panel). - Add slot works and is spoken.  Add text is giving the Upgrade to Pro toast and reciting, despite the mullion-edition.json being set to "premium": true. 
- [ ] Click the slot. **See:** the panel's tab reads "Properties · Slot". Click the text layer: "Properties · Text layer". Click the empty canvas: "Properties · Canvas".
- [ ] Select the slot and Tab through its properties. **Hear:** every field by its label, for example "Name", "X position", "Fit", "Radius".
- [ ] **Hear:** each section's header row read as a button, with "expanded" or "collapsed".
- [ ] Tab to the focus grid. **Hear:** "Focus", a radio group, with the centre one checked.
- [ ] Press the arrow keys in the grid. **Hear:** Left and Right move the choice by column, Up and Down by row, and each new position is read as checked. Home and End go to the corners.
- [ ] Tab to each slider. **Hear:** its label and its value. **See:** the value printed at the end of its row.
- [ ] Leave the builder without saving.

**Result:** Not done

**Notes:**

```text

```

### R13. BF1: the unsaved dot and the history list

**Closes:** all of BF1. The runbook's summary table lists only its screen reader half, but the rest uses the same steps and needs nothing more.

- [x] Admin Panel, **Layouts**, **New Layout**. Add a slot.
- [x] **See:** an amber dot before the layout's name. Hover it. **See:** "Unsaved changes".
- [ ] Move to the dot with the reader (browse mode). **Hear:** "Unsaved changes", read as an image or graphic.  - just says "unsaved" and nothing else
- [ ] Make two more changes (three in all; adding slots will do), then undo one (Ctrl+Z).
- [ ] Open the history from its clock icon. **See:** the current entry in the primary ink with a rail at its start; the undone entry in the muted ink; "Initial state" with no bin icon. - Undo reveals a confusing aspect of the slots.  Per added slot, since I tested it with an existing campaign's media, auto adds a slot with the media as is our expected behavior. However under the hood this does an "add slot" and "update slot" in sequence, revealed in the history.  So to actually undo a slot, it's 2 undos, the first to undo the "update" which adds the image, second to undo the "add slot". However the first undo does remove the slot from the Layers, I don't see it and adding another slot takes the number.  The "add slot" entry just remains as-if active in the history, which can be confusing to anyone who goes through it, AND will absorb an undo action if they're active.
- [ ] Tab into the list. **Hear:** the current entry announced as the current step (NVDA says "current step"), and "Initial state" read as "Jump to initial state".  - Says "jump to initial state *button*"
- [x] **See:** on each row you Tab to, the focus ring lies inside the row's edges.
- [x] Leave the builder without saving.

**Result:** Not done

**Notes:**
- Agent, 2026-11-30, from the interview: after one Ctrl+Z on a slot auto-filled with the campaign's photo, the whole slot vanished from the canvas and Layers, while the history still showed "Add slot" as active; the next undo was spent on it. "Jump to initial state, button" is the expected reading. "Current step" and the history's look were not checked.

```text

```

### R14. BF2 and BC3, screen reader parts: choosing media and a missing file

**Closes:** BF2's two screen reader lines, and BC3's line "a screen reader reads Slot 1: (name), not found". The rest of BF2 is M12, and the rest of BC3 is M10.

- [ ] Open the manual layout. If it has no slot, add one. Select Slot 1.  - One disparity is that in some context the reader calls them slots, and within the layers panel it calls them layers.  They should *always* be called layers.  Drop the "slots" language.
- [x] In the **Media** panel, use **Add media** to upload `qa-throwaway-slot.jpg`. Skip this if M10 or M12 already did it.
- [ ] With the keyboard only, Tab to **Choose** (or **Replace**) in Slot 1's Media row and press Enter. **Hear:** "Choosing for Slot 1", read out as the Media panel comes forward.  - Doesn't say this, instead says "Open Dialog" and starts to read the filenames
- [ ] Move to `qa-throwaway-slot` in the list and press Enter. Save the layout.  - I'm assuming here that you wanted me to upload the file.  Fails anyway in 2 ways.  By default in add media, the "Add to" is General library, and upload failure says "cannot create overlay upload directory.  If I switch "Add to" to the gallery name, the failure says "could not be moved to wp-content/uploads/2026/11".   Yes to be clear I chose Add media, and not Upload to library or anything like that.  Clearly broken functionality.  Cannot complete R14
- [ ] In wp-admin, **Media**, **Library**, open `qa-throwaway-slot` and choose **Delete permanently**. Reopen the manual layout. Skip this if M10 or M12 already did it.
- [ ] Tab into the canvas until Slot 1 has focus. **Hear:** "Slot 1: qa-throwaway-slot, not found".

**Result:** Not done

**Notes:**
- Agent, 2026-11-30, from the interview: the builder should say "layer" everywhere, never "slot": "Add layer", "Layer 1", "Properties · Layer". The icon before each layer's name tells a media layer from a text layer and any other kind. The upload failures here are the server's (see "The web server can write to wp-content"); "Choose" reads "Replace" once a slot has a photo.

```text

```

### R15. BF3, screen reader part: the View and Options menus

**Closes:** BF3's screen reader half. The rest is M13.

- [ ] Open the manual layout. Open the **View** menu. **Hear:** each panel and canvas item read with its state, for example "Show grid, not checked".  - all are stated correctly, but "not checked" has no small pause or anything to make it more "hearable", it's a runon sentence right now, i.e. "Show grid not checked 4 of 11", rather than "show grid, not checked, 4 of 11" with a little pacing.  Not sure if that's the NV tool or our setup though.
- [x] Press Enter on **Show grid**. **See:** the grid appears. Reopen View. **Hear:** "Show grid, checked". Press it again to turn the grid off.
- [x] Open the **Options** menu. **Hear:** the two workspace choices read as radio items, one of them checked. Press Escape.

**Result:** Not done

**Notes:**
- Agent, 2026-11-30: counted as a pass. NVDA does not pause between an item's name, its state and its position, and the page cannot add one; the state itself was read right on every item.

```text

```

### R16. BF4, screen reader part: Align, Distribute and Snap

**Closes:** BF4's screen reader half. The rest is M14.

- [x] Open the manual layout. Have three slots, and select all three.
- [x] Open **Edit**, arrow to **Align** and press Right Arrow. **Hear:** its submenu opens on "Align left edges". Press Left Arrow. **Hear:** back on "Align". Press Escape.
- [x] Select only two slots. Open **Edit**, then **Distribute**'s submenu. **Hear:** each item read as unavailable, with "Select three or more slots to distribute." as its description. Press Escape.
- [x] Tab to the selection toolbar's **Align and distribute**. **Hear:** a menu button. Open it. **Hear:** the same items, under "Align" and "Distribute". Press Escape.
- [ ] In the footer, set Snap to **Off**. Tab to the sensitivity slider. **Hear:** its value, and that it is unavailable.  - The Sensitivity label reads, the value doesn't. And I found when the grayed out sensitivity value is clicked, NV starts to read every option in the footer.
- [x] Leave the builder without saving.

**Result:** Not done

**Notes:**

```text

```

### R17. BF5, screen reader part: the Layers tree and the dock's tabs

**Closes:** BF5's screen reader half. Its touch half is T7, and the rest is M15.

- [x] Open the manual layout. Have four slots. Group two of them, hide one (its eye in Layers) and lock one (its lock).
- [x] Tab into the Layers list. **Hear:** a tree grid named "Layers", and the focused row with its states, for example "Media Layer 3, Hidden, selected".
- [x] Press Up and Down Arrow. **Hear:** each row. **See:** the selection on the canvas does not change.
- [x] Press Enter on a row. **Hear:** that it is now selected.
- [x] Press Right Arrow on a row. **Hear:** its first button. Press Left Arrow. **Hear:** back on the row.
- [x] On the group's row, press Left and Right Arrow. **Hear:** "collapsed" and "expanded".
- [x] Press F2 on a row. **See:** its name becomes editable. Press Escape. **Hear:** back on the row. Do it again and press Enter instead. **Hear:** back on the row.
- [ ] On the group's row, press Right Arrow through its controls. **Hear:** names that include "group", such as "Hide group" and "Group options".  - right arrow does not nav through the layer options
- [ ] Open **Group options**. **Hear:** Ungroup and Rename. Choose Rename. **See:** focus is in the name field. Press Escape. - Can't do, menu not working
- [ ] Hide the group. **See:** its members' names turn muted. **Hear:** each member read as "Hidden with its group".  - Can't do, can't nav to the hide button, skipping the rest bc of broken functionality
- [ ] From inside the list, press Tab once. **See:** focus leaves the list in that one press.
- [ ] Tab to the dock's tabs. **Hear:** each row of tabs read as a tab list, and the chosen tab as selected.
- [ ] Press the arrow keys. **Hear:** each tab. **See:** the panel does not change yet. Press Enter. **See:** that tab is chosen. **Hear:** the panel below read as that tab's panel.
- [ ] Leave the builder without saving.

**Result:** Not done

**Notes:**

```text

```

### R18. BF6, screen reader part: guides by keyboard

**Closes:** BF6's screen reader half. The rest is M16.

- [x] Open the manual layout. In **View**, choose **Add vertical guide**, then **Add horizontal guide**.
- [ ] Tab from the Canvas panel until a guide takes focus. **Hear:** the vertical one first, read as "Vertical guide, slider, 50%".  - says this, but "L delete" at the end, which I assume is the buttons being read, but is confusing.
- [x] Press Left and Right Arrow (across the guide). **Hear:** it moves 1% a press. Hold Shift: 10% a press. Press Up and Down Arrow (along it). **See:** nothing changes.
- [x] **See:** its lock and delete buttons appear beside it, and the guide is not drawn as selected.
- [x] Press L. **Hear:** it is locked. Press an arrow. **See:** it no longer moves.
- [x] Press Delete. **See:** the guide is gone. **Hear:** focus is on the next guide.
- [x] Leave the builder without saving.

**Result:** Not done

**Notes:**
- Agent, 2026-11-30: counted as a pass, with a follow-up. The name, role and value were right; the trailing "L delete" is the guide's key hints read without their meaning, which should read as words (for example "L to lock, Delete to remove") or not at all.

```text

```

### R19. SP1: choosing a space by keyboard

**Closes:** all of SP1.

- [x] In wp-admin's side menu, under the plugin's campaigns menu, open **Spaces** (the page titled "Gallery Spaces").
- [x] Tab from the **Spaces** tab. **Hear:** after its panel, focus goes to the first space's name, read as "(name), button".
- [x] Tab to a space other than the default and press Enter. **Hear:** it is read as current. **See:** a rail appears at its row's start, its name turns the accent colour, and the Settings, Access and Library tabs become available.
- [x] Press Tab. **See:** focus moves to the next control, and the chosen row keeps its rail.
- [x] Move to the default space's badge. **Hear:** "default".
- [x] On the front end, open Admin Panel, then its **Manage spaces** button, and repeat the steps above in that dialog. **Hear** and **See:** the same.

**Result:** done

**Notes:**

```text

```

### R20. LD4, screen reader part: the locked card

**Closes:** LD4's screen reader half.

- [ ] In a private window (so you are signed out), open https://wordpress.lan/ and find "Mullion QA: access". It is private, so it shows as a locked card.  - it doesn't show at all, can't do
- [ ] Move to the card with the reader. **Hear:** a group, "Campaign Mullion QA: access is locked" (the runbook gives it as "Campaign ... is locked").
- [ ] Press Tab inside it. **Hear:** the email field and the **Request Access** button, both reached inside the card.

**Result:** Not done

**Notes:**
- Agent, 2026-11-30: a signed-out visitor is never sent private campaigns, so the locked card cannot appear in a private window. The user's decision (2026-11-30): each private campaign gets a "Hide" toggle. Hidden, only people with access ever see it. Not hidden (the default, for new and existing campaigns), everyone, signed out included, sees it as a locked card, a teaser. R20 and R21 wait for that. The gallery's existing Access mode switch (Lock or Hide, above the gallery for admins) is gallery-wide, and works only on what the server sends.

```text

```

### R21. LD4, Firefox part: the locked card

**Closes:** LD4's "locked card in Firefox" (also release step D2). This part is open in the runbook's status table but missing from its summary table. It needs Firefox but no screen reader.

- [ ] In a Firefox private window, open https://wordpress.lan/ and find "Mullion QA: access".
- [ ] **See:** the request form on the locked card at full strength, not faded.  -  Same as R20, can't do
- [ ] **See:** the photo faded. (A campaign with a company would also show its badge and brand edge faded; a campaign with no company has neither.)
- [ ] **See:** the title, description, tags and counts in muted inks, plainly readable and not see-through.
- [ ] Click the email field, type `manual-qa@example.com`, and press **Request Access**. **See:** a confirmation replaces the form.

**Result:** Not done

**Notes:**
- Agent, 2026-11-30: blocked as R20 is; see its notes.

```text

```

### R22. E1: NVDA's reading of the category lists

**Closes:** E1's open part, NVDA's actual reading.

- [x] Keep the Speech viewer open. In Admin Panel, Tab into its category list (the row of tabs: Campaigns, Media, Layouts and so on) and arrow through every tab.
- [x] **Hear** (and see in the Speech viewer): one entry per tab, "(name), tab, n of m", with "selected" on the selected one. It fails if any tab gets two entries; the old fault was a first entry cut off after its first word.
- [x] Do the same in Settings' category list (Appearance, Campaign Cards and so on).
- [x] If any tab was read twice, paste the Speech viewer's lines into the notes, with NVDA's version and the browser's.

**Result:** done

**Notes:**

```text

```

---

## Sitting 2: a touch screen

**You need:** a phone for T1 to T3, and a tablet for the builder items T4 to T7 (a phone in landscape will do if the builder fits; a touch-screen laptop also counts). Chrome's device emulation does not count: it fakes the pointer type, not the gestures.

**Sitting record**

- Date: 11/22/2026
- Build (commit deployed): ba4517b535c02188f282ab55477f3ac0d74e86e2
- Phone (model and OS) and browser:  Galaxy A14 5G (SM-A146U), Android 15, One UI 7.0
- Tablet (model and OS) and browser: Galaxy Tab SM-T510, Android 10

**Setup**

- [ ] On each device, sign in at https://wordpress.lan/wp-login.php as the administrator and open the front page. **See:** the gallery and the Admin button.

### T1. TY3: number labels on a touch screen

**Closes:** all of TY3. On the phone.

- [x] Open the Admin menu, **Settings**, **Typography**, and open **Gallery Title**.
- [x] Put a finger on the **Font Size** label and swipe up or down. **See:** the panel scrolls, and Font Size's value does not change.
- [x] Put a finger on the same label and drag sideways. **See:** the value changes steadily with the drag (about one step for every 2 CSS pixels), without jumps.
- [x] Tap the label. **See:** the field takes focus.
- [x] Leave Settings without saving.

**Result:** done

**Notes:**

```text

```

### T2. AP4: tapping the campaign list on a phone

**Closes:** AP4's tapping part. Its layout already passed in the browser.

- [x] Open the Admin menu, then **Admin Panel**. **See:** each campaign is a card with an Edit button and a dots button.
- [x] Tap "Mullion QA: manual B"'s dots button. **See:** the whole menu fits on the screen.
- [x] Tap **Add media**. **See:** Add media opens, not a neighbouring item. Close it.
- [x] Open the menu again and tap **Move to another space**, if it is listed. **See:** it opens. Cancel it.
- [x] Open the menu again and tap **Delete**. **See:** a question opens ("This permanently deletes ..."). Answer **Cancel**.
- [x] Every tap opened the item you aimed at. If one hit its neighbour, say which in the notes.

**Result:** done

**Notes:**

```text

```

### T3. AP6 on a phone: dialog headers and the row menu

**Closes:** AP6's phone half. Its screen reader half is R11.

For each header: all its buttons and the close are visible, and nothing overlaps or is cut off. They are either on one row, with a divider between the buttons and the close, or, when one row does not fit, on two rows: the title and the close on the first, the buttons on the second, with no divider. In both layouts, Save is not hard against the close.

- [x] The campaign editor (a card's **Edit**). Close it.
- [x] Settings, as it opens.
- [x] Settings after changing one setting (a change adds buttons to its header). Leave without saving.
- [x] Keyboard Shortcuts, if the phone layout offers it. If it does not, say so in the notes.
- [ ] Open a card's dots menu. **See:** Delete in a group of its own, after a separator line.  - Delete isn't there
- [ ] (Added 2026-11-30, since the step above did not say which card.) In the Admin Panel, open a campaign card's dots menu, the one T2 used. **See:** Delete in a group of its own, after a separator line.

**Result:** Not done

**Notes:**
- There are no keyboard shortcuts
- Agent, 2026-11-30, from the interview: the menu checked above was the dots menu inside an opened campaign (the viewer's), which has no Delete. The Admin Panel card's menu, which T2 used, has Delete in red; whether it sits after a separator is still to check.

```text

```

### T4. BC1 on a touch screen: the slot toolbar at any zoom

**Closes:** BC1's touch part. The mouse part is M8.

- [x] On the tablet, open the manual layout (Admin Panel, **Layouts**, its Edit). Add a slot if there is none, and tap it to select it.
- [ ] Set the zoom to 25%, 100% and 400% in turn, from the footer's zoom control. At each, tap every button of the slot toolbar. Use the builder's Undo after any tap that changes the layout.  - there are no zoom controls.  There's a zoom button that says 100%, does nothing with tap nor tap&swipe in any direction.  To it's left is a expand/full looking button, centers the canvas, the zoom button then says 51%.  Tapping zoom button then resets it and the view to 100%
- [ ] (Added 2026-11-30: the footer has no zoom buttons, so the step above could not be done.) Zoom with two fingers on the canvas. The footer's readout shows the zoom, and tapping it returns to 100%. Go to about 25%, 100% and 400% in turn, and at each tap every button of the slot toolbar, using the builder's Undo after any tap that changes the layout. If pinching does nothing, write so in the notes.

| Each toolbar button takes the tap | 25% | 100% | 400% |
|---|---|---|---|
| Result | | | |

- [x] Leave the builder without saving.

**Result:** Not done

**Notes:**
- Agent, 2026-11-30, from the interview: pinching was not tried.

```text

```

### T5. BC2 on a touch screen: a slot's corners

**Closes:** BC2's touch part. The mouse part is M9. Synthetic touch in the browser tests never resized a slot, so this is the first real check of it.

- [x] In the manual layout, have two slots. Tap the empty canvas so nothing is selected.
- [x] Press a corner of an unselected slot. **See:** the slot becomes selected, and its size does not change.
- [ ] Drag a corner dot of the selected slot. **See:** the slot resizes.  - doesn't work
- [ ] Leave the builder without saving.

**Result:** Not done

**Notes:**
- another bug: having layer selected, then tapping another to select it, or tapping any empty canvas space, moves the originally selected layer to that spot.  We should only be moving layers by tap & drag in order to avoid annoying accidental moves, right?

```text

```

### T6. BP2 on a touch screen: dragging labels in the properties panel

**Closes:** BP2's touch part. The mouse part is M11.

- [ ] In the manual layout, have a slot and a text layer (**Add text**, in Layers).  - Can't do text, something wrong with the Pro setting as mentioned in previous QA testing.  Can't do T6 until that's addressed.
- [ ] Select the slot for the first three rows below, and the text layer for the last. On each label, start a vertical swipe, then a sideways drag.

| Label | A vertical swipe scrolls the panel, and the value does not change | A sideways drag changes the value |
|---|---|---|
| "X", inside the X position field | | |
| "Radius" | | |
| "Z-Index" | | |
| "Rotation", on the text layer | | |

- [ ] Leave the builder without saving.

**Result:** Not done

**Notes:**

```text

```

### T7. BF5 on a touch screen: Layers rows without hover

**Closes:** BF5's touch part.

- [x] In the manual layout, with two or more slots, look at the Layers list without touching it. **See:** every row shows its eye, lock, more and delete buttons.
- [x] Leave the builder without saving.

**Result:** done

**Notes:**

```text

```

---

## Sitting 3: real Chrome and Brave

**You need:** desktop Chrome in a normal window, on any OS (not the browser the test suites run, which is headless); and Brave on Windows (from brave.com) for C2.

**Sitting record**

- Date:
- Build (commit deployed):
- Chrome version and OS:
- Brave version:

### C1. TY4: no "Press Esc" bubble

**Closes:** all of TY4.

- [x] In Chrome, signed in, open the Admin menu, **Settings**, **Typography**, and open **Gallery Title**.
- [x] Click the **Font Size** label once. **See:** the field takes focus, the mouse cursor stays visible, and no "Press Esc to show your cursor" bubble appears at the top of the window.
- [x] Drag sideways on the label. **See:** the value changes, the cursor stays visible, and no bubble appears.
- [x] Choose another tab, such as **Gallery Style**, and try to drag sideways on a number field's label. **See:** nothing drags. Only Typography's labels drag.
- [x] Leave Settings without saving.

**Result:** Pass (confirmed in the interview, 2026-11-30)

**Notes:**

```text

```

### C2. E2: the Admin menu at 320px in Brave, with classic scrollbars

**Closes:** E2's open part, Brave on Windows.

- [x] In Windows Settings, **Accessibility**, **Visual effects**, turn **Always show scrollbars** on. Write its old setting in the notes.
- [x] In Brave, sign in to the dev site and open the front page.
- [x] Open DevTools (F12) docked to the right, and drag the line between the page and DevTools until the page is 320px wide. Brave shows the page's size at its top right while you drag. (This keeps the classic scrollbar, which device mode may replace.)
- [x] Open the gallery's Admin menu and watch for ten seconds. **See:** the menu stays still.
- [x] **See:** the page's scrollbar goes away once when the menu opens, and comes back once when it closes. It fails if the menu or the scrollbar keeps flickering.
- [x] Put **Always show scrollbars** back as it was.

**Result:** Pass (confirmed in the interview, 2026-11-30)

**Notes:**

```text

```

---

## Sitting 4: the review sheet

**Already passed, not repeated here:** LD1, LD2, LD4 (Chrome) and TY5, judged by the designer from the review sheets on four themes (2026-11-08, build 1f951631). Two parts remain: IR1's cover corners and ST1's Settings tabs at both widths.

**You need:** screenshots of the deployed build laid out as two sheets, and an image viewer that can zoom. The prep is commands only, and an agent can do it.

**Sitting record**

- Date:
- Build the screenshots were taken on:

**Prep**

- [x] Capture on the deployed build. In WSL, from the repository, run the two specs one at a time (never two Playwright runs at once). Both put back everything they change.
  ```bash
  export MULLION_DEVSITE_USER=... MULLION_DEVSITE_PASSWORD=...   # the /see-wp skill has them
  export MULLION_DEVSITE_WP_PATH=$HOME/wordpress
  BUILD=<the deployed commit>
  export DEVSITE_OUT=~/projects/mullion-gallery-work/research/p81b-devsite/shots-$BUILD
  npx playwright test -c playwright.devsite.config.ts review-sheet.spec.ts
  npx playwright test -c playwright.devsite.config.ts settings-walk.spec.ts
  ```
- [x] Lay them out as two sheets:
  ```bash
  W=~/projects/mullion-gallery-work
  S=$DEVSITE_OUT
  python3 $W/captures/compose-sheet.py $W/research/p81b-devsite/sheets/ir1-cover-$BUILD.png "IR1: the viewer's cover corners" \
    "default-light and default-dark|$S/default-light-05-viewer-cover.png|$S/default-dark-05-viewer-cover.png" \
    "solarized-light and darcula|$S/solarized-light-05-viewer-cover.png|$S/darcula-05-viewer-cover.png"
  python3 $W/captures/compose-sheet.py $W/research/p81b-devsite/sheets/st1-tabs-$BUILD.png "ST1: the Settings tabs" --heads "Desktop|Phone" \
    $(for t in Appearance Campaign-Cards Campaign-Viewer Gallery-Layout Gallery-Navigation Gallery-Style Typography; do echo "$t|$S/ST1-desktop-$t.png|$S/ST1-phone-$t.png"; done)
  ```

### S1. IR1: the viewer's cover corners

**Closes:** IR1's open part, the cover's corners.

Open `sheets/ir1-cover-<build>.png` and zoom in on the cover photo's two top corners on each theme. Pass when the photo's top corners follow the dialog's rounded corners (no square photo corner poking past the curve), with one even border round them (no doubled line and no gap between the photo and the border).

| Theme | The corners follow the dialog's, with one even border |
|---|---|
| default-light | ok|
| default-dark | ok|
| solarized-light | ok|
| darcula |ok |

**Result:** done

**Notes:**

```text

```

### S2. ST1: the Settings tabs at both widths

**Closes:** ST1's tabs on the review sheet.

Open `sheets/st1-tabs-<build>.png`. Pass a cell when nothing is cut off at any edge, nothing runs off to the side, and any focus ring that shows is whole. The tab strip scrolls sideways by design, so a tab strip running past the edge does not count against it.

| Tab | Desktop | Phone |
|---|---|---|
| Appearance | ok|ok |
| Campaign Cards |ok |ok |
| Campaign Viewer |ok | ok|
| Gallery Layout |ok |ok |
| Gallery Navigation |ok |ok |
| Gallery Style | ok| ok|
| Typography |ok |ok |

**Result:** done

**Notes:**
- the bottom of the hook of the lowercase letter "g" in the "Save Changes" button gets cut off.  Might be simpler to just change the language to "Save", which should be self explanatory. 
- Agent, 2026-11-30, from the interview: fix the clipped descender (it would cut other buttons and translations too) and relabel the button "Save".

```text

```

---

## Sitting 5: by hand on the dev site

These checks have not been given to the browser suite yet. Each could be in a later session; doing them by hand closes them now.

**You need:** desktop Chrome with a mouse and keyboard, the "Slow upload" profile, the photos from [Before any sitting](#before-any-sitting), and access to wp-admin. No screen reader.

**Sitting record**

- Date: 11/30/26
- Build (commit deployed):  ba4517b535c02188f282ab55477f3ac0d74e86e2
- Chrome version and OS: 158.0.8127.88, Windows 11

**Setup**

- [x] The manual layout exists (see Sitting 1's setup): Admin Panel, **Layouts**, **New Layout**, named "Mullion QA: manual layout".
- [x] You know where the site's theme is set: Settings, **Appearance**. Items M1 and M7 change it; write its current value here before you start: ________

### M1. TY1: Typography with a saved theme and with none

**Closes:** all of TY1.

- [x] On the front page, open Settings, **Appearance**, choose **solarized-light** and save.
- [x] Open **Typography** and open **Gallery Title**. **See:** its specimen in the theme's typeface, and its empty fields showing the theme's values followed by "· theme" (for example "22 · theme").
- [x] Put the theme back (Appearance, the value from the setup) and save.
- [x] In wp-admin, **Gallery Spaces**, create a space named "Mullion QA: no theme". Its Settings have never been saved.
- [x] In wp-admin, **Pages**, **Add New**: title "Mullion QA: no theme", content the shortcode `[mullion-gallery space="<the new space's slug>"]`. Publish it and open it.
- [x] In that gallery, open Settings, **Typography**, **Gallery Title**. **See:** the specimen in the typeface of the theme the gallery is drawn in, its empty fields showing that theme's values with "· theme", and nothing blank or broken. If the empty fields show anything else, write it in the notes.
- [x] Leave Settings without saving. Keep the space and page for the next run, or archive the space and trash the page. Say which in the notes.

**Result:** done

**Notes:**
- space and page kept

```text

```

### M2. TY7: the gear popovers

**Closes:** TY7, except the screen reader's name for Reset (R6).

- [x] On the front page, open the gear beside the gallery's heading. **See:** "Title Typography" is a closed row under the popover's title, the popover's title is larger and bolder than the row, and the row lines up with the fields above it.
- [x] Open a campaign, then the gear on its cover (top left of the photo). **See:** the same, with a "Title Typography" row.
- [x] In the same viewer, open the gear beside the About heading. **See:** the same, with the row named "Heading Typography".
- [x] Open the gear by the viewer's Stats section. **See:** its title is the same size as the other popovers' titles.
- [x] In any of these, open the Typography row. **See:** the fields run one to a row, none sits under the scroll bar, and every placeholder reads in full (for example "22 · theme" beside px, and "0 · theme").
- [x] In the cover's popover, open its Typography row. **See:** its fields show the title's values, not "Default".
- [x] Set one field and close the row. **See:** the row reads "1 set", with a Reset at its right. Press Reset. **See:** the field is empty again.

**Result:** done

**Notes:**

```text

```

### M3. TY8, gear popover half: placeholders follow the unit

**Closes:** TY8's gear popover half. Its Settings half passed in the browser. This half is open in the runbook's status table but missing from its summary table.

- [x] Open the gear beside the gallery's heading, then its **Title Typography** row.
- [x] Change Font Size's unit from px to em. **See:** the placeholder converts to em: its number changes to the em value, still followed by "· theme".
- [x] Type a value, then clear it. **See:** the placeholder comes back, in em.
- [x] Change the unit back to px. Check the field is empty, and close the popover.

**Result:** done

**Notes:**

```text

```

### M4. UP1: a dropped connection, in the other three dialogs

**Closes:** UP1's open part. The campaign row's Add media passed in the browser; these are the other three dialogs.

The three dialogs:

- **Media tab:** Admin Panel, **Media** tab, choose "Mullion QA: manual A" above the list, then **Add Media**.
- **Builder:** open the manual layout, then **Add media** in its Media panel.
- **Manage Media:** open "Mullion QA: manual A" from the gallery, then the viewer's **More actions**, **Manage Media**.

In each: choose the three photos, choose "Slow upload", start the upload, and choose **Offline** before it finishes. Check the first three rows. Then choose **No throttling**, press Retry, and check the last two.

| What you should see | Media tab | Builder | Manage Media |
|---|---|---|---|
| The line above the button says the connection dropped | | | |
| The three files stay listed | | | |
| The button reads "Retry 3 files" | | | |
| After Retry, the upload finishes | | | |
| Each photo appears once, with no duplicates | | | |

**Result:** Not done

**Notes:**
- skipped because the expected things aren't there for upload, as I noted in previous tasks in this checklist.  Once that's fixed, I'll revisit these upload-based ones
- Agent, 2026-11-30: since 2026-11-27 the server could not write any upload (see "The web server can write to wp-content" in "Before any sitting"). M4 to M7 wait for that fix.

```text

```

### M5. UP2: closed in the middle of an upload, in all four dialogs

**Closes:** all of UP2.

The four dialogs are M4's three, plus **Row's Add media**: Admin Panel, **Campaigns**, "Mullion QA: manual A"'s **More actions**, **Add media**.

In each dialog, do two runs. **Run 1:** choose the three photos, choose "Slow upload", start, press **Close**, and let it finish. **Run 2:** the same, but choose **Offline** before it ends, then check the rest. Finish with **No throttling** and Retry.

| What you should see | Media tab | Builder | Manage Media | Row's Add media |
|---|---|---|---|---|
| Run 1: the dialog closes and the upload carries on (the Network tab shows the request still running) | | | | |
| Run 1: when it ends, a toast says how many photos arrived | | | | |
| Run 2: the toast offers "Open" and stays until you dismiss it (wait 15 seconds) | | | | |
| Run 2: Open brings the dialog back with the list as it was | | | | |
| Run 2: closing it and opening the dialog the ordinary way, for the same campaign or layout, shows the same list | | | | |

**Result:** Not done

**Notes:**

```text

```

### M6. AP1: a kept upload list stays with its campaign

**Closes:** all of AP1. The rule (the user's decision, 2026-11-03): a list kept behind a closed dialog belongs to the campaign it was started for. Here A is "Mullion QA: manual A" and B is "Mullion QA: manual B". Use "Slow upload" throughout, and **Offline** where a step says the upload should fail. Choose **No throttling** at the end of each place.

**The Admin Panel's rows**

- [ ] Start an upload from A's **More actions**, **Add media**, and close the dialog.
- [ ] Open B's **Add media**. **See:** its list is empty. Close it.
- [ ] Choose **Offline** so A's upload fails. Press **Open** on A's toast. **See:** A's list.

**The Media tab**

- [ ] On the **Media** tab, choose A above the list, open **Add Media**, start an upload, and close the dialog.
- [ ] Choose B above the list. **See:** B's Add Media is empty, and B's grid never shows A's photos.
- [ ] Choose **Offline** so A's upload fails. Press **Open** on A's toast. **See:** the tab switches back to A, with A's list.
- [ ] Choose **No throttling** and press Retry. **See:** the photos are added to A, not B.

**Manage Media**

- [ ] From A's viewer, **More actions**, **Manage Media**: start an upload, and close the dialog.
- [ ] From B's viewer, open **Manage Media**. **See:** its list is empty. Close it.
- [ ] Choose **Offline** so A's upload fails. Press **Open** on A's toast. **See:** A's list. Choose **No throttling**, press Retry. **See:** the photos are added to A.

**The campaign editor**

- [ ] Open A's editor (its row's **Edit**), go to its **Media** tab and choose the photos (it uploads at once). Close the editor, and choose **Discard** if asked.
- [ ] Before A's upload ends, open B's editor and its Media tab. **See:** A's photos are not there. Close it.
- [ ] After the upload ends, open A's editor again. **See:** the photos are in A's Media tab.

**Result:** Not done

**Notes:**

```text

```

### M7. FB1: the fallback image

**Closes:** all of FB1.

Setup:

- [ ] Create a campaign "Mullion QA: manual no image" with no media and no cover. Save it.
- [ ] Create a campaign "Mullion QA: manual lost cover". In its editor, set its cover (the thumbnail field) to `qa-throwaway-cover.jpg`, uploading it there. Save it.
- [ ] In wp-admin, **Media**, **Library**, open `qa-throwaway-cover` and choose **Delete permanently**.

Then check the two campaigns on **default-light** and on **default-dark** (Settings, **Appearance**, choose the theme and save):

| What you should see | default-light | default-dark |
|---|---|---|
| Both cards show three panes in the theme's border colour, on its surface | | |
| Neither card shows "Mullion" text or a broken-image icon | | |
| Opened, each viewer has no photo band | | |
| Opened, the close (and a company badge, if the campaign had a company) sits in a row above the title | | |

- [ ] Put the theme back to the value from the setup and save.
- [ ] Edit "Mullion QA: manual lost cover". **See:** its thumbnail field shows the warning glyph and "Thumbnail: not found", with a Replace button. Close without saving.
- [ ] Edit "Mullion QA: manual no image", change only its description, and save. Open its editor again. **See:** it still has no cover: the field is empty, not the placeholder.

**Result:** Not done

**Notes:**
- upload is broken: "code": "mullion_bad_request",
    "message": "The uploaded file could not be moved to wp-content\/uploads\/2026\/11.",
    "data": {
        "status": 400
    }
- Agent, 2026-11-30: the server's fault, not the product's: Apache could not write to wp-content after its update of 2026-11-27 (see "Before any sitting").

```text

```

### M8. BC1 with a mouse: the builder's chrome at every zoom

**Closes:** BC1's mouse part. The touch part is T4.

- [x] Open the manual layout, add a slot (**Add Slot**) and select it.
- [x] Zoom from 25% to 400% and back, with the + and - keys (0 returns to 100%) and with the footer's zoom readout. **See,** at every zoom: the slot toolbar, the size chip above the artboard, the index badge, the rotate handle and the corner dots stay the same size on screen. Only the layout grows and shrinks.
- [x] **See:** the size chip is never cut off at any zoom.  - Not cut off, but moves out of sight, I'm guessing that's expected behavior
- [x] Make the browser window short (about 600px tall) and press **Fit**, so the artboard fits by its height. **See:** the size chip is still whole.
- [x] Leave the builder without saving.

**Result:** done

**Notes:**
- Agent, 2026-11-30: the chip moving out of sight is expected. It hangs above the artboard, so at a high zoom it scrolls away with the artboard's top edge; it is never cut.

```text

```

### M9. BC2 with a mouse: the handles

**Closes:** BC2's mouse part. The touch part is T5.

- [ ] Open the manual layout and select a slot. At each zoom below, try each handle and fill the column. Undo after each change.

| What you should see | 25% | 100% | 200% |
|---|---|---|---|
| Dragging a corner dot resizes the slot | ok| ok| ok|
| Dragging an edge stretches it | ok| ok| ok|
| Dragging the rotate handle turns it | ok| ok| ok|
| Each drag starts on the first press, within about 12px of the dot's centre | ok| ok| ok|
| The live size readout under the slot stays legible | x|x | x|

- [x] Add a second slot and select the first. Hover the second, unselected one. **See:** a thin outline and its corner dots. Drag one of its corners. **See:** it resizes.
- [x] Move the pointer away from it. **See:** its dots go. Start a drag near that same corner. **See:** it selects the slot or draws a marquee, and does not resize.
- [x] Leave the builder without saving.

**Result:** done

**Notes:**
- there is no live size readout under the slot
- Agent, 2026-11-30, from the interview: the readout appears during a drag only from about 155% zoom, half cut off by the slot's bottom edge, and sits a little closer to the centre as the zoom grows. Below 155% it does not appear at all.

```text

```

### M10. BC3: what the builder draws over the artboard

**Closes:** BC3, except its screen reader line (R14).

- [ ] Open the manual layout. Click the empty canvas to show **Properties · Canvas**, and set its background colour to white (#ffffff).  - There is no place to change the background color in this location
- [ ] (Added 2026-11-30: the step above pointed to the wrong place.) In the Layers panel, select the **Background** row. In its properties, set the mode to **Color** and the colour to white (#ffffff). For black later, the same.
- [ ] Bring each item in the table into view and check it is clearly visible against what is behind it. Then repeat on a black background (#000000), and then over a photo: add a slot, choose any photo for it that is not a throwaway, and drag its corners until it covers the whole artboard.

| Item, and how to make it show | White | Black | Photo |
|---|---|---|---|
| A selected slot, and a selected text layer (**Add text** in Layers) | | | |
| An empty slot's dashed bounds (a slot with no media) | | | |
| A smart guide (drag a slot near another slot's edge) | | | |
| A guide and its two controls, with its delete neutral (View, **Add vertical guide**, then hover it) | | | |
| The marquee (drag across empty canvas) | | | |
| The tablet band and its label (set the footer's breakpoint to Tablet) | | | |
| The measurements (View, **Show measurements**) | | | |
| A drop target (drag a file from the Media panel over a slot) | | | |

- [ ] Set up the missing file, unless R14 or M12 already did: in the Media panel, **Add media** and upload `qa-throwaway-slot.jpg`; choose it for Slot 1; save the layout; in wp-admin, **Media**, **Library**, open `qa-throwaway-slot` and choose **Delete permanently**; reopen the manual layout.
- [ ] **See:** Slot 1 shows the three-pane placeholder with a warning glyph in its bottom-right corner. Hover the glyph. **See:** the tooltip "File not found".
- [ ] Hover the slot itself. **See:** its tooltip is the file's name.
- [ ] Open the preview. **See:** the placeholder, without the warning glyph.
- [ ] Leave the builder without saving the colour changes.

**Result:** Not done

**Notes:**
- Can't do because can't change the background color
- Agent, 2026-11-30: the background is set from the Background row in Layers (box added above). The text layer needs Pro switched on, and the missing file needs uploads; both were broken on the dev site (see "Before any sitting").

```text

```

### M11. BP2 with a mouse: dragging labels and letters

**Closes:** BP2's mouse part. The touch part is T6.

- [ ] Open the manual layout, with a slot and a text layer. Select the slot for the first three rows below and the text layer for the last.

| Label | A sideways drag changes the value, about one step per 2px | A plain click only focuses the field |
|---|---|---|
| "X", inside the X position field | | |
| "Radius" | | |
| "Z-Index" | | |
| "Rotation", on the text layer | | |

- [ ] Leave the builder without saving.

**Result:** Not done

**Notes:**
- unable to do, can't add the text layer despite the pro setting set, as I've mentioned earlier

```text

```

### M12. BF2: choosing a slot's media by keyboard

**Closes:** BF2, except its screen reader lines (R14).

- [ ] Open the manual layout and add a new slot with no media. Select it.
- [ ] With the keyboard only, Tab to **Choose** in its Media row and press Enter. **See:** the Media panel comes forward with "Choosing for Slot N" at its top, and focus is on the first file.  -- I don't see this "Choose" anywhere
- [ ] Press Enter on a file (not a throwaway). **See:** the slot shows it, the Media row names it, and focus is back on the row's button, which now reads **Replace**.
- [ ] Press Enter on **Replace** again, then Escape. **See:** focus is back on Replace, nothing has changed, and the slot is still selected.
- [ ] Close the Media panel from its tab row. Press Enter on **Replace**. **See:** the Media panel comes back.
- [ ] With the missing file set up (see M10), select Slot 1. **See:** its Media row shows the warning glyph and "qa-throwaway-slot: not found", with "not found" in amber.
- [ ] Leave the builder without saving.

**Result:** Not done

**Notes:**
- can't do, can't find "Choose"
- Agent, 2026-11-30: the Media row is in the selected slot's **Image** section, and it reads **Replace** when the slot already has a photo. R13's notes say the slots added there came filled with a campaign's photo, which would show Replace; a slot with no media shows Choose.

```text

```

### M13. BF3: the footer and Fit's names

**Closes:** BF3, except its screen reader half (R15). The dev site runs the Pro build, which this check needs.

- [ ] Open the manual layout in a wide window. **See:** the footer is one row: the breakpoint at the left; the hand tool, Fit and the zoom at the right.
- [ ] Narrow the window until the canvas panel is about 600px wide (DevTools' element picker shows its width). **See:** the footer wraps whole groups onto a second row and hides nothing.
- [ ] Select a slot and open **Edit**. **See:** its Arrange group offers "Fit selection to canvas".
- [ ] Select nothing and open **Edit**. **See:** it reads "Fit all slots to canvas".
- [ ] Set the footer's breakpoint to Tablet, select a slot and open **Edit**. **See:** it reads "Fit selection to Tablet".
- [ ] With nothing selected, open each header menu in turn and press Escape. **See:** each menu closes and the builder stays open.
- [ ] Leave the builder without saving.

**Result:** Not done

**Notes:**
- Pro not working
- Agent, 2026-11-30: Pro was off on the dev site for every sitting (see "Pro is switched on" in "Before any sitting").

```text

```

### M14. BF4: align, distribute and snap

**Closes:** BF4, except its screen reader half (R16).

- [x] Open the manual layout with three slots, and select all three. In **Edit**, **Align**, choose **Align left edges**. **See:** the slots move.
- [x] Press Ctrl+Z once. **See:** all three return in one step. Open the history (the clock icon). **See:** the step is named after the action.
- [x] Select only two slots and open **Edit**, **Distribute**. **See:** the line "Select three or more slots to distribute." is fully in view.
- [x] With a menu open, type N and then press Delete. **See:** no slot is added and none is deleted.
- [x] Set Snap to **Off** in the footer. **See:** the sensitivity slider stays in view with its value, and it cannot be dragged.
- [x] Leave the builder without saving.

**Result:** done

**Notes:**

```text

```

### M15. BF5: the Layers rows by mouse

**Closes:** BF5's mouse part. Its screen reader half is R17 and its touch half is T7.

- [x] Open the manual layout with four slots. Group two, then use the Layers rows' own buttons to hide one slot and lock another.
- [x] Hide the group with its eye. **See:** its members' names turn muted.
- [ ] Open the group row's **Group options** with the mouse. **See:** Ungroup and Rename. Choose **Rename**. **See:** the name field is ready to type in. Press Escape.  -- Broken. Menu opens, but moving mouse to select an option moves the layer selection and it's own menu.  Infinite chase of menus, can't actually click an option
- [ ] Leave the builder without saving.

**Result:** Not done

**Notes:**
- Agent, 2026-11-30, from the user: every Layers row's more-options menu does the same. It opens, but moving the pointer onto it moves the selection among the rows, and the menu follows, so no item can be chosen.

```text

```

### M16. BF6: a guide's focus ring on a light and a dark layout

**Closes:** BF6, except its screen reader half (R18).

- [ ] Open the manual layout and set the canvas background to white (#ffffff). In **View**, **Add vertical guide**. Press Tab until the guide has focus. **See:** the focus ring along the line is clearly visible.
- [ ] Set the background to black (#000000). **See:** the ring is still clearly visible.
- [ ] Leave the builder without saving.

**Result:** Not done

**Notes:**
- Can't do, can't change background
- Agent, 2026-11-30: the background is set from the Background row in Layers; see the box added to M10.

```text

```

### Found along the way

Faults the user noticed outside the items, 2026-11-30. They are filed with the rest (see [For the agent afterwards](#for-the-agent-afterwards)).

- Layout Builder: adding a slot zooms the canvas in a little, and each slot added zooms further. The user's suggestion: no zoom on adding; offer "Center on new slot" as a choice in the Options menu instead.
- Layout Builder: renaming the layout writes one history step per character typed ("Rename template" repeated). It should make one step, when the name is accepted (Enter), or after a pause in typing.
- Layout Builder, on a touch screen (T5's notes): with a layer selected, tapping another layer or empty canvas moves the selected layer to the tapped spot. A layer should move only by a press and drag.

---

## Second round: after the P81-I build is deployed

The first round found faults and blocked items; P81-I fixed them (see its table in `docs/PHASE81_REPORT.md`). This round is only what still needs a person. Since S2-R (2026-12-01), everything still open in it is in [PHASE81_MANUAL_QA_FOLLOWUP.md](PHASE81_MANUAL_QA_FOLLOWUP.md). Everything else from the first round is now checked by tests:

| First-round items | Now checked by |
|---|---|
| M4, M5, M6 (UP1's other dialogs, UP2, AP1) | `e2e-devsite/upload-dialogs.spec.ts` on the dev site |
| M11 (BP2 by mouse), M13 (BF3), M14 (BF4) | the builder's browser tests (`layout-builder-properties`, `-footer`, `-arrange`) |
| T3's last step (Delete in its own group on a phone) | `CampaignRowActions.test.tsx`: the phone's card menu is the same component |
| M8, M9 (BC1, BC2 by mouse), R15, R19, R22 | passed in the first round |

**Before you start**

- [ ] The build is deployed: `npm run build:wp`, then `./update_dev_plugin.sh` (it asks for your sudo password). Write the commit here: ________
- [ ] "Before any sitting" at the top of this checklist: Pro is on, and Apache can write to wp-content and make folders there. Both changed since the first round.
- [ ] A fresh database export, as "Before any sitting" describes.

The builder now says "layer" where it said "slot" ("Add Layer", "Layer 1"). Each kind is counted on its own, so a media layer and a text layer can both be "Layer 1": the icon tells them apart, and a screen reader hears the kind after the name ("Layer 1, media").

### S2-R. With NVDA (Chrome)

One box per item; NVDA's Speech viewer open, as in Sitting 1.

- [x] **AB2.** Tab to the floating Admin button. **Hear:** "Admin menu", then "Signed in as" and your account, as its description. Open the menu. **Hear:** the space items as radio items, the current one checked; Sign out as an ordinary item.
- [x] **TY2.** Settings, Typography, Gallery Title: set two fields, then move through the element headers. **Hear:** "Gallery Title, 2 set".
- [x] **TY6.** Typography, Card Company Name, Tab to Color. **Hear:** "Not applied on the badge's own color." after the label. The same for Access Badge Text.
- [x] **TY9.** Give "Mullion QA: manual A" a unified masonry gallery (note its settings first, and put them back after). In Admin Panel, Campaigns, move through its row's title cell in browse mode. **Hear:** "Custom gallery (Unified: masonry; Mode: unified)" as one phrase. The icon beside it says nothing and has no tooltip, by design.   - NOTE This works, but there's no indicator of what's being read. I'm assuming this is NVDA's issue and not ours.
- [x] **UP3.** Admin Panel, a campaign's Add media, three photos, "Slow upload", start, then Offline. **Hear:** the line above the button (the connection dropped) read once. Then close a dialog mid-upload and let it fail (Offline). Press F6. **Hear:** the toast's message. Press Tab. **Hear:** "Open", button, at once.
- [ ] **AP2's ZIP.** A campaign row's More actions, Export as ZIP. **See:** the file downloads. While it builds, open the menu again. **Hear:** the ZIP item read as unavailable.  - UNCERTAIN: zip works, it exported. What do you mean "while it builds"?  The campaigns export almost instantly, there's no way to open the menu again while it's building the export. 
- [ ] **AP3.** Open each dialog and listen to what NVDA says first. The campaign editor (a row's Edit), Settings and the gallery config editor now put the first focus in their form: **Hear:** the dialog's name, then only the field or tab focused (Title; the chosen tab; Gallery Mode), not every button and field. Keyboard Shortcuts is unchanged on purpose: say whether it still reads whole.  - Keyboard repeats the 2 buttons two different ways.  It also reads everything in the tables automatically, not sure if that's intentional or just NVDA
- [ ] **BP1.** All of R12 above, now that Pro is on: Add text works.  - NOTE The original text is clearly outdated, update needed
- [ ] **BF1.** In a new layout, add a layer. **Hear:** "Unsaved" after the name. Add two more, undo one, open the history. **Hear:** the current entry as the current step. Add a layer that comes filled with a photo, then press Ctrl+Z once. **See:** only its photo goes; a second Ctrl+Z takes the layer. - NOTES: "Unsaved" never heard spoken after the name.  Serious undo bug where layers are added, undo first *moves* the last layer to another location on the canvas and a second undo is needed to remove it.  This ocurred both with a campaign source who had and did not have media.  Noticed another bug during the testing: in a layout without a media source (no images for layers), if we switch the source to a campaign with media and exit without saving, *the association is saved anyway*, so when the layout is reopened any new layers will have the images
- [ ] **BF2.** All of R14 above: "Choosing for Layer 1" is heard when Choose is pressed; the missing file is read "Layer 1: qa-throwaway-slot, not found".  -  **WHERE IS "CHOOSE"**.  The task is either not clear, or something is wrong
- [x] **BF4.** Snap Off, then reach the sensitivity slider in browse mode. **Hear:** its value ("8px") and that it is unavailable. Click it. **Hear:** nothing beyond that.
- [x] **BF5.** All of R17 above: Right Arrow on a group's row reaches "Hide group"; Group options holds Ungroup and Rename; the rest of R17.
- [x] **BF6.** Tab to a guide. **Hear:** "Vertical guide, slider, 50%", then "Press L to lock, Delete to remove."
- [x] **LD4.** Signed out (a private window): "Mullion QA: access" shows as a locked card. **Hear:** the card as a group, "Campaign Mullion QA: access is locked", with the email field and Request Access inside it. Then R21 in Firefox.
- [ ] **New: Hide.** Edit "Mullion QA: manual B", make it Private, and turn on "Hide from people without access"; save. Signed out, it is not listed at all. Turn Hide off and make it public again.   - Works, but a few UX things: 1. there are no indicators for an admin to quickly see what's toggled as hidden nor what's private in the campaign gallery.  Not strict necessity but would be useful for a quick glance.  Should be small unobtrusive icons rather than badges.  The "Access" badge should probably be just the icon too and relegate the text to a hover tooltip.  2. Minor, but when testing this, I needed to hard reload the page after signing out to see the changes in the campaign gallery. Might want to have some note or toast somewhere obvious for an admin who is doing the hide or changing a campaign's accessibility from private to public or vice-versa, or is changing the campaign status between draft to active or whatever else.  Unless the instant refresh is possible and without any potential side-effects, then in that case might as well just fix it.  3.  Following from 1, we should have a column or icon or something to indicate a campaign is hidden.  4. Following from 1, the campaign gallery filter/search should allow an admin to filter by drafts, hidden, private, etc.  Might have to think this through to ensure that the UX is excellent and intuitive.  5. Following from 3, we have sort, but we don't have filter.  Say an admin wants to see only the private ones, or only the active ones, or only the hidden ones, or only active + hidden.  We don't have any ability to do that. The potential for hundreds of campaigns is there, and this is an essential funcion.
For any of the above UX things, if they are simple fixes, go ahead and make track(s) and handle them now.  Else add them to another future phase.  Keep in mind whether we need the designer's input for anything here

**Result:** Not done

**Notes:**
- We clearly don't visually support "browse mode", although we appear to support it audibly.  For example, browse mode can read the titles in the admin panel > campaigns, but there's no indicator for what's being read.  Not sure if intentional, or if this isn't something normally supported / a typical accessibility practice
- Agent, 2026-12-01: the unticked items continue in [PHASE81_MANUAL_QA_FOLLOWUP.md](PHASE81_MANUAL_QA_FOLLOWUP.md): AP2's ZIP as N1, AP3 as N2, BP1 as N3, BF1 as N4 and BF2 as N5. What these notes found is its table F1 to F9: the Hide toggle passed, and its UX points are F8; the browse mode question is F9.

```text

```

### S2-T and S2-C. On the tablet, and by hand in Chrome

Moved, 2026-12-01, before any was done, to [PHASE81_MANUAL_QA_FOLLOWUP.md](PHASE81_MANUAL_QA_FOLLOWUP.md), written out in full there: S2-T's BC1, BC2 and BP2 as T1 to T3; S2-C's FB1 as C1, BC3 as C2, BF2's missing file within N5, BF5 as C3, BF6 as C4, the builder as C5 and the cards as C6. P81-K's check, CK1, is C7.

---

## For the agent afterwards

Once the sittings are done, an agent reads this file and does the following.

1. Read each item's **Result**, its unticked boxes, its empty or ✘ table cells, and its **Notes**.
2. Update the runbook's status table, following its "Recording a result": ✔ or ✘, the date, the build from the sitting's record, and "by hand". A check spread over several items passes only when all of them pass. A failure gets a line under its check in the runbook, saying what was seen, and is filed in the phase report's carried table or in `FUTURE_TASKS.md`.
3. Put back anything the notes say was changed and not restored. The database export from [Before any sitting](#before-any-sitting) is the fallback. Remove the access request R21 made (`manual-qa@example.com`) unless the user wants it kept.
4. Add the new screenshots and sheets from Sitting 4 to the `p81b-devsite` row of the working folder's `INDEX.md`.

### Where each open check went

| Runbook check | Part still open | Item |
|---|---|---|
| AC1 | All | R1 |
| AB2 | All | R3 |
| ST1 | The tabs at both widths, on the review sheet | S2 |
| ST2 | All | R2 |
| TY1 | All | M1 |
| TY2 | All | R4 |
| TY3 | All | T1 |
| TY4 | All | C1 |
| TY6 | All | R5 |
| TY7 | The screen reader's name for Reset; the rest | R6; M2 |
| TY8 | The gear popover half (not in the runbook's summary table) | M3 |
| TY9 | All | R7 |
| UP1 | The Media tab, the builder and Manage Media | M4 |
| UP2 | All four dialogs | M5 |
| UP3 | All | R8 |
| AP1 | All four places | M6 |
| AP2 | All | R9 |
| AP3 | All | R10 |
| AP4 | Tapping on a real phone | T2 |
| AP6 | The screen reader half; the phone half | R11; T3 |
| BC1 | Mouse; touch | M8; T4 |
| BC2 | Mouse; touch | M9; T5 |
| BC3 | The screen reader line; the rest | R14; M10 |
| BP1 | All | R12 |
| BP2 | Mouse; touch | M11; T6 |
| BF1 | All | R13 |
| BF2 | The screen reader lines; the rest | R14; M12 |
| BF3 | The screen reader half; the rest | R15; M13 |
| BF4 | The screen reader half; the rest | R16; M14 |
| BF5 | The screen reader half; touch; mouse | R17; T7; M15 |
| BF6 | The screen reader half; the focus ring on light and dark | R18; M16 |
| FB1 | All | M7 |
| IR1 | The cover's corners | S1 |
| SP1 | All | R19 |
| LD4 | The screen reader half; the locked card in Firefox (not in the runbook's summary table) | R20; R21 |
| E1 | NVDA's reading | R22 |
| E2 | Brave on Windows | C2 |

Already passed and not repeated: AC2, AC3, WP1, AB1, AP5, SP2, LD1, LD2, LD3, LD4 (Chrome), TY5, G1, and the browser's parts of the checks above.
