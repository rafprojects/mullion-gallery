/**
 * Runbook AC2 on the real site: with the Layout Builder open on one template in two tabs, a save in the first tells
 * the second "Template updated in another tab", and the warning stays until its close is pressed. The template is
 * test data, made once, and put back as it was after the save.
 */
import { test, expect, type Page } from '@playwright/test';
import { keepTemplate, qaTemplate } from './wp';

const TEMPLATE = 'Mullion QA: stale tab';
let restore: () => void = () => {};
test.beforeEach(() => { restore = keepTemplate(qaTemplate(TEMPLATE)); });
test.afterEach(() => restore());
test.use({ viewport: { width: 1440, height: 900 } });

async function openBuilder(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Admin menu' }).click();
  await page.getByRole('menuitem', { name: 'Admin Panel' }).click();
  await page.getByRole('tab', { name: 'Layouts' }).click();
  // The grid view's card reads "Edit layout ...", the list view's row "Edit ...".
  await page.getByRole('button', { name: new RegExp(`^Edit (layout )?${TEMPLATE}$`) }).first().click();
  await expect(page.getByRole('application', { name: 'Layout canvas' })).toBeVisible({ timeout: 60_000 });
}

test('AC2: the stale-tab warning stays until its close is pressed', async ({ context }) => {
  test.setTimeout(180_000);
  const first = await context.newPage();
  const second = await context.newPage();
  await openBuilder(first);
  await openBuilder(second);

  await first.bringToFront();
  await first.getByRole('button', { name: 'Add Layer' }).last().click();
  const saved = first.waitForResponse((r) => r.url().includes('/admin/layout-templates/') && r.request().method() === 'PUT');
  await first.getByRole('button', { name: 'Save', exact: true }).click();
  expect((await saved).status()).toBe(200);

  const warning = second.locator('.mullion-toast').filter({ hasText: 'Template updated in another tab' });
  await expect(warning).toHaveCount(1);
  // Well past any timer a toast is given: Mantine read `autoClose: 0` as a zero-length one.
  await second.waitForTimeout(12_000);
  await expect(warning).toBeVisible();
  await warning.getByRole('button').click();
  await expect(warning).toHaveCount(0);
});
