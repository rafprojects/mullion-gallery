/**
 * Runbook TY8 on the real site: an empty field's "· theme" placeholder speaks in the unit its slot shows, converts
 * when the unit changes, and comes back in that unit when a typed value is cleared. The numbers are default-dark's
 * (the brand brief's 0.02em on the badges), so the default space takes that theme for the check and is put back.
 * Nothing is saved.
 */
import { test, expect, type Locator, type Page } from '@playwright/test';
import { keepSpace, setSpaceOverride, shotsDir } from './wp';

const HOME_SPACE = 1;
let restore: () => void = () => {};
test.beforeEach(() => {
  restore = keepSpace(HOME_SPACE);
  setSpaceOverride(HOME_SPACE, 'theme', 'default-dark');
});
test.afterEach(() => restore());
test.use({ viewport: { width: 1280, height: 900 } });

async function openElement(page: Page, element: string): Promise<Locator> {
  await page.goto('/');
  await page.getByRole('button', { name: 'Admin menu' }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  const dialog = page.getByRole('dialog', { name: /^Settings/ });
  await dialog.getByRole('tab', { name: 'Typography' }).click();
  await dialog.getByRole('button', { name: new RegExp(`^${element}`) }).click();
  return dialog;
}

async function setUnit(page: Page, dialog: Locator, field: RegExp, unit: string) {
  const frame = dialog.locator('.mullion-field').filter({ has: page.getByRole('textbox', { name: field }) }).first();
  await frame.getByRole('combobox', { name: 'Unit' }).click();
  await page.getByRole('option', { name: unit, exact: true }).click();
}

test('TY8: Letter Spacing on the access badge reads its theme value in each unit', async ({ page }) => {
  const dialog = await openElement(page, 'Access Badge Text');
  const spacing = dialog.getByRole('textbox', { name: /^Letter Spacing/ }).first();
  await expect(spacing).toHaveAttribute('placeholder', '0.02 · theme');
  await setUnit(page, dialog, /^Letter Spacing/, 'px');
  await expect(spacing).toHaveAttribute('placeholder', '0.24 · theme');
  await setUnit(page, dialog, /^Letter Spacing/, 'rem');
  await expect(spacing).toHaveAttribute('placeholder', '0.015 · theme');
  await dialog.screenshot({ path: `${shotsDir()}/TY8-badge-letter-spacing-rem.png` });
});

test('TY8: Gallery Title\'s Font Size converts to em, and a cleared value gives the placeholder back in em', async ({ page }) => {
  const dialog = await openElement(page, 'Gallery Title');
  const size = dialog.getByRole('textbox', { name: /^Font Size/ }).first();
  const px = Number((await size.getAttribute('placeholder'))!.split(' ')[0]);
  expect(px).toBeGreaterThan(8);
  await setUnit(page, dialog, /^Font Size/, 'em');
  const em = Number((await size.getAttribute('placeholder'))!.split(' ')[0]);
  expect(em, 'the same size, in em').toBeGreaterThan(0);
  expect(em).toBeLessThan(px);
  await size.fill('2');
  await size.fill('');
  await expect(size).toHaveAttribute('placeholder', `${em} · theme`);
});
