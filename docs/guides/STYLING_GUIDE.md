# Styling Guide

How CSS reaches a rendered element in this app, which channel to write a given
style through, and the tests that hold that choice in place. The first half is
the style-delivery contract from Phase 77 track A; the second half keeps the
older embedding guidance that still applies.

Every claim of reach below was measured in a browser on 2026-09-09, in both
mount modes and both `applyThemeEverywhere` states, with the Settings drawer
and the Admin panel open. The probe compared each stylesheet's selectors
against `document.styleSheets` and the shadow root's sheets. Do not update the
reach columns from reading source; re-measure.

## 1. The two trees

The app mounts in one of two ways, and the shipped default is the first:

| Mount | When | Where the app renders |
|-------|------|-----------------------|
| Shadow | default; every WordPress shortcode; since P81-H the wp-admin Spaces and Asset pages, through `adminMount.tsx`, with an overlay root of their own | a shadow root on the host element (`#mullion-default`, `#mullion-spaces-admin`, `#root` in dev) |
| Light | `?shadow=0` or `window.__USE_SHADOW_DOM__ = false` | directly under the host element |

Every drawer, dialog, menu, popover, tooltip and select list renders through a
portal into a container `MullionProvider` owns, so under a shadow mount it is
not in the shadow root that holds the gallery. A stylesheet lives in exactly
one tree, and a rule in the wrong tree does nothing, without any error. When
Mantine's `Portal` appended to `document.body`, that single fact was behind
five of the six visual defects fixed in Phase 76, and it is the reason this
contract exists.

Two surfaces are worth naming because they sit on opposite sides of the line:

- The **Settings drawer** (`SettingsPanel`) and the **Layout Builder**
  (`LayoutBuilderModal`) are portaled. They are in the overlay root.
- The **Admin panel** (`AdminPanel`, including the Campaigns and Media tabs)
  renders inline in `App.tsx`. It is in the gallery tree, inside the shadow
  root under the shipped mount.

**Portal modes (P77-B, default flipped in P77-I).** Where portaled chrome
renders is a mount option, `src/portalTarget.ts`. **`overlay-root` is the
shipped default:** a second shadow root of ours on a body-level host. The
chrome is therefore in a tree we own, so M2 and M3 reach it and host-page CSS
does not.

The other two are explicit overrides: `document` (the pre-P77-I placement,
kept for support cases) and `shadow` (into the gallery root; rejected, it
breaks inside any transformed ancestor). A light mount ignores the mode
entirely and keeps overlays in the document.

**Reading the reach tables below.** They are written for the two *trees*, and
under the shipped default portaled chrome is in the overlay root rather than
the document. Where a row says "portaled chrome", read it as "the overlay
root" unless the mode is overridden to `document`. The decision and its
measurements are in the Phase 77 report.

## 2. Delivery mechanisms

There are four ways CSS physically arrives at an element. Everything a
developer writes is one of these, and reach is a property of the mechanism.

| # | Mechanism | Shadow mount reaches | Light mount reaches |
|---|-----------|----------------------|---------------------|
| M1 | **Document stylesheet.** Any `import './x.css'` or CSS module in the bundle. Vite injects a `<style>` per file in dev; in production the plugin enqueues the built CSS from the Vite manifest (`class-mullion-embed.php`) and lazy chunks inject their own `<link>`. Since P81-D only Dockview's sheet and `builder.css` are imported this way, and neither styles an element the host page owns. | document only, never the gallery or the overlay root | everything |
| M2 | **The framework's shared sheet (P79-B).** One registration list, `src/ui/styles/uiStyles.ts` plus the app's entries in `src/appStyles.ts`, built once per page into a `CSSStyleSheet` that `MullionProvider` adopts into every root it paints, with a `<style data-mullion-ui-styles>` fallback where `adoptedStyleSheets` is missing. The vendor sheets (react-photo-album, Dockview), `global.scss`, `builder.css` and every CSS module are on it. | gallery tree and the overlay root, one parsed sheet shared by both | the document, adopted once |
| M3 | **The token sheet (P79-A).** `MullionProvider` writes the `--mullion-*` tokens and the `color-scheme` declaration per scope: keyed on `:host` in a shadow root, `:root` in a document, or `[data-mullion-scope]` on an element or the portal container, always into the tree that element is in. A root provider's sheet also carries the **root baseline** (P81-D): the theme's font, the `md` size and line height and the text colour on the scope, `box-sizing: border-box` under it, and `font: inherit` on form controls, in `@layer mullion.base`. | gallery tree and the overlay root, each under its own scope | document, scoped to the host element; the portal container carries its own copy |
| M4 | **Inline `style` on the element.** A framework prop's custom property (`--mullion-gap`), and a framework hook set on an ancestor (the builder's segmented track). Travels with the element wherever it is portaled. | the element | the element |

Since P79-B a sheet of ours cannot reach one tree and miss another, because
there is one list and the provider writes it everywhere it paints. Three
cascade layers are declared, in order, by `src/ui/styles/base.css`:
`mullion.vendor` (empty since Mantine's sheet left), `mullion.base` (the root
baseline) and `mullion.components` (every framework component sheet).
Layered declarations lose to unlayered ones whatever their specificity or
order, so consumer CSS, the vendor sheets and `global.scss` all win over the
framework's rules by construction rather than by position.

## 3. Authoring surfaces

| Surface | Mechanism | Reach under the shipped mount | Status |
|---------|-----------|-------------------------------|--------|
| `src/styles/global.scss` | M2 | every tree the provider paints, scoped by its own `.mullion-gallery` ancestor | **canonical** for structural rules under `.mullion-gallery`; every selector must carry that ancestor (tested) |
| CSS module registered in `src/appStyles.ts` (every module: `CampaignCard`, `CardGallery`, `CampaignViewer`, `MediaCard`, `MediaTab`, `TemplatePickerModal`) | M2, and M1 by Vite's own injection | every tree | **canonical** for component-local structure. The registry test fails on a module left off the list; the document-only exemption is gone, because since P77-I "portaled" means the overlay root and `TemplatePickerModal`'s module was dead there until P79-B |
| `src/styles/builder.css` | M2 | every tree; read only in the overlay root where the Layout Builder paints | **canonical** for Dockview's theme: its `--dv-*` variables mapped onto `--mullion-*` tokens, the translucent ones mixed with `color-mix()` (P81-D) |
| a framework sheet under `src/ui/` (`styles/base.css`, `styles/focus.css` and the seven family sheets under `components/`) | M2 | every tree the provider paints, once the app imports `@/ui/components` | **canonical** for framework components; three static tests hold each one to no colour literal, no `!important`, no ancestor scheme selector, and every rule sits in `@layer mullion.components` |
| a layout or typography prop on a framework component (`gap`, `padding`, `cols`, `size`) | M4 as an inline custom property (`--mullion-gap`) | the element, into whatever tree it is portaled to | **canonical** for per-instance geometry. Colour is never a prop: it travels as a `data-mullion-tone` attribute the sheet resolves to a token. `ColorSwatch` is the single exception, because the colour it shows is the user's data |
| `MullionProvider` token sheet | M3 | every scope the provider paints, including the portal container in the overlay root | **canonical** for per-theme tokens everywhere, and for what a root's trees inherit (the root baseline); it replaced `ThemeContext`'s injection in P79-A, and since P79-D the provider picks the theme as well as painting it |

Phase 81 track D removed Mantine, and with it seven surfaces: its `vars`,
`classNames` and `styles` channels, `chrome-portable.scss`,
`wpAdminFormReset.css`, `adminChromeStyles()` and the `--mullion-builder-*`
inline block. Six remain, and every one of them is ours. There is no
framework equivalent of the Mantine channels, because a framework component
reads its own tokens from the tree it is in.

## 4. Which channel for which job

| Job | Write it as | Not as |
|-----|-------------|--------|
| Structural layout in the gallery tree | `global.scss` under `.mullion-gallery`, or a CSS module registered in `src/appStyles.ts` | a CSS module you forgot to register; the registry test will tell you |
| Structural layout for a portaled surface | the same: a CSS module registered in `src/appStyles.ts`; the list reaches the overlay root | a module kept off the list because "it only portals"; that is exactly the tree it must reach |
| Per-theme tokens for gallery components | `--mullion-*` from the provider's token sheet | hardcoded hex; see the theme authoring guide |
| Per-theme tokens for portaled chrome | `--mullion-*` from the portal container's token sheet; the gallery's tokens under the root provider, the brand's under a nested `mode="lock"` provider whose container the chrome portals into | inline variables carried on the chrome, which is what `adminChromeStyles()` did until P81-D |
| A third-party library themed by CSS variables inside a portal | its variables mapped onto `--mullion-*` tokens in a registered sheet, as `builder.css` does for Dockview; a translucent value as `color-mix(in srgb, var(--mullion-color-x) 65%, transparent)` from an opaque token | an inline variable bridge written by React, which is what the builder had until P81-D |
| Colour on a framework component | `tone="muted"` and friends, resolved to a token by the component's sheet | a colour value in a prop; the tone list is the theme's seven semantic roles and a theme can redirect all of them at once |
| A coloured label on a coloured ground | one or the other: tint the ground and keep the label the theme's text colour, or colour the label and leave the ground neutral | both. A role's text rung is contrast-selected against the theme's plain surfaces, so a coloured label on a tint of its own role is a pair nothing has measured. Icons are exempt at 1.4.11's 3:1 |
| Geometry on a framework layout primitive | `gap`, `padding`, `paddingBlock`, `paddingInline`, `align`, `justify`, `wrap`, `cols` | Mantine's style props; `m`, `w`, `h`, `pos` and the responsive object form were deliberately not reproduced and migrated to `className` |
| A z-index for chrome | `uiLayer('modal')` and the rest of the scale | a literal. Only a token reference picks up `--mullion-layer-host-offset`, which the WordPress embed raises so the admin bar stops covering the drawer |
| A focus ring on anything the framework renders | nothing: `ControlBase` stamps `data-mullion-focus` and the one rule in `src/ui/styles/focus.css` paints it | a per-component ring rule, which is the shape that was twice found incomplete in `chrome-portable.scss` before P81-D deleted it |
| Base type and box sizing for a tree | nothing: the root provider's baseline sets them on its own scope | a reset at `:root`, `body` or `*` in the document, which restyles the host page, as Mantine's sheet did until P81-D |

When in doubt, the question to ask is "which tree is the element in when it
paints?", and the answer decides the mechanism. The surface follows.

Two things delivery cannot fix, both found by P77-C. A rule for an attribute
the component does not set is dead in every tree (Mantine 9 set
`data-checked` on a select option, not the `data-selected` a rule expected),
so check the rendered element's attributes before writing the selector. And a
class rule cannot beat an inline declaration on the same element, so a colour
set inline will never give way to a state colour from any stylesheet.

## 5. Tests that hold the contract

| Test | Guards | Mutation that fails it |
|------|--------|------------------------|
| `src/styles/__tests__/styleDelivery.test.ts`: global.scss scope | every `global.scss` selector carries `.mullion-gallery`; the known-dead allowlist it carried was emptied by P77-C | append an unscoped rule |
| same file: module registry | every `*.module.scss` is registered in `src/appStyles.ts`, no exemptions | add a module without registering it |
| `src/ui/__tests__/componentSheets.test.ts` (P79-B) | every `.css` and `.scss` under `src/ui/` carries no colour literal, no `!important` and no ancestor scheme selector, reported by file and line | add `color: #fff` to `base.css` |
| `src/ui/__tests__/uiStyles.test.ts` (P79-B) | the registration list keeps order, replaces by id, adopts once per root with reference counting, shares one constructable sheet between roots and rewrites it on late registration | break the refcount |
| `src/ui/__tests__/tokenSheet.test.ts`: the root baseline (P81-D) | a root's token sheet, and only a root's, ends with the baseline in `@layer mullion.base` | pass `root` for a nested provider; drop `box-sizing` |
| `src/styles/__tests__/builderDock.test.ts` (P81-D) | `builder.css` reads no `--mullion-builder-*` variable and only tokens the token sheet emits, draws its accents in `primary-stroke`, and gives a light theme the fainter scrollbar | read an invented token; point the outline at `primary` |
| `e2e/style-delivery.spec.ts` | with the Settings drawer open, every selector compiled from `global.scss` is present in the gallery root and the overlay root (adopted sheets included) and absent from the document; no sheet the app delivers into the document styles `body`, `html`, `:root` or every element; an unstyled element at the top of the gallery tree, the overlay root and a light mount's portal container inherits the theme's font, size, line height and text colour and sizes by its border; the two roots hold the same parsed sheet object and no hand-written copy; a light-mount document adopts it once; the drawer's active tab and the Theme select's chosen option paint their tokens; and the template picker's module paints in the overlay root | drop a sheet from `src/appStyles.ts`; build the token sheet without `root` |
| `e2e/multi-instance-theme.spec.ts` (P79-A, extended in P79-B) | two hosts on one page resolve their own tokens with no bleed, and their four roots share one parsed component sheet | build the sheet per provider |
| `e2e/portal-mode.spec.ts` (P77-B) | under a transformed, overflow-hidden host wrapper with the page scrolled, `?portal=overlay-root` keeps the drawer at the viewport origin, keeps a host `button` rule off it and the host body's face, size and line height out of it, dismisses on Escape and click outside, ignores the flag on a light mount, and styles the Layout Builder | point the geometry test at `?portal=shadow`; drop Dockview from `src/appStyles.ts` |
| `e2e/theme-qa.spec.ts`: focus ring pair (P76-I-2, P77-F) | on every tabbable control in the drawer, in both mount modes and both chrome modes, the painted ring is a 2px `primaryStroke` core plus a 6px `--mullion-color-focus-halo` box-shadow, and the halo token reaches the element | remove the halo from `focus.css`; point the core at `primary` |
| `src/ui/__tests__/components.test.tsx` (P79-C) | which class each component carries, which data attribute a variant becomes, which inline custom property a prop value lands in, and that the focus rule is one attribute rather than a list | rename a class; make `tone` a colour value |
| `e2e/ui-showcase.spec.ts` (P79-C) | the component sheet reaches the gallery tree and the overlay root in both mounts; a component's painted colour, type size and gap equal the theme's tokens rather than a fallback; the ring walk over framework controls in all four mount and chrome combinations, and on a second theme; lock and follow; and that the layer scale reads a host offset set above the gallery | drop a token from the engine; declare `layer-host-offset` on the scope again |
| same file: the tone and variant contrast matrix (P79-C) | every one of the seven tones against every one of the six variants, on all 23 bundled themes, at rest and on hover: buttons and text at 4.5:1, icons at 3:1 | point a tone at its raw role colour instead of its text rung; pair `filled` with the draw rung instead of the fill rung |

The e2e spec needs the gallery dev server on the configured port. Note that
`playwright.config.ts` reuses any server already listening there, whatever it
is serving, so a stray dev server from another project produces a confusing
timeout rather than a clear error.

## 6. Embedding guidance that still applies

**Scope everything under `.mullion-gallery`.** WordPress themes apply global
CSS freely. Under a light mount our rules and theirs share one document, so a
bare `button` or `img` rule in `global.scss` would restyle the host page. The
scope test above enforces this, with no exception since P81-D deleted
`chrome-portable.scss`.

**No resets outside the root.** `box-sizing` and base typography live in the
root baseline, on the root's own scope, and under `.mullion-gallery`; never
at `:root` or `body` of the host page. Mantine's sheet set both on whatever
page it ran in until P81-D removed it, which is why the dev page
(`index.html`) now sets its own `body { margin: 0 }`.

**Theme through CSS variables.** Colours, radii, shadows and typography are
`--mullion-*` custom properties generated per theme by the theme engine and
written by `MullionProvider` into every scope it paints, the portal container
included. Components read the variable, never a hex.

**Keep CSS modules for component structure**, and register them in
`src/appStyles.ts`; the list reaches every tree, so there is no longer a
"which tree" question to answer for a module.

**One z-index token.** `--z-header: 40` is set on `.mullion-gallery` in
`global.scss` and read by the sticky gallery header and both auth-bar
variants. Portaled chrome takes the framework's layer scale (`uiLayer()`).

**Narrow embeds.** `.mullion-gallery--compact` on the root reduces the
container max-width and horizontal padding.

**Shadow DOM versus iframe.** Shadow DOM gives strong CSS isolation in the
same JS context at the cost of the boundary this document is about. An iframe
gives total isolation and needs cross-window messaging for everything else;
it is not implemented and not planned. Dropping shadow DOM was considered and
rejected in Phase 77 (Key Decision C): it is the only protection against host
CSS the plugin cannot obtain any other way.

**Where this contract goes next.** Phase 77 track E
([UI_DEPENDENCY_EVALUATION.md](../UI_DEPENDENCY_EVALUATION.md)) recommended
replacing Mantine with an in-house component layer on headless primitives
behind the Phase 78 facade, and track H
([IN_HOUSE_UI_FRAMEWORK_STUDY.md](../IN_HOUSE_UI_FRAMEWORK_STUDY.md))
described the styling model that follows: no third-party CSS, state as data
attributes, colour only as tokens, one stylesheet registered in every tree.
Phase 79 built the last of those (P79-A tokens, P79-B delivery), Phases 80
and 81 replaced the components, and P81-D deleted the Mantine channels and
Mantine itself.

Document rewritten 2026-09-09 for Phase 77 track A and updated the same day
for tracks C and B; pointer to tracks E and H added 2026-09-10, and the portal
default updated for track I the same day; M2 and M3 rewritten 2026-09-12 for
Phase 79 tracks A and B; the Mantine channels removed and the root baseline
added 2026-11-08 for Phase 81 track D, its reach measured by
`e2e/style-delivery.spec.ts` and `e2e/portal-mode.spec.ts`. The previous version
(January 2026) predates the shadow-plus-portal findings of Phases 75 and 76
and described CSS variables as scoped to `.mullion-gallery`, which has not
been true since the shadow mount became the default.
