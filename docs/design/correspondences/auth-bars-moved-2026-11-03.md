# The auth bars are on the framework, the Admin button floats free of the host, and four questions

**2026-11-03.** The first batch of screens since the components finished moving: the floating Admin button and its menu, the minimal bar, the space switcher and the sign-in form. `auth-bars-before-after-2026-11-03.png` shows each one before and after, on the brand chrome.

## 1. What you'll see

- **The Mantine "before" was not what it asked for.** Inside the gallery, Mantine drew the floating menu's actions at about 16px and Sign out in white, and the sign-in error as a box with no tone. The code asked for small subtle buttons, a red Sign out and a red alert. The framework draws what was asked: 12px actions, Sign out in the danger tone, and the danger alert with its glyph.
- **The sign-in fields are no longer red before anything goes wrong.** The framework read "no error" written as an empty value as an error. That also drew the Add Media dialog's External URL field red ever since the fields moved. Both are fixed at the source.

## 2. The space switcher

- **One space:** the neutral badge, by your ruling that a space name is a name.
- **Several spaces, on its own** (the floating menu, the classic bar on desktop): a small neutral button showing the space's name and a chevron, in place of the coloured badge. A badge can't take the focus ring, and it can't be announced as a control.
- **Several spaces, inside another menu** (the minimal bar, the classic bar on a phone): no button of its own. The spaces join that menu under a "Target space" heading, so the arrow keys reach them. Choosing one keeps the menu open, so you see the check move before picking Admin Panel or Settings.
- **Either way, the spaces are radio items.** A screen reader hears which one is chosen, not only sees the check. The check is the select's own mark, in the item's leading slot.

## 3. The floating Admin button lives with the dialogs now

On a theme whose page wraps the gallery in a transformed box, the "floating" button was pinned to that box rather than to the screen. After a scroll it sat 524px above the bottom edge, and a sticky header could cover the top of its menu. The button and its menu now render in the overlay root, beside the dialogs, so it stays 24px from the screen's corner on every theme. Every menu item takes a click, and a test holds both.

One consequence: its stop in the Tab order moves to the end of the page, after the gallery and the theme's footer, where it used to be near the gallery's start. That matches where it sits on screen.

## Four questions

1. **The switcher.** Is the small neutral button right for several spaces, and the "Target space" group inside the minimal menu?
2. **The space accent.** The floating button's outer ring and the menus' 2px border take one of six colours hashed from the gallery's id (blue, orange, green, red, violet, pink). These are Mantine palette names, the same hash that coloured the badges. When Mantine goes, they need a source. On a page with several galleries the ring is the only cue to which gallery's button you're about to press, since all the buttons sit at one spot. Keep an accent (from what?), or drop it as the badges were?
3. **The Tab order.** Is the end of the page acceptable for the Admin button, or do you want it earlier?
4. **Sign out and the sign-in error.** They are red now, as the code always asked; on screen they weren't before. Confirm red, or say otherwise.
