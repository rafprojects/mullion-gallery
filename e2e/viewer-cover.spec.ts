/**
 * P81-B: the campaign viewer's cover gives its title and date the theme's own ground.
 *
 * Designer, 2026-11-03: a colour override applies only where the ground is the
 * gallery's theme. Measured before this change, the cover's fade let 20 to 31%
 * of the photo show under the title's line and 7 to 15% under the date's, so
 * the text sat over a photo. The fade now ends above the title. Measured on
 * pixels, with the text made transparent, over the photo that differs most
 * from each theme's surface.
 */

import { test, expect, type Page } from '@playwright/test';

const solidPhoto = (fill: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="100%" height="100%" fill="${fill}"/></svg>`;

async function openViewer(page: Page, theme: string, photoFill: string) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript((id) => {
    const g = window as Window & Record<string, unknown>;
    g.__MULLION_AUTH_PROVIDER__ = 'wp-jwt';
    g.__MULLION_API_BASE__ = 'http://127.0.0.1:5173';
    g.__MULLION_CONFIG__ = { enableJwt: true, restNonce: 'n' };
    localStorage.setItem('mullion-theme-id', id);
  }, theme);
  const json = (body: unknown) => (route: { fulfill: (r: { status: number; contentType: string; body: string }) => Promise<void> }) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  const campaign = {
    id: '101', companyId: 'acme', title: 'Harbour at dusk', description: 'd',
    thumbnail: 'https://example.com/photo.svg', coverImage: 'https://example.com/photo.svg',
    status: 'active', visibility: 'public', tags: ['harbour'], createdAt: '2026-01-02T12:00:00.000Z', updatedAt: '2026-01-02T12:00:00.000Z',
  };
  await page.route('**/wp-json/mullion-gallery/v1/settings', json({ theme, authBarDisplayMode: 'floating' }));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns', json({ items: [campaign] }));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns?**', json({ items: [campaign] }));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns/101/media', json([]));
  await page.route('https://example.com/**', (route) => route.fulfill({ status: 200, contentType: 'image/svg+xml', body: solidPhoto(photoFill) }));
  await page.goto('/');
  await page.getByRole('button', { name: 'Open campaign Harbour at dusk' }).click();
  const title = page.getByRole('heading', { name: 'Harbour at dusk', level: 2 });
  await expect(title).toBeVisible();
  return title;
}

/** The largest difference, in 8-bit levels on any channel, between the ground under an element and a colour. */
async function groundDifference(page: Page, box: { x: number; y: number; width: number; height: number }, hex: string) {
  const png = await page.screenshot({ clip: box });
  return page.evaluate(async ({ data, hex: h }) => {
    const img = new Image();
    img.src = `data:image/png;base64,${data}`;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    const px = ctx.getImageData(0, 0, img.width, img.height).data;
    const want = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    let max = 0;
    for (let i = 0; i < px.length; i += 4) {
      for (let c = 0; c < 3; c += 1) max = Math.max(max, Math.abs(px[i + c]! - want[c]!));
    }
    return max;
  }, { data: png.toString('base64'), hex });
}

for (const [theme, photo] of [['default-light', '#000000'], ['default-dark', '#ffffff']] as const) {
  test(`the cover's title and date sit on solid surface, over a ${photo} photo on ${theme}`, async ({ page }) => {
    const title = await openViewer(page, theme, photo);
    const date = page.getByText(/^January 2, 2026$/);
    const { surface, boxes } = await title.evaluate((h) => {
      const cover = h.parentElement!.parentElement!;
      const dateEl = Array.from(cover.querySelectorAll('p')).find((p) => /^January 2, 2026$/.test(p.textContent ?? ''))!;
      for (const el of [h, dateEl]) (el as HTMLElement).style.color = 'transparent';
      const box = (el: Element) => {
        const r = el.getBoundingClientRect();
        return { x: r.x, y: r.y, width: r.width, height: r.height };
      };
      return { surface: getComputedStyle(cover).getPropertyValue('--mullion-color-surface').trim(), boxes: [box(h), box(dateEl)] };
    });
    await expect(date).toBeVisible();
    expect(surface, 'the theme gives surface as a hex').toMatch(/^#[0-9a-f]{6}$/i);
    for (const [index, box] of boxes.entries()) {
      expect(await groundDifference(page, box, surface), `${index === 0 ? 'the title' : 'the date'}'s ground differs from surface`).toBeLessThanOrEqual(2);
    }
  });
}
