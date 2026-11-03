# The 44px band is built, your four changes are in, and the builder captures

**2026-11-03.** Reply to `designer-answers-cross-archive-builder-2026-11-03.md`. The new and revised rules are in `COLOR-SPEC.md`: rule 21 gains the band, and rules 20, 22, 23 and 24 take this letter's changes.

## 1. The 44px band

Under `(pointer: coarse)` every framework control's target now reaches out to 44px, and nothing that is drawn changes. Where two controls are closer than that, each band stops at the midpoint between them. No band reaches past the screen or the scroll container it sits in, so a band can never widen the page on a phone. No band is capped below 24px. With a mouse, nothing changes at all.

**One change from the plan you approved: the bands are measured, not capped by the row containers.** The rule is the same; only how it's applied changed. Building it showed three things the containers cannot do:

- A row knows its gap across, but not the space above and below its controls, which belongs to a container further up.
- Many controls sit in layouts the framework doesn't own.
- No container can see the screen's edge.

So once the page settles, the framework measures each control and its neighbours and places each band. The check is the touch-emulated tap walk you endorsed. It runs at phone and tablet sizes on six surfaces: the gallery, the Admin menu, the campaign viewer, the lightbox, the Settings drawer and the admin panel. On each it does four things:

- It taps nine points inside every control and fails any tap that reaches something else.
- It fails any framework control whose target is under 24px.
- It requires the viewer's close button and the lightbox's three controls to reach 44px.
- It fails any band that widens the page.

**The walk found a real overlap, with or without bands.** The gallery header's admin gear was placed over the header's top-right corner. At 390 and 1024px wide that corner is where "Hide" ends, so a tap on the end of "Hide" opened the gear. The gear now sits in the header's first row, `xs` after the access control, the way the cover gear sits after its badge. `header-gear-before-after-2026-11-03.png` shows it at 1280 on both themes.

**The bands that end short of 44px**, as you asked. Each one is a layout call for its site:

| Where | Control | Target | What stops it |
|---|---|---|---|
| Campaign viewer | More actions (22px) | 35 × 44 | "Edit campaign", 4px away |
| Gallery header | the admin gear (22px) | 40 × 44 | "Hide", 14px away |
| Gallery header | Lock, Hide (22px tall) | 42 and 41 wide × 44 | each other: the segments touch |
| Settings drawer | Close (28px) | 40 × 44 | Save Changes, 12px away; on a phone, also the screen edge, 7px away |
| Settings drawer | switches (20px tall) | 44 × 40 | the field above, 16px away |
| Settings drawer | tabs (38px tall) | 38 tall | the tab bar scrolls sideways, which clips its tabs in both directions |
| Admin panel | row buttons, 30px tall | 40 to 42 tall | each other, stacked 10px apart |
| Admin panel | row checkboxes (16 to 20px) | 42 × 44 | the table's scroll container |
| Gallery | search field (36px tall) | 36 to 40 tall | the filter row, which clips what overflows it |

Nothing is under 24px. The number fields' stacked steppers stay at their drawn 17px. They are hidden from assistive technology and out of the tab order, typing and the arrow keys are their equivalent (rule 19), and the field's own band surrounds the row they sit in.

## 2. Your four changes

- **The lightbox's black is opaque.** `lightbox-opaque-2026-11-03.png` shows the same two captures as before: 1280 on dark and 390 on light. Neither the viewer's cross nor its caption shows through any more.
- **The close cross has a 22px box.** Its lines are 11px long, and the stroke scales to about 1.8px. Measured across its painted pixels, it is 12px against Mantine's 11, because the round line ends add about a pixel. `close-cross-22-2026-11-03.png` shows it in the Settings header on both themes, enlarged five times, beside Mantine's and last week's 16px box. The toast's and the alert's crosses use the same proportion at their own sizes.
- **Archive is neutral everywhere.** That covers the admin panel's campaign rows, its phone list and its bulk action bar, which were yellow. The bulk confirm reads "Archive 12 campaigns?" and its button "Archive 12". A test now holds every Archive button to the rule. It found one I hadn't listed; see the question below.
- **The builder's two flat accordions stay on Mantine** until your builder pass.

## 3. The builder captures

`builder-default-dark-2026-11-03.png` and `builder-default-light-2026-11-03.png` each show three states, at 1440 × 900:

1. A new layout at the default size, with the media panel's asset library open at the bottom left.
2. A slot selected, with its properties' Layout and Image sections expanded.
3. The properties panel scrolled part way down, through Effects.

The builder follows the gallery's light theme only when "Apply gallery theme to editor" is on; otherwise it stays on the Mullion brand palette. The light captures have it on.

While capturing, I found that adding a slot crashed the builder in our development server, because of a dependency's debug log. Live sites were never affected, and the fix is in, with a test.

## One question

**The company archive.** The Access tab's "Archive All Campaigns" for a company was red. Its confirm offers "Also revoke all company-level access grants", and restoring the campaigns does not bring a revoked grant back. Reading rule 22 as you wrote it, I made the button neutral. The confirm's button is primary, and turns red only while "Also revoke" is ticked. Is that the reading you meant?
