/**
 * WCAG AA theme-contrast audit (P62-H).
 *
 * A deterministic, per-theme check that every semantic text/background pair the
 * UI actually renders meets WCAG 2.1 AA contrast (4.5:1 for normal text). The
 * pairs are not encoded in the theme JSON — they live in the Mantine adapter's
 * component overrides (`src/themes/adapter.ts`, where each override co-locates a
 * `backgroundColor` + `color`) and in the LayoutBuilder shell tokens
 * (`useBuilderShellColors` → `--mullion-builder-*`). This module mirrors those
 * intended pairings so a token change that drops below AA fails a unit test
 * (`contrastAudit.test.ts`) in the blocking CI gate, rather than shipping.
 *
 * Scope: the text-hierarchy pairs (text / textMuted / textMuted2 on the surface
 * layers + body background) and the primary-button label. Focus/keyboard/landmark
 * and Shadow-DOM screen-reader exposure are a separate (human) part of AA — see
 * docs/guides/PRO_FEATURES.md / the P62-H track.
 */
import { resolveColors } from './colorGen';
import { BLACK_SCRIM_OPACITY, captionScrimGround, deriveComponentTokens, type ComponentTokenKey } from './componentTokens';
import { contrastRatio } from './validation';
import type { ThemeColors } from './types';

/** WCAG 2.1 AA minimum contrast for normal-size text. */
export const AA_NORMAL_TEXT = 4.5;

export interface ContrastCheck {
  /** Human-readable pairing, e.g. "textMuted on surface". */
  label: string;
  fg: string;
  bg: string;
  minRatio: number;
}

export interface ContrastFailure extends ContrastCheck {
  ratio: number;
}

/**
 * Enumerate the intended text/background contrast checks for a resolved theme.
 * `minRatio` lets callers tighten the bar (e.g. the high-contrast theme).
 */
export function intendedContrastChecks(
  colors: ThemeColors,
  colorScheme: 'light' | 'dark',
  minRatio: number = AA_NORMAL_TEXT,
  componentTokenOverrides: Partial<Record<ComponentTokenKey, string>> = {},
): ContrastCheck[] {
  const rc = resolveColors(colors, colorScheme);
  const ct = deriveComponentTokens(rc, componentTokenOverrides);

  const checks: ContrastCheck[] = [
    // Primary text on every surface layer + the body background (Card/Paper/Modal
    // body, Table td, active SegmentedControl label, etc.).
    { label: 'text on background', fg: rc.text, bg: rc.background, minRatio },
    { label: 'text on surface', fg: rc.text, bg: rc.surface, minRatio },
    { label: 'text on surface2', fg: rc.text, bg: rc.surface2, minRatio },
    { label: 'text on surface3', fg: rc.text, bg: rc.surface3, minRatio },

    // Muted text: field labels, Table th, Modal/Notification close, inactive
    // SegmentedControl label, Notification description (on surface); builder panel
    // headers + dockview tabs (on surface3). Not surface2 — labels sit on the form
    // surface, not inside inputs (input value = text, placeholder = textMuted2).
    { label: 'textMuted on surface', fg: rc.textMuted, bg: rc.surface, minRatio },
    { label: 'textMuted on surface3', fg: rc.textMuted, bg: rc.surface3, minRatio },

    // [P80-A] surfaceRaised is the ground of every portaled panel: a menu
    // dropdown, a popover and a tooltip all derive their background from it
    // (`menu-bg`, `tooltip-bg`). Menus have painted text on it since long
    // before the framework and it was never audited, because until the
    // overlays became ours nothing named the pair. Measured across all 23
    // bundled themes when it was added: the worst is 5.54 for text and 5.10
    // for muted, so this pins behaviour rather than changing it.
    { label: 'text on surfaceRaised', fg: rc.text, bg: rc.surfaceRaised, minRatio },
    { label: 'textMuted on surfaceRaised', fg: rc.textMuted, bg: rc.surfaceRaised, minRatio },

    // Lowest-emphasis text: input placeholders (on surface2) + muted-2 body usage
    // (on surface). Placeholder text is subject to AA.
    { label: 'textMuted2 on surface', fg: rc.textMuted2, bg: rc.surface, minRatio },
    { label: 'textMuted2 on surface2', fg: rc.textMuted2, bg: rc.surface2, minRatio },

    // [P81-A] A caption over an image sits on the background at the scrim's
    // opacity over whatever photo is behind it; the worst photo is all white or
    // all black (`captionScrimGround`).
    captionScrimCheck(rc.text, rc.background, ct['caption-scrim'], minRatio),
  ];

  // Primary filled Button label (Mantine autoContrast → black/white) on the
  // primary shade this theme's scheme uses. Passes if the better of black/white
  // reaches AA.
  const shade = rc.primaryShade[colorScheme];
  const buttonBg = rc.primaryFill;
  const useWhite = rc.primaryOnFill === '#ffffff';
  checks.push({
    label: `primary button label (auto ${useWhite ? 'white' : 'black'}) on primary[${shade}]`,
    fg: rc.primaryOnFill,
    bg: buttonBg,
    minRatio,
  });

  return checks;
}

function captionScrimCheck(text: string, background: string, scrim: string, minRatio: number): ContrastCheck {
  // The token as painted: a theme may override it, and then this audits the override.
  const opacity = parseFloat(scrim) / 100;
  return {
    label: `text on a caption scrim (background at ${scrim} over the worst photo)`,
    fg: text,
    bg: captionScrimGround(text, background, Number.isFinite(opacity) ? opacity : 0),
    minRatio,
  };
}

/**
 * [P81-A] Inks on the two overlays no theme paints, so they hold on every
 * theme at once: the black scrim under a caption on an image (the media
 * picker's thumbnails, the visitor lightbox) and the visitor lightbox's
 * backdrop over the host page. Both carry white text. `contrastAudit.test.ts`
 * checks the source still paints these opacities.
 */
export const OVERLAY_SCRIM_OPACITY = BLACK_SCRIM_OPACITY;
/** Opaque since 2026-11-03: at 0.93 the viewer under the lightbox showed through (designer). */
export const LIGHTBOX_BACKDROP_OPACITY = 1;

export function fixedOverlayChecks(minRatio: number = AA_NORMAL_TEXT): ContrastCheck[] {
  return [
    {
      label: `white on the black caption scrim (${OVERLAY_SCRIM_OPACITY} over the worst photo)`,
      fg: '#ffffff',
      bg: captionScrimGround('#ffffff', '#000000', OVERLAY_SCRIM_OPACITY),
      minRatio,
    },
    {
      label: `white on the lightbox backdrop (${LIGHTBOX_BACKDROP_OPACITY} black over the worst page)`,
      fg: '#ffffff',
      bg: captionScrimGround('#ffffff', '#000000', LIGHTBOX_BACKDROP_OPACITY),
      minRatio,
    },
  ];
}

/**
 * Audit a single theme's intended pairs. Returns the failing checks (empty =
 * fully AA-compliant for the pairs we model).
 */
export function auditThemeContrast(
  colors: ThemeColors,
  colorScheme: 'light' | 'dark',
  minRatio: number = AA_NORMAL_TEXT,
  componentTokenOverrides: Partial<Record<ComponentTokenKey, string>> = {},
): ContrastFailure[] {
  const failures: ContrastFailure[] = [];
  for (const check of intendedContrastChecks(colors, colorScheme, minRatio, componentTokenOverrides)) {
    const ratio = contrastRatio(check.fg, check.bg);
    if (ratio === null) {
      failures.push({ ...check, ratio: 0 });
    } else if (ratio < check.minRatio) {
      failures.push({ ...check, ratio });
    }
  }
  return failures;
}
