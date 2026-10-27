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

async function openLightboxOverViewer(page: Page, { adapterId, opener: openerName = 'Open lightbox' }: { adapterId?: string; opener?: string } = {}) {
  const json = (body: unknown) => (route: { fulfill: (r: { status: number; contentType: string; body: string }) => Promise<void> }) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  const item = adapterId ? through(adapterId) : campaign;
  await page.route(CAMPAIGNS_URL, json({ items: [item], mediaByCampaign: { '201': media } }));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns/201/media**', json(media));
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

  // Fails today: Mantine's viewer closes on any Escape, from a capture listener on `window` that
  // nothing inside it can stop. Enabled with the dialogs, when the viewer and the lightbox move.
  test.fixme('Escape closes only the lightbox, and focus returns to what opened it', async ({ page }) => {
    const { viewer, lightbox, opener } = await openLightboxOverViewer(page);
    await page.keyboard.press('Escape');
    await expect(lightbox).toBeHidden();
    await expect(viewer, 'one Escape closed the viewer under the lightbox too').toBeVisible();
    await expect(opener).toBeFocused();
  });

  test('Tab stays inside the lightbox', async ({ page }) => {
    const { lightbox } = await openLightboxOverViewer(page);
    for (let i = 0; i < 6; i += 1) {
      await page.keyboard.press('Tab');
      // Paced: a focus trap redirects from a guard over a frame or two.
      await page.waitForTimeout(50);
      const inside = await lightbox.evaluate((el) => {
        let active = (el.getRootNode() as Document | ShadowRoot).activeElement;
        while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
        return !!active && el.contains(active);
      });
      expect(inside, `Tab ${i + 1} left the lightbox`).toBe(true);
    }
  });
});
