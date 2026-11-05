/**
 * The gallery's Tab order follows its reading order (WCAG 2.4.3; P81-B, the carried row "Gallery"). P80-A's manual
 * pass found forward Tab moving backwards across the header: the Typography icon, then Access Mode to its left, then
 * the filters further left. The header was rebuilt in P81 and measured in order; this keeps it so.
 */

import { test, expect, type Page } from '@playwright/test';

const json = (body: unknown) => (route: { fulfill: (r: { status: number; contentType: string; body: string }) => Promise<void> }) =>
  route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
const campaign = (id: string, title: string) => ({
  id, companyId: 'acme', title, description: 'Harbour photos', thumbnail: '', coverImage: '', status: 'active',
  visibility: 'public', tags: ['harbour'], createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-02T00:00:00Z',
});

async function openGallery(page: Page, admin: boolean) {
  await page.addInitScript((asAdmin) => {
    const g = window as Window & Record<string, unknown>;
    g.__MULLION_AUTH_PROVIDER__ = 'wp-jwt';
    g.__MULLION_API_BASE__ = location.origin;
    g.__MULLION_CONFIG__ = { enableJwt: true };
    if (asAdmin) {
      localStorage.setItem('mullion_access_token', 'fake-token');
      localStorage.setItem('mullion_user', JSON.stringify({ id: '1', email: 'admin@example.com', role: 'admin' }));
    }
  }, admin);
  await page.route('**/wp-json/jwt-auth/v1/token/validate', json({}));
  await page.route('**/wp-json/mullion-gallery/v1/permissions', json({ campaignIds: ['1', '2'], isAdmin: admin }));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns**', json({ items: [campaign('1', 'Harbour'), campaign('2', 'Old town')] }));
  await page.goto('/');
  await page.getByRole('button', { name: 'Open campaign Harbour' }).waitFor();
}

/** Each Tab stop's box, from the page's first stop up to the first campaign card. */
async function tabStops(page: Page) {
  const stops: { name: string; top: number; bottom: number; left: number }[] = [];
  for (let i = 0; i < 12; i += 1) {
    await page.keyboard.press('Tab');
    const stop = await page.evaluate(() => {
      let el: Element | null = document.activeElement;
      while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
      if (!el || el === document.body) return null;
      const r = el.getBoundingClientRect();
      const name = el.getAttribute('aria-label') ?? el.closest('label')?.textContent?.trim() ?? el.textContent?.trim() ?? '';
      return { name, top: r.top, bottom: r.bottom, left: r.left };
    });
    if (!stop) continue;
    stops.push(stop);
    if (stop.name.startsWith('Open campaign')) break;
  }
  return stops;
}

for (const admin of [false, true]) {
  for (const width of [1280, 390]) {
    test(`forward Tab follows the reading order (${admin ? 'admin' : 'visitor'}, ${width}px)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await openGallery(page, admin);
      const stops = await tabStops(page);
      expect(stops.at(-1)?.name, 'Tab reached the first campaign').toBe('Open campaign Harbour');
      expect(stops.map((s) => s.name)).toContain('Search campaigns by title, description, or tags');
      for (let i = 1; i < stops.length; i += 1) {
        const [before, next] = [stops[i - 1]!, stops[i]!];
        // On one line when their boxes overlap vertically; then the next stop is to the right. Otherwise it is below.
        const sameLine = next.top < before.bottom && before.top < next.bottom;
        const label = `"${before.name}" then "${next.name}"`;
        if (sameLine) expect(next.left, label).toBeGreaterThan(before.left);
        else expect(next.top, label).toBeGreaterThanOrEqual(before.bottom - 1);
      }
    });
  }
}
