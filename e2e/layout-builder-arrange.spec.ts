/**
 * Align and distribute (P81-B; designer, 2026-11-05). They were a row of icons in the Layers panel, shown with two
 * slots selected. They move spatial things, so they joined Fit: as Align and Distribute submenus in Edit's Arrange
 * group, and as one "Align and distribute" menu on the selection toolbar. Distribute needs three.
 */

import { test, expect, type Page } from '@playwright/test';
import { openBuilder } from './helpers/layoutBuilder';

test.describe.configure({ timeout: 180_000 });
test.use({ viewport: { width: 1440, height: 900 } });

const slotImg = (page: Page, n: number) => page.getByRole('img', { name: new RegExp(`^Slot ${n}:`) });

/** Adds slots: Add Slot, then N, which selects each new one. New slots land 5% apart. */
async function addSlots(page: Page, count: number) {
  await page.getByRole('button', { name: 'Add Slot' }).last().click();
  for (let i = 1; i < count; i++) await page.keyboard.press('n');
  await expect(slotImg(page, count)).toBeAttached();
}

/** Selects every slot from Layers: a Control-click adds a row to the selection. */
async function selectAll(page: Page, count: number) {
  await page.locator('.dv-tab', { hasText: 'Layers' }).click();
  const rows = page.locator('[data-layer-id]');
  await rows.nth(0).click();
  for (let i = 1; i < count; i++) await rows.nth(i).click({ modifiers: ['Control'] });
}

async function selectSlots(page: Page, count: number) {
  await addSlots(page, count);
  await selectAll(page, count);
}

const lefts = async (page: Page, count: number) => {
  const xs: number[] = [];
  for (let n = 1; n <= count; n++) xs.push(Math.round((await slotImg(page, n).boundingBox())!.x));
  return xs;
};

test('the Layers panel has no arrange bar any more', async ({ page }) => {
  await openBuilder(page);
  await selectSlots(page, 3);
  const layers = page.locator('.dv-groupview', { has: page.locator('[data-layer-id]') });
  await expect(layers.getByRole('button', { name: /^(Align|Center|Distribute)/ })).toHaveCount(0);
});

test('the toolbar aligns from one menu beside Fit', async ({ page }) => {
  await openBuilder(page);
  await selectSlots(page, 2);
  const before = await lefts(page, 2);
  expect(before[0], 'the slots start apart').not.toBe(before[1]);

  const toolbar = page.getByRole('toolbar', { name: 'Selection actions' });
  await toolbar.getByRole('button', { name: 'Align and distribute' }).click();
  await page.getByRole('group', { name: 'Align' }).getByRole('menuitem', { name: 'Align left edges' }).click();
  await expect.poll(async () => new Set(await lefts(page, 2)).size, { message: 'the left edges line up' }).toBe(1);

  // Two slots have nothing to distribute between, and the menu says so where a keyboard reaches it. The menu stays
  // inside the window: it ran 25px past the bottom of this one before menus took the room they have.
  await toolbar.getByRole('button', { name: 'Align and distribute' }).click();
  const box = (await page.getByRole('menu').boundingBox())!;
  expect(box.y + box.height, 'the menu ends inside the window').toBeLessThanOrEqual(900);
  const distribute = page.getByRole('menuitem', { name: 'Distribute horizontally by gap' });
  await expect(distribute).toHaveAttribute('aria-disabled', 'true');
  await expect(distribute).toHaveAccessibleDescription('Select three or more slots to distribute.');
});

test('Edit opens Align as a submenu by keyboard, and Distribute with three', async ({ page }) => {
  await openBuilder(page);
  await addSlots(page, 3);
  // The last slot is selected: Shift and the arrow move it 10% twice, so the three are no longer evenly spaced.
  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('Shift+ArrowRight');
  await selectAll(page, 3);
  const before = await lefts(page, 3);

  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  const arrange = page.getByRole('group', { name: 'Arrange' });
  const align = arrange.getByRole('menuitem', { name: 'Align' });
  await align.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('menuitem', { name: 'Align left edges' })).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(align, 'the arrow back returns to Align').toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);

  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await arrange.getByRole('menuitem', { name: 'Distribute' }).click();
  await page.getByRole('menuitem', { name: 'Distribute horizontally by center' }).click();
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect.poll(() => lefts(page, 3), { message: 'the middle slot moves' }).not.toEqual(before);
  const sorted = (await lefts(page, 3)).sort((a, b) => a - b);
  expect(Math.abs((sorted[1]! - sorted[0]!) - (sorted[2]! - sorted[1]!)), `steps ${sorted}`).toBeLessThanOrEqual(1);
});

// A letter typed into an open menu is its typeahead, not a builder shortcut: N in Edit must not add a slot.
test('a letter in an open menu does not reach the builder', async ({ page }) => {
  await openBuilder(page);
  await page.getByRole('button', { name: 'Add Slot' }).last().click();
  await expect(slotImg(page, 1)).toBeAttached();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.keyboard.press('n');
  await page.keyboard.press('Escape');
  await expect(slotImg(page, 2)).toHaveCount(0);
});
