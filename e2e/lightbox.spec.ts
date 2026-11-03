/**
 * The visitor lightbox over the campaign viewer (P81-A, P81-B).
 *
 * The lightbox opens from a gallery inside the viewer, a dialog over a dialog.
 * Moving either onto the framework's dialogs changes who hears the keys: a
 * framework dialog closes the top dialog on Escape wherever the key was
 * pressed, and stops the arrows it handles before they reach `window`. These
 * checks hold the behaviour a visitor relies on across both moves.
 */

import { test, expect, type Page } from '@playwright/test';

const CAMPAIGNS_URL = '**/wp-json/mullion-gallery/v1/campaigns**';

const media = [1, 2, 3].map((n) => ({
  id: `m${n}`,
  type: 'image',
  url: `https://picsum.photos/seed/lightbox${n}/800/600`,
  caption: `Photo ${n}`,
  order: n,
  attachmentId: n,
}));

const campaign = {
  id: '201',
  companyId: 'acme',
  title: 'Lightbox Campaign',
  description: 'A campaign with three photos',
  thumbnail: 'https://picsum.photos/seed/lightbox/400/300',
  coverImage: 'https://picsum.photos/seed/lightbox/1200/600',
  status: 'active',
  visibility: 'public',
  tags: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
};

/** The campaign shown through one adapter at every breakpoint. */
const through = (adapterId: string) => ({
  ...campaign,
  galleryOverrides: {
    mode: 'unified',
    breakpoints: Object.fromEntries(['desktop', 'tablet', 'mobile'].map((bp) => [bp, { unified: { adapterId } }])),
  },
});

async function openLightboxOverViewer(
  page: Page,
  { adapterId, opener: openerName = 'Open lightbox', items = media }: { adapterId?: string; opener?: string; items?: typeof media } = {},
) {
  const json = (body: unknown) => (route: { fulfill: (r: { status: number; contentType: string; body: string }) => Promise<void> }) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  const item = adapterId ? through(adapterId) : campaign;
  await page.route(CAMPAIGNS_URL, json({ items: [item], mediaByCampaign: { '201': items } }));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns/201/media**', json(items));
  await page.goto('/');
  await page.getByRole('button', { name: `Open campaign ${campaign.title}` }).click();
  const viewer = page.getByRole('dialog', { name: campaign.title });
  await expect(viewer).toBeVisible();
  const opener = page.getByRole('button', { name: openerName }).first();
  await opener.click();
  const lightbox = page.getByRole('dialog', { name: 'Media lightbox' });
  await expect(lightbox).toBeVisible();
  return { viewer, lightbox, opener };
}

test.describe('the lightbox over the campaign viewer', () => {
  test('the arrow keys change the photo', async ({ page }) => {
    const { lightbox } = await openLightboxOverViewer(page);
    await expect(lightbox.getByText('1 / 3')).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(lightbox.getByText('2 / 3')).toBeVisible();
    await page.keyboard.press('ArrowLeft');
    await expect(lightbox.getByText('1 / 3')).toBeVisible();
  });

  test('one arrow key moves one photo in a gallery that has arrow keys of its own', async ({ page }) => {
    // Six adapters also turn on `useLightbox`'s arrow keys, and both listeners advanced the photo.
    const { lightbox } = await openLightboxOverViewer(page, { adapterId: 'spotlight', opener: 'Photo 1' });
    await expect(lightbox.getByText('1 / 3')).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(lightbox.getByText('2 / 3')).toBeVisible();
    await page.keyboard.press('ArrowLeft');
    await expect(lightbox.getByText('1 / 3')).toBeVisible();
  });

  // Mantine's viewer closed on any Escape, from a capture listener on `window` nothing inside it could stop.
  test('Escape closes only the lightbox, and focus returns to what opened it', async ({ page }) => {
    const { viewer, lightbox, opener } = await openLightboxOverViewer(page);
    await page.keyboard.press('Escape');
    await expect(lightbox).toBeHidden();
    await expect(viewer, 'one Escape closed the viewer under the lightbox too').toBeVisible();
    await expect(opener).toBeFocused();
  });

  test('Tab stays inside the lightbox', async ({ page }) => {
    const { lightbox } = await openLightboxOverViewer(page);
    const read = () => lightbox.evaluate((el) => {
      let active = (el.getRootNode() as Document | ShadowRoot).activeElement;
      while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
      const guard = !!active?.hasAttribute('data-base-ui-focus-guard');
      const name = active ? `${active.tagName.toLowerCase()} "${active.getAttribute('aria-label') ?? ''}"${guard ? ' (a focus guard)' : ''}` : 'nothing';
      return { inside: !!active && el.contains(active), guard, name };
    });
    for (let i = 0; i < 6; i += 1) {
      await page.keyboard.press('Tab');
      // [P81-B] A trap's guard hands focus on in the next animation frame (Base UI's `enqueueFocus`), which a
      // loaded run delays: a fixed 50ms wait twice found focus still on the guard. Wait for it to move on.
      await expect.poll(async () => (await read()).guard, { message: `Tab ${i + 1} stayed on a focus guard` }).toBe(false);
      const where = await read();
      expect(where.inside, `Tab ${i + 1} left the lightbox for ${where.name}`).toBe(true);
    }
  });
});

/** Photos of a known shape, served locally, so the stage's geometry can be measured. */
async function servePhotos(page: Page, width: number, height: number) {
  await page.route('https://picsum.photos/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'image/svg+xml',
      body: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#7a7a7a"/></svg>`,
    }),
  );
}

/** The photo's box and the visible caption's, once the photo has loaded and grown into place. */
async function stageGeometry(lightbox: ReturnType<Page['getByRole']>, caption: string) {
  const img = lightbox.locator('img');
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
  // The photo grows from 0.92 over the open transition; measure it settled.
  await expect.poll(() => img.evaluate((el) => getComputedStyle(el.parentElement!).transform)).toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);
  const photo = (await img.boundingBox())!;
  const text = (await lightbox.getByText(caption, { exact: true }).boundingBox())!;
  return { photo, text };
}

// The designer's pass on the lightbox (2026-10-27).
test.describe('the lightbox stage', () => {
  test.describe('on a phone', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test('a letterboxed photo carries its caption directly under it, and no keyboard hint', async ({ page }) => {
      await servePhotos(page, 1200, 800);
      const { lightbox } = await openLightboxOverViewer(page);
      expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches), 'the phone is not a coarse pointer').toBe(true);
      const { photo, text } = await stageGeometry(lightbox, 'Photo 1');
      expect(photo.height, 'the photo was not letterboxed').toBeLessThan(844 / 2);
      // The caption's block starts at the photo's foot; the text sits inside its padding.
      const gap = text.y - (photo.y + photo.height);
      expect(gap, 'the caption is not under the photo').toBeGreaterThanOrEqual(0);
      expect(gap, 'the caption is pinned away from the photo').toBeLessThan(40);
      await expect(lightbox.getByTestId('lightbox-keyboard-hint')).toHaveCount(0);
    });
  });

  test.describe('on a desktop', () => {
    test.use({ viewport: { width: 1280, height: 800 } });

    test('a photo that fills the height leaves the caption on the black below it', async ({ page }) => {
      await servePhotos(page, 1200, 800);
      const { lightbox } = await openLightboxOverViewer(page);
      const { photo, text } = await stageGeometry(lightbox, 'Photo 1');
      expect(photo.y + photo.height, 'the caption is over the photo').toBeLessThanOrEqual(text.y);
      expect(photo.height, 'the photo did not fill the height its cap allows').toBeGreaterThan(600);
      const counter = (await lightbox.getByText('1 / 3', { exact: true }).boundingBox())!;
      const foot = 800 - (counter.y + counter.height);
      expect(foot, 'the caption fell off the screen').toBeGreaterThanOrEqual(0);
      expect(foot, 'the caption left the foot of the screen').toBeLessThan(48);
    });

    test('the keyboard hint shows to a fine pointer, above a long caption rather than over it', async ({ page }) => {
      await servePhotos(page, 1200, 800);
      const long = 'The harbour at dusk, from the old breakwater, with the ferry coming in under the lamps and the fishing boats tied up for the night';
      const items = media.map((m, i) => (i === 0 ? { ...m, caption: long } : m));
      const { lightbox } = await openLightboxOverViewer(page, { items });
      const hint = lightbox.getByTestId('lightbox-keyboard-hint');
      await expect(hint).toBeVisible();
      const h = (await hint.boundingBox())!;
      const c = (await lightbox.getByText(long, { exact: true }).boundingBox())!;
      const overlaps = h.x < c.x + c.width && c.x < h.x + h.width && h.y < c.y + c.height && c.y < h.y + h.height;
      expect(overlaps, 'the hint covers the caption').toBe(false);
    });

    test('its controls are white on black 0.60, stepping to 0.75 on hover', async ({ page }) => {
      const { lightbox } = await openLightboxOverViewer(page);
      for (const name of ['Close lightbox', 'Previous image (lightbox)', 'Next image (lightbox)']) {
        const control = lightbox.getByRole('button', { name });
        const paint = () => control.evaluate((el) => ({ bg: getComputedStyle(el).backgroundColor, ink: getComputedStyle(el).color }));
        await page.mouse.move(0, 0);
        expect(await paint(), `${name} at rest`).toEqual({ bg: 'rgba(0, 0, 0, 0.6)', ink: 'rgb(255, 255, 255)' });
        await control.hover();
        await expect.poll(paint, { message: `${name} on hover` }).toEqual({ bg: 'rgba(0, 0, 0, 0.75)', ink: 'rgb(255, 255, 255)' });
      }
    });

    test('one arrow press is announced once, politely, as the caption and position', async ({ page }) => {
      const { lightbox } = await openLightboxOverViewer(page);
      const live = lightbox.locator('[aria-live]');
      await expect(live).toHaveCount(1);
      await expect(live).toHaveAttribute('aria-live', 'polite');
      await expect(live).toHaveText('Photo 1, 1 of 3');
      await page.keyboard.press('ArrowRight');
      await expect(live).toHaveText('Photo 2, 2 of 3');
    });
  });
});
