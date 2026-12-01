# Phase 81: the follow-up checklist

Every check by hand still open after the S2-R sitting (2026-12-01), each written out in full so that nothing here needs [PHASE81_MANUAL_QA_CHECKLIST.md](PHASE81_MANUAL_QA_CHECKLIST.md) to follow. It takes over that checklist's open second-round items: S2-R's unticked ones, all of S2-T and all of S2-C, which now point here. Items done in S2-R are not repeated. [PHASE81_MANUAL_QA_RUNBOOK.md](PHASE81_MANUAL_QA_RUNBOOK.md) stays the record: an agent copies the results there afterwards.

---

## How to use it

- Do [What the S2-R notes found](#what-the-s2-r-notes-found) first: it is the list of faults and questions from your notes, and some items below wait for them. An item that waits says so on a **Waits for:** line; do it once the build with that fix is deployed.
- Tick a box when what it describes happened. If something differs, leave the box empty and write what happened in the item's notes.
- Set each item's **Result** to **Pass** (every box ticked), **Fail** (something did not happen as described), **Partly** (some boxes could not be checked; say why) or leave **Not done**.
- **See:** is what should be on screen. **Hear:** is what NVDA should say. For NVDA items, paste its exact words from the Speech viewer into the notes when anything differs.
- Tables take ✔ or ✘ in each cell.

---

## What the S2-R notes found

| ID | From | What you saw | What we know | Next |
|---|---|---|---|---|
| F1 | BF1 | "Unsaved" is never read after the layout's name. | The word is plain text beside the name field. Tab reaches the field, which NVDA reads as "Template name", and never the word; only arrowing in browse mode meets it. | Built (P81-L, d72d1ebd): the word is the field's description, read when the field takes focus, and the field is named "Layout name". Check: N4. |
| F2 | BF1 | After adding layers, the first Ctrl+Z moves the last layer somewhere else, and a second Ctrl+Z removes it, with or without a campaign's photos. | A double-click on the canvas adds a layer in two history steps: "Add layer", then a move to where you clicked. Since P81-I (I12) each step undoes exactly, so the first undo takes back only the move. Dropping a photo or a graphic on the canvas does the same. | Built (P81-L, d02af4fb): each adds its layer in place, in one step. Check: N4 and C5. |
| F3 | BF1 | The campaign chosen at the top of the Media panel comes back after leaving without saving, so new layers show its photos. | That campaign is not part of the layout. It only previews: in a gallery, a layer left on "Automatic: next in order" takes the next photo of whichever campaign is shown. The builder remembers the last campaign for each layout in this browser as soon as you choose it, and when it remembers none it picks the first campaign in the list. | Decided (D1) and built (P81-L, 183bbf6b). Check: N4. |
| F4 | BF2 | "Choose" cannot be found. | It is in Properties, not the Media panel: select a layer, scroll Properties down to its **Image** section (below **Layout**), and the first row, **Media**, ends with **Choose**. It reads **Replace** once the layer has its own file. | The items below now say where. If it should be easier to reach, that is a question for the designer, who placed it (2026-11-04). |
| F5 | BP1 | R12, which BP1 pointed to, is out of date. | It still said "slot" and "Add Slot". | Rewritten in full below (N3). |
| F6 | AP2's ZIP | The export finishes before the menu can be opened again. | The export asks the server to build the ZIP, checks on it every 3 seconds and downloads it once it is ready; a small campaign is ready at the first check. | Rewritten below (N1) with DevTools' **Slow 3G**, which slows every request enough. A unit test already checks the spinner and the unavailable item, so N1 can be dropped if you prefer. |
| F7 | AP3 | Keyboard Shortcuts reads its two header buttons twice, in two ways, and reads its tables whole as it opens. | It has no field, so its first focus is a header button. NVDA, entering a dialog, reads the dialog's text before the focused control; for a sheet of shortcuts that may be what you want. The doubled buttons need NVDA's exact words to trace. | Decided (D2) and built (P81-L, d9ad6573): the sheet now opens with focus on its title, which should make NVDA read it once with no button repeated; the builder's own shortcut sheet had the same fault and has the same fix. Check: N2. |
| F8 | Hide | The Hide toggle works. Four things to improve, from your notes. | See [The Hide toggle's follow-ups](#the-hide-toggles-follow-ups). | As that table says. |
| F9 | TY9, and the sitting's notes | Browse mode reads the page but nothing on screen shows where it is. | NVDA's browse mode moves its own cursor through its own copy of the page; the page is never told where that cursor is, so no website can draw it. NVDA can: NVDA menu, **Preferences**, **Settings**, **Vision**, tick **Enable highlighting** and **Highlight browse mode cursor**. | Nothing to fix. |

### Your decisions (2026-12-01)

- **D1, the Media panel's campaign (F3):** remembered only when the layout is saved, so leaving without saving forgets it; a layout with nothing remembered opens with no campaign.
- **D2, what Keyboard Shortcuts reads as it opens (F7):** NVDA keeps reading the whole sheet; only the doubled buttons are fixed.

### The Hide toggle's follow-ups

| ID | What | Designer | Next |
|---|---|---|---|
| H1 | In the gallery, small icons, seen only by admins, on cards that are private, hidden or draft; the "Access" badge shown as its icon alone, with its words in a tooltip. | Yes: the icons, and the Access badge, which visitors see too. | Filed in `FUTURE_TASKS.md`, "Campaign Status at a Glance, and Filters by Status and Access", for the designer. |
| H2 | After signing out, the gallery still showed the campaign until a hard reload. | No | Built (P81-L, 007c8b5b). The service worker gives signed-out visitors a kept copy of the campaign lists, refreshed at most every five minutes, and a signed-in change never touched it. Any change made through the plugin now clears that copy. Check: C8. |
| H3 | In Admin Panel, **Campaigns**: see at a glance which campaigns are hidden, by a column or an icon. | Probably, for the icon | Filed with H1. |
| H4 | Filters in Admin Panel and the gallery's admin view: by status (active, draft, archived) and by access (public, private, hidden), combined, for example "active and hidden". Sort exists; filter does not. | Yes, for the UX | Filed with H1, to plan with the designer. |

---

## Before you start

- [ ] **The build with P81-L's fixes is deployed** (commit d9ad6573 or later). From the repository: `npm run build:wp`, then `./update_dev_plugin.sh` (it asks for your sudo password). Write the commit (`git log -1 --format=%h`) here: ________
- [ ] **Pro is on.** This prints `bool(true)`:
  ```bash
  wp --path=$HOME/wordpress eval 'var_dump(Mullion_License::can_use_premium_code());'
  ```
  If it prints `bool(false)`, `~/wordpress/wp-content/mu-plugins/mullion-fake-pro.php` must hold `add_filter( 'mullion_license_is_pro', '__return_true' );`.
- [ ] **The web server can write uploads.** This prints `RestrictSUIDSGID=no` and a `ReadWritePaths` that lists `/home/pointer/wordpress/wp-content`:
  ```bash
  systemctl show apache2 -p ReadWritePaths -p RestrictSUIDSGID
  ```
  If not:
  ```bash
  sudo mkdir -p /etc/systemd/system/apache2.service.d
  printf '[Service]\nReadWritePaths=/home/pointer/wordpress/wp-content\nRestrictSUIDSGID=no\n' | sudo tee /etc/systemd/system/apache2.service.d/wordpress-home.conf
  sudo systemctl daemon-reload && sudo systemctl restart apache2
  ```
- [ ] **A fresh database export,** so anything changed can be put back:
  ```bash
  wp --path=$HOME/wordpress db export ~/projects/mullion-gallery-work/research/p81-manual-qa/db-before-$(date +%F).sql
  ```
- [ ] **Signed in** at https://wordpress.lan/wp-login.php as the administrator (the `/see-wp` skill has the credentials).
- [ ] **The test material exists:** the layout "Mullion QA: manual layout" (Admin menu, **Admin Panel**, **Layouts**; if it is missing, **New Layout** with that name), the campaign "Mullion QA: manual A" with at least one photo, and `qa-throwaway-slot.jpg` and `qa-throwaway-cover.jpg` (any small photos) on this PC.

**Ground rules.** Leave Settings, the campaign editor and the Layout Builder without saving unless a step says to save; when asked "Discard changes?", choose **Discard**. Only the two throwaway photos get deleted. If you change something a step does not put back, say so in that item's notes.

**Opening the manual layout:** Admin menu (the floating Admin button), **Admin Panel**, **Layouts**, then the layout's **Edit**. In the builder, the **Layers** panel lists the layers (its **Add layer** and **Add text** buttons are at its top), **Properties** shows what is selected (its tab names it, for example "Properties · Layer"), and the **Media** panel has a campaign list at its top and **Add media** below it.

### The missing file (set up once; N5 and C2 use it)

- [ ] Open the manual layout. In the Media panel, choose "Mullion QA: manual A" in the campaign list at its top.
- [ ] Press **Add media**. Set **Add to** to "Mullion QA: manual A", choose `qa-throwaway-slot.jpg` and upload it. **See:** it appears in the Media panel's list.
- [ ] If the layout has no layers, press **Add layer** in Layers. Select "Layer 1" (its row in Layers shows the media icon).
- [ ] In Properties, scroll to the **Image** section. In its **Media** row, press **Choose** (or **Replace**). **See:** the Media panel comes forward with "Choosing for Layer 1" at its top. Click `qa-throwaway-slot`. **See:** the Media row names it.
- [ ] Save the layout (**Save**, in the header) and close the builder.
- [ ] In wp-admin, **Media**, **Library**, open `qa-throwaway-slot` and choose **Delete permanently**.
- [ ] Reopen the manual layout. **See:** Layer 1 shows a three-pane placeholder with a warning glyph in its bottom-right corner.

---

## With NVDA, in Chrome

NVDA running, with its Speech viewer open beside the browser (NVDA menu, **Tools**, **Speech viewer**). NVDA+Space switches between browse mode and focus mode: if the arrow keys or a letter read the page instead of acting on a control, press it once and try again. NVDA's wording may vary a little with its version (the order of name, role and state, or an added "2 of 7"); a missing or wrong name, a wrong role, or something read twice fails.

### N1. AP2: the ZIP export's busy state

**Closes:** the last part of AP2.

- [ ] Open Admin Panel, **Campaigns**. Open DevTools (F12), its **Network** tab, and in the throttling menu (it reads "No throttling") choose **Slow 3G**.
- [ ] Tab to "Mullion QA: manual A"'s dots button ("More actions for Mullion QA: manual A"), press Enter, and choose **Export as ZIP (includes media)**.
- [ ] Straight away, with focus back on the dots button, press Enter again. **See:** the button shows a spinner, and the menu opens. **Hear:** "Export as ZIP (includes media)" read as unavailable. Press Escape.
- [ ] Wait. **See:** the ZIP downloads, and the spinner goes back to the dots.
- [ ] Set the throttling menu back to **No throttling**.

If the spinner has gone before you can reopen the menu, say so; a unit test covers these states and this item can be dropped.

**Result:** Not done

**Notes:**

```text

```

### N2. AP3: what Keyboard Shortcuts reads as it opens

**Closes:** the last part of AP3. **Waits for:** P81-L's build.

- [ ] In Admin Panel, press its **Keyboard shortcuts** button. **Hear:** "Keyboard Shortcuts", dialog, then the sheet read once: Edit shortcuts and Close each read once, not again after the tables. Copy the Speech viewer's lines into the notes either way. Close it.
- [ ] Open the manual layout and press ? (with focus outside any field). **Hear:** "Builder keyboard shortcuts reference", dialog, then the sheet once, with Close read once. Close it, and leave the builder.
- [ ] The other three dialogs read their title and then only the focused field: the campaign editor (a row's **Edit**; "Title"), Settings ("Settings", then the chosen tab) and the gallery config editor (open a campaign from the gallery, the viewer's **More actions**, **Edit campaign gallery**; "Gallery Mode"). Your S2-R note named only Keyboard Shortcuts, so tick this if they did; if not, say which.

**Result:** Not done

**Notes:**

```text

```

### N3. BP1: the properties panel

**Closes:** all of BP1.

- [ ] Open the manual layout. In Layers, press **Add layer**, then **Add text**. **See:** a new media layer and a text layer in the list.
- [ ] Click the media layer's row. **See:** the Properties tab reads "Properties · Layer". Click the text layer's row: "Properties · Text layer". Click an empty part of the canvas: "Properties · Canvas".
- [ ] Select the media layer and Tab through Properties. **Hear:** each field by its label, for example "Name", "X position", "Fit", "Radius".
- [ ] **Hear:** each section's header (Layout; Image; Effects; Stacking & interaction) read as a button with "expanded" or "collapsed".
- [ ] Tab to the focus grid, in the Image section. **Hear:** "Focus", a radio group, with the centre one checked.
- [ ] Press the arrow keys in the grid. **Hear:** Left and Right move the choice by column, Up and Down by row, and each new position is read as checked. Home and End go to the corners.
- [ ] Tab to each slider (Opacity, under Layout; the Filters, under Effects). **Hear:** its label and its value. **See:** the value printed at the end of its row.
- [ ] Leave the builder without saving.

**Result:** Not done

**Notes:**

```text

```

### N4. BF1: the unsaved marker and the history

**Closes:** all of BF1. **Waits for:** F1 and F2.

- [ ] Admin Panel, **Layouts**, **New Layout**. In Layers, press **Add layer**.
- [ ] **See:** an amber dot and the word "Unsaved" after the layout's name, at the header's left.
- [ ] Tab to the layout's name. **Hear:** "Layout name", its value, then "Unsaved".
- [ ] Add two more layers, one with **Add layer** and one by double-clicking an empty part of the canvas (three in all).
- [ ] Press Ctrl+Z once. **See:** the last layer goes, and no other layer moves. Press Ctrl+Z again. **See:** the second layer goes. Press Ctrl+Shift+Z once to bring it back.
- [ ] Open the history from the clock icon in the header. **See:** the current entry in the primary ink with a rail at its start, the undone entry in the muted ink, and "Initial state" with no bin icon.
- [ ] Tab into the history list. **Hear:** the current entry read as the current step ("current step"), and "Initial state" read as "Jump to initial state, button".
- [ ] In the Media panel, choose "Mullion QA: manual A" in the campaign list, and drag one of its photos onto an empty part of the canvas. **See:** a new layer, holding that photo, where you dropped it. Press Ctrl+Z once. **See:** only its photo goes; the layer stays where it was dropped. Press Ctrl+Z again. **See:** the layer goes.
- [ ] Leave the builder without saving.
- [ ] Open the manual layout again. **See:** the Media panel's campaign list is empty ("Choose a campaign…"): the campaign chosen above was not saved. (The first time after P81-L's build, every layout opens with none.)
- [ ] Choose "Mullion QA: manual A" in it, save the layout, close the builder and open the layout again. **See:** "Mullion QA: manual A" is chosen.
- [ ] Clear the list (its ×), close without saving, and open the layout again. **See:** "Mullion QA: manual A" is still chosen. Clear it, save, and close.

**Result:** Not done

**Notes:**

```text

```

### N5. BF2: choosing a layer's media, and the missing file

**Closes:** all of BF2, with BC3's line "a screen reader reads Layer 1: (name), not found". **Needs:** [the missing file](#the-missing-file-set-up-once-n5-and-c2-use-it) for its last boxes.

- [ ] Open the manual layout. In Layers, press **Add layer**. The new layer is selected.
- [ ] In Properties, find the **Image** section (below **Layout**). **See:** its first row, **Media**, reads "Automatic: next in order" or "None", with a **Choose** button at its end.
- [ ] With the keyboard only, Tab to **Choose** and press Enter. **See:** the Media panel comes forward with "Choosing for Layer N" at its top, and focus is on its first file. **Hear:** "Choosing for Layer N".
- [ ] Move to a file that is not a throwaway and press Enter. **See:** the layer shows it, the Media row names it, and focus is back on the row's button, which now reads **Replace**.
- [ ] Press Enter on **Replace**, then Escape. **See:** focus is back on Replace, nothing has changed, and the layer is still selected.
- [ ] Close the Media panel from its tab. Press Enter on **Replace**. **See:** the Media panel comes back.
- [ ] Select Layer 1 (the missing file). **See:** its Media row shows the warning glyph and "qa-throwaway-slot: not found", with "not found" in amber.
- [ ] Tab into the canvas until Layer 1 has focus. **Hear:** "Layer 1: qa-throwaway-slot, not found".
- [ ] Leave the builder without saving.

**Result:** Not done

**Notes:**

```text

```

---

## On the tablet

Signed in on the tablet, with the front page open. In the builder, the layer toolbar is the small row of buttons that appears with a selected layer; the footer's zoom readout shows the zoom, and tapping it returns to 100%.

### T1. BC1: the layer toolbar at any zoom

**Closes:** BC1's touch part.

- [ ] Open the manual layout. Add a layer if there is none, and tap it to select it.
- [ ] Zoom with two fingers on the canvas, to about 25%, 100% and 400% in turn (the footer's readout shows the zoom). At each, tap every button of the layer toolbar; after any tap that changes the layout, use the builder's Undo. If pinching does nothing, say so.

| Each toolbar button takes the tap | 25% | 100% | 400% |
|---|---|---|---|
| Result | | | |

- [ ] Leave the builder without saving.

**Result:** Not done

**Notes:**

```text

```

### T2. BC2: a layer's corners, and taps that do not move it

**Closes:** BC2's touch part.

- [ ] Open the manual layout with two layers. Tap an empty part of the canvas so nothing is selected.
- [ ] Press a corner of one layer. **See:** it becomes selected and its size does not change.
- [ ] Drag a corner dot of the selected layer. **See:** it resizes, and does not move.
- [ ] With it selected, tap the other layer. **See:** the other layer is selected, and the first stays where it was. Tap an empty part of the canvas. **See:** nothing is selected, and neither layer moves.
- [ ] Leave the builder without saving.

**Result:** Not done

**Notes:**

```text

```

### T3. BP2: dragging the properties' labels by touch

**Closes:** BP2's touch part.

- [ ] Open the manual layout. In Layers, press **Add layer** and **Add text**.
- [ ] Select the media layer for the first three rows below, and the text layer for the last. On each label, start a vertical swipe, then a sideways drag.

| Label, and where it is | A vertical swipe scrolls the panel, and the value does not change | A sideways drag changes the value |
|---|---|---|
| "X", inside the X position field (Layout section) | | |
| "Radius" (Image section, under Border) | | |
| "Z-Index" (Stacking & interaction section) | | |
| "Rotation", on the text layer | | |

- [ ] Leave the builder without saving.

**Result:** Not done

**Notes:**

```text

```

---

## By hand in Chrome

Desktop Chrome with a mouse; no screen reader needed.

### C1. FB1: the fallback image

**Closes:** all of FB1.

- [ ] Note the site's theme (Admin menu, **Settings**, **Appearance**) here: ________
- [ ] Create a campaign "Mullion QA: manual no image" (Admin Panel, **Campaigns**, **New Campaign**) with no media and no cover. Save it.
- [ ] Create a campaign "Mullion QA: manual lost cover". In its editor, set its cover (the thumbnail field) to `qa-throwaway-cover.jpg`, uploading it there. Save it.
- [ ] In wp-admin, **Media**, **Library**, open `qa-throwaway-cover` and choose **Delete permanently**.
- [ ] Check both campaigns on the gallery on **default-light** and then **default-dark** (Settings, **Appearance**, choose the theme and save):

| What you should see | default-light | default-dark |
|---|---|---|
| Both cards show three panes in the theme's border colour, on its surface | | |
| Neither card shows "Mullion" text or a broken-image icon | | |
| Opened, each viewer has no photo band | | |
| Opened, the close sits in a row above the title | | |

- [ ] Put the theme back to the value noted above and save.
- [ ] Edit "Mullion QA: manual lost cover". **See:** its thumbnail field shows the warning glyph and "Thumbnail: not found", with a Replace button. Close without saving.
- [ ] Edit "Mullion QA: manual no image", change only its description, and save. Open its editor again. **See:** it still has no cover: the field is empty, not a placeholder.

**Result:** Not done

**Notes:**

```text

```

### C2. BC3: what the builder draws over the artboard

**Closes:** BC3, except its screen reader line (N5). **Needs:** [the missing file](#the-missing-file-set-up-once-n5-and-c2-use-it) for its last boxes.

- [ ] Open the manual layout. In Layers, select the **Background** row; in its properties set the mode to **Color** and the colour to white (#ffffff). (Choosing Background brings the Media panel forward; choose the Layers tab again to see the list.)
- [ ] Bring each item in the table into view and check it is clearly visible against what is behind it. Then repeat with the background black (#000000), and then over a photo: add a layer, give it any photo that is not a throwaway (its Media row's **Choose**, see N5), and drag its corners until it covers the whole artboard.

| Item, and how to make it show | White | Black | Photo |
|---|---|---|---|
| A selected layer, and a selected text layer (**Add text** in Layers) | | | |
| An empty layer's dashed bounds (a layer with nothing to show: in the Media panel's campaign list choose "Mullion QA: manual no image" from C1, or clear the list) | | | |
| A smart guide (drag a layer near another layer's edge) | | | |
| A guide and its two controls, with its delete neutral (View, **Add vertical guide**, then hover it) | | | |
| The marquee (drag across empty canvas) | | | |
| The tablet band and its label (set the footer's breakpoint to Tablet) | | | |
| The measurements (View, **Show measurements**) | | | |
| A drop target (drag a file from the Media panel over a layer) | | | |

- [ ] Look at Layer 1, the missing file. **See:** the three-pane placeholder with a warning glyph in its bottom-right corner. Hover the glyph. **See:** the tooltip "File not found".
- [ ] Hover the layer itself. **See:** its tooltip is the file's name.
- [ ] Open the preview. **See:** the placeholder, without the warning glyph.
- [ ] Leave the builder without saving.

**Result:** Not done

**Notes:**

```text

```

### C3. BF5: a group's options by mouse

**Closes:** BF5's mouse part.

- [ ] Open the manual layout with four layers. Select two (Ctrl+click their rows in Layers) and press Ctrl+G to group them. With the rows' own buttons, hide one other layer (its eye) and lock the last (its lock).
- [ ] Hide the group with its eye. **See:** its members' names turn muted.
- [ ] Open the group row's **Group options** (its dots button) with the mouse. **See:** Ungroup and Rename, and the menu stays where it opened while the pointer travels to it.
- [ ] Choose **Rename**. **See:** the name field is ready to type in. Press Escape.
- [ ] Leave the builder without saving.

**Result:** Not done

**Notes:**

```text

```

### C4. BF6: a guide's focus ring on white and on black

**Closes:** BF6's last part.

- [ ] Open the manual layout. Set the background to white as in C2 (Layers, **Background** row, **Color**, #ffffff).
- [ ] In **View**, choose **Add vertical guide**. Press Tab until the guide has focus. **See:** the focus ring along the line is clearly visible.
- [ ] Set the background to black (#000000). **See:** the ring is still clearly visible.
- [ ] Leave the builder without saving.

**Result:** Not done

**Notes:**

```text

```

### C5. The builder: adding without zooming, and renaming in one step

**Closes:** the fixes of the first round's "Found along the way" (P81-I, I13 and I19). **Waits for:** F2, for the Undo box.

- [ ] Open the manual layout. Double-click empty parts of the canvas to add three layers. **See:** each appears where you clicked, and the zoom stays the same.
- [ ] Press Ctrl+Z once. **See:** the last layer goes; nothing moves.
- [ ] Open **Options** and turn on **Center on new layer**. Add a layer. **See:** the view centres on it, at the same zoom. Turn the option off again.
- [ ] Rename the layout by typing a new name, then press Enter. Open the history. **See:** one "Rename template" step, not one per letter.
- [ ] Leave the builder without saving.

**Result:** Not done

**Notes:**

```text

```

### C6. CJ1: the cards

**Closes:** CJ1 (P81-J).

- [ ] On the gallery, with the card settings as shipped (Settings, **Campaign Cards**: Auto columns, no card width, **Card Aspect Ratio** Auto). **See:** every card in a row is the same width and height, whatever its cover, and the photo and video counts line up along the bottom.
- [ ] Hover a card in the top row. **See:** its top edge stays whole as it lifts.
- [ ] The same in a private window (signed out), where "Mullion QA: access" sits among the cards as a locked card.
- [ ] If you want every row the same height too, try Settings, **Campaign Cards**, **Card Aspect Ratio**, and say whether that is enough. Leave Settings without saving.

**Result:** Not done

**Notes:**

```text

```

### C7. CK1: one selection at a time in the builder

**Closes:** CK1 (P81-K).

- [ ] Open the manual layout. In Layers, press **Add layer**, then **Add text**. **See:** only the text layer's row is selected.
- [ ] Click the media layer's row. **See:** only it is selected, on the canvas and in Layers, and Properties reads "Properties · Layer". Click the text layer's row. **See:** only the text layer is selected.
- [ ] With the text layer selected each time, try each of these. **See:** each leaves only what it chose selected: Ctrl+click a layer on the canvas; **Add layer**; the N key; the **Background** row.
- [ ] Ctrl+click and Shift+click layers' rows. **See:** they add layers to a selection of layers.
- [ ] Select the text layer and press Escape. **See:** nothing is selected and the builder stays open. Press Escape again. **See:** the builder closes (choose **Discard** if asked).

**Result:** Not done

**Notes:**

```text

```

### C8. A signed-out gallery shows a change at once

**Closes:** part of CL1 (P81-L, H2). All in one ordinary window: a private window or another browser keeps its own copy, which it refreshes in the background at most every five minutes, by design.

- [ ] Sign out from the Admin menu and open https://wordpress.lan/. **See:** "Mullion QA: manual B" in the gallery. (This is the copy kept for signed-out visits.) Sign in again.
- [ ] Edit "Mullion QA: manual B": make it **Private**, turn on **Hide from people without access**, and save.
- [ ] Sign out and reload the page normally (F5, not a hard reload). **See:** "Mullion QA: manual B" is not listed.
- [ ] Sign in, edit it again: turn Hide off, make it public, and save. Sign out and reload normally. **See:** it is back. Sign in again.

**Result:** Not done

**Notes:**

```text

```

---

## For the agent afterwards

1. Read each item's **Result**, unticked boxes, empty or ✘ cells and **Notes**.
2. Update the runbook's status table: ✔ or ✘, the date, the build from "Before you start", and "by hand". A failure gets a line under its check in the runbook and a home in the phase report or `FUTURE_TASKS.md`.
3. Put back anything the notes say was changed and not restored; the database export is the fallback.

| Runbook check | Item |
|---|---|
| AP2 | N1 |
| AP3 | N2 |
| BP1 | N3 |
| BF1 | N4 |
| BF2 | N5 |
| BC1 | T1 |
| BC2 | T2 |
| BP2 | T3 |
| FB1 | C1 |
| BC3 | N5 (the reader line); C2 |
| BF5 | C3 |
| BF6 | C4 |
| (P81-I, I19 and I20) | C5 |
| CJ1 | C6 |
| CK1 | C7 |
| CL1 (P81-L) | N2, N4, C5 (Undo), C8 |
