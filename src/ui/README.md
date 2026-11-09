# `@/ui`: the component boundary

Application code imports UI primitives from `@/ui`. Base UI, which the
framework is built on, may be imported only inside this directory. A
`@mantine/*` import is a lint error everywhere: P81-D removed Mantine, and the
rule now keeps it out.

## Why it exists

`@mantine/core` was imported directly in 142 non-test source files across 75
symbols, so there was no seam at which the component library could be
configured, wrapped or replaced. Phases 79 to 81 replace those components with
an in-house framework. Without a boundary that was a 142-file diff that could
not be split; with one it was a series of small changes behind a stable import
path, and the intermediate state where both implementations coexisted was safe
by construction. Phase 81 finished it: no file names Mantine, and its packages
are gone from `package.json` (P81-D, 2026-11-08).

## The rules

1. **New code imports from `@/ui`.** Never from `@base-ui/react` outside this
   directory, and never from a `@mantine/*` package anywhere.
2. **No file here names a Mantine package.** During the migration each export
   line moved from `@mantine/core` to a sibling module in this directory, and
   the export list was the ledger; since P81-A it names none.
3. **The barrel re-exports; the framework lives in sibling directories.**
   Phase 78 shipped the barrel as re-exports only. Phase 79 adds the first
   code of our own: `provider/` holds `MullionProvider`, the theme registry,
   the catalogue, persistence and the token sheet (P79-A, P79-D); `styles/`
   holds the style registration list,
   its delivery and the framework's own sheets (P79-B, P79-C);
   `components/` holds the presentational set (P79-C). Interaction code
   arrives with the framework components in Phase 80, never in the barrel
   itself.
4. **A framework component joins the ledger when its consumers move.** The
   thirty components in `components/` are exported from `@/ui/components`
   and deliberately not from `@/ui`. Moving `Text` onto the framework in the
   list above would move all 92 files that import it in one commit, which is
   Phase 81's job and its pixel-refresh budget.

## The provider

`MullionProvider` owns everything that used to be spread across
`ThemeContext`'s variable injection, `OverlayRootSync`, `AdminChromeProvider`
and `adminChromeStyles()`: which tree the `--mullion-*` token sheet is written
into, the `color-scheme` on the scope, the container overlays portal into,
lock and follow for chrome, persistence and runtime themes. Since P79-D it
also owns theme management itself: the registry and catalogue, the
initial-theme priority, switching and preview. The rule it enforces is that
every element it paints, inline or portaled, sits under an element carrying
its tokens by stylesheet, so nothing is carried inline.

The initial theme is resolved once, in this order, each step counting only if
it names a registered theme: a stored user choice (when `persistence` is
given), then `theme` as the instance default, then the first host candidate
`themeCandidates` returns, then the brand theme. `persistence.scope` is what
the storage key is scoped by and is never defaulted from `instanceId`, which
identifies a React root and changes on every mount.

```tsx
<MullionProvider theme="tokyo-night" scope={shadowRoot} portal={overlayTarget}>
  ...
  <MullionProvider mode="lock">   {/* brand palette, identical tree in both modes */}
```

Hooks: `useMullionTheme()` (switching API, always the root's),
`useMullionScope()` (what the nearest provider paints), `useMullionPortal()`
(where overlays go). `defineTheme()` registers a theme at runtime and refuses
one that fails the contrast audits. A static test forbids any
`[data-*-color-scheme]` ancestor selector under `src/ui`.

## The size basis

One token step is the same physical size on every host (P81-F). Every length
the framework owns is rem, and `rem` resolves against `<html>` however deep the
shadow root is, so a host theme that sets `html { font-size: 62.5% }` used to
shrink the whole product to 62.5% of its design size. Now every rem is
multiplied by `--mullion-scale`, which the provider declares on each scope it
paints from one page-wide measurement (`styles/rootScale.ts`): the user's
default font size over the root's. On a host that leaves the root alone that is
exactly 1, and a user who raised their browser default keeps the preference.

The multiplier reaches every rem by one of four routes:

| Where the rem is written | How it is scaled |
|---|---|
| Theme tokens | the engine's generator wraps every rem it emits (`scaleRem`) |
| Stylesheets under `src/` and dockview's | a PostCSS step in `vite.config.ts` |
| Inline styles in components | `uiRem(0.25)` from `@/ui` |

Mantine took the same value as `--mantine-scale` until P81-D removed it.
Outside a provider the fallback is 1; every app of ours, the wp-admin apps
included, renders under one. `e2e/size-basis.spec.ts` mounts at a 16px and a 10px root
and compares bounding rectangles.

## Style delivery

`styles/uiStyles.ts` is the one registration list. `registerUiStyles(id, css)`
appends a sheet in cascade order (or replaces one by id); the framework
registers `styles/base.css` at load and the app registers everything it still
needs in `src/appStyles.ts`. The provider calls `adoptUiStyles(root)` for every
root it paints, so the list reaches the gallery shadow root, the overlay root
and a light-mount document by the same mechanism: one `CSSStyleSheet` built
once per page and adopted everywhere, or a `<style data-mullion-ui-styles>`
element where the tree has no `adoptedStyleSheets`. Registering after adoption
rewrites every root at once.

A framework sheet is any `.css` or `.scss` under `src/ui/` outside tests. Three
static tests hold each one to no colour literal, no `!important` and no
ancestor scheme selector, reported by file and line. Component sheets write
into `@layer mullion.components`, declared in `base.css`, so consumer CSS wins
over them without specificity games.

## The presentational components

`components/` holds the thirty components the study lists as "ours,
presentational": no keyboard handling, no ARIA state machine, nothing to buy
from a headless primitive. Seven sheets, one per family, plus the tone ladder
(`styles/tones.css`) and the focus rule, registered into the style list when
the module is imported.

Four rules govern every one of them:

1. **Colour is never a prop.** `tone="muted"` becomes `data-mullion-tone`,
   which the sheet resolves to a token. The seven tones are the theme's
   semantic roles, so a theme redirects all of them at once. `ColorSwatch` is
   the only exception, because the colour it shows is the user's data.

   A tone is four properties, not one, because the four answer different
   questions and different WCAG floors:

   | Property | What it is | Used by |
   |---|---|---|
   | `--mullion-tone` | the role's contrast-selected text rung, legible on every ground the theme puts text on | a label, a border, an icon |
   | `--mullion-tone-fill` | the role's fill rung | the ground of a `filled` control |
   | `--mullion-tone-on` | the ink that reads on that fill | the label of a `filled` control |
   | `--mullion-tone-wash`, `-wash-strong` | a tint of the role over the surface, at rest and on hover | the ground of a `light` control |

   And one rule governs their use: **tint the ground or colour the ink, never
   both.** A text rung is selected against the theme's plain surfaces, so a
   coloured label on a tint of its own role is a pair nothing has measured. An
   icon is the exception, because it answers to 1.4.11's 3:1 rather than
   1.4.3's 4.5:1. `e2e/ui-showcase.spec.ts` measures every tone against every
   variant on all 23 bundled themes, at rest and on hover, at both floors.

   A tone applies to the element that declares it. Custom properties inherit,
   so a component reads `--mullion-tone` only under its own
   `[data-mullion-tone]`, never bare (P79-0). An un-toned `Text` or `Title`
   inherits its colour, as Mantine's did, and a `Loader` inside a control is
   drawn in the control's ink. The parts of one component, an alert's icon or
   a chip's label, read the inherited value on purpose.
2. **Per-instance geometry is an inline custom property.** `gap="md"` becomes
   `--mullion-gap: var(--mullion-spacing-md)` on the element, so the value
   travels with it into any tree. A scale step resolves to a token, a number
   to sixteenths of a design rem, and any other string passes through with its
   rem lengths in the same basis, which is the reading Mantine gave the same
   props (P81-F).
3. **Variants and sizes are data attributes.** `[data-variant='light']` and
   `[data-size='xs']` rather than a class per combination.
4. **The focus ring is one rule.** Every focusable renders through
   `ControlBase`, which stamps `data-mullion-focus`; `styles/focus.css` is
   keyed on that attribute alone. `chrome-portable.scss` had to spell the
   ring as a list of Mantine class selectors and that list was twice found
   incomplete, which is the shape this replaces. A Phase 80 wrapper spreads
   `focusable` on the Base UI part that takes focus; the rule matches
   `[data-focus-visible]` only together with our attribute, so a part without
   it has no ring.

Polymorphism is a `render` prop, taking an element to clone or a function
handed the props: `<Text render={<label htmlFor="x" />} />`. Base UI, chosen
in P78-B, spells it the same way, so Phase 80 inherits one convention.

The layer scale is read through `uiLayer('modal')` rather than written as a
number. Only a token reference picks up `--mullion-layer-host-offset`, which
the WordPress embed raises when the admin bar is showing.

Storybook covers the set under `Framework/Presentational set`, with a theme
picker in the toolbar; every story renders under `MullionProvider`, its one
decorator since P81-C.
`src/ui/showcase/mount.tsx` is the e2e fixture that renders the same set in a
shadow mount, a light mount and the overlay root.

## The allow-list

`eslint-rules/mantine-boundary-allowlist.json` listed the files that reached
Mantine directly, by import or by module mock, and it shrank to nothing: since
P81-D it is empty, with `maxFiles` at 0. It is generated, not hand-written:

```
npm run ui:allowlist          # regenerate
npm run ui:allowlist:check    # CI: fail if stale
```

The ratchet only lowers, so a new direct import of Mantine, or of Base UI
outside this directory, fails lint and the boundary test until someone edits
`maxFiles` by hand. Detection is a superset of what ESLint enforces: a
`vi.mock('@mantine/notifications', ...)` names the package without importing
it, which no lint rule sees, and it counts too.
