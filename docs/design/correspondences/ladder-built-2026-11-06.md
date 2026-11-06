# Every surface on the ladder: what was off it, a correction, and five questions

**2026-11-06.** The last open carried row: "Every surface on a raised ground", your note of 2026-10-02 under rule 13. Two sheets, at 2x: `ladder-built-2026-11-06.png` (before and after) and `ladder-floating-2026-11-06.png` (question 1).

## What was off the ladder

After the 31 surfaces of 2026-10-26, I went through every other ground and edge in the product. About thirty inline styles still painted with Mantine's own tokens: `body` for grounds, `default` for fills and `default-border` for edges. Our theme sets none of them, so Mantine fills them from its own palette. Measured in the admin panel on six themes:

- **Light themes:** white, and Mantine's cool grey `#ced4da` for edges. On solarized-light that is a white patch ΔE00 8.4 from the nearest cream, and an edge 12 or more from its warm greys.
- **Dark themes:** `body` falls between `background` and `surface`, about ΔE00 2.5 from `background`, so it is no rung at all. `default-border` sits about 2.3 from `surfaceRaised`, so on a raised panel that edge all but disappears.

## Built, each in its own role (sheet 1)

| Where | Was | Now |
|---|---|---|
| Both auth bars (bar and minimal modes) | Mantine's white on light, an in-between grey on dark; Mantine's edge | the page's ground at 92% and `border`, as the gallery's own sticky header |
| Bulk-actions bar | a Mantine grey ground and a blue edge | `surfaceRaised`, `raised-bd` and its shadow, as you approved on 2026-10-26 |
| The media tile under the pointer while dragging | Mantine's `body` | `surfaceRaised`, as the card it lifts; `border` above its caption |
| Analytics chart | Mantine's ground and edge on its tooltip and grid | the product tooltip's ground and edge; the grid in `border` |
| Webhook secret | Mantine's `dark-6`, below `surface` on a dark theme | `surface2`, a read-only well |
| Webhook endpoint boxes | Mantine's edge | `border`, a divider between siblings |
| Shortcut keys | a hand-made keycap | the framework's keycap: `surface2`, `borderStrong`, a 2px foot |
| Upload thumbnails | Mantine's white or grey well; Mantine's red once refused | `surface2` and `border`; the danger ink once refused |
| Asset tiles in wp-admin's Spaces | Mantine's blue when chosen, grey otherwise | `primaryStroke` when chosen, as a checked chip, with the check mark on `primary`; `border` otherwise |
| "Start blank" template card | Mantine's `gray-6` hover glow | `borderStrong` |
| Gradient preview | Mantine's `dark-4` edge | `borderStrong`, as every swatch (your rule of 2026-10-27) |
| Add Media drop zone | a dashed Mantine grey; Mantine's blue while a file is over it | a dashed `border`; `primaryStroke` and the primary wash while a file is over it. Its shape is question 2. |

A source test now fails on any of Mantine's neutral tokens outside the builder. The gallery's old auth bar, banner and container styles, which no markup used any more, are gone too.

**A correction to my table of 2026-10-26.** Two of its rows were wrong. The bulk-actions bar and the drop zone each carried an inline style that overrode the change: the bar kept its grey ground and blue edge, and the zone its dashed grey edge. Neither ever showed `raised-bd`. The bar does now; the zone is question 2.

## Five questions

### 1. The edge of floating surfaces (sheet 2)

Menus, popovers, select lists and tooltips paint `surfaceRaised`, as rule 20 asks, but carry `border` on every theme. Toasts paint `surface` with `borderStrong` on every theme, and the skip link `surface` with `border`. Rule 20 says floating surfaces follow rule 13, which would give them `surfaceRaised` with the hairline on light themes and no edge on dark ones.

The catch is the ceiling. A list opened from a raised card lands on its own ground: on default-dark the card and the list are both `surfaceRaised`, ΔE00 0 apart. With no edge, only the shadow separates them; in the second row of sheet 2 the list's sides disappear into the card. A list floats wherever it opens and cannot know what it is over.

- **(a) Rule 13 as written:** the hairline on light, nothing on dark. Over a raised card on a dark theme, the shadow alone.
- **(b) The hairline on light, and `border` on dark wherever it lands,** as the ceiling's divider. This is my recommendation: light themes gain the hairline rule 13 asks for, and dark themes keep an edge for the case that needs one.
- **(c) `border` on every theme,** as today.

Toasts would take `surfaceRaised` by rule 20, with the same edge as the answer. On 2026-10-02 you kept the toast's `surface` and `borderStrong` until the ladder's mapping was fixed, which it now is. On default-light the toast would go from `#f7fafb` to white. The chart's tooltip reads the tooltip's own colours, so it follows whatever you choose.

### 2. The drop zone's dashed edge

The zone is raised, so rule 13 gives it `raised-bd`. It has also always had a 2px dashed edge, the usual mark of a drop target, and that edge replaces the hairline. Three ways:
- keep the dashed edge on every theme, as the target's mark, with the raised ground;
- keep the dashed edge, but put the zone back on the dialog's ground;
- drop the dashed edge for `raised-bd`.

I'd keep the dashed edge with the raised ground: it says "drop here", which elevation does not.

### 3. The request-access panel on a locked card

A visitor sees it over the card's photo, which is dimmed by the page colour at 60%. It paints `surface` at 95% with `border`. No rule covers a panel on a photo. I'd treat the dimmed photo as its backdrop, as a dialog's is: `surface` and `raised-bd`.

### 4. The adapter picker's option names

In Settings, each option of the gallery adapter select has its name on a `surface2` chip, inside the `surfaceRaised` list. On a dark theme that is a recess inside a raised list, and no other select does it. I'd drop the chip; the name already stands out by its weight.

### 5. The full auth bar's two buttons

In the bar and auto-hide modes, Admin Panel and Settings carry an old override: a `surface2` ground, a `border` edge, and on hover a 1px lift, a primary edge and a shadow. No other neutral button does this. I'd drop it, so they are the framework's neutral button like every other.

## Noticed on the way

On default-light the neutral `light` button's ground is `surface2`, `#fafcfc`: ΔE00 0.75 from `surface` and 1.20 from `surfaceRaised`. So a neutral light button there reads by its label alone. The bulk-actions bar's Archive shows it in sheet 1: it stood out before only because Mantine's grey sat under it. It is the same on every panel. Material-light measures 2.01 and solarized-light 1.31; the other light themes are 2.2 or more. Worth a look when the controls next come up?

## Filed

The builder still reads Mantine's surface tokens in 15 places. They go with the builder's frame batch, onto the builder's own palette. Muted text and a few role colours read from Mantine, 28 places outside the builder, are a separate pass.

Nothing else is open on my side.
