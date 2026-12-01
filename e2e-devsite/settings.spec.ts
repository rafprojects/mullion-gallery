/**
 * Runbook LD3 and G1: a save keeps what this build does not know, and drops only a retired setting (P81-B's ladder
 * answers, P81-G). A gallery in a space saves its Settings panel to that space's overrides, and passes any changed
 * global key on to the global settings; the classic settings page saves the global settings. Both paths are checked.
 * Set up and read back with WP-CLI; everything changed is put back after.
 */
import { test, expect, type Page } from '@playwright/test';
import { keepSettings, keepSpace, setSpaceOverride, settings, spaceOverride, wp } from './wp';

/** The space whose page the panel saves from: `test-2`, on /meower/, which overrides nothing by default. */
const SPACE = 2;
const SPACE_PAGE = '/meower/';

let restores: Array<() => void> = [];
test.beforeEach(() => {
  restores = [keepSettings(), keepSpace(SPACE)];
});
test.afterEach(() => restores.forEach((restore) => restore()));

/** Change one setting in the space's Settings panel and save it. */
async function saveOneChangeFromThePanel(page: Page) {
  await page.goto(SPACE_PAGE);
  await page.getByRole('button', { name: 'Admin menu' }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  const dialog = page.getByRole('dialog', { name: /^Settings/ });
  await expect(dialog.getByRole('tab', { name: 'Appearance' })).toBeVisible();
  // Items Per Page, on the first tab without opening a section; any one real change will do.
  const items = dialog.getByRole('textbox', { name: 'Items Per Page' });
  await items.fill((await items.inputValue()) === '12' ? '13' : '12');
  const saved = page.waitForResponse((r) => /\/mullion-gallery\/v1\/(spaces\/\d+\/)?settings/.test(r.url()) && r.request().method() !== 'GET');
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  expect((await saved).status()).toBe(200);
}

async function saveTheClassicSettingsPage(page: Page) {
  await page.goto('/wp-admin/edit.php?post_type=mullion_campaign&page=mullion-settings');
  await page.locator('form[action="options.php"] [type="submit"]').first().click();
  await page.waitForURL(/settings-updated=true/);
}

test('LD3: a global save keeps an unknown setting and drops a retired one', async ({ page }) => {
  wp('option', 'patch', 'insert', 'mullion_settings', 'a_future_setting', 'kept');
  wp('option', 'patch', 'insert', 'mullion_settings', 'modal_close_button_size', '40');
  await saveTheClassicSettingsPage(page);
  const stored = settings();
  expect(stored.a_future_setting).toBe('kept');
  expect(stored).not.toHaveProperty('modal_close_button_size');
});

test('G1: a newer theme and adapter survive a space panel save and a global save, and the gallery still draws', async ({ page }) => {
  wp('option', 'patch', 'update', 'mullion_settings', 'theme', 'a-newer-theme');
  wp('option', 'patch', 'update', 'mullion_settings', 'gallery_config', 'breakpoints', 'tablet', 'image', 'adapterId', 'a-newer-adapter');
  setSpaceOverride(SPACE, 'a_newer_override', 'kept');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto(SPACE_PAGE);
  await expect(page.getByRole('button', { name: 'Admin menu' })).toBeVisible();
  expect(errors, 'the gallery draws with the values it cannot read').toEqual([]);

  await saveOneChangeFromThePanel(page);
  let stored = settings() as { theme: string; gallery_config: { breakpoints: { tablet: { image: { adapterId: string } } } } };
  expect(stored.theme).toBe('a-newer-theme');
  expect(stored.gallery_config.breakpoints.tablet.image.adapterId).toBe('a-newer-adapter');
  expect(spaceOverride(SPACE, 'a_newer_override')).toBe('kept');

  await saveTheClassicSettingsPage(page);
  stored = settings() as typeof stored;
  expect(stored.theme).toBe('a-newer-theme');
  expect(stored.gallery_config.breakpoints.tablet.image.adapterId).toBe('a-newer-adapter');
});
