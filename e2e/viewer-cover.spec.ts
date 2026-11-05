/**
 * P81-B: the campaign viewer's cover gives its title and date the theme's own ground.
 *
 * Designer, 2026-11-03: a colour override applies only where the ground is the
 * gallery's theme. Measured before this change, the cover's fade let 20 to 31%
 * of the photo show under the title's line and 7 to 15% under the date's, so
 * the text sat over a photo. Measured on pixels, with the text made
 * transparent, over the photo that differs most from each theme's surface.
 * The designer's next ruling keeps the photo whole: the text follows it.
 */

import { test, expect, type Page } from '@playwright/test';

const solidPhoto = (fill: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="100%" height="100%" fill="${fill}"/></svg>`;

async function openViewer(page: Page, theme: string, photoFill: string, { admin = false } = {}) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript(({ id, asAdmin }) => {
    const g = window as Window & Record<string, unknown>;
    g.__MULLION_AUTH_PROVIDER__ = 'wp-jwt';
    g.__MULLION_API_BASE__ = 'http://127.0.0.1:5173';
    g.__MULLION_CONFIG__ = { enableJwt: true, restNonce: 'n' };
    localStorage.setItem('mullion-theme-id', id);
    if (asAdmin) {
      localStorage.setItem('mullion_access_token', 'fake-token');
      localStorage.setItem('mullion_user', JSON.stringify({ id: '1', email: 'admin@example.com', role: 'admin' }));
    }
  }, { id: theme, asAdmin: admin });
  const json = (body: unknown) => (route: { fulfill: (r: { status: number; contentType: string; body: string }) => Promise<void> }) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  const campaign = {
    id: '101', companyId: 'acme', title: 'Harbour at dusk', description: 'd',
    thumbnail: 'https://example.com/photo.svg', coverImage: 'https://example.com/photo.svg',
    status: 'active', visibility: 'public', tags: ['harbour'], createdAt: '2026-01-02T12:00:00.000Z', updatedAt: '2026-01-02T12:00:00.000Z',
  };
  if (admin) {
    await page.route('**/wp-json/jwt-auth/v1/token/validate', json({}));
    await page.route('**/wp-json/mullion-gallery/v1/permissions', json({ campaignIds: ['101'], isAdmin: true }));
  }
  await page.route('**/wp-json/mullion-gallery/v1/settings', json({ theme, authBarDisplayMode: 'floating', showInContextEditors: admin }));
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

// [P81-B] Designer, 2026-11-03 (`designer-answers-typography-third-2026-11-03.md`, Q1): the photo is the point of a
// cover, so it keeps its full height and the text follows it on `surface`; the fade only softens the photo's last
// 3rem. Before this, the text block covered the photo's foot, which showed in full in only its top 53px of 240.
test('the cover keeps its photo whole, with the title and date below it and a 3rem fade', async ({ page }) => {
  const title = await openViewer(page, 'default-dark', '#ffffff');
  const dialog = page.getByRole('dialog', { name: /^Campaign details for/ });
  const photo = dialog.getByRole('img', { name: 'Harbour at dusk' });
  const [p, t] = [(await photo.boundingBox())!, (await title.boundingBox())!];
  expect(Math.round(p.height), 'the photo keeps the 240px the settings give it').toBe(240);
  expect(t.y, 'the title starts below the photo').toBeGreaterThanOrEqual(p.y + p.height);
  const block = await title.evaluate((h) => {
    const text = h.parentElement!;
    return { top: text.getBoundingClientRect().top, fade: getComputedStyle(text, '::before').height };
  });
  expect(Math.abs(block.top - (p.y + p.height)), 'the block starts where the photo ends').toBeLessThan(1);
  expect(block.fade, 'the fade overlaps the photo by 3rem').toBe('48px');
  // [P81-B] Square, as an image is unless given a radius (designer, 2026-11-04): the dialog's clip rounds its top into
  // the dialog's corners, and its foot meets the block. `image-radius.spec.ts` measures the corner on pixels.
  const corners = await photo.evaluate((img) => {
    const cs = getComputedStyle(img);
    return [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomLeftRadius, cs.borderBottomRightRadius];
  });
  expect(corners, 'the photo draws no corners of its own').toEqual(['0px', '0px', '0px', '0px']);
  const clip = await dialog.evaluate((d) => ({ overflow: getComputedStyle(d).overflow, radius: getComputedStyle(d).borderTopLeftRadius }));
  expect(clip.overflow, 'the dialog clips the photo').toBe('hidden');
  expect(clip.radius, 'to its own corners, the `lg` the viewer gives it').toBe('16px');
});

// [P81-B] Designer, 2026-11-03: read the inherited value from the element wherever it is drawn. The title now sits
// on the theme's own ground, so the cover's gear shows its values as the other two popovers do, not "Default".
test('the cover\'s gear popover shows the title\'s theme values, under a collapsed Title Typography', async ({ page }) => {
  const title = await openViewer(page, 'default-dark', '#ffffff', { admin: true });
  const dialog = page.getByRole('dialog', { name: /^Campaign details for/ });
  await dialog.getByRole('button', { name: 'Edit settings' }).first().click();
  const popover = page.getByRole('dialog', { name: 'Edit settings' }).first();
  const section = popover.getByRole('button', { name: /^Title Typography/ });
  await expect(section).toHaveAttribute('aria-expanded', 'false');
  // The popover's title outranks its section (designer, 2026-11-04): 14px at 600 over 14px at 500.
  const font = (el: Element) => `${parseFloat(getComputedStyle(el).fontSize)}px/${getComputedStyle(el).fontWeight}`;
  expect(await popover.getByText('Campaign Header', { exact: true }).evaluate(font), 'the popover\'s title').toBe('14px/600');
  expect(await section.evaluate(font), 'its flat section').toBe('14px/500');
  await section.click();
  const size = await title.evaluate((el) => Math.round(parseFloat(getComputedStyle(el).fontSize) * 10) / 10);
  await expect(popover.getByRole('textbox', { name: /^Font Size/ })).toHaveAttribute('placeholder', `${size} · theme`);
});
