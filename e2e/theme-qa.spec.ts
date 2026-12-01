/**
 * P30-J — Theme QA & Visual Regression
 *
 * Two test groups:
 *
 * 1. Behavioral tests (no baselines required — always runnable):
 *    - Theme preview via Display Settings selector
 *    - Theme persistence to localStorage
 *    - WP injected theme takes precedence over localStorage
 *
 * 2. Phase 1 visual snapshot matrix (14 snapshots — require baselines):
 *    Run `npx playwright test theme-qa --update-snapshots` once to capture
 *    baselines, then commit the generated `.png` files in e2e/__snapshots__/.
 *
 *    Phase 1 scope:
 *      Themes (6): default-dark, default-light, material-dark, high-contrast,
 *                  tokyo-night, cyberpunk
 *      Surfaces (2): gallery shell, Display Settings dialog
 *      Dropdowns (2): theme selector open in default-dark / default-light
 *      Total: 14 snapshots
 *
 *    Phase 2 (documented, not yet implemented):
 *      Add themes: material-light, nord, solarized-dark, catppuccin-mocha,
 *                  ocean-breeze, sunset-boulevard
 *      Add surface: Admin Panel Campaigns
 *      Total after expansion: 38 snapshots
 *    Phase 2 should only be enabled after Phase 1 baselines prove stable
 *    across at least 3 consecutive CI runs.
 */

import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// P79-A: the `--mullion-*` tokens reach the gallery through `MullionProvider`,
// by constructable stylesheet where the browser supports it, so there is no
// `<style>` element to read. Reach is measured on the shadow host instead;
// `colors.background` is emitted verbatim, so it fingerprints the theme.
const DEFINITIONS = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'packages',
  'theme-engine',
  'src',
  'definitions',
);

function themeBackground(themeId: string): string {
  const def = JSON.parse(readFileSync(path.join(DEFINITIONS, `${themeId}.json`), 'utf8')) as {
    colors: { background: string };
  };
  return def.colors.background.toLowerCase();
}

function hostBackground(page: Page): Promise<string> {
  return page.evaluate(() => {
    const host = document.getElementById('root');
    return host ? getComputedStyle(host).getPropertyValue('--mullion-color-background').trim().toLowerCase() : '';
  });
}

// ── Shared fixtures ──────────────────────────────────────────────────────────

const BASE_SETTINGS = {
  theme: 'default-dark',
  authBarDisplayMode: 'floating',
  showInContextEditors: true,
  settingsDrawerBlurEnabled: false, // disabled for stable snapshots
  advancedSettingsEnabled: true,
  // P75-D default is false (Mullion chrome). Keep the existing per-theme
  // settings-dialog snapshots on the "toggle on" path they were captured against.
  applyThemeEverywhere: true,
};

async function installThemeSession(
  page: Page,
  opts: {
    themeId?: string;
    wpInjectedThemeId?: string;
    applyThemeEverywhere?: boolean;
    /** The admin setting that locks the theme: false disables the user's stored choice. */
    allowUserThemeOverride?: boolean;
  } = {},
) {
  const { themeId, wpInjectedThemeId, applyThemeEverywhere, allowUserThemeOverride } = opts;

  await page.addInitScript(
    ([storedTheme, wpTheme, allowOverride]: [string | undefined, string | undefined, boolean | undefined]) => {
      const g = window as Window & {
        __MULLION_AUTH_PROVIDER__?: 'wp-jwt' | 'none';
        __MULLION_API_BASE__?: string;
        __MULLION_CONFIG__?: { enableJwt?: boolean; restNonce?: string; allowUserThemeOverride?: boolean };
        __mullionThemeId?: string;
      };
      g.__MULLION_AUTH_PROVIDER__ = 'wp-jwt';
      g.__MULLION_API_BASE__ = 'http://127.0.0.1:5173';
      g.__MULLION_CONFIG__ = {
        enableJwt: true,
        restNonce: 'test-nonce',
        ...(allowOverride === undefined ? {} : { allowUserThemeOverride: allowOverride }),
      };

      localStorage.setItem('mullion_access_token', 'fake-token');
      localStorage.setItem(
        'mullion_user',
        JSON.stringify({ id: '1', email: 'admin@example.com', role: 'admin' }),
      );
      if (storedTheme) {
        localStorage.setItem('mullion-theme-id', storedTheme);
      }
      if (wpTheme) {
        g.__mullionThemeId = wpTheme;
      }
    },
    [themeId, wpInjectedThemeId, allowUserThemeOverride] as [string | undefined, string | undefined, boolean | undefined],
  );

  let currentSettings: Record<string, unknown> = {
    ...BASE_SETTINGS,
    ...(themeId ? { theme: themeId } : {}),
    ...(applyThemeEverywhere === undefined ? {} : { applyThemeEverywhere }),
  };

  await page.route('**/wp-json/jwt-auth/v1/token/validate', (r) =>
    r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }),
  );
  await page.route('**/wp-json/mullion-gallery/v1/permissions', (r) =>
    r.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ campaignIds: ['101'], isAdmin: true }),
    }),
  );
  await page.route('**/wp-json/mullion-gallery/v1/settings', async (route) => {
    if (route.request().method() === 'POST') {
      const body = route.request().postDataJSON() as Record<string, unknown>;
      currentSettings = { ...currentSettings, ...body };
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(currentSettings),
    });
  });
  await page.route('**/wp-json/mullion-gallery/v1/campaigns?**', (r) =>
    r.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ items: [] }),
    }),
  );
  await page.route('**/wp-json/mullion-gallery/v1/campaigns', (r) =>
    r.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ items: [] }),
    }),
  );
}

async function waitForShadowMount(page: Page) {
  await expect
    .poll(() => page.evaluate(() => !!document.getElementById('root')?.shadowRoot))
    .toBe(true);
}

async function openDisplaySettings(page: Page) {
  await page.getByRole('button', { name: 'Admin menu' }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  const dialog = page.getByRole('dialog', { name: /Settings/ });
  await expect(dialog).toBeVisible();
  // [P81-A] Settled before anything inside is clicked. The no-animation style tag is in the document,
  // which the overlay root's shadow DOM never sees, so the drawer still slides in; a click on a moving
  // field is retried with a forced scroll that moved the settings 18px in about half the captures.
  await expect
    .poll(async () => {
      const a = await dialog.boundingBox();
      await page.waitForTimeout(50);
      const b = await dialog.boundingBox();
      return !!a && !!b && a.x === b.x && a.y === b.y && a.width === b.width;
    })
    .toBe(true);
  return dialog;
}

// ── Behavioral tests ─────────────────────────────────────────────────────────

test.describe('theme behavioral tests', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('active theme ID is reflected in the theme selector combobox', async ({ page }) => {
    await installThemeSession(page, { themeId: 'tokyo-night' });
    await page.goto('/');
    await waitForShadowMount(page);
    await expect(page.getByRole('button', { name: 'Admin menu' })).toBeVisible();

    const dialog = await openDisplaySettings(page);
    // The theme combobox should show the active theme name
    const themeCombo = dialog.getByRole('combobox', { name: 'Theme' });
    await expect(themeCombo).toBeVisible();
    await expect(themeCombo).toHaveText('Tokyo Night');
  });

  // P77-D: this used to assert `typeof saved === 'string' || saved === null`,
  // a tautology over localStorage.getItem, and never changed the theme. It
  // now picks a different theme, requires Save to enable (a disabled Save
  // after a theme change is exactly the failure to catch), and asserts the
  // stored id. Verified to fail when persistence is broken.
  test('changing theme in Display Settings persists to localStorage', async ({ page }) => {
    await installThemeSession(page, { themeId: 'default-dark' });
    await page.goto('/');
    await waitForShadowMount(page);

    const dialog = await openDisplaySettings(page);
    const themeCombo = dialog.getByRole('combobox', { name: 'Theme' });
    await expect(themeCombo).toBeVisible();
    await expect(themeCombo).toHaveText('Mullion');

    await themeCombo.click();
    // Option names carry the theme description, so match on the leading name only.
    await page.getByRole('option', { name: /^Tokyo Night/ }).click();
    await expect(themeCombo).toHaveText('Tokyo Night');

    const save = dialog.getByRole('button', { name: 'Save', exact: true });
    await expect(save).toBeEnabled();
    await save.click();

    await expect
      .poll(() => page.evaluate(() => localStorage.getItem('mullion-theme-id')))
      .toBe('tokyo-night');
  });

  // P79-A: this was titled "WP injected __mullionThemeId overrides localStorage
  // stored theme" and asserted only that a style element contained `:host`,
  // which is always true. Measured against the resolved tokens, the page does
  // the opposite, and that is the documented priority in ThemeContext: the
  // user's stored choice wins while the admin allows overrides, and the
  // injected id wins only once overrides are disabled. Both halves are now
  // pinned; the fingerprint is `colors.background`, which differs between the
  // two themes.
  test('a stored user choice wins over the WP-injected theme while user overrides are allowed', async ({ page }) => {
    expect(themeBackground('cyberpunk')).not.toBe(themeBackground('tokyo-night'));
    await installThemeSession(page, { themeId: 'tokyo-night', wpInjectedThemeId: 'cyberpunk' });
    await page.goto('/');
    await waitForShadowMount(page);

    await expect.poll(() => hostBackground(page)).toBe(themeBackground('tokyo-night'));
  });

  test('the WP-injected theme wins over a stored choice once the admin disables user overrides', async ({ page }) => {
    await installThemeSession(page, {
      themeId: 'tokyo-night',
      wpInjectedThemeId: 'cyberpunk',
      allowUserThemeOverride: false,
    });
    await page.goto('/');
    await waitForShadowMount(page);

    await expect.poll(() => hostBackground(page)).toBe(themeBackground('cyberpunk'));
  });

  test('theme tokens reach the shadow host after mount', async ({ page }) => {
    await installThemeSession(page, { themeId: 'material-dark' });
    await page.goto('/');
    await waitForShadowMount(page);

    await expect.poll(() => hostBackground(page)).toBe(themeBackground('material-dark'));
  });
});

// ── Phase 1 visual snapshot tests ────────────────────────────────────────────
//
// Uses Playwright's built-in `toHaveScreenshot()` which:
//   • auto-creates baselines on first run (no manual --update-snapshots needed)
//   • diffs against baseline on subsequent runs and fails on regression
//   • stores snapshots alongside the spec in a `theme-qa.spec.ts-snapshots/` dir
//
// Snapshot settings: Chromium only, 1280×900, animations disabled.
// [P81-C] No tolerance: every snapshot holds at `maxDiffPixelRatio: 0` (2026-11-08). At 0.1, ~115k pixels of slack on
// this frame, the display-settings baselines had drifted ~15% from the rendering and still passed. Regenerated, all
// sixteen passed five runs on four workers at zero; Playwright's per-pixel threshold absorbs anti-aliasing.

const SNAPSHOT_THEMES = [
  'default-dark',
  'default-light',
  'material-dark',
  'high-contrast',
  'tokyo-night',
  'cyberpunk',
] as const;

// P76-I-2 (Option A): Mantine draws every non-input focus ring from
// `--mantine-primary-color-filled` (primaryFill), which fell under WCAG
// 1.4.11's 3:1 floor on 13 of 23 bundled themes. `src/styles/global.scss`
// re-points it at `primaryStroke`.
//
// This asserts the *painted* result rather than the stylesheet, because the
// override is a list of selectors and a list can be incomplete: several
// components (Switch, Checkbox, Chip, SegmentedControl) draw their ring on a
// sibling element, so a component whose selector is missing would silently
// keep the old colour. Tabbing the real panel is the only way to catch that.
test.describe('focus ring colour', () => {
  // P77-F: the ring is a pair. Every painted ring must carry the 2px core in
  // primaryStroke and a 6px halo in the theme's focus-halo token, with the
  // same geometry everywhere, in both mount modes and both chrome modes (the
  // P76-D/H trap: the shipped default is applyThemeEverywhere false).
  for (const mount of ['shadow', 'light'] as const) {
    for (const applyThemeEverywhere of [false, true]) {
      test(`no painted focus ring uses primaryFill, and every ring carries the halo (${mount} mount, applyThemeEverywhere ${applyThemeEverywhere})`, async ({ page }) => {
        const FILL = 'rgb(0, 120, 112)';   // default-dark primaryFill  #007870
        const STROKE = 'rgb(0, 142, 133)'; // default-dark primaryStroke #008e85

        await installThemeSession(page, { themeId: 'default-dark', applyThemeEverywhere });
        await page.goto(mount === 'shadow' ? '/' : '/?shadow=0');
        if (mount === 'shadow') await waitForShadowMount(page);
        await expect(page.getByRole('button', { name: 'Admin menu' })).toBeVisible();
        await openDisplaySettings(page);
        await page.addStyleTag({
          content: '*,*::before,*::after{transition:none !important;animation:none !important}',
        });

        type Ring = { where: string; colour: string; width: string; halo: string; haloVar: string };
        const rings: Ring[] = [];
        for (let i = 0; i < 45; i++) {
          await page.keyboard.press('Tab');
          // [P81-A] The framework drawer contains focus by redirecting from a guard over a frame
          // or two (see ui-overlays.spec.ts); back-to-back presses outrun it and leave the drawer.
          await page.waitForTimeout(120);
          const found = await page.evaluate(() => {
            const deepActive = (): Element | null => {
              let a: Element | null = document.activeElement;
              while (a && (a as HTMLElement).shadowRoot?.activeElement) {
                a = (a as HTMLElement).shadowRoot!.activeElement;
              }
              return a;
            };
            const el = deepActive() as HTMLElement | null;
            if (!el) return null;
            const out: Ring[] = [];
            // The ring may be painted on the focused element or on its sibling.
            for (const [label, node] of [
              ['self', el],
              ['sibling', el.nextElementSibling],
            ] as const) {
              if (!node) continue;
              const cs = getComputedStyle(node as HTMLElement);
              // Only Mantine's ring, not the 1px UA default some inputs keep
              // underneath a sibling-drawn ring.
              if (cs.outlineStyle === 'solid' && parseFloat(cs.outlineWidth) >= 2) {
                const cls = typeof (node as HTMLElement).className === 'string'
                  ? (node as HTMLElement).className : '';
                out.push({
                  where: `${label}:${cls.split(' ')[1] ?? cls.split(' ')[0] ?? '?'}`,
                  colour: cs.outlineColor,
                  width: cs.outlineWidth,
                  halo: cs.boxShadow,
                  haloVar: cs.getPropertyValue('--mullion-color-focus-halo').trim(),
                });
              }
            }
            return out.length ? out : null;
          });
          if (found) rings.push(...found);
        }

        // The tab order must actually have produced rings, or this proves nothing.
        expect(rings.length, 'no focus rings were painted — the walk found nothing to check').toBeGreaterThan(5);

        const stillFill = rings.filter((r) => r.colour === FILL);
        expect(
          stillFill,
          `these focus rings still paint primaryFill:\n${stillFill.map((r) => '  - ' + r.where).join('\n')}`,
        ).toEqual([]);

        // And they resolve to the intended token rather than to the fallback.
        expect(rings.every((r) => r.colour === STROKE)).toBe(true);

        // The halo: the token must reach the element (a missing token paints a
        // transparent halo, which is the P76 class of defect), and the painted
        // box-shadow must be that colour at exactly 6px spread on every ring.
        const hexToRgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;
        const noToken = rings.filter((r) => !/^#[0-9a-f]{6}$/i.test(r.haloVar));
        expect(noToken, `the focus-halo token did not reach:\n${noToken.map((r) => '  - ' + r.where).join('\n')}`).toEqual([]);
        const badHalo = rings.filter((r) => r.halo !== `${hexToRgb(r.haloVar)} 0px 0px 0px 6px`);
        expect(
          badHalo,
          `these rings do not paint the 6px halo in the theme token:\n${badHalo.map((r) => `  - ${r.where}: ${r.halo}`).join('\n')}`,
        ).toEqual([]);
        expect(rings.every((r) => r.width === '2px'), 'ring core geometry must stay 2px on every control').toBe(true);
      });
    }
  }
});

test.describe('phase-1 visual snapshots', () => {
  test.use({
    viewport: { width: 1280, height: 900 },
  });

  for (const themeId of SNAPSHOT_THEMES) {
    test(`gallery shell — ${themeId}`, async ({ page }) => {
      await installThemeSession(page, { themeId });
      await page.goto('/');
      await waitForShadowMount(page);
      // Wait for media API to resolve so the gallery shell is stable
      await expect(page.getByRole('button', { name: 'Admin menu' })).toBeVisible();
      // Disable animations for a stable snapshot
      await page.addStyleTag({ content: '*, *::before, *::after { animation-duration: 0ms !important; transition-duration: 0ms !important; }' });
      await expect(page).toHaveScreenshot(`gallery-shell-${themeId}.png`, { maxDiffPixelRatio: 0 });
    });

    test(`display settings dialog — ${themeId}`, async ({ page }) => {
      await installThemeSession(page, { themeId });
      await page.goto('/');
      await waitForShadowMount(page);
      await expect(page.getByRole('button', { name: 'Admin menu' })).toBeVisible();
      await page.addStyleTag({ content: '*, *::before, *::after { animation-duration: 0ms !important; transition-duration: 0ms !important; }' });
      await openDisplaySettings(page);
      await expect(page).toHaveScreenshot(`display-settings-${themeId}.png`, { maxDiffPixelRatio: 0 });
    });
  }

  test('theme selector dropdown — default-dark', async ({ page }) => {
    await installThemeSession(page, { themeId: 'default-dark' });
    await page.goto('/');
    await waitForShadowMount(page);
    await expect(page.getByRole('button', { name: 'Admin menu' })).toBeVisible();
    await page.addStyleTag({ content: '*, *::before, *::after { animation-duration: 0ms !important; transition-duration: 0ms !important; }' });
    const dialog = await openDisplaySettings(page);
    await dialog.getByRole('combobox', { name: 'Theme' }).click();
    // [P81-B] Exact: the Mantine select drew one of two layouts 3px apart; the framework's differs between
    // runs only by one colour level at rounded corners, which the per-pixel threshold absorbs.
    await expect(page).toHaveScreenshot('theme-selector-open-default-dark.png', { maxDiffPixelRatio: 0 });
  });

  // [P81-A] Framework controls inside locked chrome must take the brand
  // palette too. The capture below compares at 10% and missed it: after the
  // controls moved, the drawer's buttons, switches and fields painted the
  // gallery's tokyo-night while the Mantine parts around them painted the brand.
  test('framework controls in locked chrome take the brand palette', async ({ page }) => {
    await installThemeSession(page, { themeId: 'tokyo-night', applyThemeEverywhere: false });
    await page.goto('/');
    await waitForShadowMount(page);
    await expect(page.getByRole('button', { name: 'Admin menu' })).toBeVisible();
    const dialog = await openDisplaySettings(page);
    const surface = (locator: ReturnType<typeof dialog.getByRole>) =>
      locator.evaluate((el) => getComputedStyle(el).getPropertyValue('--mullion-color-surface').trim().toLowerCase());
    // default-dark is the brand palette; tokyo-night's surface is #24283b.
    expect(await surface(dialog.getByRole('button', { name: 'Cancel' }))).toBe('#102530');
    expect(await surface(dialog.getByRole('switch', { name: /Apply gallery theme/ }))).toBe('#102530');
    expect(await surface(dialog.getByRole('textbox', { name: 'Items Per Page' }))).toBe('#102530');
  });

  // P76-D: every snapshot above is a toggle-ON capture, so the *shipped default*
  // (applyThemeEverywhere false — chrome locked to the Mullion brand while the
  // gallery stays on its own theme) had no visual coverage at all. Tokyo Night
  // is the established non-default fixture, so a regression that leaked the
  // gallery palette into locked chrome shows up here as a whole-dialog diff.
  test('display settings dialog, chrome locked — tokyo-night gallery', async ({ page }) => {
    await installThemeSession(page, { themeId: 'tokyo-night', applyThemeEverywhere: false });
    await page.goto('/');
    await waitForShadowMount(page);
    await expect(page.getByRole('button', { name: 'Admin menu' })).toBeVisible();
    await page.addStyleTag({ content: '*, *::before, *::after { animation-duration: 0ms !important; transition-duration: 0ms !important; }' });
    await openDisplaySettings(page);
    await expect(page).toHaveScreenshot('display-settings-locked-chrome-tokyo-night.png', { maxDiffPixelRatio: 0 });
  });

  // P76-D: a tight-tolerance capture of a single themed control. The whole-page
  // snapshots above ran at maxDiffPixelRatio 0.1 until P81-C, which was ~115k pixels of
  // slack on a 1280x900 page, enough to swallow any change confined to one control.
  // This case is scoped to the control and runs at zero tolerance, so a change
  // to its fill, text, or geometry fails.
  //
  // RETRACTED (P76-H): this comment used to say the capture could not cover
  // `borderStrong` because the controls computed to `border-width: 0px`. That
  // measurement was taken in follow mode only — BASE_SETTINGS below sets
  // `applyThemeEverywhere: true`, the opposite of the shipped default — and
  // follow mode was itself the bug. In the shipped default the border is
  // painted (`1px solid #648284`), and this capture does cover it.
  //
  // The tolerance point above still stands, and is why this case exists: the
  // six whole-page `display-settings-*` captures did not move when the border
  // was restored.
  //
  // P76-I: the control is captured at REST. Focus state is not covered by any
  // snapshot — which is how text inputs and selects came to have no focus
  // indicator at all without a baseline noticing. That is guarded by unit
  // tests in src/themes/__tests__/adapter.test.ts instead, because the fix
  // lives in `vars` (CSS custom properties) where a config-level assertion can
  // actually see it.
  test('themed control — tight tolerance', async ({ page }) => {
    await installThemeSession(page, { themeId: 'default-dark' });
    await page.goto('/');
    await waitForShadowMount(page);
    await expect(page.getByRole('button', { name: 'Admin menu' })).toBeVisible();
    await page.addStyleTag({ content: '*, *::before, *::after { animation-duration: 0ms !important; transition-duration: 0ms !important; }' });
    const dialog = await openDisplaySettings(page);
    const combobox = dialog.getByRole('combobox', { name: 'Theme' });
    await expect(combobox).toBeVisible();
    // P81-A: the field's row, since the framework trigger sits inside the row's border.
    const control = combobox.locator('xpath=ancestor::*[contains(@class, "mullion-field-control")][1]');
    // Keep focus off it: a focused input swaps its colours for the primary
    // stroke, which would make this capture a focus-ring test instead.
    await expect(control).toHaveScreenshot('themed-control-tight-default-dark.png', {
      maxDiffPixelRatio: 0,
      maxDiffPixels: 0,
    });
  });

  test('theme selector dropdown — default-light', async ({ page }) => {
    await installThemeSession(page, { themeId: 'default-light' });
    await page.goto('/');
    await waitForShadowMount(page);
    await expect(page.getByRole('button', { name: 'Admin menu' })).toBeVisible();
    await page.addStyleTag({ content: '*, *::before, *::after { animation-duration: 0ms !important; transition-duration: 0ms !important; }' });
    const dialog = await openDisplaySettings(page);
    await dialog.getByRole('combobox', { name: 'Theme' }).click();
    // [P81-B] Exact: the Mantine select drew one of two layouts 3px apart; the framework's differs between
    // runs only by one colour level at rounded corners, which the per-pixel threshold absorbs.
    await expect(page).toHaveScreenshot('theme-selector-open-default-light.png', { maxDiffPixelRatio: 0 });
  });
});

// [P81-A] The campaign viewer, by the designer's answers of 2026-10-26: an
// admin's "Edit campaign" sits on the title's meta line and returns focus when
// the editor closes; the cover gear clears the company badge by at least `xs`;
// each 22px gear has a 24px target; the close button is black at 0.60, 0.75 on hover.
const COVER = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='400' height='240'><rect width='400' height='240' fill='%23557799'/></svg>";

test.describe('campaign viewer', () => {
  test.use({ viewport: { width: 1280, height: 860 } });

  async function openViewer(page: Page) {
    await installThemeSession(page, { themeId: 'default-light' });
    const campaign = {
      id: '101', companyId: 'acme', title: 'Harbour at dusk', description: 'A campaign with a photo',
      // [P81-B] A cover that loads: with none, the viewer now drops its photo band and its photo-control close
      // (designer, 2026-11-05), and these checks are of the affordances over a photo. The old fallback filled it.
      thumbnail: '', coverImage: COVER, status: 'active', visibility: 'public', tags: ['coast'],
      createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z',
    };
    await page.route('**/wp-json/mullion-gallery/v1/campaigns**', (r) =>
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ items: [campaign], mediaByCampaign: { '101': [] } }) }),
    );
    await page.goto('/');
    await waitForShadowMount(page);
    await page.getByRole('button', { name: /Open campaign Harbour at dusk/ }).click();
    const viewer = page.getByRole('dialog', { name: /Harbour at dusk/ });
    await expect(viewer).toBeVisible();
    await page.waitForTimeout(400);
    return viewer;
  }

  test('the admin affordances follow the designer', async ({ page }) => {
    const viewer = await openViewer(page);

    const edit = viewer.getByRole('button', { name: 'Edit campaign' });
    const date = viewer.getByText(/2025|2026/).first();
    const [editBox, dateBox] = [(await edit.boundingBox())!, (await date.boundingBox())!];
    expect.soft(Math.abs(editBox.y + editBox.height / 2 - (dateBox.y + dateBox.height / 2)), 'on the meta line').toBeLessThan(12);

    const gears = viewer.getByRole('button', { name: 'Edit settings' });
    const coverGear = (await gears.first().boundingBox())!;
    const badge = (await viewer.getByText('ACME', { exact: false }).first().boundingBox())!;
    const overlapsBadge = coverGear.x < badge.x + badge.width && coverGear.x + coverGear.width > badge.x
      && coverGear.y < badge.y + badge.height && coverGear.y + coverGear.height > badge.y;
    expect.soft(overlapsBadge, 'the cover gear clears the badge').toBe(false);
    const gap = Math.max(coverGear.x - (badge.x + badge.width), badge.x - (coverGear.x + coverGear.width), coverGear.y - (badge.y + badge.height));
    expect.soft(gap, 'by at least xs').toBeGreaterThanOrEqual(10);
    expect.soft(coverGear.width, 'a 22px gear').toBeCloseTo(22, 0);
    const hits = await page.evaluate(({ x, y }) => {
      const deep = (px: number, py: number) => {
        let el: Element | null = document.elementFromPoint(px, py);
        while (el?.shadowRoot) {
          const inner = el.shadowRoot.elementFromPoint(px, py);
          if (!inner || inner === el) break;
          el = inner;
        }
        return el?.closest('button')?.getAttribute('aria-label') ?? null;
      };
      return { left: deep(x - 0.5, y), right: deep(x + 22.5, y) };
    }, { x: coverGear.x, y: coverGear.y + coverGear.height / 2 });
    expect.soft(hits, 'a 24px target around the 22px gear').toEqual({ left: 'Edit settings', right: 'Edit settings' });

    const close = viewer.getByRole('button', { name: 'Close campaign viewer' });
    const ground = () => close.evaluate((el) => getComputedStyle(el).backgroundColor);
    expect.soft(await ground(), 'black at 0.60').toBe('rgba(0, 0, 0, 0.6)');
    await close.hover();
    await expect.poll(ground, { message: 'hover steps to 0.75' }).toBe('rgba(0, 0, 0, 0.75)');

    await edit.click();
    await expect(page.getByRole('dialog', { name: /Edit Campaign/i })).toBeVisible();
  });

  // [P81-A] A dialog makes the page behind it inert, so nothing behind it may paint above its backdrop.
  // The floating Admin button sat at z-index 9999 and did.
  test('the floating Admin button sits over the page and under an open dialog', async ({ page }) => {
    const hitAt = (box: { x: number; y: number; width: number; height: number }) =>
      page.evaluate(({ x, y }) => {
        let el: Element | null = document.elementFromPoint(x, y);
        while (el?.shadowRoot) {
          const inner = el.shadowRoot.elementFromPoint(x, y);
          if (!inner || inner === el) break;
          el = inner;
        }
        return el?.closest('button')?.getAttribute('aria-label') ?? el?.className ?? null;
      }, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
    const viewer = await openViewer(page);
    // By attribute: the open dialog hides it from the accessibility tree, which is the point.
    const admin = page.locator('button[aria-label="Admin menu"]');
    const box = (await admin.boundingBox())!;
    expect(await hitAt(box), 'the Admin button painted above the backdrop').not.toBe('Admin menu');
    await viewer.getByRole('button', { name: 'Close campaign viewer' }).click();
    await expect(viewer).toBeHidden();
    await expect.poll(() => hitAt(box), { message: 'the Admin button sank under the page' }).toBe('Admin menu');
  });

  // Mantine closed every open modal on Escape; a framework dialog closes only the top one (designer, 2026-10-26).
  test('Escape closes only the editor, and focus returns to Edit campaign', async ({ page }) => {
    const viewer = await openViewer(page);
    const edit = viewer.getByRole('button', { name: 'Edit campaign' });
    await edit.click();
    const editor = page.getByRole('dialog', { name: /Edit Campaign/i });
    await expect(editor).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(editor).toBeHidden();
    await expect(viewer, 'one Escape closed the viewer under the editor too').toBeVisible();
    await expect(edit).toBeFocused();
  });
});
