/**
 * Captures for the runbook's checks that need a person's eyes (LD1, LD2, LD4, TY5), on each theme they name, with
 * "Apply gallery theme to editor" on: the surfaces staged one by one, so the person reviews pictures instead of
 * walking the site. The theme is set on the default space's overrides and put back. A capture that cannot be staged
 * is listed, not fatal. `compose-sheet.py` in the working folder lays them out.
 */
import { test, expect, type Page } from '@playwright/test';
import { keepSpace, qaCampaign, setSpaceOverride, shotsDir } from './wp';

const THEMES = ['default-light', 'default-dark', 'solarized-light', 'darcula'];
const HOME_SPACE = 1;
const TITLE = 'Mullion QA: 3:2 photos';

let restore: () => void = () => {};
test.beforeAll(() => { qaCampaign(TITLE, { photos: [83, 84, 86, 87], spaceId: HOME_SPACE, cover: 84 }); });
test.beforeEach(() => { restore = keepSpace(HOME_SPACE); });
test.afterEach(() => restore());
test.use({ viewport: { width: 1280, height: 900 } });

/**
 * The home page with no panel restored: the product reopens an open panel after a reload, from browser storage. The
 * storage is cleared on a same-origin page with no gallery, since a gallery page still restoring its view (about 20ms
 * after `load`) writes it straight back before the next navigation lands.
 */
async function home(page: Page) {
  await page.goto('/robots.txt');
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.goto('/');
}

async function openAdminPanel(page: Page) {
  await home(page);
  await page.getByRole('button', { name: 'Admin menu' }).click();
  await page.getByRole('menuitem', { name: 'Admin Panel' }).click();
  await expect(page.getByRole('button', { name: `Edit ${TITLE}` })).toBeVisible({ timeout: 30_000 });
}

for (const theme of THEMES) {
  test(`review sheet: ${theme}`, async ({ page }) => {
    test.setTimeout(240_000);
    setSpaceOverride(HOME_SPACE, 'theme', theme);
    setSpaceOverride(HOME_SPACE, 'apply_theme_everywhere', true);
    const missed: string[] = [];
    const shot = async (name: string, stage: () => Promise<void>) => {
      try {
        await stage();
        await page.waitForTimeout(400);
        await page.screenshot({ path: `${shotsDir()}/${theme}-${name}.png` });
      } catch (error) {
        missed.push(`${name}: ${String(error).split('\n')[0]}`);
      }
      await page.keyboard.press('Escape').catch(() => {});
    };

    await shot('01-gallery', async () => { await home(page); await expect(page.getByRole('button', { name: 'Admin menu' })).toBeVisible(); });
    await shot('02-admin-menu', async () => { await page.getByRole('button', { name: 'Admin menu' }).click(); await expect(page.getByRole('menu').filter({ has: page.getByRole('menuitem', { name: 'Admin Panel' }) })).toBeVisible(); });
    await shot('03-tooltip', async () => {
      await openAdminPanel(page);
      await page.getByRole('button', { name: 'Keyboard shortcuts' }).hover();
      await expect(page.getByText('Keyboard shortcuts (?)')).toBeVisible();
    });
    await shot('04-skip-link', async () => {
      await home(page);
      const skip = page.getByRole('link', { name: 'Skip to admin menu' }).first();
      for (let i = 0; i < 40 && !(await skip.evaluate((el) => el.matches(':focus'))); i++) await page.keyboard.press('Tab');
      await expect(skip).toBeFocused();
    });
    await shot('05-viewer-cover', async () => {
      await home(page);
      await page.getByRole('button', { name: `Open campaign ${TITLE}` }).click();
      await expect(page.getByRole('dialog', { name: `Campaign details for ${TITLE}` })).toBeVisible();
    });
    await shot('06-bulk-bar-archive-hovered', async () => {
      await openAdminPanel(page);
      await page.getByRole('checkbox', { name: `Select ${TITLE}` }).check();
      await page.getByRole('button', { name: 'Archive', exact: true }).hover();
    });
    await shot('07-keyboard-shortcuts', async () => {
      await openAdminPanel(page);
      await page.getByRole('button', { name: 'Keyboard shortcuts' }).click();
      await expect(page.getByRole('dialog', { name: 'Keyboard Shortcuts' })).toBeVisible();
    });
    await shot('08-add-media-drop-zone', async () => {
      await openAdminPanel(page);
      await page.getByRole('button', { name: `More actions for ${TITLE}` }).click();
      await page.getByRole('menuitem', { name: 'Add media' }).click();
      await expect(page.getByRole('dialog', { name: /Add media/i })).toBeVisible();
    });
    await shot('09-adapter-list', async () => {
      await home(page);
      await page.getByRole('button', { name: 'Admin menu' }).click();
      await page.getByRole('menuitem', { name: 'Settings' }).click();
      const settings = page.getByRole('dialog', { name: /^Settings/ });
      await settings.getByRole('tab', { name: 'Gallery Layout' }).click();
      await settings.getByRole('combobox').filter({ hasText: /classic|masonry|justified|grid/i }).first().click();
      await expect(page.getByRole('listbox')).toBeVisible();
    });
    expect(missed, 'captures that could not be staged').toEqual([]);
  });
}
