/**
 * An image takes a radius only when it is given one, or when it fills a rounded container edge to edge (P81-B; the
 * carried row "An image takes its ancestor's radius"). The framework's `Image` read `--mullion-radius`, which inherits,
 * so the viewer's carousel slides took the dialog's 16px and the library picker's thumbnails their card's 4px.
 */

import { test, expect, type Page } from '@playwright/test';

const COVER = '#c0392b';
const json = (body: unknown) => (route: { fulfill: (r: { status: number; contentType: string; body: string }) => Promise<void> }) =>
  route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
const svg = (fill: string, w: number, h: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="${fill}"/></svg>`;
const photo = (id: string, order: number) => ({
  id, type: 'image', source: 'upload', provider: 'wordpress', url: `https://example.com/${id}.svg`,
  thumbnail: `https://example.com/${id}.svg`, caption: `Photo ${id}`, order,
});
const media = [photo('m1', 1), photo('m2', 2)];
const campaign = {
  id: '101', companyId: 'acme', title: 'Harbour at dusk', description: 'Harbour photos',
  thumbnail: 'https://example.com/cover.svg', coverImage: 'https://example.com/cover.svg', status: 'active',
  visibility: 'public', tags: [], createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z',
};

async function openGallery(page: Page, settings: Record<string, unknown> = {}) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript(() => {
    const g = window as Window & Record<string, unknown>;
    g.__MULLION_AUTH_PROVIDER__ = 'wp-jwt';
    g.__MULLION_API_BASE__ = location.origin;
    g.__MULLION_CONFIG__ = { enableJwt: true, restNonce: 'n' };
    localStorage.setItem('mullion_access_token', 'fake-token');
    localStorage.setItem('mullion_user', JSON.stringify({ id: '1', email: 'admin@example.com', role: 'admin' }));
  });
  const campaigns = { items: [campaign], mediaByCampaign: { '101': media } };
  await page.route('**/wp-json/jwt-auth/v1/token/validate', json({}));
  await page.route('**/wp-json/mullion-gallery/v1/permissions', json({ campaignIds: ['101'], isAdmin: true }));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns', json(campaigns));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns?**', json(campaigns));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns/*/media', json(media));
  if (Object.keys(settings).length > 0) await page.route('**/wp-json/mullion-gallery/v1/settings', json(settings));
  await page.route('**/wp-json/mullion-gallery/v1/media/library**', json({ items: [photo('l1', 1), photo('l2', 2)], total: 2 }));
  await page.route('https://example.com/cover.svg', (route) =>
    route.fulfill({ status: 200, contentType: 'image/svg+xml', body: svg(COVER, 1600, 900) }));
  await page.route('https://example.com/m*.svg', (route) =>
    route.fulfill({ status: 200, contentType: 'image/svg+xml', body: svg('#2e86c1', 1500, 1000) }));
  await page.route('https://example.com/l*.svg', (route) =>
    route.fulfill({ status: 200, contentType: 'image/svg+xml', body: svg('#2e86c1', 400, 300) }));
  await page.goto('/');
}

/** Each corner's radius as the browser paints it. */
const cornersOf = (el: Element) => {
  const cs = getComputedStyle(el);
  return [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius];
};

/** The red, green and blue of one pixel of the page. */
async function pixel(page: Page, x: number, y: number) {
  const png = await page.screenshot({ clip: { x, y, width: 1, height: 1 } });
  return page.evaluate(async (data) => {
    const img = new Image();
    img.src = `data:image/png;base64,${data}`;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)];
  }, png.toString('base64'));
}

test('the viewer\'s carousel slides are square, and its cover takes the dialog\'s corners from the dialog', async ({ page }) => {
  await openGallery(page);
  await page.getByRole('button', { name: 'Open campaign Harbour at dusk' }).click();
  const viewer = page.getByRole('dialog', { name: /Harbour at dusk/ });
  await expect(viewer.getByRole('region').first()).toBeVisible({ timeout: 10_000 });

  const slides = viewer.getByRole('img', { name: /^Photo m/ });
  await expect(slides).toHaveCount(2);
  for (const slide of await slides.all())
    expect.soft(await slide.evaluate(cornersOf), 'a slide inside the content padding').toEqual(['0px', '0px', '0px', '0px']);

  // The cover fills the dialog's top edge to edge, so the dialog's clip rounds it: its corner pixel is not the photo.
  const cover = viewer.getByRole('img', { name: 'Harbour at dusk' });
  await expect(cover).toHaveJSProperty('complete', true);
  expect.soft(await cover.evaluate(cornersOf)).toEqual(['0px', '0px', '0px', '0px']);
  const dialog = (await viewer.boundingBox())!;
  const red = (rgb: number[]) => rgb[0]! > 150 && rgb[1]! < 90 && rgb[2]! < 90;
  expect(red(await pixel(page, dialog.x + 1, dialog.y + 1)), 'the corner is clipped').toBe(false);
  expect(red(await pixel(page, dialog.x + 40, dialog.y + 1)), 'the photo reaches the top edge').toBe(true);
});

test('the site\'s image radius reaches the viewer\'s slides: at 0 their corners are square', async ({ page }) => {
  await openGallery(page, { imageBorderRadius: 0 });
  await page.getByRole('button', { name: 'Open campaign Harbour at dusk' }).click();
  const viewer = page.getByRole('dialog', { name: /Harbour at dusk/ });
  const slide = viewer.getByRole('img', { name: 'Photo m1' });
  await expect(slide).toHaveJSProperty('complete', true);
  // The 3:2 photo fills its 3:2 slide, so a square corner is the photo's own blue to the last pixel.
  const box = (await slide.boundingBox())!;
  const blue = (rgb: number[]) => rgb[2]! > 150 && rgb[0]! < 90;
  expect.soft(blue(await pixel(page, box.x + 1, box.y + 1)), 'the slide\'s corner pixel is the photo').toBe(true);
  expect.soft(blue(await pixel(page, box.x + box.width - 2, box.y + 1))).toBe(true);
});

test('the library picker\'s thumbnails keep their card\'s corners only where they meet its edge', async ({ page }) => {
  await openGallery(page);
  await page.getByRole('button', { name: 'Admin menu' }).click();
  await page.getByRole('menuitem', { name: 'Admin Panel' }).click();
  await page.getByRole('button', { name: 'Edit Harbour at dusk' }).click();
  const editor = page.getByRole('dialog', { name: 'Edit Campaign', exact: true });
  await editor.getByRole('tab', { name: /Media/ }).click();
  await editor.getByRole('button', { name: 'Load Library' }).click();
  const card = editor.getByRole('button', { name: 'Add image media: Photo l1' });
  await expect(card).toBeVisible();
  // The card clips the thumbnail's top to its own corners; the thumbnail's foot, which meets the label, is square.
  expect(await card.locator('img').evaluate(cornersOf)).toEqual(['0px', '0px', '0px', '0px']);
  expect(await card.evaluate((el) => getComputedStyle(el).overflow)).toBe('hidden');
  expect(await card.evaluate(cornersOf)).toEqual(['4px', '4px', '4px', '4px']);
});
