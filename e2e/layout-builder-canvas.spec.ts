/**
 * The Layout Builder's canvas (P81-A; designer, 2026-11-03, the builder pass's first item).
 *
 * At 1440 wide each side panel took about 480px and left the canvas a third of
 * the screen; the artboard opened at 100%, so only its middle third showed and
 * a new slot at X 0 sat off the left edge; the footer's single centred row
 * overflowed and hid its left end. These checks hold the fixes.
 */

import { test, expect, type Page } from '@playwright/test';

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

async function openBuilder(page: Page) {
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
  await page.getByRole('button', { name: 'Admin Panel' }).click();
  await page.getByRole('tab', { name: 'Layouts' }).click();
  await page.getByRole('button', { name: 'New Layout' }).click();
  const artboard = page.getByRole('application', { name: 'Layout canvas' });
  await expect(artboard).toBeVisible({ timeout: 120_000 });
  return artboard;
}

/** The canvas's visible area: the box that clips the artboard. */
const viewOf = (page: Page) =>
  page.getByRole('application', { name: 'Layout canvas' }).evaluate((el) => {
    let n: Element | null = el.parentElement;
    while (n && getComputedStyle(n).overflow === 'visible') n = n.parentElement;
    const r = n!.getBoundingClientRect();
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width };
  });

const inside = (inner: { x: number; y: number; width: number; height: number }, outer: { left: number; top: number; right: number; bottom: number }) =>
  inner.x >= outer.left - 1 && inner.y >= outer.top - 1 && inner.x + inner.width <= outer.right + 1 && inner.y + inner.height <= outer.bottom + 1;

test.describe('the Layout Builder canvas at 1440 wide', () => {
  test.setTimeout(180_000);
  test.use({ viewport: { width: 1440, height: 900 } });

  test('the canvas takes most of the width, and the artboard opens fitted to it', async ({ page }) => {
    const artboard = await openBuilder(page);
    const view = await viewOf(page);
    // Side panels start at 320px each, so the canvas gets about 800px rather than 480.
    expect(view.width).toBeGreaterThan(740);
    await expect.poll(async () => inside((await artboard.boundingBox())!, view), { message: 'the artboard does not fit its view' }).toBe(true);
  });

  test('a new slot shows, and selecting one from the Layers panel brings it into view', async ({ page }) => {
    await openBuilder(page);
    await page.getByRole('button', { name: 'Add Slot' }).last().click();
    const slot = page.getByRole('img', { name: /^Slot 1:/ });
    await expect(slot).toBeVisible();
    const view = await viewOf(page);
    expect(inside((await slot.boundingBox())!, view), 'the new slot is outside the canvas view').toBe(true);

    // At 100% the artboard is wider than its view and the slot at X 0 is off its left edge.
    await page.getByRole('button', { name: /^Zoom \d+%, click to reset$/ }).click();
    await expect.poll(async () => inside((await slot.boundingBox())!, view)).toBe(false);
    // The slot is still selected: choosing it again from the Layers panel must still reveal it.
    // Dockview's tabs are not exposed as tabs: a finding for the builder batch.
    await page.locator('.dv-tab', { hasText: 'Layers' }).click();
    await page.locator('[data-layer-id]').first().click();
    await expect.poll(async () => inside((await slot.boundingBox())!, view), { message: 'selecting the slot did not bring it into view' }).toBe(true);
  });

  test('the slot properties fit the 320px panel', async ({ page }) => {
    // At 320px the Size row's H field and the Border row's colour field ran past the panel's edge.
    await openBuilder(page);
    await page.getByRole('button', { name: 'Add Slot' }).last().click();
    const name = page.getByRole('textbox', { name: 'Name' });
    await expect(name).toBeVisible();
    const over = await name.evaluate((el) => {
      // The Properties panel is the rightmost, so its edge is the screen's.
      const edge = innerWidth;
      const root = el.getRootNode() as ShadowRoot | Document;
      return [...root.querySelectorAll('input, button, [role="combobox"]')]
        .filter((c) => c.getAttribute('aria-hidden') !== 'true' && c.getBoundingClientRect().width > 1)
        .filter((c) => c.getBoundingClientRect().right > edge + 1)
        .map((c) => c.getAttribute('aria-label') ?? c.tagName);
    });
    expect(over, 'controls past the properties panel\'s edge').toEqual([]);
  });

  test('the canvas footer never hides a control', async ({ page }) => {
    await openBuilder(page);
    const grid = page.getByRole('switch', { name: 'Toggle grid overlay' });
    const clipped = await grid.evaluate((el) => {
      // The footer: the nearest box holding both the grid switch and the zoom readout.
      let footer: Element | null = el;
      while (footer && !footer.querySelector('[aria-label^="Zoom "]')) footer = footer.parentElement;
      // The footer can be wider than the panel; what clips it is the nearest box that hides overflow.
      let clip: Element | null = footer!;
      while (clip && getComputedStyle(clip).overflow === 'visible') clip = clip.parentElement;
      const outer = footer!.getBoundingClientRect();
      const panel = clip!.getBoundingClientRect();
      const box = { left: Math.max(outer.left, panel.left), right: Math.min(outer.right, panel.right) };
      const controls = [...footer!.querySelectorAll('button, input, [role="switch"], [role="radio"], [role="slider"]')];
      return controls
        .map((c) => ({ c, r: c.getBoundingClientRect() }))
        // Skip the 1px inputs a switch or segmented control hides behind its visible box.
        .filter(({ c, r }) => r.width > 1 && c.getAttribute('aria-hidden') !== 'true')
        .filter(({ r }) => r.left < box.left - 1 || r.right > box.right + 1)
        .map(({ c }) => c.getAttribute('aria-label') ?? c.textContent?.trim() ?? c.tagName);
    });
    expect(clipped, 'footer controls outside the footer').toEqual([]);
  });
});
