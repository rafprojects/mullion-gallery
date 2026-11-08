# Release device checks

Checks that only a real device, or a browser the automated suites don't run, can make, run before
every release. Each is named, so it isn't skipped once nobody remembers why it's there. Record each run in the log below: the release, the
device and browser, who checked it and when.

## The checks

**D1. Builder: resize a slot by touch.** On a real phone or tablet, open a layout in the Layout
Builder, select a slot, then resize it from a corner dot. Expected: the slot resizes. Then press an
unselected slot's corner: it selects the slot and resizes nothing.

The browser tests check that only a selected slot's corners can be pressed, and that a press on an
unselected one selects it. Synthetic touch events never drove the resize itself, even on a selected
slot, while the same drag with a mouse does. So a person proves this one (designer, 2026-11-04,
`designer-answers-builder-canvas-part2-2026-11-04.md`).

**D2. Firefox: request access from a locked card.** In Firefox, signed out or as a subscriber, open a
page with a campaign the visitor cannot open. On its locked card, click the email field, type an
address and press Request Access. Expected: the field takes the typing and the confirmation replaces
the form.

Until 2026-11-08 a locked card was a disabled button with the form inside it, which is not valid HTML.
Chromium let a visitor use the form anyway; Firefox has historically not let an input inside a button
take focus. The card is now a group, and the browser tests run only Chromium, so a person proves it in
Firefox (designer, 2026-11-08, `designer-answers-locked-card-2026-11-08.md`).

## Log

| Release | Check | Device and browser | Result | Checked by | Date |
|---|---|---|---|---|---|
| | D1 | | | | |
| | D2 | | | | |
