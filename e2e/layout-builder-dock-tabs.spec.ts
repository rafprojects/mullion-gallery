/**
 * The dock's tabs by keyboard (P81-B, the frame batch, part 3d). Dockview draws each tab as a focusable div with no
 * role and no keys, so every tab was a tab stop that Enter did nothing on. Each group's tab row is now a tablist with
 * the settings tabs' behaviour: one tab stop on the selected tab, the arrows and Home and End moving focus, and Enter
 * or Space choosing. The group's content is the selected tab's tabpanel.
 */

import { test, expect, type Page } from '@playwright/test';
import { openBuilder } from './helpers/layoutBuilder';

test.describe.configure({ timeout: 180_000 });
test.use({ viewport: { width: 1440, height: 900 } });

const leftList = (page: Page) => page.getByRole('tablist').filter({ has: page.getByRole('tab', { name: 'Layers' }) });

test('each tab row is a tablist with one tab stop, on the selected tab', async ({ page }) => {
  await openBuilder(page);
  await expect(page.getByRole('tablist')).toHaveCount(3);
  const list = leftList(page);
  const layers = list.getByRole('tab', { name: 'Layers' });
  const media = list.getByRole('tab', { name: 'Media & Assets' });
  await expect(media, 'Media is in front in the default layout').toHaveAttribute('aria-selected', 'true');
  await expect(layers).toHaveAttribute('aria-selected', 'false');
  await expect(media).toHaveAttribute('tabindex', '0');
  await expect(layers).toHaveAttribute('tabindex', '-1');

  const panel = page.getByRole('tabpanel', { name: 'Media & Assets' });
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('textbox', { name: 'Search media' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Canvas', exact: true })).toHaveAttribute('aria-selected', 'true');
  // The Properties tab carries the selection in its name, "Properties · Canvas".
  await expect(page.getByRole('tab', { name: /^Properties/ })).toHaveAttribute('aria-selected', 'true');
});

test('the arrows, Home and End move focus; Enter and Space choose', async ({ page }) => {
  await openBuilder(page);
  const list = leftList(page);
  const layers = list.getByRole('tab', { name: 'Layers' });
  const media = list.getByRole('tab', { name: 'Media & Assets' });
  await media.focus();

  await page.keyboard.press('ArrowLeft');
  await expect(layers).toBeFocused();
  await expect(media, 'focus moves, the choice does not').toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowLeft');
  await expect(media, 'the arrows wrap').toBeFocused();
  await page.keyboard.press('Home');
  await expect(layers).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(layers).toHaveAttribute('aria-selected', 'true');
  await expect(layers).toHaveAttribute('tabindex', '0');
  await expect(page.getByRole('tabpanel', { name: 'Layers' }).getByRole('treegrid', { name: 'Layers' })).toBeVisible();
  await expect(layers, 'focus stays on the tab').toBeFocused();

  await page.keyboard.press('End');
  await expect(media).toBeFocused();
  await page.keyboard.press(' ');
  await expect(media).toHaveAttribute('aria-selected', 'true');
});

test('one Tab leaves the tab row', async ({ page }) => {
  await openBuilder(page);
  const media = leftList(page).getByRole('tab', { name: 'Media & Assets' });
  await media.focus();
  await page.keyboard.press('Tab');
  await expect(leftList(page).locator(':focus'), 'Tab does not walk the other tabs').toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Close media panel' })).toBeFocused();
});

// [P81-B] Found with the footer answers: "Add Layer" in the Canvas view goes as it adds the slot, since the panel turns to
// the new slot, and focus fell to the builder's dialog itself. It now lands in the new slot's Name field (designer,
// 2026-11-05), and "Keep editing" hands focus back where it was.
test('after Add Layer, focus is in the new slot\'s Name, and Keep editing hands focus back', async ({ page }) => {
  await openBuilder(page);
  const add = page.getByRole('tabpanel', { name: /^Properties/ }).getByRole('button', { name: 'Add Layer' });
  await add.focus();
  await page.keyboard.press('Enter');
  const name = page.getByRole('tabpanel', { name: 'Properties · Layer' }).getByRole('textbox', { name: 'Name', exact: true });
  await expect(name).toBeFocused();
  await page.keyboard.type('Hero');
  await expect(name).toHaveValue('Hero');

  // From the Undo button, Escape deselects, then asks; Keep editing returns focus to Undo, so Escape asks again.
  const undo = page.locator('[data-lb-header]').getByRole('button', { name: 'Undo' });
  await undo.focus();
  const toolbar = page.getByRole('toolbar', { name: 'Selection actions' });
  await page.keyboard.press('Escape');
  await expect(toolbar).toHaveCount(0);
  await page.keyboard.press('Escape');
  const ask = page.getByRole('dialog', { name: 'Discard changes?' });
  await ask.getByRole('button', { name: 'Keep editing' }).click();
  await expect(ask).toHaveCount(0);
  await expect(undo).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(ask, 'Escape reaches the builder again').toBeVisible();
});
