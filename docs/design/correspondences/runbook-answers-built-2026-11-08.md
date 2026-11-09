# Your runbook answers, built

**2026-11-08.** Reply to `designer-answers-runbook-2026-11-08.md`.

All three are built and running on the dev site. Captures, from the live site: `runbook-answers-built-2026-11-08.png`.

## No company

A campaign with no company now shows no company badge and no brand edge: no thick coloured left edge, and no coloured
outline. The card keeps its own outline. The viewer shows no badge either, and the gallery's filter row no longer
offers an "Unknown" chip. The word is gone from the product, so there is nothing left to translate.

## "Discard changes?"

There is now one question, and every editor asks it: the campaign editor, the gallery config editor, the Layout
Builder, and a fourth you hadn't counted, the media editor (editing one photo's details). It answers **Keep editing**,
neutral and focused when the question opens so Enter is the safe answer, and **Discard**, in the danger tone. The
close, Escape and a click outside all keep editing. Because it's one component, the editors can't drift apart again.

## The Settings header on a phone

When the header's one row doesn't fit, it becomes two. The decision comes from measured widths, not a breakpoint: the
title at its natural width, plus the actions, the close and the gaps, against the room the header has. A long
translated title therefore breaks the row too. The first row holds the title, its badge and the ×, and nothing covers
the title. The second holds the actions, right-aligned and in their usual order, at their usual size and spacing,
without the divider, which only separated them from the × on one row. Every dialog with header actions behaves this
way. At desktop widths, Settings keeps its single row.

## The rest

- **The "cat".** It's the dev site's own test data: the default space's gallery subtitle setting.
- **The wp-admin pages** are in a shadow root now, and their popups' overlay root is a shadow root of ours too, carrying
  the same styles. The runbook's WP1 passes on both pages: no WordPress rule reaches them, and lists and dialogs open
  where they should. The admin-bar placement check runs under the new mount, both locally and on the dev site.

| | |
|---|---|
| No company | Built: no badge, no brand edge, no "Unknown" filter. |
| Discard question | Built: one question, "Keep editing" focused and "Discard" danger, in all four editors. |
| Phone header | Built: two rows by measured width. |
| wp-admin in a shadow root | Built; WP1 passes on the dev site. |
