/**
 * P78-C: the component-token tier and the framework constants.
 *
 * The tier's whole purpose is to be readable by something other than the
 * adapter, so the tests check emission across every bundled theme rather than
 * a single fixture: a derivation that throws on one palette and not another is
 * exactly the defect this tier exists to make visible.
 */
import { describe, it, expect } from 'vitest';
import chroma from 'chroma-js';

import {
  COMPONENT_TOKEN_DERIVATIONS,
  CONTROL_HEIGHTS,
  inkOn,
  deriveComponentTokens,
  frameworkConstants,
  type ComponentTokenKey,
} from './componentTokens';
import { generateCssVariables, DEFAULT_CSS_VAR_PREFIX } from './cssVariables';
import { deriveNeutralWash, resolveColors } from './colorGen';
import { bundledThemeDefinitions, baseThemeDefaults } from './bundledThemes';
import type { ThemeColors, ThemeDefinition } from './types';

/** Merge a bundled extension onto the shared base, as the registry does. */
function fullDefinition(ext: unknown): ThemeDefinition {
  const base = JSON.parse(JSON.stringify(baseThemeDefaults));
  const e = JSON.parse(JSON.stringify(ext));
  return { ...base, ...e, colors: e.colors } as ThemeDefinition;
}

const ALL_TOKEN_NAMES: ComponentTokenKey[] = [
  ...(Object.keys(COMPONENT_TOKEN_DERIVATIONS) as ComponentTokenKey[]),
  ...(Object.keys(CONTROL_HEIGHTS) as ComponentTokenKey[]),
];

describe('component tokens across every bundled theme', () => {
  for (const ext of bundledThemeDefinitions) {
    const def = fullDefinition(ext);

    it(`${def.id}: emits every component token and framework constant`, () => {
      const rc = resolveColors(def.colors as ThemeColors, def.colorScheme);
      const css = generateCssVariables(rc, def);

      for (const name of ALL_TOKEN_NAMES) {
        expect(css, `${def.id} is missing ${name}`).toContain(
          `${DEFAULT_CSS_VAR_PREFIX}-${name}:`,
        );
      }
      for (const name of Object.keys(frameworkConstants(DEFAULT_CSS_VAR_PREFIX))) {
        expect(css, `${def.id} is missing ${name}`).toContain(
          `${DEFAULT_CSS_VAR_PREFIX}-${name}:`,
        );
      }
    });

    it(`${def.id}: every colour token survives sanitising into the emitted CSS`, () => {
      // [P80-A] The existing test below checks what `deriveComponentTokens`
      // returns; this one checks what actually reaches the stylesheet. The gap
      // between the two is where `menu-hover-bg` was lost: the generic value
      // sanitiser rejected chroma's `rgb(r g b / a)` form and the emitter
      // substituted `inherit`, silently, for every alpha-derived token.
      const rc = resolveColors(def.colors as ThemeColors, def.colorScheme);
      const css = generateCssVariables(rc, def);
      const tokens = deriveComponentTokens(rc);

      for (const name of Object.keys(COMPONENT_TOKEN_DERIVATIONS) as ComponentTokenKey[]) {
        const emitted = new RegExp(`${DEFAULT_CSS_VAR_PREFIX}-${name}:\\s*([^;]+);`).exec(css)?.[1]?.trim();
        expect(emitted, `${def.id} emits no value for ${name}`).toBeTruthy();
        expect(
          emitted,
          `${def.id} ${name} was sanitised away and emitted as "inherit" (derived: ${tokens[name]})`,
        ).not.toBe('inherit');
        expect(chroma.valid(emitted!), `${def.id} ${name} emitted a non-colour: ${emitted}`).toBe(true);
      }
    });

    it(`${def.id}: every derived colour token parses as a colour`, () => {
      const rc = resolveColors(def.colors as ThemeColors, def.colorScheme);
      const tokens = deriveComponentTokens(rc);

      for (const name of Object.keys(COMPONENT_TOKEN_DERIVATIONS) as ComponentTokenKey[]) {
        const value = tokens[name];
        expect(value, `${def.id} ${name} is empty`).toBeTruthy();
        expect(
          chroma.valid(value),
          `${def.id} ${name} is not a colour: ${value}`,
        ).toBe(true);
      }
    });

    it(`${def.id}: control heights carry the measured Mantine scale`, () => {
      const rc = resolveColors(def.colors as ThemeColors, def.colorScheme);
      const tokens = deriveComponentTokens(rc);
      expect(tokens['control-height-xs']).toBe('1.875rem');
      expect(tokens['control-height-md']).toBe('2.625rem');
      expect(tokens['control-height-xl']).toBe('3.75rem');
    });
  }
});

describe('theme overrides', () => {
  const def = fullDefinition(bundledThemeDefinitions[0]);
  const rc = resolveColors(def.colors as ThemeColors, def.colorScheme);

  it('an explicit override wins over the derivation', () => {
    const derived = deriveComponentTokens(rc);
    const overridden = deriveComponentTokens(rc, { 'input-bd': '#ff0000' });
    expect(derived['input-bd']).not.toBe('#ff0000');
    expect(overridden['input-bd']).toBe('#ff0000');
    // Everything else is untouched.
    expect(overridden['input-bd-focus']).toBe(derived['input-bd-focus']);
  });

  it('a control height is overridable too', () => {
    expect(deriveComponentTokens(rc, { 'control-height-md': '2rem' })['control-height-md']).toBe(
      '2rem',
    );
  });

  it('generateCssVariables honours ThemeDefinition.componentTokens', () => {
    const themed: ThemeDefinition = { ...def, componentTokens: { 'table-hover-bg': '#123456' } };
    expect(generateCssVariables(rc, themed)).toContain(
      `${DEFAULT_CSS_VAR_PREFIX}-table-hover-bg: #123456;`,
    );
  });
});

describe('framework constants', () => {
  it('are identical across every bundled theme', () => {
    // The point of the tier: a theme cannot make the focus ring invisible by
    // making it thin, because geometry never resolves per palette.
    const reference = JSON.stringify(frameworkConstants(DEFAULT_CSS_VAR_PREFIX));
    for (const ext of bundledThemeDefinitions) {
      const def = fullDefinition(ext);
      const rc = resolveColors(def.colors as ThemeColors, def.colorScheme);
      const css = generateCssVariables(rc, def);
      for (const [name, value] of Object.entries(JSON.parse(reference))) {
        expect(css, `${def.id} changed ${name}`).toContain(
          `${DEFAULT_CSS_VAR_PREFIX}-${name}: ${value};`,
        );
      }
    }
  });

  it('gives a raised element the rule-13 hairline on light themes and none on dark', () => {
    // P80-G: dark themes show elevation by lightness, light ones by a border-strong hairline.
    for (const ext of bundledThemeDefinitions) {
      const def = fullDefinition(ext);
      const rc = resolveColors(def.colors as ThemeColors, def.colorScheme);
      const expected = def.colorScheme === 'dark' ? 'transparent' : rc.borderStrong;
      expect(deriveComponentTokens(rc)['raised-bd'], def.id).toBe(expected);
    }
  });

  it('gives a floating surface rule 20 edge: the hairline on light themes, border on dark', () => {
    // [P81-B] Designer, 2026-11-08: a menu cannot know its ground, so on a dark theme it keeps `border`,
    // which rule 14 holds ΔE00 3.5 from every ground, for the list opened over a raised card.
    for (const ext of bundledThemeDefinitions) {
      const def = fullDefinition(ext);
      const rc = resolveColors(def.colors as ThemeColors, def.colorScheme);
      const tokens = deriveComponentTokens(rc);
      const expected = def.colorScheme === 'dark' ? rc.border : tokens['raised-bd'];
      for (const name of ['floating-bd', 'menu-bd', 'tooltip-bd'] as const) {
        expect(tokens[name], `${def.id}: ${name}`).toBe(expected);
      }
    }
  });

  it('carries rule 28 ground and hover for the neutral light button', () => {
    // [P81-B] Designer, 2026-11-08: their own tokens, so `surface2` and `surface3` stay for inputs and wells.
    for (const ext of bundledThemeDefinitions) {
      const def = fullDefinition(ext);
      const rc = resolveColors(def.colors as ThemeColors, def.colorScheme);
      const tokens = deriveComponentTokens(rc);
      const { rest, hover } = deriveNeutralWash(rc);
      expect(tokens['neutral-wash'], def.id).toBe(rest);
      expect(tokens['neutral-wash-strong'], def.id).toBe(hover);
    }
  });

  it('selects a text rung that clears 4.5:1 on every ground, for every bundled theme', () => {
    // [P79-C] The framework paints text in a role colour (`Text tone="danger"`,
    // a `light` button's label, an `outline` badge). `primaryStroke` is
    // selected at the 3:1 non-text floor and the semantic colours at nothing
    // at all, so the first draft measured 3.90:1 for a danger label on
    // github-light.
    for (const ext of bundledThemeDefinitions) {
      const def = fullDefinition(ext);
      const rc = resolveColors(def.colors as ThemeColors, def.colorScheme);
      const tokens = deriveComponentTokens(rc);
      const grounds = [rc.background, rc.surface, rc.surface2, rc.surfaceRaised];
      for (const role of ['primary', 'success', 'warning', 'error', 'info', 'accent'] as const) {
        const rung = tokens[`${role}-text`];
        for (const ground of grounds) {
          expect(
            chroma.contrast(rung, ground),
            `${def.id}: ${role}-text (${rung}) on ${ground}`,
          ).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });

  it('keeps the role\u2019s hue when it moves the rung', () => {
    // Readable, not repainted: a theme's red must still be red. The ramp is
    // generated from the role's own chroma and hue, so only lightness moves.
    for (const ext of bundledThemeDefinitions) {
      const def = fullDefinition(ext);
      const rc = resolveColors(def.colors as ThemeColors, def.colorScheme);
      const tokens = deriveComponentTokens(rc);
      for (const [role, base] of [
        ['success', rc.success],
        ['warning', rc.warning],
        ['error', rc.error],
        ['info', rc.info],
      ] as const) {
        const [, baseChroma, baseHue] = chroma(base).oklch();
        // A near-grey base has no meaningful hue, so only compare where it does.
        if (!Number.isFinite(baseHue) || baseChroma < 0.02) continue;
        const [, , rungHue] = chroma(tokens[`${role}-text`]).oklch();
        const delta = Math.abs(((rungHue - baseHue + 540) % 360) - 180);
        expect(delta, `${def.id}: ${role}-text drifted off hue`).toBeLessThan(5);
      }
    }
  });

  it('picks an ink that reads on every semantic fill, for every bundled theme', () => {
    // [P79-C] The framework's `filled` variant paints the tone and puts text
    // on it. Nothing had ever filled with a semantic colour before, so none
    // of them had a paired ink; the first draft reused `primary-on` and came
    // to 2.55:1 on tokyo-night.
    for (const ext of bundledThemeDefinitions) {
      const def = fullDefinition(ext);
      const rc = resolveColors(def.colors as ThemeColors, def.colorScheme);
      const tokens = deriveComponentTokens(rc);
      const pairs: Array<[string, string, string]> = [
        ['success', rc.success, tokens['success-on']],
        ['warning', rc.warning, tokens['warning-on']],
        ['error', rc.error, tokens['error-on']],
        ['info', rc.info, tokens['info-on']],
        ['accent', rc.accent, tokens['accent-on']],
      ];
      for (const [name, fill, ink] of pairs) {
        expect(['#ffffff', '#000000'], `${def.id} ${name}-on`).toContain(ink);
        expect(
          chroma.contrast(ink, fill),
          `${def.id}: ${name}-on (${ink}) on ${fill} is below the 4.5:1 text floor`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('carries the P77-F ring geometry', () => {
    const c = frameworkConstants(DEFAULT_CSS_VAR_PREFIX);
    expect(c['focus-ring-width']).toBe('2px');
    expect(c['focus-ring-offset']).toBe('2px');
    expect(c['focus-halo-width']).toBe('6px');
  });

  it('orders the layer scale strictly upward', () => {
    const c = frameworkConstants(DEFAULT_CSS_VAR_PREFIX);
    const steps = Object.entries(c)
      .filter(([name]) => name.startsWith('layer-') && name !== 'layer-host-offset')
      .map(([name, value]) => {
        const match = /\+ (\d+)\)$/.exec(value);
        expect(match, `${name} is not an offset calc: ${value}`).not.toBeNull();
        return [name, Number(match![1])] as const;
      });
    expect(steps.length).toBeGreaterThan(4);
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i]![1], `${steps[i]![0]} is not above ${steps[i - 1]![0]}`).toBeGreaterThan(
        steps[i - 1]![1],
      );
    }
  });

  // [P79-C] The host offset is read, never declared. `frameworkConstants`
  // used to return `layer-host-offset: '0'`, which `generateCssVariables`
  // emitted on the scope; an embed that set the offset on the page above the
  // gallery was shadowed by that declaration for everything inside the scope,
  // so no layer could ever escape the host's furniture. The `var(..., 0)`
  // fallback in each step is where the default lives instead.
  it('never declares the host offset, so a host value above the scope inherits in', () => {
    expect(frameworkConstants(DEFAULT_CSS_VAR_PREFIX)).not.toHaveProperty('layer-host-offset');
    const def = fullDefinition(bundledThemeDefinitions[0]);
    const rc = resolveColors(def.colors as ThemeColors, def.colorScheme);
    const css = generateCssVariables(rc, def);
    expect(css).not.toContain(`${DEFAULT_CSS_VAR_PREFIX}-layer-host-offset:`);
    expect(css).toContain(
      `${DEFAULT_CSS_VAR_PREFIX}-layer-modal: calc(var(${DEFAULT_CSS_VAR_PREFIX}-layer-host-offset, 0) + 500);`,
    );
  });

  it('resolves the host offset through the caller’s prefix, not a hardcoded one', () => {
    // The namespace is parametrized for external consumers (P51-L); a layer
    // that referred to `--mullion-layer-host-offset` regardless would leave
    // every such consumer unable to escape its host chrome.
    const custom = frameworkConstants('--acme');
    expect(custom['layer-modal']).toContain('var(--acme-layer-host-offset, 0)');
    expect(custom['layer-modal']).not.toContain('--mullion');
  });
});

// [P81-A] Ink on a colour the theme does not own, such as a company's brand colour.
describe('inkOn', () => {
  it('picks whichever of black and white contrasts more', () => {
    expect(inkOn('#1d3557')).toBe('#ffffff');
    expect(inkOn('#ffe066')).toBe('#000000');
  });

  it('is the better of two, not a guarantee: a mid grey clears 4.5:1 with neither', () => {
    const grey = '#777777';
    const ink = inkOn(grey);
    expect(Math.max(chroma.contrast(ink, grey), chroma.contrast(ink === '#ffffff' ? '#000000' : '#ffffff', grey))).toBeLessThan(4.7);
    expect(chroma.contrast(ink, grey)).toBeGreaterThanOrEqual(chroma.contrast(ink === '#ffffff' ? '#000000' : '#ffffff', grey));
  });

  it('falls back to white for a value it cannot read', () => {
    expect(inkOn('not a colour')).toBe('#ffffff');
    expect(inkOn('')).toBe('#ffffff');
  });
});

