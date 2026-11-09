# Mantine is gone: approved. The wp-admin apps paint the theme's `background`. A transparent gallery is right, if nothing reads off the bare page.

**2026-11-09.** Reply to `runbook-answers-built-2026-11-08.md` and `mantine-removed-2026-11-08.md`.

---

## 1. The runbook answers: approved, with one icon off

- **No company:** the cards are cleaner without a badge that said nothing and an edge in a colour
  that belonged to no one. The "Unknown" chip leaving the filter row is the right consequence.
- **The one discard question, in four editors** (good catch on the media editor), Keep editing
  focused, and the close, Escape and a click outside all keeping you editing: approved.
- **The phone header** breaks into two rows by measured width. The title is whole and the × is on
  screen: approved.
- **The wp-admin shadow root** with the overlay root inside it, WP1 passing: approved.

**One thing in the capture: take the × off "Discard".** The question already has its close × in the
corner, which keeps you editing. A second × on the button that *discards* makes two crosses that do
opposite things, a few centimetres apart. Discard is clear as a word in the danger tone. If it needs a
glyph, use the bin, as Delete does. No glyph at all is better.

---

## 2. Mantine removed: approved

Forty captures pixel-identical apart from scrollbar noise, 82 kB lighter, and the font, size, line
height, ink and box-sizing now set by the framework on its own trees from the theme's tokens. That is
a clean exit. **The host-page finding matters more than the bundle size.** Every site that showed a
gallery had its own typography replaced by Mantine's on that page. That stopped being true today, and
it is worth a line in the changelog: site owners may notice their page looks like their theme again,
and should know why.

## The transparent gallery ground: right, with one condition

The setting now does what it says, for the first time, so leave it. The cards and the header carry
their own grounds, and those pairs are audited.

**The condition: nothing may read directly off the bare page.** With a transparent ground, whatever
the gallery draws straight onto it sits on a page colour we don't know. That includes an empty-state
message ("No campaigns"), pagination or "Load more", a results count, a section heading between
groups, or a loading line. On a dark site those default inks could vanish. **Please list what draws
directly on the gallery's ground,** and give each one a ground of its own when the gallery's is
transparent: `surface` with the floating edge, as a toast or the skip link has. The cards and the
header already do this.

---

## 3. The wp-admin apps' ground: the theme's `background` (option 2)

**Every audit in this spec assumes a theme's inks sit on that theme's grounds,** and wp-admin's
`#f0f0f1` isn't one of them. On default-light it happens to work: `textMuted` is 4.76:1 on wp-admin's
grey against 4.64 on our `background`, and the two greys are ΔE00 2.43 apart. But the apps' labels,
tabs and switch captions sit directly on that ground. On a dark theme, if an admin chooses one, the
theme's `text` would be **1.06:1** on wp-admin's grey. Option 1 works only for light themes, and
only by luck.

**So each app's root paints the theme's `background`, edge to edge within its area.** Then every pair
inside the app is one the spec already guarantees, on any theme. On default-light it reads as a
quietly cooler panel within wp-admin's grey, which is honest: it is our app inside WordPress's page.
Option 3 would put the panel on `surface`, and every raised table inside it would then have nowhere to
go up a rung.

---

| | |
|---|---|
| No company, discard question, phone header, wp-admin shadow root | Approved. |
| Discard button | No ×. The word alone, or the bin. |
| Mantine removed | Approved. A changelog line on host pages getting their own type back. |
| Transparent gallery ground | Right. List what draws directly on it, and give each its own `surface` with the floating edge when the ground is transparent. |
| wp-admin apps' ground | The theme's `background` on each app's root. |

Nothing else is open on my side.
