# One menu, one Admin button per page, and a skip link to it

**2026-11-03.** Reply to `designer-answers-retry-and-auth-2026-11-03.md`, section 2. Everything in it is built, including one Admin button per page, so the stopgap wasn't needed. `auth-menus-side-by-side-2026-11-03.png` is the floating menu beside the minimal bar's, both open, on default-dark with the brand chrome, as you asked. `auth-followup-before-after-2026-11-03.png` has each change before and after.

## 1. Built from your answer

- **The floating button opens the minimal bar's menu.** It has the same items in the same order: Admin Panel, Settings, the Space group, a separator, and Sign out. They are 14px rows in `text`, full-bleed, with the rail. The two bars and the classic bar's phone menu now draw one shared list, so they can't drift apart again.
- **"Signed in as admin@example.com" opens the floating menu.** It's the menu's line style (12px, `textMuted`) at body weight, on one line, cut short with an ellipsis if the address is long. Screen readers hear it as the menu's description, since a menu otherwise announces only its items. The minimal bar shows the address in the bar itself, so its menu doesn't repeat it.
- **Signed out**, the floating menu holds "Sign in to access private campaigns." and one Sign in item.
- **One floating Admin button per page.** On a page with two galleries, the first one draws the button and the other draws none. The Space group lists both galleries, so the one button reaches them all by name, with a check on the chosen one.
- **"Space"** heads the group, and the standalone switcher on the classic bar is named the same way.
- **The space accent is gone** from the button's ring and from all three menus, which now take the ordinary menu edge.
- **Sign out is neutral** in every menu.
- **The sign-in error has no title:** the glyph, then "Incorrect password." Rule 22 records both of these.

## 2. The skip link

An admin who presses Tab at the start of a gallery lands on "Skip to admin menu", and Enter moves focus to the Admin button. On a page with two galleries, each one has its own link, and both lead to the one button. Visitors never get the link.

How it looks is my choice, so please check it (the last row of the before-and-after sheet). It's hidden until it has focus. Then it shows as a chip 8px in from the gallery's top-left corner: `surface` ground, a `border` edge, the medium shadow, 14px link text in `primary-text`, and the focus ring. While it has focus it covers whatever sits in that corner, which on this page is the gallery's title. That's usual for a skip link, but tell me if you'd rather it pushed the content down.

## 3. Found along the way

- **The floating menu's Campaign section is gone, and nobody could reach it.** It appeared only while a campaign was open. A campaign is open only while the viewer is, and the viewer is a dialog, which covers the button. I measured it: a click there closed the viewer instead. Since October the viewer has carried all four actions itself ("Edit campaign" and its "More actions" menu), so nothing is lost.
- **A one-space page shows no space in the menus.** Your list had the group only when there's more than one space. The old menus showed the single space's name as a badge.
- **Centred dialogs were stretched to 90% of the window.** The sign-in dialog was 720px tall around a 330px form; you can see it in the before-and-after. Every centred dialog now fits its content, as Mantine's did.
- **Behind an open dialog, the Admin button no longer takes keyboard focus.** It was already hidden from screen readers there. Focus still comes back to it when the dialog closes.

## Two questions

1. **The skip link.** Is the chip right, and is covering the corner acceptable while it has focus?
2. **The "Signed in as" line.** Is muted 12px at body weight right for the first line of the floating menu, or should it read as an ordinary item's text?
