# Mullion — colour spec (Rig Cyan), v2

**v2, 2026-08-31.** Supersedes the v1 spec and its five rounds of addenda. v1 was a
negotiation document — proposals, corrections, and engineering follow-ups accumulated over a
six-round collaboration with the designer. Everything it proposed has since shipped, so v2 is
a description of the **built system**, re-measured against the code on the date above. The
round-by-round history lives in git and in
[`correspondences/`](correspondences/); nothing in it is still pending.

**Every number in this file is measured, not modelled.** Contrast ratios and hue angles were
computed with chroma-js from the shipped hex values; ramp rungs, shade indices, and resolved
fill/stroke colours were produced by running the shipped `resolveColors()` /
`generateColorScale()` from `@mullion/theme-engine` on the shipped theme JSON. The v1 rule
still stands and is worth keeping: *pure colour math on fixed hexes can be trusted directly;
any number that models the generator must be re-measured against the code before it becomes a
value.* Three v1 numbers died by that rule; none of them survive here.

**2026-10-02: §8 added.** The designer's standing rules, collected from the week of
correspondence that ended 2026-09-14, plus the elevation rule from their 2026-10-02 answers.
The copy before this change is archived in
[`archive/2026-10-02-pre-standing-rules/`](archive/2026-10-02-pre-standing-rules/).

**2026-10-07: rule 13 revised, rule 14 added.** Rule 13's second sentence is replaced with the
designer's corrected text, and rule 14, the `border` floor, is the designer's decision of
2026-10-06. The engineering note under rule 13 now records how the engine meets both. The copy
before this change is archived in
[`archive/2026-10-07-pre-rule-13-revision/`](archive/2026-10-07-pre-rule-13-revision/).

**2026-10-07, later: the engineering note under rule 13 rewritten.** The designer reversed the dark
half of P80-G's elevation resolution the same day, and the note now describes the reversed one. No
rule's text changed. The copy before this change is archived in
[`archive/2026-10-07-pre-elevation-reversal/`](archive/2026-10-07-pre-elevation-reversal/).

**2026-10-27: rules 22, 23 and 24 added.** From the designer's answers of 2026-10-27
(`designer-answers-lightbox-and-seven-2026-10-27.md`). No earlier rule's text changed.

**2026-11-03, the auth bars: rule 22 extended.** From `designer-answers-retry-and-auth-2026-11-03.md`,
section 2: Sign out is neutral, and the sign-in error has no title. No other rule's text changed.

**2026-11-03, last: rule 19 extended.** From `designer-answers-retry-and-auth-2026-11-03.md`:
the required asterisk and the password reveal eye, both `textMuted`. No other rule's text changed.

**2026-11-03, later: rules 16, 19, 21 and 22 revised again.** From
`designer-builder-pass-2026-11-03.md`: rule 16 for a control with no ground at rest, rule 19 for
16px text under a coarse pointer, rule 21 for which short bands change, and rule 22 for the words
the company archive uses while revoking.

**2026-11-03: rule 21 extended; rules 20, 22, 23 and 24 revised.** From the designer's answers of
2026-10-27 and 2026-11-03 (`designer-answers-cross-archive-builder-2026-11-03.md`). Rule 21 gains a
paragraph on the 44px band under a coarse pointer. Rule 20's lightbox black is opaque, not 0.93;
rule 22 adds the admin panel's Archive and the bulk confirm; rule 23's close cross takes a 22px box.

**2026-11-09: rule 29 added; rule 22 extended.** From `designer-answers-mantine-removed-2026-11-09.md`: our inks
sit only on our grounds (the wp-admin apps, a transparent gallery), and a destructive answer in a dialog carries no
glyph. No other rule's text changed.

**2026-11-08, last: rule 20 extended again.** From `designer-answers-locked-card-2026-11-08.md`: a locked
card's words take muted inks rather than opacity, and its brand edge fades. No other rule's text changed.

**2026-11-08, later: rule 28 added; rule 20 extended.** From `designer-answers-rule28-2026-11-08.md`: the
neutral `light` button's ground, and the lock chip and Locked Card Opacity under rule 20. No other rule's text
changed.

**2026-11-08: rule 20 amended.** From `designer-answers-ladder-2026-11-08.md`: a floating surface
without a backdrop carries `raised-bd` on light themes and `border` on dark ones, with toasts, the
skip link, a panel on a photo and the drop zone placed by it. No other rule's text changed.

## 1. Theme tokens — what the plugin consumes

Shipped as theme **`default-dark`** ("Mullion") in
[`packages/theme-engine/src/definitions/default-dark.json`](../../packages/theme-engine/src/definitions/default-dark.json).
Authored roles:

| Role          | Hex       | Use                    |
|---------------|-----------|------------------------|
| background    | `#08141b` | page ground            |
| surface       | `#102530` | cards, panels          |
| surfaceRaised | `#1a3542` | menus, popovers        |
| border        | `#22414f` | decorative dividers    |
| borderStrong  | `#648284` | input outlines, focusable edges |
| text          | `#eef8fb` | body copy              |
| textMuted     | `#9db4bf` | secondary copy         |
| primary       | `#1ad1c4` | accent seed — expands to the 10-rung ramp (§3) |
| success       | `#56b93e` | confirmations          |
| warning       | `#f5b12b` | cautions               |
| error         | `#ff6b5e` | failures               |
| info          | `#1ad1c4` | informational status (same as accent, deliberately) |
| accent / accentGreen / accentPurple | `#1ad1c4` / `#56b93e` / `#a855f7` | optional accent variants |

The schema also carries three roles the theme does **not** author — the engine derives them
at resolve time, and for Mullion they resolve to:

| Derived role | Resolves to | Derivation |
|---|---|---|
| surface2   | `#132a36` | LAB interpolation surface → surfaceRaised (input fills) |
| surface3   | `#17303c` | same interpolation, one stop further (builder panels) |
| textMuted2 | `#b9cbd4` | LAB mix of text and textMuted (placeholders) |

**Two border tokens on purpose.** `border` is 1.46:1 on `surface` and that is correct — WCAG
1.4.11 exempts decorative dividers. `borderStrong` is for borders that *are* the affordance
and clears 3:1 on all three grounds it is painted on: 3.81 on `surface`, 3.59 on `surface2`,
3.11 on `surfaceRaised` (and 4.50 on `background`). It stays distinct from `border` at 2.62:1
between them. A gate testing all borders at one threshold will be wrong in one direction or
the other.

**`borderStrong` must never alias to `border`.** For themes that omit it, the engine
*derives* it (`deriveBorderStrong()` in `colorGen.ts`): step the surface's own lightness
toward mid-grey, holding hue and easing chroma, until 3:1 clears against `surface`,
`surface2`, **and** `surfaceRaised`. Themes that author the field override the derivation;
themes that don't get something that passes rather than something that doesn't. (v1's
proposed derivation shipped verbatim; its four worked examples landed exactly.)

> **History:** v1 specified `borderStrong: #577577`, which measured 2.58:1 on
> `surfaceRaised` — verified against `surface` only, never the raised ground. Corrected to
> `#648284` (same hue, 3.11:1 on `surfaceRaised`) during the light-theme review, shipped in
> P75-G. The derivation and the CI audit now both sample the raised ground, so the class of
> omission can't recur silently.

## 2. `primaryShade` — shipped values and the criterion behind them

`default-dark.json` authors:

```json
"primaryShade": { "light": 6, "dark": 5 }
```

These are **array indices** into the generated 10-rung ramp (never Tailwind-style rung
names — name `50` is index 0, name `950` is index 10, and the code indexes an array). The
values are a data snapshot of a criterion, not hand-picked numbers:

> the first rung from the light end that clears 4.5:1 against the theme's ink ground AND
> 4.5:1 under white text

> **Correction to the v1 wording, for anyone reading an archived copy.** v1 stated the
> criterion as *"the first rung from the **dark** end"*. That is backwards against this ramp's
> ordering and would select index 9, `#002825` — near-black. The passing band here is indices
> 5–9; walking from the light end gives index 5, which is the shipped and correct value. The
> implementation is right and the v1 phrasing was wrong; it is a fourth v1 error to add to the
> three this document already records.

That criterion is *live code*: when a theme omits `primaryShade`, `derivePrimaryShade()`
derives both indices from it, and `selectPrimaryShadeIndex()` is the single implementation.
For a dark theme with no light surface, the ink ground falls back to a near-neutral light
ink — for Mullion, `text` `#eef8fb`. Authored values in shipped JSON were all re-derived by
this criterion against the OKLCH ramp when the generator migrated (P75-F); re-derive again if
the generator ever changes, because **an index names a position in a ramp, not a colour**.

For Rig Cyan the dark index 5 resolves to **`#007870`** — 5.36:1 under white. This is the
filled-button colour, and it is hue-identical (OKLCH 186.7° vs the 186.8° seed) to the brand
"accent on light" in §5 — in fact it *is* that value.

## 3. The ramp, and the fill/stroke split

`generateColorScale()` steps **OKLCH lightness** linearly between scheme endpoints (light
scheme 0.95 → 0.25, dark scheme 0.85 → 0.25), holding the seed's chroma and hue, then
gamut-maps each rung into sRGB by **binary-searching chroma downward** with L and H held —
never by channel clipping, which shifts hue. (v1's Cyberpunk example is now measurable: the
shipped light-scheme rung 0 for `#ff2d95` is `#ffe7ee`, the gamut-mapped value v1 predicted,
not the 24.8°-drifted naive clip.)

The shipped Rig Cyan dark ramp:

```
index:  0        1        2        3        4        5        6        7        8        9
hex:    #47e9dc  #20d3c6  #00bcb0  #00a59a  #008e85  #007870  #00635c  #004f49  #003b37  #002825
                                            stroke   fill
```

One accent seed produces **three resolved roles** (P75-E — this replaced a hardcoded
`primary[5]` that ignored every theme's authored shade):

| Role | Rig Cyan dark | What it is |
|---|---|---|
| `primaryFill`   | `#007870` (index 5) | the authored `primaryShade` rung — filled buttons, selected backgrounds |
| `primaryStroke` | `#008e85` (index 4) | nearest rung clearing 3:1 against `surface` / `surface2` / `surfaceRaised` — focus rings, active-tab and builder outlines, input focus borders. Equals `primaryFill` when the fill already passes (10 of 23 themes) |
| `primaryOnFill` | `#ffffff` | white or black, whichever contrasts better on `primaryFill` |
| `focusHalo` | `#edf5fb` | P77-F: a neutral from the background's hue, stepped toward whichever pole clears 3:1 against `primaryStroke`. The scheme picks which pole is tried first, not the answer: five bundled dark themes have accents light enough that the halo correctly resolves dark. The focus ring's second tone; never a second accent. The 3:1 target is at the system ceiling and must not be raised (designer sign-off, 2026-09-11) |

The split exists because the two jobs pull the criterion in opposite directions: the fill
answers 4.5:1 *under white text*, and that same rung often fails 3:1 *as a thin line on a
dark panel* (Rig Cyan fill on surface: 2.95:1). 13 of 23 bundled themes need the split.

The focus ring is genuinely painted from `primaryStroke` product-wide (P76-I-2 re-pointed
Mantine's global `:focus-visible` ring at it, replacing `primaryFill`, which failed 3:1 on
13 of 23 themes as painted), and inputs signal focus through `--input-bd-focus` set to the
same token. Since P77-F the ring is two-tone: the 2px `primaryStroke` core sits inside a
6px `focusHalo` box-shadow, so 2px of halo shows on either side of the core. The geometry is
the same on every theme; only the two colours resolve per theme. The point is structural:
a single-colour ring is only as visible as its contrast with whatever is behind it, and a
user-authored theme can put it under 3:1 where no build-time audit can see. With a light
neutral halo on dark themes and a dark one on light, one of the two tones contrasts with
any ground.

## 4. The CI gates — what is enforced, with measured values

Two blocking audits in `@mullion/theme-engine`, both run per-theme over all 23 bundled themes
in the Vitest gate. They model the pairings the adapter actually paints — a token change that
drops below the bar fails CI rather than shipping.

**`auditThemeContrast` — WCAG 2.1 AA text, 4.5:1.** Measured on `default-dark`:

| Pairing | Ratio |
|---|---|
| text on background / surface / surface2 / surface3 | 17.28 / 14.64 / 13.78 / 12.76 |
| textMuted on surface / surface3 | 7.31 / 6.37 |
| textMuted2 on surface / surface2 | 9.45 / 8.89 |
| white button label on primaryFill `#007870` | 5.36 |
| text on a caption scrim (background at its derived 60% over a white photo, the worst case here) | 4.53 |

**`auditUiContrast` — WCAG 1.4.11 non-text, 3:1.** Measured on `default-dark`:

| Pairing | Ratio |
|---|---|
| primaryStroke on surface / surface2 / surfaceRaised | 3.92 / 3.69 / 3.19 |
| borderStrong on surface / surface2 / surfaceRaised | 3.81 / 3.59 / 3.11 |
| focus halo against ring core (the pair contrasts with itself) | 3.66 |
| focus ring pair on surface / surfaceRaised (halo carries it) | 14.33 / 12.50 |

Scope caveat (recorded in the audit's own header): these gates cover **theme-derived
chrome**. Gallery content borders (`card_border_color`, `tile_border_color`, …) are arbitrary
user-set hexes by design, and no theme-level audit can see them.

## 5. Brand colours — surfaces the theme system never sees

WordPress.org listing, Freemius opt-in, banners, marketing, docs.

| Role            | Hex       | Note                                    |
|-----------------|-----------|-----------------------------------------|
| brand ground    | `#08141b` | banner and icon tile                    |
| brand accent    | `#1ad1c4` | on dark grounds only                    |
| accent on light | `#007870` | OKLCH hue 186.7° vs brand seed 186.8°; identical to the dark theme's resolved fill and to the light theme's authored `accent`/`primary` |
| wordmark ink    | `#0d1b23` | wordmark on light grounds               |

The bright accent fails on white (1.92:1) and on the light theme's grounds (1.64:1). Any
accent-coloured text or icon on a light ground uses `#007870`. This is a brand rule, not a
theme token — but brand and product deliberately share the one teal. (One nuance: the *light
theme's* filled buttons resolve one rung darker, to `#006e66` — see `LIGHT-THEME-SPEC.md`
and the open note to the designer.)

## 6. Status rule

Status must never be carried by colour alone — icon plus text, always (WCAG 1.4.1). This
holds regardless of hue separation and is the reason the success/accent adjacency is not
worth over-engineering.

## 7. v1's open questions — all three answered by shipped code

1. **Is the ramp OKLCH or HSL?** OKLCH, since P75-F, with chroma-reduction gamut mapping.
   Shade indices therefore transfer between spec and code; every shipped `primaryShade` was
   re-derived by criterion in the same change that swapped the generator.
2. **Does admin chrome re-theme with the gallery?** No, by default. The Settings Panel and
   Layout Builder chrome lock to the Mullion brand palette; a single setting,
   `applyThemeEverywhere` (default **false**), lets a user opt the editor chrome into the
   selected gallery theme. The public gallery always follows the selected theme.
3. **Is Layout Builder selection drawn in the theme accent?** Not yet. This answer said
   `primaryStroke` until 2026-11-03, when the designer measured Mantine's fixed `blue.5`: the
   slot's outline, handles and badge have been that blue since February, and the focus grid is
   `blue.7`. The audit pairs `primaryStroke` with the grounds, but the builder does not read it.
   The builder batch (P81-B) draws selection as the focus ring is, a `primaryStroke` core with
   the `focusHalo`, and gives each of the builder's fixed colours a role: anything drawn over the
   artboard's content (selection, guides, drop targets) takes that two-tone construction, and the
   layers and history lists, which sit on our own grounds, take the select list's selected-row
   treatment, the rail and `primary-text` (rule 8), not a filled ground. *(2026-11-03.)*

## 8. Standing rules

Added 2026-10-02. Rules 1 to 12 are the designer's own text, verbatim from
[`designer-standing-rules-2026-09-14.md`](correspondences/designer-standing-rules-2026-09-14.md),
which wrote them as an addendum for this file. They are what survived a week in which nine
documents were exchanged and five of them reversed something. Rule 13 is from
[`designer-answers-catching-up-2026-10-02.md`](correspondences/designer-answers-catching-up-2026-10-02.md),
rule 14 is the designer's decision of 2026-10-07 (above), and rule 15 is from
[`designer-answers-text-title-2026-10-26.md`](correspondences/designer-answers-text-title-2026-10-26.md)
as revised in [`designer-answers-badges-scrim-2026-10-26.md`](correspondences/designer-answers-badges-scrim-2026-10-26.md).
Rule 13's last two paragraphs are from
[`designer-answers-surfaces-classified-2026-10-26.md`](correspondences/designer-answers-surfaces-classified-2026-10-26.md).
Rules 16 and 17 are from
[`designer-answers-controls-2026-10-26.md`](correspondences/designer-answers-controls-2026-10-26.md),
with rule 17's check weight and checked hover from
[`designer-signoff-disabled-chips-2026-10-26.md`](correspondences/designer-signoff-disabled-chips-2026-10-26.md).
Rules 18 and 19 are from
[`designer-answers-toggles-fields-2026-10-26.md`](correspondences/designer-answers-toggles-fields-2026-10-26.md),
with the switch's states in rule 18 from
[`designer-signoff-fields-2026-10-26.md`](correspondences/designer-signoff-fields-2026-10-26.md).
Rule 20 is from
[`designer-answers-overlays-2026-10-26.md`](correspondences/designer-answers-overlays-2026-10-26.md).
Rule 21 is from
[`designer-answers-dialogs-held-2026-10-26.md`](correspondences/designer-answers-dialogs-held-2026-10-26.md).

### Grounds and inks

**1. Every ground a value is painted on belongs in that value's audit set, at the floor appropriate
to what the value is.** Not every ground needs its own ink — there is often a cheaper answer — but
no ground should be unmeasured. *(Origin: 99 failures across three derived grounds nobody had
audited, 2026-09-13.)*

**2. Tint the ground or colour the ink, never both.** A ground tinted toward its own ink loses
contrast monotonically; there is no ink that escapes it. *(P79-C, June. Independently re-derived and
then found already shipped, 2026-09-13.)*

**3. Selection at the nearest passing rung has no margin by construction.** The semantic colours
stop at the first rung clearing 4.5:1, which is why the tightest theme sits 0.03 above the floor and
why any new derived ground breaks immediately. This is a property to remember, not a defect to fix —
raising the target globally was priced and rejected.

**15. A caption over an image sits on a scrim that reaches the audited opacity at the caption
line, with the fade complete before the first glyph.** Where the surface is not themed (the media
picker's thumbnails, the visitor lightbox), the scrim is black at 0.60 with white text: 5.74:1 over
a white image, on every theme. Where it is themed (the admin media preview), the scrim is the
theme's `background` at `--mullion-caption-scrim` with the theme's `text`: the smallest opacity at
which that text clears 4.5:1 over the worst photo, floored at 0.60, below which a scrim reads as a
smudge rather than a band. Muted ink is never used on a scrim. *(Designer, 2026-10-26, in
[`designer-answers-badges-scrim-2026-10-26.md`](correspondences/designer-answers-badges-scrim-2026-10-26.md).
The first proposal was 0.60 for both; the CI row showed 13 of 23 themes' text failing at that
opacity, which is why the themed scrim is derived. On the bundled themes it runs 0.60 to 0.81.)*

### Signals

**4. The focus ring marks keyboard focus. It is not a selection mark, an active mark, or an emphasis
mark.** Anything that needs to look chosen gets its own treatment. *(Reached for twice in one week,
clipped both times it landed.)*

**5. A non-colour signal must differ by shape or by words.** A role-coloured rail, border or dot is
still colour and fails the same test: at full chroma, success and warning are ΔE00 2.7 apart under
protanopia, and on a 14% wash they are 0.00. *(2026-09-14.)*

**6. A pair contrast is a floor for function, not a target for appearance.** Raising `halo:core`
past the pole ceiling can only come out of `halo:surface`, and the second is what makes an indicator
findable. *(2026-09-11.)*

**22. Danger is for what destroys or fails.** An action that can be undone is neutral, archiving
included, since an archived campaign can be restored; if it needs friction, it gets a confirm, not a
colour. A red Archive would teach that red can mean "reversible", which costs us on the day it means
Delete. Labels name the scope of what they act on: a campaign's menu says "campaign gallery", not
"gallery config". *(2026-10-27.)* The rule does not change with scale: the admin panel's row and
bulk Archive buttons are neutral too, and a bulk confirm names the count in its title and on its
button ("Archive 12 campaigns?", "Archive 12"). A confirm turns danger only for the part that cannot
be undone, such as revoking a company's access grants, and then says so in words as well (rule 5):
while revoking is ticked, the button reads "Archive and revoke", and a line under the checkbox says
"Revoked access is not restored if you restore these campaigns." *(2026-11-03.)* The layout
builder's slot Delete is neutral, because Undo restores the slot; if a delete could not be undone,
the fix would be to make it undoable, not to colour it. *(2026-11-03.)* Sign out is neutral in every
auth menu: it destroys nothing, and signing in again undoes it. A failed sign-in is red, because it
is a failure, and its alert carries no "Error" title, since the glyph says error and the message says
which. *(2026-11-03, the auth bars.)* In a dialog, a destructive answer is the word alone in the danger tone,
with no glyph: the danger role's cross beside the dialog's close, which keeps you where you were, made two crosses
that do opposite things a few centimetres apart. If one ever needs a glyph it is the bin, as Delete has elsewhere.
*(2026-11-09, in
[`designer-answers-mantine-removed-2026-11-09.md`](correspondences/designer-answers-mantine-removed-2026-11-09.md).)*

### Geometry

**7. The focus ring's reach is 6px.** The outline sits inside the halo's spread; they do not stack.
A ring specified as three 2px bands cannot reach further than three 2px bands.

**8. Filled controls take the outset ring and must be given ≥6px of clearance. Flush controls on
neutral or washed grounds take the inset ring. Filled *and* flush is a layout defect, not a ring
variant.**

**9. Ring weight cannot be judged magnified.** 1/2/1 looks fine at 4× and loses its two-tone
character at true size. Judge indicators at the size they ship. *(Same failure mode as the 16px
aperture icon.)*

### Measurement

**10. ΔE is CIEDE2000 unless labelled otherwise.** ΔE\*ab inflates 1.1–2.6× at high chroma and
1.06× on neutrals — which is an artefact, not a perceptual gap, and semantic colours are nothing but
high-chroma colours.

**11. A number is measured only if it came from the rendered result.** *(Yours, 2026-09-14.)*

**12. Pure colour maths on fixed hex values reproduces exactly and can be used directly. Anything
that models the plugin's own code must be measured before it is used.** *(2026-08-25, and it has
held every time either of us ignored it since.)*

### Elevation

**13.** **Elevation is carried by ground lightness on dark themes and by border and shadow on light
themes.** Dark themes have three rungs — `background`, `surface`, `surfaceRaised` — and a raised
element needs no border to be read as raised. Light themes have two, and a raised element carries
a 1px `borderStrong` hairline and its shadow. `surfaceRaised` must be strictly above `surface2` on
every theme. **On dark themes** `surface2` and `surface3` sit between `surface` and
`surfaceRaised`. **On light themes** they may instead recess below `surface`, as input fills;
`surfaceRaised` must never be darker than `surface`. Neither is one side of an elevation pair on
its own. *(2026-10-02; second sentence revised 2026-10-06.)*

A container's ground is one rung above the ground it sits on; where there is no rung above, it stays
on that ground and is separated by `border`. A container that went up a rung, the first rung
included, carries `raised-bd`: the hairline on a light theme, nothing on a dark one, plus its shadow.
`border` is only ever a divider between things on the same ground. *(2026-10-26.)*

A floating surface with a backdrop, a dialog or a drawer, paints `surface`: the dimmed page behind
it is its elevation. A floating surface without one, a menu, a popover or a bar over a list, paints
`surfaceRaised`. *(2026-10-26.)*

> **Engineering note, 2026-10-07: the bundled themes satisfy rules 13 and 14 (P80-G).** On the
> bundled dark homages the step from `surface` to `surfaceRaised` is already ≥ ΔE00 2.0 on all thirteen; the
> collision was `surface2`, not the ladder. The ports authored `surface2` as the rung itself, so when
> a dark theme does not author `surfaceRaised`, the engine keeps that value as the raised ground and
> re-derives `surface2` and `surface3` as the intermediates between it and `surface`. Only neutral
> fills move; no accent, role text or ring colour does. A dark theme with no rung that far above
> `surface` is lifted instead, toward `surface3`, stopping where role text would fall under 4.5:1;
> no bundled theme needs that. A light theme that does not author `surfaceRaised` takes `surface`.
> Every bundled theme is tested against both rules by name.

**14.** **`border` must sit at least ΔE00 3.5 from every ground it can be drawn on, and the engine
steps it when an authored value does not.** The floor is just under the tightest pair the default
themes ship (default-dark, 3.84 on `surfaceRaised`). The step moves `border`'s lightness away from
the grounds, lighter on dark themes and darker on light, holding hue, and stops before it reaches
`borderStrong`. If there is no room, CI fails and names the theme. Move `border`, never the
ladder. *(2026-10-06.)*

### Controls

**16. A disabled control is recessed one rung, the same in every variant and every tone:
`background` ground, `border` edge, `borderStrong` ink.** No opacity: a faded control is a composite
of itself and whatever is behind it, and on a light theme a faded primary still reads as live. The
ink sits in the band between readable and live text (the designer's figures: 4.50:1 on default-dark,
3.12 on default-light); `textMuted` is ordinary secondary text and does not read as disabled. A
disabled control takes no focus, so it has no ring to style; one still in the tab order is the bug.
A loading control is not disabled in this sense and keeps its look. *(2026-10-26.)* A control with
no ground at rest (subtle, transparent) takes only the disabled ink when disabled, with no ground
and no edge: boxed beside a live plain one, it read as toggled on. *(2026-11-03.)*

**17. A checked selection control carries a check mark, which takes no tone.** The wash alone is a
colour-only state (rule 5). The filter chip has one look, whatever variant a call site asked for:

| state | ground | edge | ink | leading |
|---|---|---|---|---|
| unchecked | `surface` | `border` | `text` | none |
| unchecked, hover | `surface` | `borderStrong` | `text` | none |
| checked | the primary tone-wash | `primaryStroke` | `text` | check |
| checked, hover | wash-strong | `primaryStroke`, kept | `text` | check |
| keyboard focus | the inset ring (rule 8) | | | |

Hover adds and never subtracts: a checked chip's edge is its strongest signal, so hover deepens its
wash, as the `light` button's hover does, rather than swapping the edge for a neutral. The checked
ink is `text`, not the primary text rung, because the ground already carries the tone (rule 2),
and P79-C holds on wash-strong. The check is the success glyph's path at a 2px stroke on the chip's
12px icon (4 on the 24 grid), heavier than the success glyph's, because it has to carry the state
alone for a reader who cannot see the edge's colour. *(2026-10-26.)*

**18. Where a control's outline is drawn in the primary colour, it is `primaryStroke`, never the
fill.** A checked switch keeps `primaryFill` as its ground, with a `primaryOnFill` thumb on it, and
its edge takes `primaryStroke`: the track is the control's outline, and on default-dark the fill is
2.95:1 against `surface`. The switch, in full: **off**, a `textMuted` thumb on the track's ground
(5.10:1 at worst across the themes, where a `surface` thumb was 1.02 to 1.23:1 and showed no
position); **on**, a `primaryOnFill` thumb on `primaryFill` with a `primaryStroke` edge;
**disabled**, rule 16. The thumb is the same size in every state, since its position carries the
state. The slider is one slider at every size:

| part | paint |
|---|---|
| thumb | 14px, `surface` ground, 2px `primaryStroke` ring |
| filled track | 4px, `primaryStroke` |
| unfilled track | 4px, `border` (rule 14 keeps it visible; the thumb carries the value) |
| keyboard focus | the standard ring, around the thumb |
| disabled | rule 16: ring and filled track `borderStrong`, unfilled `border` |

Its drag target is 24px tall, WCAG 2.2's minimum, without making its 20px row taller. Marks are
labels centred on their values, with no dots on the track. `primaryStroke` is audited against
`surface`, `surface2` and `surfaceRaised` on every theme, by name. *(2026-10-26.)*

The loader is an arc turning on a track. The arc is `primaryStroke`, the part that carries
"working"; the track is `border`, which rule 14 keeps visible, never a partial-opacity wash. The
stroke is a tenth of the loader's size and never under 2px: 2px at 18 and 22, then 3.6, 4.4 and
5.8px. In a loading control the arc takes the control's ink and turns without a track. Under
reduced motion it turns more slowly, never still, because a still loader reads as frozen.
*(2026-11-03.)*

A scroll area's thumb is `borderStrong` (4.50:1 on default-dark, 3.12 on default-light), stepping to
`textMuted` while the pointer is on the bar, with no track. In the admin a bar shows whenever its
list overflows, because a bar shown only under the pointer hides that there is more; hover-only is
for a call site that asks for it, such as a dense picker. A progress bar is drawn as the slider's
track, `primaryStroke` on `border`, but with no thumb the end of the fill is the value, and on
default-dark it measures 2.69:1 against the track. So every progress bar shows its percentage beside
it, in 12px tabular figures in `text`, and reports it as its value. Its stripes are the fill's own
ink at 20% and stop under reduced motion. A failed upload says so in words under the bar, led by the
danger glyph. *(2026-11-03.)*

**19. A field has one look.** There is no `filled` variant: a grey ground with no border leaves a
field's boundary to one rung step (ΔE00 2.80 on default-light), the quietest edge in the product on
the control that says where to type. A dense panel takes its density from the `xs` size. A field's
label is `text` at 500, never muted, and at 12px it is no smaller at any size; its description is
`textMuted` at 400 and sits between label and input. A unit is `textMuted`, in its own slot inside
the field's border. A field edited in place, such as the layout builder's title, is `bare`:

| state | ground | edge | ink |
|---|---|---|---|
| rest | none | none, with the field's padding and radius reserved so nothing moves | `text`, in the title's type style |
| hover | none | `border` | `text` |
| focus | the field's own ground | the field's focus state | `text` |
| empty | as above | as above | placeholder in `textMuted` |

Number steppers are stacked chevrons in `textMuted` with a `border` divider, out of the tab order
(arrow keys are the keyboard path), with a subtle icon button's hover, and rule 16 when disabled.
*(2026-10-26.)* Under `(pointer: coarse)` a field's text is at least 16px, because iOS Safari zooms
the page when a field with smaller text takes focus; the visitor-facing fields matter most.
*(2026-11-03.)* Red belongs to the error. A required field's asterisk is `textMuted`, and the field
reports that it is required to assistive technology. A password's reveal eye is `textMuted` at rest
and `text` on hover, as the close cross is; its state is carried by the icon (eye, then eye-off) and
`aria-pressed`, never by colour.
*(2026-11-03.)*

**23. A swatch is data, so its edge is ours; a picture of an action is not a target.** Every
swatch, on both themes, takes a 1px `borderStrong` edge inside its size, because its fill must stay
exactly the colour it shows on a ground nobody controls (Material Light's `#fafafa` measured 1.04:1
against a light list). An edge, not a shadow, since a shadow means elevation; the colour field's
preview and the picker's swatches are the same component. A select's chevron is drawn at its own
width at every size: the whole field opens the list, and a searchable field also opens on typing
and Down, so it is no separate target. The clear button is the only pointer route to clearing and
keeps its 24px. A select's list grows right from the field's left edge and flips to its right edge
at the viewport. A close button is the icon set's cross in a 22px box at 28px, so its mark is
Mantine's 11px (icons are sized by their mark, and this cross spans the middle half of its grid), in
proportion at other sizes, `textMuted` at rest and `text` on hover. *(2026-10-27; the box from
2026-11-03.)*

### Overlays

**20. One backdrop, and floating surfaces by rule 13.** Every dialog and drawer dims the page with
`--mullion-backdrop`, black at 0.60, the same opacity as the fixed caption scrim (rule 15). A
theme-tinted scrim leaves a light dialog ΔE00 1.77 from a white page under it, so the dimmed page,
which is a dialog's elevation, is not there; the visitor lightbox's opaque black is a separate job. A
dialog's edge is `raised-bd` (the hairline on light, nothing on dark), with no `border` outline and
no exception for drawers; a full-screen dialog has no page beside it and takes no edge. Its header
shows a `border` divider only once the body has scrolled under it. Dialogs take the medium shadow
raised surfaces use, and an 18px, 600 title at the heading line height, which grows the header
rather than clipping when it wraps.

*A floating surface without a backdrop (a menu, popover, select list, tooltip or toast) paints
`surfaceRaised`, with `raised-bd` on light themes and `border` on dark themes, because it can land on
its own ground.* Dialogs and drawers, which have a backdrop, are unchanged. A list opened over a
`surfaceRaised` card on a dark theme is ΔE00 0 from its own ground, where the shadow alone fails;
`border` is held ΔE00 3.5 from every ground by rule 14, so it always separates. Toasts take this
ground and edge and keep their role rail, and the skip link follows. A panel over a photo (the
request-access panel on a locked card, and the lock chip where there is no panel) is opaque `surface`
with the same edge: the dimmed photo under it is tinted by the page colour, and a bright photo can
lift it close to `surface`. It sits at full strength above anything a setting fades. Locked Card
Opacity fades a locked card's imagery and marks only (the photo and its fade, the company badge and the
brand edge); its words take inks instead, the title and description `textMuted` and the tags and counts
their muted ink, so every word stays at 4.5:1, and nothing a visitor acts on fades. A drop zone
is not a floating surface but a place where something can land: it stays on the ground it sits on,
with 2px dashes in `borderStrong`, and `primaryStroke` dashes on the primary wash while a file is over
it. *(Designer, 2026-11-08, in
[`designer-answers-ladder-2026-11-08.md`](correspondences/designer-answers-ladder-2026-11-08.md), the lock chip and the
faded card in [`designer-answers-rule28-2026-11-08.md`](correspondences/designer-answers-rule28-2026-11-08.md)
and [`designer-answers-locked-card-2026-11-08.md`](correspondences/designer-answers-locked-card-2026-11-08.md).)*

> **Engineering note, 2026-11-08.** The edge is the component token `floating-bd`, and `menu-bd` and
> `tooltip-bd` derive from it, so a theme may still override either. The menu's divider is `border`,
> since it separates rows inside the list. The slider's value bubble, which paints the tooltip's ground,
> takes the tooltip's edge too, though no slider in the product draws it: each ends in its readout.

| part | rule |
|---|---|
| accordion (settings sections) | Mantine's metrics; the label 16px at 500, one step above the 14px field labels inside it; a neutral `surface2` hover, never the primary wash; the chevron carries open and closed |
| tabs | 400 at rest and 600 selected, each tab reserving its 600 width; 16px padding and no gap, so targets touch; an ink-only hover; the inset ring (rule 8) |
| tooltip | 12px (`xs`) at 1.4, 8px corners, wrapping at 288px |
| arrows | none, on tooltips, menus or popovers |
| motion | the two animation settings users choose, and `prefers-reduced-motion`, under which an overlay appears without sliding or scaling |

*(2026-10-26.)*

**24. The visitor lightbox has one kind of control, and its caption follows the photo.** Its close
button and arrows are the viewer close button's family: a white glyph on a black 0.60 circle,
stepping to 0.75 on hover (rule 21), 5.74:1 over a white photo. No fixed colour pair is left in the
overlay. When the photo does not fill the height, its caption sits directly under it; when it does,
the caption keeps its place at the foot of the screen, on the lightbox's black. The keyboard hint
shows only to `(hover: hover) and (pointer: fine)` and never covers the caption. A photo change is
announced once, politely, as the caption and the position ("Harbour at dusk, photo 2, 2 of 3").
*(2026-10-27.)* The lightbox's black is opaque, so nothing under it shows through: at 0.93 the viewer's own
close cross and caption showed at ΔE00 3.1 and 2.9. Photo and caption are centred as a group. Over
the black the 0.60 circles cannot be seen and the glyphs read alone, which is correct: the circle is
for a control on a photo. *(2026-11-03.)*

**21. Every control has a 24px target, and nothing outside the top dialog paints above its
backdrop.** A control drawn smaller than 24px, WCAG 2.2's minimum, takes a band out to 24px that
moves nothing: the slider's row, the 18 and 22px icon buttons, the viewer's gears. Black over a
photo is 0.60 everywhere, the viewer's close button included, which steps to 0.75 on hover because
hover adds. While a dialog is open the page behind it is inert, so no page chrome, the floating Admin
button included, draws above `--mullion-backdrop`. In the campaign viewer an admin's way to the
editor is a subtle "Edit campaign" text button with a pencil, on the title's meta line; the editor
opens over the viewer, Escape closes only it, and focus returns to the button. The cover's admin
gear sits clear of the company badge by at least `xs`. *(2026-10-26.)*

Under `(pointer: coarse)`, chosen by pointer rather than screen width, the band grows to 44px, and
nothing that is drawn changes. Where two controls are closer than that, each band stops at the
midpoint between them, so neither takes the other's taps, and no band reaches past the screen or the
scroll container it sits in. No band is ever capped below 24px: a neighbour that close is a layout
to change, and the touch-emulated tap walk fails it. A band that ends below 44px marks a row whose
spacing should change under a coarse pointer, which is a call for each site. The gallery header's
admin gear sits in the header's first row, `xs` after the access control, as the cover gear does. The
old site-wide 36/44px rule retires as the remaining Mantine buttons move. *(2026-11-03.)*

Whether a short band stays short is judged by what a missed tap costs: where it lands on something
harmless and easy to undo, the band may end short; where it costs something, the spacing changes.
Under a coarse pointer the Settings drawer's tabs are 44px tall, because their bar scrolls and
clips any band, and the gallery's search field is 44px tall, its filter row growing to hold it. The
Settings drawer's Close may keep its short band because closing keeps unsaved changes as a draft
the next open offers back. *(2026-11-03.)*

**25. A user's colour override applies only where the ground is the gallery's own theme.** Never on
a scrim, a photo, or a fill whose ink is computed against it: the visitor lightbox's caption (rule
15), the card's company badge (ink computed against the brand colour) and its Access badge (the
success role's pairing). There the override's family, size, weight, case and spacing still apply,
and its colour, stroke and shadow do not, and the field's description under Color says so. The
campaign viewer's cover keeps its photo whole and sets the title and date below it on solid
`surface`, the photo softened only along its last 3rem, so the override applies there. *(Designer,
2026-11-03, in
[`designer-answers-typography-followups-2026-11-03.md`](correspondences/designer-answers-typography-followups-2026-11-03.md),
and the cover's layout in their next answer the same day; measured before the first change, 20 to
31% of the cover photo showed under the title's line.)*

**26. `borderStrong` is 3:1 on every ground it is painted on, whoever authored it.** The engine
derives it to clear 3:1 against `surface`, `surface2` and `surfaceRaised` when a theme leaves it out.
An authored value that falls under 3:1 against any of the three is stepped in lightness away from
them, lighter on a dark theme and darker on a light one, holding hue and chroma, until it clears.
Where no lightness clears all three, CI fails and names the theme. Rule 14's guard for `border`,
given to the affordance border: the bounds on the builder's canvas, the disabled ink, the switch's
off edge and the swatch edges all rely on it. *(Designer, 2026-11-04, in
[`designer-answers-builder-canvas-part2-2026-11-04.md`](correspondences/designer-answers-builder-canvas-part2-2026-11-04.md).)*

**27. What the builder draws over the artboard takes one pair of tones, at screen scale.**
Selections, guides, drop targets, the marquee, the breakpoint band and the measurements are a
`primaryStroke` core in a `focusHalo` edge, so one of the two always separates from what is behind.
An object's bounds when it is not selected are `borderStrong`, dashed, in a `surface` halo (rule 26
keeps that pair apart). A kind is carried by its dash, not by a hue: solid, long and short for the
smart guides' edge, centre and spacing, dashed for a locked guide, the marquee and a drop. A shape
takes its halo outside, as the selection ring does; a drop target takes it inside, because the slot
clips anything outside. Labels sit on a `primaryFill` pill with `primaryOnFill` figures. *(Designer,
2026-11-03 and 2026-11-04, in the same answer.)*

**28. A neutral `light` button's ground sits at least ΔE00 2.0 from `surface` and `surfaceRaised`, on
every theme, and the engine steps it when a value does not.** The side-by-side threshold this spec
already uses. The step moves its lightness away from the grounds, darker on light themes and lighter
on dark, holding hue, and stops before the button's label falls under 4.5:1. A control's fill is not
a rung, so on a dark theme it may sit above `surfaceRaised`: the ceiling is about containers, and a
button contains nothing. The hover moves the same way, at least ΔE00 2.0 further on, under the same
stop, so a hover always moves away from the panel. Both are their own tokens, `neutral-wash` and
`neutral-wash-strong`, so the other uses of `surface2` and `surface3` stay. If there is no room, CI
fails and names the theme. *(Designer, 2026-11-08, in
[`designer-answers-ladder-2026-11-08.md`](correspondences/designer-answers-ladder-2026-11-08.md) and
[`designer-answers-rule28-2026-11-08.md`](correspondences/designer-answers-rule28-2026-11-08.md). Measured before
building: under 2.0 on two light themes and ten of fourteen dark ones, darcula the worst at 0.99. Built, the
bundled themes clear it with labels at 4.52:1 or better; on seven of the ten dark themes the step stops between
`surface` and `surfaceRaised`, and only darcula, nord and solarized-dark sit above the top rung.)*

**29. Our inks sit only on our grounds.** Every pair in this spec is a theme's ink on that theme's ground, so
nothing of ours reads straight off a page whose colour we do not know. The wp-admin apps paint the theme's
`background` edge to edge across their area rather than sit on wp-admin's `#f0f0f1` (on default-light that grey
passes by luck, and under a dark theme the theme's `text` would be 1.06:1 on it). A gallery whose ground is
transparent shows the page between its cards, as the setting says, and whatever it would draw straight onto the
page takes a ground of its own: `surface` with the floating edge (rule 20), as a toast's. That is the empty-state
message, the spinners, and the page dots with their count. The cards and the header carry their own grounds; a
header with its border off keeps its own `background` at 92% on a transparent gallery and drops only the border
and shadow. The slide arrows paint their setting's ground (black at 45% by default, where white is 3.36:1 at worst
on a white page). *(Designer, 2026-11-09, in
[`designer-answers-mantine-removed-2026-11-09.md`](correspondences/designer-answers-mantine-removed-2026-11-09.md);
the list was measured, by a browser test that walks every word, icon, spinner and dot to the gallery's root.)*

---

# Rig Cyan Light — summary

Full spec, verification and rationale in [`LIGHT-THEME-SPEC.md`](LIGHT-THEME-SPEC.md).
Shipped as theme `default-light` ("Mullion Light").

| Role | Dark | Light |
|---|---|---|
| `background` | `#08141b` | `#e9eef1` |
| `surface` | `#102530` | `#f7fafb` |
| `surfaceRaised` | `#1a3542` | `#ffffff` |
| `border` | `#22414f` | `#cddadb` |
| `borderStrong` | `#648284` | `#78898b` |
| `text` | `#eef8fb` | `#132025` |
| `textMuted` | `#9db4bf` | `#5f6c71` |
| `primary` / `accent` | `#1ad1c4` | `#007870` |
| `success` | `#56b93e` | `#227b00` |
| `warning` | `#f5b12b` | `#8e6200` |
| `error` | `#ff6b5e` | `#c5342d` |

- Elevation reads lighter in **both** themes: `background` is the darkest of the three
  grounds in each. Do not invert the dark stack.
- Labels on accent fills are **white in both themes** (dark fill `#007870` → 5.36:1; light
  fill `#006e66` → 6.14:1). Never the `text` token (2.71:1 on the light fill).
- Status colours are hue-locked to their dark siblings (≤ 0.6° OKLCH delta), gamut-mapped.
