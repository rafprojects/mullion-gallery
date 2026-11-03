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

export async function openBuilder(page: Page) {
  await page.addInitScript(() => {
    const g = window as Window & { __MULLION_AUTH_PROVIDER__?: string; __MULLION_API_BASE__?: string; __MULLION_CONFIG__?: Record<string, unknown> };
    g.__MULLION_AUTH_PROVIDER__ = 'wp-jwt';
    g.__MULLION_API_BASE__ = 'http://127.0.0.1:5173';
    g.__MULLION_CONFIG__ = { enableJwt: true, restNonce: 'n' };
    localStorage.setItem('mullion_access_token', 'fake-token');
    localStorage.setItem('mullion_user', JSON.stringify({ id: '1', email: 'admin@example.com', role: 'admin' }));
  });
  const json = (body: unknown) => (route: { fulfill: (r: { status: number; contentType: string; body: string }) => Promise<void> }) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  await page.route('**/wp-json/jwt-auth/v1/token/validate', json({}));
  await page.route('**/wp-json/mullion-gallery/v1/permissions', json({ campaignIds: ['101'], isAdmin: true }));
  await page.route('**/wp-json/mullion-gallery/v1/settings', json({ theme: 'default-dark', authBarDisplayMode: 'floating' }));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns**', json({ items: [campaign], mediaByCampaign: { '101': [] } }));
  await page.route('**/wp-json/mullion-gallery/v1/**layout-templates**', json([]));
  await page.route('**/wp-json/mullion-gallery/v1/**assets**', json([]));
  await page.goto('/');
  await page.getByRole('button', { name: 'Admin menu' }).click();
  await page.getByRole('menuitem', { name: 'Admin Panel' }).click();
  await page.getByRole('tab', { name: 'Layouts' }).click();
  await page.getByRole('button', { name: 'New Layout' }).click();
  const artboard = page.getByRole('application', { name: 'Layout canvas' });
  await expect(artboard).toBeVisible({ timeout: 120_000 });
  return artboard;
}
