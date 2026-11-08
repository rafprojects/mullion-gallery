/**
 * Tests for src/themes/colorGen.ts
 *
 * Covers: generateColorScale, withAlpha, deriveDarkTuple, resolveColors
 */

import { describe, it, expect } from 'vitest';
import chroma from 'chroma-js';
import {
  generateColorScale,
  mapOklchToSrgbHex,
  withAlpha,
  deriveDarkTuple,
  deriveBorderStrong,
  resolveColors,
  deriveFocusHalo,
  derivePrimaryShade,
  inkContrastGround,
  selectPrimaryShadeIndex,
  selectUiContrastIndex,
  PRIMARY_SHADE_CONTRAST_MIN,
  UI_CONTRAST_MIN,
  resolveElevation,
  deriveBorderFloor,
  guardBorderStrong,
  borderGrounds,
  RAISED_STEP_MIN,
  BORDER_FLOOR_MIN,
  deriveNeutralWash,
  NEUTRAL_WASH_MIN,
} from './colorGen';
import { bundledThemeDefinitions } from './bundledThemes';
import type { ThemeColors } from './types';

function hueDelta(h1: number, h2: number): number {
  if (!Number.isFinite(h1) || !Number.isFinite(h2)) return 0;
  const d = Math.abs(h1 - h2) % 360;
  return d > 180 ? 360 - d : d;
}

// ---------------------------------------------------------------------------
// generateColorScale
// ---------------------------------------------------------------------------

describe('generateColorScale', () => {
  it('returns exactly 10 shades', () => {
    const shades = generateColorScale('#3b82f6');
    expect(shades).toHaveLength(10);
  });

  it('returns valid hex colors for every shade', () => {
    const shades = generateColorScale('#22c55e', 'light');
    for (const shade of shades) {
      expect(() => chroma(shade)).not.toThrow();
    }
  });

  it('shade 0 is lighter than shade 9', () => {
    const shades = generateColorScale('#3b82f6', 'dark');
    const lightness0 = chroma(shades[0]!).get('lab.l');
    const lightness9 = chroma(shades[9]!).get('lab.l');
    expect(lightness0).toBeGreaterThan(lightness9);
  });

  it('produces different ranges for light vs dark schemes', () => {
    const darkShades = generateColorScale('#3b82f6', 'dark');
    const lightShades = generateColorScale('#3b82f6', 'light');
    // The first shade in light mode should be lighter than in dark mode
    const darkL0 = chroma(darkShades[0]!).get('lab.l');
    const lightL0 = chroma(lightShades[0]!).get('lab.l');
    expect(lightL0).toBeGreaterThan(darkL0);
  });

  it('preserves approximate hue across all shades', () => {
    const baseHue = chroma('#3b82f6').oklch()[2];
    const shades = generateColorScale('#3b82f6');
    for (const shade of shades) {
      const h = chroma(shade).oklch()[2];
      if (Number.isFinite(h) && Number.isFinite(baseHue)) {
        expect(hueDelta(baseHue, h)).toBeLessThan(5);
      }
    }
  });
});

// ---------------------------------------------------------------------------
// withAlpha
// ---------------------------------------------------------------------------

describe('withAlpha', () => {
  it('applies alpha transparency to a color', () => {
    const result = withAlpha('#ff0000', 0.5);
    const parsed = chroma(result);
    expect(parsed.alpha()).toBeCloseTo(0.5, 1);
  });

  it('returns a valid CSS color string', () => {
    const result = withAlpha('#3b82f6', 0.75);
    expect(() => chroma(result)).not.toThrow();
  });

  it('handles alpha=1 (fully opaque)', () => {
    const result = withAlpha('#3b82f6', 1);
    const parsed = chroma(result);
    expect(parsed.alpha()).toBeCloseTo(1, 1);
  });

  it('handles alpha=0 (fully transparent)', () => {
    const result = withAlpha('#3b82f6', 0);
    const parsed = chroma(result);
    expect(parsed.alpha()).toBeCloseTo(0, 1);
  });
});

// ---------------------------------------------------------------------------
// deriveDarkTuple
// ---------------------------------------------------------------------------

describe('deriveDarkTuple', () => {
  it('returns exactly 10 colors', () => {
    const tuple = deriveDarkTuple('#ffffff', '#1e293b', '#0f172a');
    expect(tuple).toHaveLength(10);
  });

  it('returns valid hex colors', () => {
    const tuple = deriveDarkTuple('#ffffff', '#1e293b', '#0f172a');
    for (const c of tuple) {
      expect(() => chroma(c)).not.toThrow();
    }
  });

  it('first element is lighter than last element', () => {
    const tuple = deriveDarkTuple('#ffffff', '#1e293b', '#0f172a');
    const firstL = chroma(tuple[0]!).get('lab.l');
    const lastL = chroma(tuple[9]!).get('lab.l');
    expect(firstL).toBeGreaterThan(lastL);
  });
});

describe('deriveBorderStrong', () => {
  it.each([
    ['#102530', '#1a3542', 'rig-cyan'],
    ['#1a1b26', '#24283b', 'tokyo-night'],
    ['#fffbeb', '#fde68a', 'sunset-boulevard'],
    ['#f3f5f4', '#cbd5b1', 'forest-whisper'],
  ])('clears 3:1 against %s and raised %s (%s)', (surface, raised) => {
    const derived = deriveBorderStrong(surface, [raised]);
    expect(chroma.contrast(derived, surface)).toBeGreaterThanOrEqual(3);
    expect(chroma.contrast(derived, raised)).toBeGreaterThanOrEqual(3);
  });
});

// ---------------------------------------------------------------------------
// resolveColors
// ---------------------------------------------------------------------------

describe('resolveColors', () => {
  const baseColors: ThemeColors = {
    background: '#0f172a',
    surface: '#1e293b',
    surface2: '#334155',
    surface3: '#475569',
    text: '#ffffff',
    textMuted: '#94a3b8',
    textMuted2: '#64748b',
    border: '#334155',
    primary: '#3b82f6',
    primaryShade: { light: 6, dark: 5 },
    success: '#22c55e',
    warning: '#f59e0b',
    error: '#ef4444',
    info: '#3b82f6',
    accent: '#3b82f6',
    accentGreen: '#22c55e',
    accentPurple: '#a855f7',
  };

  it('expands primary to a 10-step array', () => {
    const resolved = resolveColors(baseColors, 'dark');
    expect(resolved.primary).toHaveLength(10);
  });

  it('derives dark tuple when not explicitly provided', () => {
    const resolved = resolveColors(baseColors, 'dark');
    expect(resolved.dark).toHaveLength(10);
  });

  it('uses explicit dark tuple when provided', () => {
    const customDark = Array.from({ length: 10 }, (_, i) =>
      chroma('#ffffff').darken(i * 0.3).hex(),
    );
    const colorsWithDark = { ...baseColors, dark: customDark };
    const resolved = resolveColors(colorsWithDark, 'dark');
    expect(resolved.dark).toEqual(customDark);
  });

  it('passes through simple color fields unchanged', () => {
    const resolved = resolveColors(baseColors, 'dark');
    expect(resolved.background).toBe('#0f172a');
    expect(resolved.surface).toBe('#1e293b');
    expect(resolved.text).toBe('#ffffff');
    expect(resolved.success).toBe('#22c55e');
  });

  it('falls back to defaults for optional missing fields', () => {
    const minimal: ThemeColors = {
      background: '#000000',
      surface: '#111111',
      surface2: '#222222',
      surface3: '#333333',
      text: '#ffffff',
      textMuted: '#aaaaaa',
      textMuted2: '#888888',
      border: '#444444',
      primary: '#0077ff',
      primaryShade: { light: 6, dark: 5 },
      success: '#00ff00',
      // warning, error, info, accent, accentGreen, accentPurple missing
    } as ThemeColors;
    const resolved = resolveColors(minimal, 'dark');
    // Should not throw and should have fallback values
    expect(resolved.warning).toBeTruthy();
    expect(resolved.error).toBeTruthy();
    expect(resolved.info).toBeTruthy();
    expect(resolved.accent).toBeTruthy();
  });

  it('derives surface2/3, textMuted2, and primaryShade when omitted (P74-N / P75-F)', () => {
    const rig: ThemeColors = {
      background: '#08141b',
      surface: '#102530',
      surfaceRaised: '#1a3542',
      text: '#eef8fb',
      textMuted: '#9db4bf',
      border: '#22414f',
      borderStrong: '#577577',
      primary: '#1ad1c4',
      success: '#56b93e',
      warning: '#f5b12b',
      error: '#ff6b5e',
      info: '#1ad1c4',
    };
    const resolved = resolveColors(rig, 'dark');
    expect(resolved.surfaceRaised).toBe('#1a3542');
    // An authored borderStrong is kept when it clears 3:1 on the grounds it is drawn on, and stepped when not.
    expect(resolved.borderStrong).toBe(guardBorderStrong('#577577', [rig.surface, resolved.surface2, resolved.surfaceRaised], 'dark'));
    expect(resolved.surface2).toMatch(/^#/);
    expect(resolved.surface3).toMatch(/^#/);
    expect(resolved.textMuted2).toMatch(/^#/);
    expect(resolved.primaryShade).toEqual(derivePrimaryShade(rig));
  });

  // P80-G as revised 2026-10-07: keep a dark theme's own rung, and lift only where it has none.
  describe('the elevation ladder when a theme does not author surfaceRaised', () => {
    it('keeps an authored value, and the authored intermediates with it', () => {
      const e = resolveElevation({ ...baseColors, surfaceRaised: '#5b6b85' }, 'dark');
      expect(e).toEqual({ surfaceRaised: '#5b6b85', surface2: baseColors.surface2, surface3: baseColors.surface3 });
    });

    it('takes surface on a light theme, and so is never darker than it', () => {
      const light = { ...baseColors, surface: '#fdf6e3', surface2: '#eee8d5', surface3: '#e4ddc8' };
      expect(resolveElevation(light, 'light').surfaceRaised).toBe('#fdf6e3');
    });

    it('keeps a dark theme\'s own rung and re-derives the intermediates below it', () => {
      // The homage ports authored surface2 as the rung itself; that, not the ladder, was the collision.
      const e = resolveElevation(baseColors, 'dark');
      expect(e.surfaceRaised).toBe(baseColors.surface2);
      const lab = (c: string) => chroma(c).get('lab.l');
      expect(lab(e.surface2)).toBeGreaterThan(lab(baseColors.surface));
      expect(lab(e.surface3)).toBeGreaterThan(lab(e.surface2));
      expect(lab(e.surfaceRaised)).toBeGreaterThan(lab(e.surface3));
    });

    it('lifts only when the theme has no rung ΔE00 2.0 above surface', () => {
      const flat = { ...baseColors, surface2: '#212c3e' };
      expect(chroma.deltaE(flat.surface2, flat.surface)).toBeLessThan(RAISED_STEP_MIN);
      const e = resolveElevation(flat, 'dark');
      expect(e.surfaceRaised).toBe(baseColors.surface3);
      expect(e.surface2).toBe('#212c3e');
    });

    it('stops a lift short of a surface3 too light to carry role-coloured text', () => {
      const pale = { ...baseColors, surface2: '#212c3e', surface3: '#8a96aa' };
      const raised = resolveElevation(pale, 'dark').surfaceRaised;
      expect(raised).not.toBe('#8a96aa');
      expect(chroma.deltaE(raised, '#212c3e')).toBeGreaterThanOrEqual(RAISED_STEP_MIN);
      expect(chroma.contrast(generateColorScale(baseColors.error, 'dark')[0]!, raised)).toBeGreaterThanOrEqual(4.5);
    });

    it('derives a rung when the theme authors none at all', () => {
      const { surface2: _s2, surface3: _s3, ...bare } = baseColors;
      const e = resolveElevation(bare, 'dark');
      expect(chroma.deltaE(e.surfaceRaised, e.surface2)).toBeGreaterThanOrEqual(RAISED_STEP_MIN);
    });
  });

  describe('the border floor', () => {
    const grounds = ['#0f172a', '#1e293b', '#334155', '#475569'];

    it('leaves a border that already clears every ground alone', () => {
      expect(deriveBorderFloor('#5b6b85', grounds, '#94a3b8', 'dark')).toBe('#5b6b85');
    });

    it('steps a colliding border lighter on a dark theme, holding its hue, until it clears', () => {
      const moved = deriveBorderFloor('#334155', grounds, '#94a3b8', 'dark');
      for (const g of grounds) expect(chroma.deltaE(moved, g)).toBeGreaterThanOrEqual(BORDER_FLOOR_MIN);
      expect(Math.abs(chroma(moved).get('lch.h') - chroma('#334155').get('lch.h'))).toBeLessThan(2);
      expect(chroma.deltaE(moved, '#94a3b8')).toBeGreaterThanOrEqual(BORDER_FLOOR_MIN);
    });

    it('steps darker on a light theme', () => {
      const moved = deriveBorderFloor('#eee8d5', ['#fdf6e3', '#eee8d5'], '#93a1a1', 'light');
      expect(chroma(moved).get('lab.l')).toBeLessThan(chroma('#eee8d5').get('lab.l'));
    });

    it('returns the authored value when there is no room before borderStrong', () => {
      expect(deriveBorderFloor('#334155', grounds, '#3d4b60', 'dark')).toBe('#334155');
    });
  });

  // [P81-B] Designer, 2026-11-04 (`designer-answers-builder-canvas-part2-2026-11-04.md`): rule 14's guard, for
  // borderStrong. An authored value under 3:1 on surface, surface2 or surfaceRaised is stepped away from the grounds,
  // holding its hue; where no lightness clears them all it is left, and the sweep below fails the theme by name.
  describe('an authored borderStrong under 3:1 (guardBorderStrong)', () => {
    const dark = ['#102530', '#132b37', '#1a3542'];
    const clears = (hex: string, grounds: string[]) => grounds.every((g) => chroma.contrast(hex, g) >= UI_CONTRAST_MIN);

    it('leaves a value that clears every ground', () => {
      expect(clears('#7f9ea1', dark)).toBe(true);
      expect(guardBorderStrong('#7f9ea1', dark, 'dark')).toBe('#7f9ea1');
    });

    it('steps a value under 3:1 lighter on a dark theme, holding its hue, until it clears', () => {
      expect(clears('#3d5a66', dark)).toBe(false);
      const moved = guardBorderStrong('#3d5a66', dark, 'dark');
      expect(clears(moved, dark)).toBe(true);
      // Held exactly in LCH; at this low chroma (12.6) rounding to 8-bit hex moves the hue about 2 degrees.
      expect(Math.abs(chroma(moved).get('lch.h') - chroma('#3d5a66').get('lch.h'))).toBeLessThan(3);
      expect(chroma(moved).get('lab.l')).toBeGreaterThan(chroma('#3d5a66').get('lab.l'));
    });

    it('steps darker on a light theme', () => {
      const light = ['#ffffff', '#f4f6f8', '#fbfcfd'];
      expect(clears('#b4c0c8', light)).toBe(false);
      const moved = guardBorderStrong('#b4c0c8', light, 'light');
      expect(clears(moved, light)).toBe(true);
      expect(chroma(moved).get('lab.l')).toBeLessThan(chroma('#b4c0c8').get('lab.l'));
    });

    it('returns the authored value when no lightness clears every ground', () => {
      expect(guardBorderStrong('#555555', ['#000000', '#777777', '#ffffff'], 'dark')).toBe('#555555');
    });

    it('is applied when a theme authors one', () => {
      const resolved = resolveColors({ ...baseColors, borderStrong: '#3d5a66' }, 'dark');
      expect(resolved.borderStrong).not.toBe('#3d5a66');
      expect(clears(resolved.borderStrong, [resolved.surface, resolved.surface2, resolved.surfaceRaised])).toBe(true);
    });
  });

  // [P81-B] Rule 28 (designer, 2026-11-08): a neutral `light` button's ground is held ΔE00 2.0 from the panels it
  // sits on, stepped away from them, stopping before its label falls under 4.5:1; the hover goes further the same way.
  describe('the neutral light button ground (rule 28, deriveNeutralWash)', () => {
    const L = (hex: string) => chroma(hex).get('lab.l');
    const apart = (a: string, b: string) => chroma.deltaE(a, b) >= NEUTRAL_WASH_MIN;

    it('leaves surface2 and surface3 where both already clear', () => {
      const rc = { background: '#ffffff', surface: '#f6f8fa', surfaceRaised: '#f6f8fa', surface2: '#eaeef2', surface3: '#d0d7de', text: '#1f2328' };
      expect(deriveNeutralWash(rc)).toEqual({ rest: '#eaeef2', hover: '#d0d7de' });
    });

    it('steps darker on a light theme, and the hover darker still', () => {
      const rc = { background: '#e9eef1', surface: '#f7fafb', surfaceRaised: '#ffffff', surface2: '#fafcfc', surface3: '#fcfdfe', text: '#0f2a33' };
      const { rest, hover } = deriveNeutralWash(rc);
      expect(apart(rest, rc.surface) && apart(rest, rc.surfaceRaised)).toBe(true);
      expect(L(rest)).toBeLessThan(L(rc.surface2));
      expect(apart(hover, rest)).toBe(true);
      expect(L(hover)).toBeLessThan(L(rest));
    });

    it('steps lighter on a dark theme, above surfaceRaised, keeping its label at 4.5:1', () => {
      // Darcula, the worst case at ΔE00 0.99 before the rule.
      const def = bundledThemeDefinitions.find((d) => d.id === 'darcula')!;
      const rc = resolveColors(def.colors as ThemeColors, def.colorScheme);
      const { rest, hover } = deriveNeutralWash(rc);
      expect(apart(rest, rc.surface) && apart(rest, rc.surfaceRaised)).toBe(true);
      expect(L(rest)).toBeGreaterThan(L(rc.surfaceRaised));
      expect(L(hover)).toBeGreaterThan(L(rest));
      expect(chroma.contrast(rc.text, hover)).toBeGreaterThanOrEqual(4.5);
    });

    it('returns surface2 unchanged when the label would fall under 4.5:1 before it clears', () => {
      // Text barely 4.5:1 on surface2, so any lighter ground fails it.
      const rc = { background: '#202020', surface: '#2a2a2a', surfaceRaised: '#303030', surface2: '#2d2d2d', surface3: '#2e2e2e', text: '#949494' };
      expect(chroma.contrast(rc.text, rc.surface2)).toBeGreaterThanOrEqual(4.5);
      expect(deriveNeutralWash(rc).rest).toBe(rc.surface2);
    });
  });

  // The CI form of both rules: a bundled theme that breaks either fails here, by name.
  describe.each(bundledThemeDefinitions.map((d) => [d.id, d] as const))('%s', (_id, def) => {
    const rc = resolveColors(def.colors as ThemeColors, def.colorScheme);

    it('has a raised ground that reads as raised', () => {
      if (def.colorScheme === 'dark') {
        // A real step above surface, and rule 13: strictly above surface2.
        expect(chroma.deltaE(rc.surfaceRaised, rc.surface)).toBeGreaterThanOrEqual(RAISED_STEP_MIN);
        expect(chroma(rc.surfaceRaised).get('lab.l')).toBeGreaterThan(chroma(rc.surface2).get('lab.l'));
      } else {
        // Rule 13 as revised 2026-10-06: never darker than surface, and strictly above surface2.
        expect(chroma(rc.surfaceRaised).get('lab.l')).toBeGreaterThanOrEqual(chroma(rc.surface).get('lab.l') - 0.01);
        expect(chroma(rc.surfaceRaised).get('lab.l')).toBeGreaterThan(chroma(rc.surface2).get('lab.l'));
      }
    });

    it('draws border at least ΔE00 3.5 from every ground, and apart from borderStrong', () => {
      for (const g of borderGrounds(rc)) {
        expect(chroma.deltaE(rc.border, g), `${def.id}: border ${rc.border} on ${g}`).toBeGreaterThanOrEqual(
          BORDER_FLOOR_MIN,
        );
      }
      expect(chroma.deltaE(rc.border, rc.borderStrong)).toBeGreaterThanOrEqual(BORDER_FLOOR_MIN);
    });

    it('holds the neutral light button ΔE00 2.0 from surface and surfaceRaised, its hover further, its label at 4.5:1 (rule 28)', () => {
      const { rest, hover } = deriveNeutralWash(rc);
      for (const g of [rc.surface, rc.surfaceRaised]) {
        expect(chroma.deltaE(rest, g), `${def.id}: rest ${rest} on ${g}`).toBeGreaterThanOrEqual(NEUTRAL_WASH_MIN);
        expect(chroma.deltaE(hover, g), `${def.id}: hover ${hover} on ${g}`).toBeGreaterThanOrEqual(NEUTRAL_WASH_MIN);
      }
      expect(chroma.deltaE(hover, rest), `${def.id}: hover ${hover} from rest ${rest}`).toBeGreaterThanOrEqual(NEUTRAL_WASH_MIN);
      const away = def.colorScheme === 'dark' ? 1 : -1;
      expect(Math.sign(chroma(hover).get('lab.l') - chroma(rest).get('lab.l')), `${def.id}: hover moves away`).toBe(away);
      for (const ground of [rest, hover]) {
        expect(chroma.contrast(rc.text, ground), `${def.id}: text on ${ground}`).toBeGreaterThanOrEqual(4.5);
      }
    });

    it('draws borderStrong at 3:1 on surface, surface2 and surfaceRaised', () => {
      for (const g of [rc.surface, rc.surface2, rc.surfaceRaised]) {
        expect(chroma.contrast(rc.borderStrong, g), `${def.id}: borderStrong ${rc.borderStrong} on ${g}`).toBeGreaterThanOrEqual(UI_CONTRAST_MIN);
      }
    });
  });

  it('derives borderStrong instead of aliasing to border when unset', () => {
    const resolved = resolveColors(baseColors, 'dark');
    expect(resolved.borderStrong).not.toBe(resolved.border);
    expect(chroma.contrast(resolved.borderStrong, resolved.surface)).toBeGreaterThanOrEqual(3);
  });

  it('handles primary as an object with base+shades', () => {
    const colorsWithObj = {
      ...baseColors,
      primary: { base: '#3b82f6', shades: 10 },
    };
    const resolved = resolveColors(colorsWithObj, 'dark');
    expect(resolved.primary).toHaveLength(10);
  });
});

// ---------------------------------------------------------------------------
// P75-F — OKLCH ramp + primaryShade criterion
// ---------------------------------------------------------------------------

describe('mapOklchToSrgbHex (P75-F gamut mapping)', () => {
  // COLOR-SPEC.md round-3 Cyberpunk table — naive clip vs chroma reduction.
  const cp = chroma('#ff2d95').oklch();
  const C = cp[1]!;
  const H = cp[2]!;

  it.each([
    [0.95, '#ffe7ee', 1],
    [0.88, '#ffc5d8', 1],
    [0.78, '#ff8eb8', 1],
    [0.68, '#ff4199', 1],
  ] as const)('Cyberpunk L=%s maps to %s (hue drift < %s°)', (L, hex, maxDrift) => {
    const mapped = mapOklchToSrgbHex(L, C, H);
    expect(mapped).toBe(hex);
    expect(hueDelta(H, chroma(mapped).oklch()[2]!)).toBeLessThan(maxDrift);
    expect(chroma.oklch(L, C, H).clipped()).toBe(true);
    expect(chroma(mapped).clipped()).toBe(false);
  });

  it('does not channel-clip: naive L=0.95 is #ff9af0 with ~25° hue shift', () => {
    const naive = chroma.oklch(0.95, C, H);
    expect(naive.clipped()).toBe(true);
    expect(naive.hex()).toBe('#ff9af0');
    expect(hueDelta(H, chroma(naive.hex()).oklch()[2]!)).toBeGreaterThan(20);
  });
});

describe('generateColorScale OKLCH properties (P75-F)', () => {
  const sampleAccents: string[] = [];
  for (let deg = 0; deg < 360; deg += 15) {
    for (const c of [0.08, 0.16, 0.24]) {
      const col = chroma.oklch(0.65, c, deg);
      if (!col.clipped()) sampleAccents.push(col.hex());
    }
  }
  sampleAccents.push('#1ad1c4', '#ff2d95', '#fe8019', '#6200ee', '#7aa2f7', '#3b82f6');

  it('keeps every rung inside sRGB for a broad accent sample', () => {
    for (const accent of sampleAccents) {
      for (const scheme of ['light', 'dark'] as const) {
        for (const hex of generateColorScale(accent, scheme)) {
          expect(chroma(hex).clipped(), `${accent} ${scheme} ${hex}`).toBe(false);
        }
      }
    }
  });

  it('post-hex hue drift stays well below channel-clipping on chromatic rungs (C≥0.03)', () => {
    for (const accent of sampleAccents) {
      const srcH = chroma(accent).oklch()[2]!;
      if (!Number.isFinite(srcH)) continue;
      for (const scheme of ['light', 'dark'] as const) {
        for (const hex of generateColorScale(accent, scheme)) {
          // Colorimetric mapping holds H exactly. 8-bit hex quantization
          // at the pale/dark gamut cusp can exceed 1° (measured up to ~2–4°
          // depending on L). Channel clipping is 8–25°. Bound is 5°.
          const outH = chroma(hex).oklch()[2]!;
          const outC = chroma(hex).oklch()[1] ?? 0;
          if (outC < 0.03 || !Number.isFinite(outH)) continue;
          expect(
            hueDelta(srcH, outH),
            `${accent} ${scheme} ${hex} dH`,
          ).toBeLessThan(5);
        }
      }
    }
  });

  it('post-hex hue drift stays under 1° on well-chromatic rungs (C≥0.08)', () => {
    for (const accent of sampleAccents) {
      const srcH = chroma(accent).oklch()[2]!;
      if (!Number.isFinite(srcH)) continue;
      for (const scheme of ['light', 'dark'] as const) {
        for (const hex of generateColorScale(accent, scheme)) {
          const outC = chroma(hex).oklch()[1] ?? 0;
          const outH = chroma(hex).oklch()[2]!;
          if (outC < 0.08 || !Number.isFinite(outH)) continue;
          expect(
            hueDelta(srcH, outH),
            `${accent} ${scheme} ${hex} dH`,
          ).toBeLessThan(1);
        }
      }
    }
  });
});

describe('primaryShade criterion (P75-F)', () => {
  it('Rig Cyan / default-dark lands on an ink-safe dark-scheme index', () => {
    const def = bundledThemeDefinitions.find((t) => t.id === 'default-dark')!;
    const colors = def.colors as ThemeColors;
    const derived = derivePrimaryShade(colors);
    const ramp = generateColorScale(
      typeof colors.primary === 'string' ? colors.primary : colors.primary.base,
      'dark',
    );
    const ground = inkContrastGround(colors);
    const hex = ramp[derived.dark]!;
    expect(chroma.contrast(hex, ground)).toBeGreaterThanOrEqual(PRIMARY_SHADE_CONTRAST_MIN);
    expect(chroma.contrast('#ffffff', hex)).toBeGreaterThanOrEqual(PRIMARY_SHADE_CONTRAST_MIN);
    // Brand "accent on light" is the same hex the dark fill resolves to.
    expect(chroma.deltaE(hex, '#007870')).toBeLessThan(1);
    expect(derived.dark).toBe(selectPrimaryShadeIndex(ramp, ground));
  });

  it('every bundled theme\'s resolved primaryShade clears the intended contrast bar', () => {
    for (const def of bundledThemeDefinitions) {
      const colors = def.colors as ThemeColors;
      const rc = resolveColors(colors, def.colorScheme);
      const shade = rc.primaryShade[def.colorScheme];
      const hex = rc.primary[shade]!;
      const ground = inkContrastGround(colors);
      const vsGround = chroma.contrast(hex, ground);
      const vsWhite = chroma.contrast('#ffffff', hex);
      expect(
        vsGround,
        `${def.id} primary[${shade}]=${hex} vs ${ground}`,
      ).toBeGreaterThanOrEqual(PRIMARY_SHADE_CONTRAST_MIN);
      expect(
        vsWhite,
        `${def.id} primary[${shade}]=${hex} under white`,
      ).toBeGreaterThanOrEqual(PRIMARY_SHADE_CONTRAST_MIN);
    }
  });

  it('authored primaryShade matches live derivation for every bundled theme', () => {
    for (const def of bundledThemeDefinitions) {
      const colors = def.colors as ThemeColors;
      expect(colors.primaryShade, `${def.id} must author primaryShade after P75-F`).toBeDefined();
      expect(colors.primaryShade).toEqual(derivePrimaryShade(colors));
    }
  });
});

describe('selectUiContrastIndex (P75-E)', () => {
  it('keeps the preferred index when it already clears 3:1', () => {
    const ramp = generateColorScale('#1ad1c4', 'dark');
    const preferred = selectPrimaryShadeIndex(ramp, '#eef8fb');
    // Authored fill is ink-safe on a light ground; that ground is the
    // case where 3:1 is already satisfied (not the dark panel).
    expect(selectUiContrastIndex(ramp, ['#eef8fb'], preferred)).toBe(preferred);
  });

  it('Rig Cyan authored fill fails 3:1 on its own panel — stroke steps one rung', () => {
    const ramp = generateColorScale('#1ad1c4', 'dark');
    const preferred = selectPrimaryShadeIndex(ramp, '#eef8fb');
    expect(chroma.contrast(ramp[preferred]!, '#102530')).toBeLessThan(UI_CONTRAST_MIN);
    const stroke = selectUiContrastIndex(ramp, ['#102530'], preferred);
    expect(stroke).not.toBe(preferred);
    expect(chroma.contrast(ramp[stroke]!, '#102530')).toBeGreaterThanOrEqual(UI_CONTRAST_MIN);
  });

  it('steps to the nearest passing rung when preferred fails', () => {
    // Pale preferred rung against a near-identical surface.
    const ramp = ['#102530', '#1a3542', '#577577', '#007870'];
    const idx = selectUiContrastIndex(ramp, ['#102530'], 0, UI_CONTRAST_MIN);
    expect(idx).not.toBe(0);
    expect(chroma.contrast(ramp[idx]!, '#102530')).toBeGreaterThanOrEqual(UI_CONTRAST_MIN);
  });
});

describe('deriveFocusHalo (P77-F)', () => {
  // P77-F designer sign-off, 2026-09-11: raising the pair target looks like free
  // headroom and is not. The halo can never beat pure white or pure black against
  // the core, and the lowest such ceiling across the bundled set is what caps the
  // whole system. This test fails if a future change raises UI_CONTRAST_MIN past
  // that ceiling, or if a new bundled theme lowers it.
  it('the 3:1 pair target is at the system ceiling, so it must not be raised', () => {
    let binding = { id: '', ceiling: Infinity };
    for (const def of bundledThemeDefinitions) {
      const rc = resolveColors(def.colors as ThemeColors, def.colorScheme);
      // The halo keeps the ground hue at near-zero chroma, so its extremes are
      // white and black; the reachable ceiling is the better of the two poles.
      const ceiling = Math.max(
        chroma.contrast('#ffffff', rc.primaryStroke),
        chroma.contrast('#000000', rc.primaryStroke),
      );
      const poleInUse = chroma(rc.focusHalo).lch()[0]! >= 50 ? '#ffffff' : '#000000';
      const ceilingOnPoleInUse = chroma.contrast(poleInUse, rc.primaryStroke);
      expect(ceiling, `${def.id}: no halo can reach the 3:1 floor at all`).toBeGreaterThanOrEqual(3);
      if (ceilingOnPoleInUse < binding.ceiling) binding = { id: def.id, ceiling: ceilingOnPoleInUse };
    }
    // Measured 2026-09-11: catppuccin-latte at 3.07. Every theme can hold 3:1 on
    // the pole it already uses; none has room for 3.1.
    expect(binding.ceiling, `binding theme is ${binding.id}`).toBeGreaterThanOrEqual(UI_CONTRAST_MIN);
    expect(binding.ceiling, `${binding.id} caps the system; a target above this forces pole flips`).toBeLessThan(3.1);
  });

  it('clears 3:1 against the ring core and stays neutral on every bundled theme', () => {
    for (const def of bundledThemeDefinitions) {
      const rc = resolveColors(def.colors as ThemeColors, def.colorScheme);
      const ratio = chroma.contrast(rc.focusHalo, rc.primaryStroke);
      expect(ratio, `${def.id}: halo ${rc.focusHalo} against core ${rc.primaryStroke}`).toBeGreaterThanOrEqual(3);
      const chromaValue = chroma(rc.focusHalo).lch()[1];
      expect(Number.isFinite(chromaValue) ? chromaValue : 0, `${def.id}: halo must be a neutral, not a second accent`).toBeLessThan(8);
    }
  });

  it('is light on dark themes and dark on light themes when the core allows it', () => {
    for (const def of bundledThemeDefinitions) {
      const rc = resolveColors(def.colors as ThemeColors, def.colorScheme);
      const L = chroma(rc.focusHalo).lch()[0];
      const preferredPoleReachable =
        def.colorScheme === 'dark'
          ? chroma.contrast('#ffffff', rc.primaryStroke) >= 3
          : chroma.contrast('#000000', rc.primaryStroke) >= 3;
      if (!preferredPoleReachable) continue;
      if (def.colorScheme === 'dark') expect(L, `${def.id}`).toBeGreaterThan(90);
      else expect(L, `${def.id}`).toBeLessThan(20);
    }
  });

  it('flips to the opposite pole for a luminous accent the scheme pole cannot clear', () => {
    // A yellow core on a dark ground: white reaches 1.4:1, black 15:1.
    const halo = deriveFocusHalo('#ffd700', '#08141b', 'dark');
    expect(chroma.contrast(halo, '#ffd700')).toBeGreaterThanOrEqual(3);
    expect(chroma(halo).lch()[0]).toBeLessThan(20);
  });
});
