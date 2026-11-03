/**
 * P81-B: the Admin panel batch.
 *
 * The campaign table's rows take the campaign viewer's form (Edit plus a More
 * actions menu, designer 2026-11-03), and the Media tab's toolbar controls keep
 * their whole focus ring, which standing rule 8 asks of every control: three of
 * them sat flush with a box that clips (designer, live Admin Panel, 2026-09-14).
 */

import { test, expect, type Locator, type Page, type Route } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const json = (body: unknown, status = 200) => (route: Route) =>
  route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

const campaign = (id: string, title: string, status = 'active') => ({
  id, companyId: 'acme', title, description: `About ${title}`,
  thumbnail: 'https://example.com/thumb.jpg', coverImage: 'https://example.com/cover.jpg',
  status, visibility: 'private', tags: ['harbour'], createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z',
});

const photo = (id: string, order: number) => ({
  id, type: 'image', source: 'upload', provider: 'wordpress', url: `https://example.com/${id}.jpg`,
  thumbnail: `https://example.com/${id}.jpg`, caption: `Photo ${id}`, order,
});

async function openAdminPanel(page: Page) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript(() => {
    const g = window as Window & Record<string, unknown>;
    g.__MULLION_AUTH_PROVIDER__ = 'wp-jwt';
    g.__MULLION_API_BASE__ = 'http://localhost:5173';
    g.__MULLION_CONFIG__ = { enableJwt: true };
    localStorage.setItem('mullion_access_token', 'fake-token');
    localStorage.setItem('mullion_user', JSON.stringify({ id: '1', email: 'admin@example.com', role: 'admin' }));
  });
  const campaigns = { items: [campaign('101', 'Harbour at dusk'), campaign('102', 'Old town'), campaign('103', 'Winter coast', 'archived')] };
  await page.route('**/wp-json/jwt-auth/v1/token/validate', json({}));
  await page.route('**/wp-json/mullion-gallery/v1/permissions', json({ campaignIds: ['101', '102', '103'], isAdmin: true }));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns', json(campaigns));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns?**', json(campaigns));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns/*/media', json([photo('m1', 1), photo('m2', 2)]));
  await page.goto('/');
  await page.getByRole('button', { name: 'Admin menu' }).click();
  await page.getByRole('menuitem', { name: 'Admin Panel' }).click();
}

/** How far a focused control's ring reaches past each box that clips it, across shadow boundaries. */
function ringCut(control: Locator) {
  return control.evaluate((focused) => {
    // A field draws its ring on its control row, a parent of the focused input.
    let el: Element = focused;
    for (let n: Element | null = focused, i = 0; n && i < 3; n = n.parentElement, i++) {
      if (getComputedStyle(n).outlineStyle !== 'none') { el = n; break; }
    }
    const cs = getComputedStyle(el);
    const halo = Math.max(0, ...Array.from(cs.boxShadow.matchAll(/(-?\d+(?:\.\d+)?)px(?=\s*(?:,|$))/g), (m) => Number(m[1])));
    const outline = cs.outlineStyle === 'none' ? 0 : parseFloat(cs.outlineOffset) + parseFloat(cs.outlineWidth);
    const reach = Math.max(outline, halo);
    const box = el.getBoundingClientRect();
    const cut: string[] = [];
    let n: Element | null = el;
    while (n) {
      const next: Element | null = n.parentElement ?? ((n.getRootNode() as ShadowRoot).host ?? null);
      n = next;
      if (!n || n === document.body || n === document.documentElement) break;
      const s = getComputedStyle(n);
      if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
      const clip = n.getBoundingClientRect();
      const sides = {
        left: clip.left - (box.left - reach),
        right: box.right + reach - clip.right,
        top: clip.top - (box.top - reach),
        bottom: box.bottom + reach - clip.bottom,
      };
      for (const [side, px] of Object.entries(sides)) if (px > 0.5) cut.push(`${side} ${px.toFixed(1)}px`);
    }
    return { reach, cut };
  });
}

test('each campaign row offers Edit and a More actions menu, on one line', async ({ page }) => {
  await openAdminPanel(page);
  const table = page.getByRole('table', { name: 'Campaign list' });
  const row = table.getByRole('row').filter({ hasText: 'Harbour at dusk' });
  await expect(row).toBeVisible();
  await expect(row.getByRole('button')).toHaveText(['Edit', '']);
  await expect(row.getByRole('button', { name: 'More actions for Harbour at dusk' })).toBeVisible();
  const archived = table.getByRole('row').filter({ hasText: 'Winter coast' });
  await expect(archived.locator('[data-variant="filled"]')).toHaveCount(0);

  // Designer: rows went from about 135px to one line.
  const heights = await table.locator('tbody tr').evaluateAll((rows) => rows.map((r) => r.getBoundingClientRect().height));
  for (const h of heights) expect(h, 'a row is one line of controls').toBeLessThan(80);

  await archived.getByRole('button', { name: 'More actions for Winter coast' }).click();
  const menu = page.getByRole('menu');
  await expect(menu.getByRole('menuitem')).toHaveText([
    'Add media', 'Clone', 'Export as ZIP (includes media)', 'Export as JSON (data only)', 'Restore', 'Delete',
  ]);
  const results = await new AxeBuilder({ page })
    .exclude({ fromShadowDom: ['#root', '[data-base-ui-focus-guard]'] })
    .exclude({ fromShadowDom: ['[data-mullion-overlay-root]', '[data-base-ui-focus-guard]'] })
    .analyze();
  const reached = [...results.passes, ...results.violations].flatMap((r) => r.nodes).some((n) => n.html.includes('More actions for Harbour'));
  expect(reached, 'axe reached the table').toBe(true);
  expect(results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => v.id)).toEqual([]);
  await page.keyboard.press('Escape');

  await row.getByRole('button', { name: 'Edit Harbour at dusk' }).click();
  await expect(page.getByRole('dialog', { name: 'Edit Campaign', exact: true })).toBeVisible();
});

test('the Media tab\'s toolbar controls keep their whole focus ring, at every width', async ({ page }) => {
  await openAdminPanel(page);
  await page.getByRole('tab', { name: 'Media' }).click();
  const addMedia = page.getByRole('button', { name: 'Add Media' });
  await expect(addMedia).toBeVisible();
  // Which control meets the clipping edge depends on how the toolbar wraps.
  for (const width of [1440, 1280, 1024, 900]) {
    await page.setViewportSize({ width, height: 900 });
    for (const control of [
      page.getByRole('button', { name: 'Rescan Types' }),
      page.getByRole('combobox', { name: 'Media sort mode' }),
      addMedia,
    ]) {
      await control.focus();
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      await expect(control).toBeFocused();
      const { reach, cut } = await ringCut(control);
      expect(reach, 'the ring was found').toBeGreaterThan(0);
      const name = (await control.getAttribute('aria-label')) ?? (await control.textContent());
      expect.soft(cut, `${name}'s ring is cut at ${width}px`).toEqual([]);
    }
  }
});
