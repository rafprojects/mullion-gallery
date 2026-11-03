# No pointer lock on a click, labels that drag only in Typography, and two things to settle

**2026-11-03.** Reply to `designer-answers-typography-built-2026-11-03.md` and `designer-answers-upload-followups-2026-11-03.md`. `typography-followups-before-after-2026-11-03.png` shows Media Caption open and the gallery heading's gear popover, before and after, on default-dark.

## 1. Built from your answers

- **A toast with an action stays until it's dismissed,** whatever delay it was given. F6 reaches it from the keyboard.
- **"Open" isn't the only way back.** The Media tab, the Admin panel's Add media and the builder's media panel already showed a kept list when opened the ordinary way. Manage Media now does too. So the toast is a shortcut, and dismissing it loses nothing.
- **No pointer lock, anywhere.** Number labels no longer use the library's drag, which locked the pointer on every press. A press now does nothing, so a click focuses the field. A drag starts after 3px of held movement and keeps the cursor visible, and each 2px moves the value one step. A test checks that a click and a drag never ask the browser for the lock; the last version asked on the click.
- **Where labels drag.** Every number field in the Typography panel drags, effects included, and no other Settings section drags at all, the viewer's width fields included. The builder's properties panel will drag too, but it's built in the builder batch, since one of its panels is still on the old library.
- **A child section never outweighs its parent.** Stroke, Shadow and Glow, inside an element, are 14px/500. A flat section at the top level keeps 600 for the builder.
- **"Theme text" is in the UI face.** A typed hex stays in monospace.
- **Media Caption's Color says "Not applied in the lightbox, which keeps white on black."** It's the field's description, which by your October rule sits before the field. So the row lines the two fields up at the bottom, keeping Color level with Decoration.
- **The gear popovers show the theme's values.** The gallery heading's and the About heading's popovers read the heading beside them, so they show `22px · theme` where they said "Default". The builder's text panels, whose element isn't on the page, keep "Default".
- **Line height** stays unitless, as you settled.

## 2. Checked, and sent back

**Viewer Title is the gallery's heading, not a campaign's.** It styles the "Harbour Gallery" heading above the cards. The campaign viewer's title is Campaign Title, further down the list. So the specimen showing the gallery's title is right, and your reading is the strongest case I have for renaming it. Should "Viewer Title" and "Viewer Subtitle" become **"Gallery Title"** and **"Gallery Subtitle"**?

**Auth Bar Text needs no exclusion.** The classic and minimal bars sit inside the gallery on its theme, not on the brand chrome, so a colour chosen for the gallery lands on the ground it was chosen for.

## Two questions

1. **The cover and the badges.** Campaign Title and Campaign Date sit at the foot of the viewer's cover. That's the photo faded into the theme's surface, not the black scrim. The card's company badge and Access badge sit over the photo on fills of their own (the brand colour, and success). Their colour overrides still apply. Do any of these count as a ground a rule fixes, so the colour should stop there too?
2. **The rename** above.
