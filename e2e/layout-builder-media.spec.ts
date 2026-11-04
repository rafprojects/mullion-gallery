/**
 * The builder's media panel and the dock around it (P81-B; designer, 2026-11-03, the builder pass §4.9). A tab's ×
 * could mean the tab or the panel, so each group closes from its own button at the end of the tab row, named for the
 * panel. A thumbnail whose file fails shows the brand placeholder, not the browser's broken image.
 */

import { test, expect } from '@playwright/test';
import { openBuilder } from './helpers/layoutBuilder';

test.describe.configure({ timeout: 180_000 });
test.use({ viewport: { width: 1440, height: 900 } });

const PIER = { id: 'm1', type: 'image', url: 'https://example.com/pier.jpg', thumbnail: 'https://example.com/pier-t.jpg', caption: 'Pier at dusk', title: 'Pier at dusk', order: 1, attachmentId: 1 };

test('each dock group closes from its own button at the end of the tab row, not from inside a tab', async ({ page }) => {
  await openBuilder(page);
  await expect(page.locator('.dv-tab', { hasText: 'Layers' })).toBeVisible();
  await expect(page.locator('.dv-tab .dv-default-tab-action')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Close canvas/ })).toHaveCount(0);

  await page.locator('.dv-tab', { hasText: 'Layers' }).click();
  const closeLayers = page.getByRole('button', { name: 'Close layers panel' });
  await expect(closeLayers).toBeVisible();
  await page.locator('.dv-tab', { hasText: 'Media' }).click();
  const closeMedia = page.getByRole('button', { name: 'Close media panel' });
  await expect(closeMedia).toBeVisible();
  await expect(closeLayers).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Close properties panel' })).toBeVisible();

  // At the end of its own tab row: level with the tabs, and right of the last one.
  const tab = (await page.locator('.dv-tab', { hasText: 'Media' }).boundingBox())!;
  const close = (await closeMedia.boundingBox())!;
  expect(close.x, 'right of the tabs').toBeGreaterThan(tab.x + tab.width);
  expect(close.y + close.height / 2, 'on the tab row').toBeGreaterThan(tab.y);
  expect(close.y + close.height / 2, 'on the tab row').toBeLessThan(tab.y + tab.height);

  await closeMedia.click();
  await expect(page.locator('.dv-tab', { hasText: 'Media' })).toHaveCount(0);
  await expect(page.locator('.dv-tab', { hasText: 'Layers' })).toBeVisible();
});

test('a thumbnail whose file fails shows the brand placeholder', async ({ page }) => {
  await openBuilder(page, { media: [PIER] });
  await page.locator('.dv-tab', { hasText: 'Media' }).click();
  const item = page.getByRole('button', { name: 'Pier at dusk, unassigned' });
  await expect(item).toBeVisible();
  await expect(item.locator('[data-lb-placeholder]')).toBeVisible();
  await expect(item.locator('img')).toHaveCount(0);

  await page.getByRole('radio', { name: 'Grid view' }).click();
  const tile = page.getByRole('button', { name: 'Pier at dusk, unassigned' });
  await expect(tile.locator('[data-lb-placeholder]')).toBeVisible();
});

// [P81-B] The asset library is a flat section that follows the list; its text starts where the panel's does.
test('the asset library\'s section row starts with the panel\'s content', async ({ page }) => {
  await openBuilder(page);
  await page.locator('.dv-tab', { hasText: 'Media' }).click();
  const row = page.getByRole('button', { name: 'Asset library' });
  const search = page.getByRole('textbox', { name: 'Search media' });
  const text = row.getByText('Asset library', { exact: true });
  const searchField = search.locator('xpath=ancestor::*[contains(@class, "mullion-field-control")][1]');
  expect((await text.boundingBox())!.x).toBeCloseTo((await searchField.boundingBox())!.x, 0);
});
