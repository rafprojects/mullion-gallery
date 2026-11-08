/**
 * Runbook AC3 and AB1, on the real site in its real theme: a page with two galleries, for different spaces, draws one
 * Admin button with a skip link per gallery, and the page's managers render one toast per notify and one dialog per
 * confirm. The page is made once, as test data, and reused.
 */
import { test, expect, type Page } from '@playwright/test';
import { keepSettings, patchSettings, qaPage, shotsDir } from './wp';

let url: string;
test.beforeAll(() => {
  url = qaPage('mullion-qa-two-galleries', 'Mullion QA: two galleries', [
    '[mullion-gallery]',
    '[mullion-gallery space="test-2"]',
  ]);
});

test('AB1: two galleries draw one Admin button, and each has a skip link to it', async ({ page }) => {
  await page.goto(url);
  // Each shortcode's mount point; a locator also enters the shadow roots, where every gallery has its own wrapper.
  await expect(page.locator('.mullion-gallery[data-mullion-config]')).toHaveCount(2);
  await expect(page.getByRole('link', { name: 'Skip to admin menu' })).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Admin menu' })).toHaveCount(1);

  // The skip link is reached by keyboard and takes focus to the button.
  const skip = page.getByRole('link', { name: 'Skip to admin menu' }).first();
  for (let i = 0; i < 30 && !(await skip.evaluate((el) => el.matches(':focus'))); i++) await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Admin menu' })).toBeFocused();
});

test('AB1: the Space group lists both galleries\' spaces, and picking one sends the menu\'s panels to its gallery', async ({ page }) => {
  await page.goto(url);
  const button = page.getByRole('button', { name: 'Admin menu' });
  await button.click();
  const menu = page.getByRole('menu').filter({ has: page.getByRole('menuitem', { name: 'Admin Panel' }) });
  await expect(menu.getByRole('menuitemradio')).toHaveText(['Default', 'test-2']);
  await menu.getByRole('menuitemradio', { name: 'test-2' }).click();
  await expect(menu.getByRole('menuitemradio', { name: 'test-2' })).toBeChecked();
  await menu.getByRole('menuitem', { name: 'Settings' }).click();
  const settings = page.getByRole('dialog', { name: /^Settings/ });
  await expect(settings.getByRole('heading').first()).toContainText('test-2');
});

test('AB1: dragged somewhere else, the Admin button still opens its menu beside it', async ({ page }) => {
  // The button drags in the "draggable" display mode only; the site's own mode is put back after.
  const restore = keepSettings();
  patchSettings({ auth_bar_display_mode: 'draggable' });
  try {
    await dragAndOpen(page);
  } finally {
    restore();
  }
});

async function dragAndOpen(page: Page) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(url);
  const button = page.getByRole('button', { name: 'Admin menu' });
  const from = (await button.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  // Toward the middle of the window, wherever it starts: past an edge the position is clamped.
  await page.mouse.move(640, 450, { steps: 12 });
  await page.mouse.up();
  const to = (await button.boundingBox())!;
  expect(Math.hypot(to.x - from.x, to.y - from.y), 'the button moved').toBeGreaterThan(200);
  await page.keyboard.press('Escape');
  await button.click();
  // WordPress's admin bar is a menu too.
  const open = page.getByRole('menu').filter({ has: page.getByRole('menuitem', { name: 'Admin Panel' }) });
  await expect(open).toBeVisible();
  // Measured once its entrance has finished: mid-slide, its box is still on the way.
  await open.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)));
  const menu = (await open.boundingBox())!;
  // Beside it: the menu's nearest edge within 24px of the button's box.
  const gapX = Math.max(0, menu.x - (to.x + to.width), to.x - (menu.x + menu.width));
  const gapY = Math.max(0, menu.y - (to.y + to.height), to.y - (menu.y + menu.height));
  expect(Math.max(gapX, gapY), 'the menu opens beside the button').toBeLessThanOrEqual(24);
  await page.screenshot({ path: `${shotsDir()}/AB1-dragged-menu.png` });
}

test('AC3: one confirm dialog and one toast with two galleries on the page, and Restore restores once', async ({ page }) => {
  await page.goto(url);
  await expect(page.getByRole('link', { name: 'Skip to admin menu' })).toHaveCount(2);
  const openSettings = async () => {
    await page.getByRole('button', { name: 'Admin menu' }).click();
    await page.getByRole('menuitem', { name: 'Settings' }).click();
  };
  const settings = page.getByRole('dialog', { name: /^Settings/ });
  const items = settings.getByRole('textbox', { name: 'Items Per Page' });

  // A change, then Close: the panel keeps it as a draft and offers it back, by confirm(), on the next visit.
  await openSettings();
  const changed = (await items.inputValue()) === '12' ? '13' : '12';
  await items.fill(changed);
  await settings.getByRole('button', { name: 'Close' }).click();
  await expect(settings).toBeHidden();
  await page.reload();

  await openSettings();
  const asked = page.getByRole('dialog', { name: 'Unsaved settings found' });
  await expect(asked).toHaveCount(1);
  await asked.getByRole('button', { name: 'Restore' }).click({ timeout: 5_000 });
  await expect(asked).toHaveCount(0);
  await expect(items).toHaveValue(changed);

  // Restoring tells the user once, in one toast. Nothing was saved, and the browser context ends with the test.
  const toast = page.locator('.mullion-toast').filter({ hasText: 'Settings restored' });
  await expect(toast).toHaveCount(1);
  await page.waitForTimeout(500);
  await expect(toast).toHaveCount(1);
});
