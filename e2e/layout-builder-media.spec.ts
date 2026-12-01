/**
 * The builder's media panel and the dock around it (P81-B; designer, 2026-11-03, the builder pass §4.9). A tab's ×
 * could mean the tab or the panel, so each group closes from its own button at the end of the tab row, named for the
 * panel. A thumbnail whose file fails shows the brand placeholder, not the browser's broken image.
 */

import { test, expect, type Page } from '@playwright/test';
import { openBuilder, addSlots } from './helpers/layoutBuilder';

test.describe.configure({ timeout: 180_000 });
test.use({ viewport: { width: 1440, height: 900 } });

// A file that loads, for the row's thumbnail; the helper answers every example.com file with a 404.
const LOADS = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='40' height='30'><rect width='40' height='30' fill='%23557799'/></svg>";
const GULL = { id: 'm2', type: 'image', url: LOADS, thumbnail: LOADS, caption: 'Gull', title: 'Gull', order: 2, attachmentId: 2 };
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

  // At the end of its own tab row, right of the last tab, centred on the row and 24px at least (designer,
  // 2026-11-05: it sat above the labels' centre line).
  const tab = (await page.locator('.dv-tab', { hasText: 'Media' }).boundingBox())!;
  const close = (await closeMedia.boundingBox())!;
  expect(close.x, 'right of the tabs').toBeGreaterThan(tab.x + tab.width);
  expect(close.y + close.height / 2, 'centred on the tab row').toBeCloseTo(tab.y + tab.height / 2, 0);
  expect(Math.min(close.width, close.height), 'the 24px band').toBeGreaterThanOrEqual(24);

  await closeMedia.click();
  await expect(page.locator('.dv-tab', { hasText: 'Media' })).toHaveCount(0);
  await expect(page.locator('.dv-tab', { hasText: 'Layers' })).toBeVisible();
});

// [P81-B] Designer, 2026-11-05: choosing it again would put the problem straight back, so it says so, and stays choosable.
test('a file that is gone says "not found" in the list you choose from', async ({ page }) => {
  await openBuilder(page, { media: [PIER, GULL] });
  await page.locator('.dv-tab', { hasText: 'Media' }).click();
  const pier = page.getByRole('button', { name: 'Pier at dusk: not found, unassigned' });
  await expect(pier).toBeVisible();
  await expect(pier.getByRole('img', { name: 'File not found' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Gull, unassigned' }).getByRole('img', { name: 'File not found' })).toHaveCount(0);
  await page.getByRole('radio', { name: 'Grid view' }).click();
  await expect(page.getByRole('button', { name: 'Pier at dusk: not found, unassigned' }).getByRole('img', { name: 'File not found' })).toBeVisible();
});

test('a thumbnail whose file fails shows the brand placeholder', async ({ page }) => {
  await openBuilder(page, { media: [PIER] });
  await page.locator('.dv-tab', { hasText: 'Media' }).click();
  const item = page.getByRole('button', { name: /^Pier at dusk/ });
  await expect(item).toBeVisible();
  await expect(item.locator('[data-lb-placeholder]')).toBeVisible();
  await expect(item.locator('img')).toHaveCount(0);

  await page.getByRole('radio', { name: 'Grid view' }).click();
  const tile = page.getByRole('button', { name: /^Pier at dusk/ });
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

// ── The slot's Media row and choosing from it (designer, 2026-11-04, `designer-answers-builder-properties-2026-11-04.md`, 3)

const mediaRow = (page: Page) => page.getByRole('group', { name: 'Media' });

/** A new slot, selected, with the Layers tab in front so the Media panel has to come forward. */
async function addSlot(page: Page) {
  await page.getByRole('button', { name: 'Add Layer' }).last().click();
  await page.locator('.dv-tab', { hasText: 'Layers' }).click();
  await expect(mediaRow(page)).toBeVisible();
}

test('the Media row says what a slot holds', async ({ page }) => {
  await openBuilder(page, { media: [GULL] });
  await addSlot(page);
  await expect(mediaRow(page)).toContainText('Automatic: next in order');
  await expect(mediaRow(page).getByRole('button', { name: 'Choose' })).toBeVisible();

  await mediaRow(page).getByRole('button', { name: 'Choose' }).click();
  await page.getByRole('button', { name: /^Gull/ }).click();
  await expect(mediaRow(page)).toContainText('Gull');
  await expect(mediaRow(page).locator('img')).toBeVisible();
  await expect(mediaRow(page).getByRole('button', { name: 'Replace' })).toBeVisible();
});

test('a slot whose file is gone reads "not found" in its row', async ({ page }) => {
  await openBuilder(page, { media: [PIER] });
  await addSlot(page);
  await mediaRow(page).getByRole('button', { name: 'Choose' }).click();
  await page.getByRole('button', { name: /^Pier at dusk/ }).click();
  await expect(mediaRow(page)).toContainText('Pier at dusk: not found');
  // The words that matter are never cut: the line wraps rather than ending in an ellipsis in a 320px panel.
  const warn = mediaRow(page).getByText('not found', { exact: true });
  const line = warn.locator('xpath=..');
  const [w, l] = [(await warn.boundingBox())!, (await line.boundingBox())!];
  expect(w.x + w.width, '"not found" ends inside its line').toBeLessThanOrEqual(l.x + l.width + 0.5);
  await expect(mediaRow(page).getByRole('img', { name: 'File not found' })).toBeVisible();
  await expect(mediaRow(page).getByRole('button', { name: 'Replace' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Layer 1: Pier at dusk, not found' })).toBeVisible();
});

test('a slot with nothing left to fill it reads None', async ({ page }) => {
  await openBuilder(page);
  await addSlot(page);
  await expect(mediaRow(page)).toContainText('None');
  await expect(mediaRow(page).getByRole('button', { name: 'Choose' })).toBeVisible();
});

test('Choose brings the Media panel forward for the slot, and choosing returns focus to the row', async ({ page }) => {
  await openBuilder(page, { media: [GULL] });
  await addSlot(page);
  await mediaRow(page).getByRole('button', { name: 'Choose' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Choosing for Layer 1' })).toBeVisible();
  const gull = page.getByRole('button', { name: /^Gull/ });
  await expect(gull, 'focus goes to the first file').toBeFocused();
  // P81-I, I14: said aloud through the builder's live region, and the files are a group named for the choice.
  await expect(page.locator('[aria-live="polite"]').filter({ hasText: 'Choosing for Layer 1' })).toHaveCount(1);
  await expect(page.getByRole('group', { name: 'Choosing for Layer 1' }).getByRole('button', { name: /^Gull/ })).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(page.getByRole('status').filter({ hasText: 'Choosing for Layer 1' })).toHaveCount(0);
  await expect(mediaRow(page)).toContainText('Gull');
  await expect(mediaRow(page).getByRole('button', { name: 'Replace' }), 'focus comes back to the row').toBeFocused();
  await expect(page.getByRole('img', { name: 'Layer 1: assigned' })).toBeVisible();
});

test('Escape leaves choosing with nothing changed and the slot still selected', async ({ page }) => {
  await openBuilder(page, { media: [GULL] });
  await addSlot(page);
  const choose = mediaRow(page).getByRole('button', { name: 'Choose' });
  await choose.click();
  await expect(page.getByRole('button', { name: /^Gull/ })).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(page.getByText('Choosing for Layer 1')).toHaveCount(0);
  await expect(choose).toBeFocused();
  await expect(mediaRow(page)).toContainText('Automatic: next in order');
  await expect(page.locator('.dv-tab').filter({ hasText: /^Properties/ })).toHaveText('Properties · Layer');
});

test('Choose reopens a closed Media panel', async ({ page }) => {
  await openBuilder(page, { media: [GULL] });
  await page.locator('.dv-tab', { hasText: 'Media' }).click();
  await page.getByRole('button', { name: 'Close media panel' }).click();
  await expect(page.locator('.dv-tab', { hasText: 'Media' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Add Layer' }).last().click();
  await mediaRow(page).getByRole('button', { name: 'Choose' }).click();
  await expect(page.locator('.dv-tab', { hasText: 'Media' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Gull/ })).toBeFocused();
});

// [P81-B] Designer, 2026-11-05, §4: a tile's actions in one More actions photo control, out of sight with a mouse
// until reached for, and the shared state always shown as a badge.
test('an asset tile keeps its picture clear until its More actions control is reached for', async ({ page }) => {
  const sun = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'><circle cx='5' cy='5' r='3.5' fill='%23e0a030'/></svg>";
  await openBuilder(page, { assets: [{ id: 'a1', name: 'Sun disc', url: sun, isUniversal: true, tags: [], uploadedAt: '2026-01-01' }] });
  await page.locator('.dv-tab', { hasText: 'Media' }).click();
  const tile = page.locator('[data-lb-media-panel] [data-asset-id="a1"]');
  const more = page.getByRole('button', { name: 'More actions for Sun disc' });
  await expect(more).toBeAttached();
  await page.mouse.move(5, 5);
  expect(await more.evaluate((el) => getComputedStyle(el).opacity), 'out of sight at rest').toBe('0');
  await tile.hover();
  expect(await more.evaluate((el) => getComputedStyle(el).opacity), 'shown on hover').toBe('1');
  const box = (await more.boundingBox())!;
  expect(Math.min(box.width, box.height), 'the 24px band').toBeGreaterThanOrEqual(24);

  await more.click();
  await expect(page.getByRole('menuitemcheckbox', { name: 'Available in all spaces' })).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('Escape');
  await expect(tile.getByRole('img', { name: 'Available in all spaces' })).toBeVisible();
});

// [P81-B] The carried row "Clearing every assignment": Clear all assigns cleared one slot per undo step.
test('Clear all assigns and Auto-fill (reverse) are each one undo step', async ({ page }) => {
  await openBuilder(page, { media: [PIER, GULL] });
  await addSlots(page, 2);
  // The media list names each file's slots, "Gull, assigned to Layer 1"; Pier's file answers 404, so its slot reads "not found".
  const assigned = page.getByRole('button', { name: /assigned to Layer/ });
  const auto = page.getByRole('button', { name: 'Auto', exact: true });
  const undo = page.locator('[data-lb-header]').getByRole('button', { name: 'Undo' });

  await auto.click();
  await page.getByRole('menuitem', { name: 'Auto-fill (reverse)' }).click();
  await expect(assigned).toHaveCount(2);
  await auto.click();
  await page.getByRole('menuitem', { name: 'Clear all assigns' }).click();
  await expect(assigned).toHaveCount(0);

  await undo.click();
  await expect(assigned, 'one Undo brings both back').toHaveCount(2);
  await undo.click();
  await expect(assigned, 'and one more takes the whole fill away').toHaveCount(0);
});
