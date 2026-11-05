/**
 * The builder's shortcuts that take Shift, pressed as a keyboard presses them (P81-B). With Shift held, a browser
 * reports the shifted character: Ctrl+Shift+Z arrives as "Z" and Shift+] as "}". The handler compared "z" and "]", so
 * Redo, Ungroup, Bring to front and Send to back never fired from the keyboard, though their tooltips and
 * `aria-keyshortcuts` named them. The unit tests sent the unshifted key and could not see it.
 */

import { test, expect, type Page } from '@playwright/test';
import { openBuilder, addSlots } from './helpers/layoutBuilder';

test.describe.configure({ timeout: 180_000 });
test.use({ viewport: { width: 1440, height: 900 } });

const slotImg = (page: Page, n: number) => page.getByRole('img', { name: new RegExp(`^Slot ${n}:`) });
const undoButton = (page: Page) => page.locator('[data-lb-header]').getByRole('button', { name: 'Undo' });

/** The Layers rows' names, top of the stack first. */
async function layerOrder(page: Page) {
  const names = await page.locator('[data-layer-id]').evaluateAll((rows) => rows.map((r) => (r.textContent ?? '').match(/Media Layer \d+/)?.[0] ?? ''));
  return names.filter(Boolean);
}

// Playwright's keyboard does not apply Caps Lock, so a capital Z without Shift is covered by the unit tests.
test('Ctrl+Shift+Z redoes', async ({ page }) => {
  await openBuilder(page);
  await addSlots(page, 2);
  await undoButton(page).focus();
  await page.keyboard.press('Control+KeyZ');
  await expect(slotImg(page, 2)).toHaveCount(0);
  await page.keyboard.press('Control+Shift+KeyZ');
  await expect(slotImg(page, 2), 'redone').toBeAttached();

});

test('Ctrl+Shift+G ungroups', async ({ page }) => {
  await openBuilder(page);
  await addSlots(page, 2);
  await page.locator('.dv-tab', { hasText: 'Layers' }).click();
  const rows = page.locator('[data-layer-id]');
  await rows.nth(0).click();
  await rows.nth(1).click({ modifiers: ['Control'] });
  await page.keyboard.press('Control+KeyG');
  await expect(page.getByRole('row', { name: /^Group/ })).toHaveCount(1);
  await page.keyboard.press('Control+Shift+KeyG');
  await expect(page.getByRole('row', { name: /^Group/ }), 'ungrouped').toHaveCount(0);
});

test('Shift+] brings to front and Shift+[ sends to back', async ({ page }) => {
  await openBuilder(page);
  await addSlots(page, 3);
  await page.locator('.dv-tab', { hasText: 'Layers' }).click();
  const start = await layerOrder(page);
  expect(start).toHaveLength(3);
  const bottom = start.at(-1)!;
  await page.locator('[data-layer-id]').filter({ hasText: bottom }).click();
  await undoButton(page).focus();

  await page.keyboard.press('Shift+BracketRight');
  await expect.poll(() => layerOrder(page).then((o) => o[0]), 'brought to front').toBe(bottom);
  await page.keyboard.press('Shift+BracketLeft');
  await expect.poll(() => layerOrder(page).then((o) => o.at(-1)), 'sent to back').toBe(bottom);
});
