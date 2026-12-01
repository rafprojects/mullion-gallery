/**
 * Opens the Layout Builder on a new layout, with the REST routes stubbed: one
 * admin, one campaign with no media, no saved layouts and no assets.
 */

import { expect, type Page } from '@playwright/test';

const campaign = {
  id: '101',
  companyId: 'acme',
  title: 'Harbour at dusk',
  description: 'Three photos',
  thumbnail: '',
  coverImage: '',
  status: 'active',
  visibility: 'public',
  tags: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
};

/**
 * Opens the builder; `media` gives the campaign media whose files answer 404, as a file deleted from the library would.
 * `settings` overrides the stored settings, such as `{ theme: 'default-light', applyThemeEverywhere: true }`, and
 * `assets` fills the asset library.
 */
export async function openBuilder(
  page: Page,
  {
    media = [] as Record<string, unknown>[],
    pro = false,
    settings = {} as Record<string, unknown>,
    assets = [] as Record<string, unknown>[],
  } = {},
) {
  const theme = typeof settings.theme === 'string' ? settings.theme : undefined;
  await page.addInitScript(([isPro, themeId]) => {
    const g = window as Window & { __MULLION_AUTH_PROVIDER__?: string; __MULLION_API_BASE__?: string; __MULLION_CONFIG__?: Record<string, unknown>; __mullionThemeId?: string };
    g.__MULLION_AUTH_PROVIDER__ = 'wp-jwt';
    g.__MULLION_API_BASE__ = 'http://127.0.0.1:5173';
    // A Pro licence opens the Pro-only parts, such as text layers.
    g.__MULLION_CONFIG__ = { enableJwt: true, restNonce: 'n', ...(isPro ? { license: { isPro: true } } : {}) };
    localStorage.setItem('mullion_access_token', 'fake-token');
    localStorage.setItem('mullion_user', JSON.stringify({ id: '1', email: 'admin@example.com', role: 'admin' }));
    // The page starts on the theme WordPress injects, as the plugin does.
    if (themeId) g.__mullionThemeId = themeId;
  }, [pro, theme] as const);
  const json = (body: unknown) => (route: { fulfill: (r: { status: number; contentType: string; body: string }) => Promise<void> }) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  await page.route('**/wp-json/jwt-auth/v1/token/validate', json({}));
  await page.route('**/wp-json/mullion-gallery/v1/permissions', json({ campaignIds: ['101'], isAdmin: true }));
  await page.route('**/wp-json/mullion-gallery/v1/settings', json({ theme: 'default-dark', authBarDisplayMode: 'floating', ...settings }));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns**', json({ items: [campaign], mediaByCampaign: { '101': media } }));
  // After the list's route, so it wins: the media panel asks for a campaign's media on its own.
  await page.route('**/wp-json/mullion-gallery/v1/campaigns/101/media', json(media));
  await page.route('https://example.com/**', (route) => route.fulfill({ status: 404, body: '' }));
  await page.route('**/wp-json/mullion-gallery/v1/**layout-templates**', json([]));
  await page.route('**/wp-json/mullion-gallery/v1/**assets**', json([]));
  await page.route('**/wp-json/mullion-gallery/v1/admin/asset-library**', json(assets));
  await page.goto('/');
  await page.getByRole('button', { name: 'Admin menu' }).click();
  await page.getByRole('menuitem', { name: 'Admin Panel' }).click();
  await page.getByRole('tab', { name: 'Layouts' }).click();
  await page.getByRole('button', { name: 'New Layout' }).click();
  const artboard = page.getByRole('application', { name: 'Layout canvas' });
  await expect(artboard).toBeVisible({ timeout: 120_000 });
  if (media.length > 0) {
    // A new layout opens with no campaign since P81-L, so the media is chosen as a person would, in the Media panel.
    await page.locator('.dv-tab', { hasText: 'Media' }).click();
    await page.getByRole('combobox', { name: 'Select campaign for media' }).click();
    await page.getByRole('option', { name: campaign.title }).click();
  }
  return artboard;
}

/** The canvas zoom its readout shows, once it stops moving: a zoom step animates, so the readout trails a key. */
export async function settledZoom(page: Page): Promise<number> {
  const zoom = page.getByRole('button', { name: /^\d+%, reset zoom to 100%$/ });
  const read = async () => Number((await zoom.getAttribute('aria-label'))!.match(/\d+/)![0]);
  let last = await read();
  // The poll's first read comes at once, so the first comparison would always agree without this.
  await page.waitForTimeout(200);
  await expect.poll(async () => {
    const now = await read();
    const same = now === last;
    last = now;
    return same;
  }, { intervals: [200] }).toBe(true);
  return last;
}

/** Steps the zoom with a key until `done` holds for the settled zoom, at most twelve steps. */
export async function zoomUntil(page: Page, key: '-' | '=', done: (zoom: number) => boolean): Promise<number> {
  let zoom = await settledZoom(page);
  for (let i = 0; i < 12 && !done(zoom); i += 1) {
    await page.keyboard.press(key);
    zoom = await settledZoom(page);
  }
  return zoom;
}

/**
 * Adds `count` slots to an empty layout: Add Layer, then N for each of the rest. Add Layer leaves focus in the new slot's
 * Name field (P81-B), where N would be typed, so the rest are added with focus on the header's Undo button.
 */
export async function addSlots(page: Page, count: number) {
  await page.getByRole('button', { name: 'Add Layer' }).last().click();
  await expect(page.getByRole('img', { name: /^Layer 1:/ })).toBeAttached();
  await page.locator('[data-lb-header]').getByRole('button', { name: 'Undo' }).focus();
  for (let i = 2; i <= count; i++) {
    await page.keyboard.press('n');
    await expect(page.getByRole('img', { name: new RegExp(`^Layer ${i}:`) })).toBeAttached();
  }
}
