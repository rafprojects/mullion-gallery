/**
 * Component tokens and framework constants (P78-C).
 *
 * The adapter derives per-component colours from the resolved palette inside
 * 31 Mantine override blocks: the checkbox border from `borderStrong`, tab
 * colours from `textMuted` and `text`, option checked colours from
 * `primaryFill` and `primaryOnFill`, input focus from `primaryStroke`. Those
 * are theme decisions living in a translation layer, which is why the 1.4.11
 * audit has to know which Mantine variable an affordance reads in order to
 * audit it.
 *
 * The in-house framework will read tokens rather than an adapter, so the
 * derivations move here, where the audits can name them. Nothing reads these
 * yet: the adapter stays authoritative until Phase 81 deletes it, and this
 * tier is emitted alongside the role tokens so Phase 79 has something to read
 * on its first day.
 *
 * Two tiers, and the difference matters. **Component tokens** derive from role
 * tokens per theme and a theme may override one. **Framework constants** are
 * fixed: geometry and timing that no theme varies, so a theme cannot make the
 * focus ring invisible by making it thin.
 */

import { deriveNeutralWash, generateColorScale, selectUiContrastIndex, withAlpha } from './colorGen';
import chroma from 'chroma-js';
import { contrastRatio } from './validation';
import type { ResolvedColors } from './types';

// ---------------------------------------------------------------------------
// Component tokens
// ---------------------------------------------------------------------------

/**
 * Every component token, with the role token it derives from. Each entry is
 * the same decision the adapter makes today, lifted verbatim so this tier
 * describes what already renders rather than a redesign of it.
 *
 * `control-height-*` is the exception and is marked below: it has no role
 * token to derive from, so it carries Mantine's measured scale as a default.
 */
/**
 * Black over the page, in one number (designer, 2026-10-26): the dialogs'
 * `backdrop` and the fixed caption scrim on photos are both 0.60. The visitor
 * lightbox's opaque black is a different job and stays separate.
 */
export const BLACK_SCRIM_OPACITY = 0.6;

export const COMPONENT_TOKEN_DERIVATIONS = {
  // Inputs. Lifted from the adapter's `Input.vars` block, which writes these
  // as variables rather than inline styles so the focus rule can win (P76-I).
  'input-bd': (rc) => rc.borderStrong,
  'input-bd-focus': (rc) => rc.primaryStroke,
  'input-bg': (rc) => rc.surface2,
  'input-color': (rc) => rc.text,
  'input-placeholder-color': (rc) => rc.textMuted2,

  // Tabs. Lifted from `Tabs.vars`; the resting and active label colours are
  // ours, the indicator is Mantine's `--tabs-color` (P77-C).
  'tab-color': (rc) => rc.textMuted,
  'tab-active-color': (rc) => rc.text,
  'tab-indicator-color': (rc) => rc.primaryStroke,

  // Select options. Lifted from `Select.styles`, where the checked pair rides
  // on the dropdown as custom properties because the dropdown may be portaled.
  'option-checked-bg': (rc) => rc.primaryFill,
  'option-checked-color': (rc) => rc.primaryOnFill,

  // Menu and Select dropdowns. Lifted from `Menu.styles.dropdown` and
  // `Select.styles.dropdown`, which set the same pair. The audit needs these
  // to name the ground an affordance sits on inside a portaled dropdown.
  'menu-bg': (rc) => rc.surfaceRaised,
  'menu-bd': (rc) => floatingEdge(rc),

  // [P80-G] The hairline a raised element carries, by rule 13 of the
  // standing rules: a dark theme shows elevation by lightness and needs none,
  // a light theme shows it by this hairline and the shadow. Transparent rather
  // than absent, so an element keeps the same border box on either scheme.
  'raised-bd': (rc) => (isDarkGround(rc) ? 'transparent' : rc.borderStrong),

  // [P81-B] Rule 20 as amended (designer, 2026-11-08): a surface that floats without a backdrop (a menu,
  // popover, select list, tooltip, toast) can land on its own ground, so it keeps `border` on a dark theme.
  'floating-bd': (rc) => floatingEdge(rc),

  // [P80-A] Tooltip. Lifted from `Tooltip.styles.tooltip` in the adapter,
  // which paints the raised surface with the ordinary text colour and a
  // border rather than the inverted chip most libraries default to. The
  // framework's Tooltip reads these three so it keeps looking like the
  // product's tooltip rather than Base UI's.
  'tooltip-bg': (rc) => rc.surfaceRaised,
  'tooltip-color': (rc) => rc.text,
  'tooltip-bd': (rc) => floatingEdge(rc),

  // [P81-A] The one dialog backdrop, modals and drawers alike: black at 0.60,
  // NOT role-derived (designer, 2026-10-26). Mantine gave the drawers this and
  // the modals the theme's `background` at 0.75, which on a light theme left a
  // dialog ΔE00 1.77 from a white page under it: no elevation at all. A theme
  // that wants its own can still override the token.
  backdrop: () => withAlpha('#000000', BLACK_SCRIM_OPACITY),

  // Menu item hover. NOT a lift: the adapter has no menu hover derivation and
  // Mantine's default supplies it today. The surface ladder cannot express it
  // either, because a menu dropdown already sits at `surfaceRaised`, the top
  // rung. An alpha overlay of the text colour is the only form that reads on
  // both schemes, and it matches how `Table.tr` already uses `withAlpha`.
  'menu-hover-bg': (rc) => withAlpha(rc.text, 0.08),

  // [P81-B] Rule 28 (designer, 2026-11-08): the ground of a neutral `light` button, at rest and on hover, held
  // ΔE00 2.0 from the panels it sits on. Their own tokens, so inputs and wells on `surface2` and `surface3` stay.
  'neutral-wash': (rc) => neutralWash(rc).rest,
  'neutral-wash-strong': (rc) => neutralWash(rc).hover,

  // Switch track. Lifted from `Switch.styles.track`.
  'switch-track-bg': (rc) => rc.surface2,
  'switch-track-bd': (rc) => rc.borderStrong,

  // Checkbox resting border. Lifted from `Checkbox.vars`; it travels as a
  // variable because an inline border-color outranks Mantine's checked rule
  // and leaves a ring around every checked box (P76-I-2).
  'checkbox-bd': (rc) => rc.borderStrong,

  // Table row hover. Lifted from `Table.vars`. `surfaceRaised` rather than
  // `surface2`, which is three points from `surface` on default-dark and
  // imperceptible even at full opacity (P76-I-2).
  'table-hover-bg': (rc) => rc.surfaceRaised,

  // [P79-C] The rung of each role that is legible as TEXT on the theme's
  // grounds. `primaryStroke` is contrast-selected at the 1.4.11 non-text
  // floor of 3:1 (P75-E), which is right for the focus ring and a border and
  // is not enough for a label; the semantic colours were never selected at
  // all, because until the framework had a tone model nothing painted text in
  // them. Measured on the first draft: `Button variant="light" tone="danger"`
  // came to 3.90:1 on github-light. Each of these is the nearest rung of the
  // role's own ramp that clears 4.5:1 against every ground, so a theme's red
  // stays red and becomes readable rather than being replaced.
  'primary-text': (rc) => textRung(rc.primaryStroke, rc),
  'success-text': (rc) => textRung(rc.success, rc),
  'warning-text': (rc) => textRung(rc.warning, rc),
  'error-text': (rc) => textRung(rc.error, rc),
  'info-text': (rc) => textRung(rc.info, rc),
  'accent-text': (rc) => textRung(rc.accent, rc),

  // [P79-C] The ink that reads on each semantic colour used as a fill. The
  // engine already picks one for `primaryFill` (`primaryOnFill` in
  // `colorGen`); these are the same pick for the four semantic roles, which
  // had none because nothing had ever filled with them. Measured need: the
  // framework's `filled` button and badge paint the tone and put text on it,
  // and on tokyo-night the pair the first draft used came to 2.55:1.
  'success-on': (rc) => onColor(rc.success),
  'warning-on': (rc) => onColor(rc.warning),
  'error-on': (rc) => onColor(rc.error),
  'info-on': (rc) => onColor(rc.info),
  'accent-on': (rc) => onColor(rc.accent),
} as const satisfies Record<string, (rc: ResolvedColors) => string>;

/**
 * [P81-A] Component tokens derived per theme that are not colours. They sit
 * apart from the colour derivations for the reason control heights do: every
 * value in that map must parse as a colour, and these are measures.
 */
export const DERIVED_MEASURES = {
  // The opacity of the scrim a caption over an image sits on: the theme's
  // background at this strength, found like the other contrast tokens so it
  // holds for a theme nobody here has seen. See `captionScrim`.
  'caption-scrim': (rc) => `${Math.round(captionScrim(rc.text, rc.background) * 100)}%`,
} as const satisfies Record<string, (rc: ResolvedColors) => string>;

export type DerivedMeasureName = keyof typeof DERIVED_MEASURES;

/** Below this a scrim reads as a smudge rather than a band (designer, 2026-10-26). */
export const CAPTION_SCRIM_FLOOR = 0.6;

/**
 * The background over an image, at `opacity`, that a caption's text sits on in
 * the worst case. Browsers blend each sRGB channel linearly and luminance rises
 * with every channel, so an all-white or all-black photo bounds every image.
 */
export function captionScrimGround(text: string, background: string, opacity: number): string {
  const grounds = ['#ffffff', '#000000'].map((photo) => chroma.mix(photo, background, opacity, 'rgb').hex());
  return grounds.reduce((a, b) => ((contrastRatio(text, a) ?? 0) <= (contrastRatio(text, b) ?? 0) ? a : b));
}

/**
 * The smallest opacity, in whole percent and at least the floor, at which the
 * theme's text clears 4.5:1 on its scrim over the worst photo. A theme whose
 * text needs more than its own background gets a solid band.
 */
function captionScrim(text: string, background: string): number {
  for (let percent = CAPTION_SCRIM_FLOOR * 100; percent <= 100; percent++) {
    if ((contrastRatio(text, captionScrimGround(text, background, percent / 100)) ?? 0) >= TEXT_CONTRAST_MIN) {
      return percent / 100;
    }
  }
  return 1;
}

const neutralWashCache = new WeakMap<ResolvedColors, { rest: string; hover: string }>();

/** Rule 28's pair, worked out once per resolved palette since two tokens read it. */
function neutralWash(rc: ResolvedColors): { rest: string; hover: string } {
  let pair = neutralWashCache.get(rc);
  if (!pair) {
    pair = deriveNeutralWash(rc);
    neutralWashCache.set(rc, pair);
  }
  return pair;
}

/** Whether the theme's ground is dark, by the test every scheme split in this file uses. */
function isDarkGround(rc: ResolvedColors): boolean {
  return chroma(rc.background).luminance() < 0.5;
}

/** Rule 20's edge: `raised-bd` on a light theme, `border` on a dark one (designer, 2026-11-08). */
function floatingEdge(rc: ResolvedColors): string {
  return isDarkGround(rc) ? rc.border : rc.borderStrong;
}

/** Black or white, whichever reads better on `fill`. The same rule `primaryOnFill` uses. */
function onColor(fill: string): string {
  return inkOn(fill);
}

/**
 * Black or white, whichever contrasts more with `fill` (P81-A, designer
 * 2026-10-26). For a colour the theme does not own, such as a company's brand
 * colour, this is the better of two, not a guarantee: a mid grey clears 4.5:1
 * with neither, which is a property of painting on user data. An unreadable
 * value falls back to white.
 */
export function inkOn(fill: string): '#ffffff' | '#000000' {
  if (!chroma.valid(fill)) return '#ffffff';
  return chroma.contrast('#ffffff', fill) >= chroma.contrast('#000000', fill) ? '#ffffff' : '#000000';
}

/** The 1.4.3 text floor. The role's hue is kept; only its rung moves. */
const TEXT_CONTRAST_MIN = 4.5;

/**
 * The nearest rung of `base`'s own ramp that reads as text on every ground
 * the theme puts text on. `selectUiContrastIndex` does the walk; all this
 * adds is the ramp (a single role colour is not one) and the starting rung,
 * which is whichever is closest to the colour the theme actually declared.
 */
function textRung(base: string, rc: ResolvedColors): string {
  const scheme = chroma(rc.background).luminance() < 0.5 ? 'dark' : 'light';
  const ramp = generateColorScale(base, scheme);
  let preferred = 0;
  let closest = Number.POSITIVE_INFINITY;
  for (let i = 0; i < ramp.length; i++) {
    const distance = chroma.distance(ramp[i]!, base);
    if (distance < closest) {
      closest = distance;
      preferred = i;
    }
  }
  const grounds = [rc.background, rc.surface, rc.surface2, rc.surfaceRaised];
  return ramp[selectUiContrastIndex(ramp, grounds, preferred, TEXT_CONTRAST_MIN)]!;
}

export type ComponentTokenName = keyof typeof COMPONENT_TOKEN_DERIVATIONS;

/**
 * Control heights. Measured from the installed `@mantine/core` stylesheet
 * rather than recalled: `--input-height-*` and `--button-height-*` agree
 * exactly on all five rungs. Mantine's `var(--mantine-scale)` multiplier
 * becomes the framework's own `--mullion-scale`, which the generator applies
 * to every rem it emits (P81-F).
 *
 * These sit with the component tokens rather than the constants because a
 * theme may legitimately want a denser or looser control scale, but they are
 * fixed defaults rather than derivations: no role token describes a height.
 */
export const CONTROL_HEIGHTS = {
  'control-height-xs': '1.875rem',
  'control-height-sm': '2.25rem',
  'control-height-md': '2.625rem',
  'control-height-lg': '3.125rem',
  'control-height-xl': '3.75rem',
} as const;

export type ControlHeightName = keyof typeof CONTROL_HEIGHTS;

/** Every name a theme may override in `ThemeDefinition.componentTokens`. */
export type ComponentTokenKey = ComponentTokenName | ControlHeightName | DerivedMeasureName;

/**
 * Resolve the component-token tier for one theme. `overrides` comes from the
 * theme JSON and wins over the derivation, which is the whole point of the
 * tier being data rather than code.
 */
export function deriveComponentTokens(
  rc: ResolvedColors,
  overrides: Partial<Record<ComponentTokenKey, string>> = {},
): Record<ComponentTokenKey, string> {
  const resolved = {} as Record<ComponentTokenKey, string>;

  for (const name of Object.keys(COMPONENT_TOKEN_DERIVATIONS) as ComponentTokenName[]) {
    resolved[name] = overrides[name] ?? COMPONENT_TOKEN_DERIVATIONS[name](rc);
  }
  for (const name of Object.keys(CONTROL_HEIGHTS) as ControlHeightName[]) {
    resolved[name] = overrides[name] ?? CONTROL_HEIGHTS[name];
  }
  for (const name of Object.keys(DERIVED_MEASURES) as DerivedMeasureName[]) {
    resolved[name] = overrides[name] ?? DERIVED_MEASURES[name](rc);
  }

  return resolved;
}

// ---------------------------------------------------------------------------
// Framework constants
// ---------------------------------------------------------------------------

/**
 * The layer scale. Every layer is offset by `--mullion-layer-host-offset`,
 * which a host may raise to escape its own furniture: `#wpadminbar` is
 * `position: fixed` at `z-index: 99999` and covers the Settings drawer header
 * for every logged-in admin on the front end. The embed sets the offset from
 * PHP (P79-C) and the Settings drawer reads `--mullion-layer-modal`, so the
 * header clears the bar.
 */
const LAYER_STEPS = {
  'layer-base': 1,
  'layer-raised': 10,
  'layer-sticky': 100,
  'layer-dropdown': 300,
  'layer-overlay': 400,
  'layer-modal': 500,
  'layer-popover': 600,
  'layer-tooltip': 700,
  'layer-notification': 800,
} as const;

/**
 * Fixed across every theme. Geometry and timing are not palette decisions, and
 * keeping them out of the per-theme tier is what stops a theme from making the
 * focus ring invisible by making it thin.
 *
 * Takes the prefix as a required argument because the layer steps refer to the
 * host offset by name, and the namespace is parametrized for external
 * consumers of this package (P51-L). Hardcoding `--mullion` would silently
 * break every layer for a consumer that picked its own, and importing the
 * default from `cssVariables` would make the two modules a runtime cycle.
 */
export function frameworkConstants(prefix: string): Record<string, string> {
  return {
    // P77-F: the ring is a pair, a 2px core with a 6px halo spread so 2px
    // shows inside the outline's offset and 2px outside it. Lifted from the
    // focus-ring block in `src/styles/chrome-portable.scss`, where the
    // geometry is constant across themes and only the colours resolve.
    'focus-ring-width': '2px',
    'focus-ring-offset': '2px',
    'focus-halo-width': '6px',

    // Lifted from the durations already in use across our stylesheets: 150ms
    // and 200ms are the two that appear. `slow` is the one extrapolation.
    'duration-fast': '150ms',
    'duration-base': '200ms',
    'duration-slow': '300ms',

    // [P81-A] Body line height follows the size step, as Mantine's does:
    // tighter for small text, looser for large. Mantine's defaults, which no
    // bundled theme overrides; `Text` picks the rung for its size.
    'line-height-xs': '1.4',
    'line-height-sm': '1.45',
    'line-height-md': '1.55',
    'line-height-lg': '1.6',
    'line-height-xl': '1.65',

    // `layer-host-offset` is deliberately NOT declared here. Every step reads
    // it through `var(..., 0)`, so a host that sets it above the gallery (the
    // WordPress embed does, when the admin bar is showing) inherits into every
    // tree. Declaring `0` on the scope would shadow the host's value for
    // everything inside it, which is the P79-C finding that made the admin
    // bar fix work at all.
    ...Object.fromEntries(
      Object.entries(LAYER_STEPS).map(([name, step]) => [
        name,
        `calc(var(${prefix}-layer-host-offset, 0) + ${step})`,
      ]),
    ),
  };
}
