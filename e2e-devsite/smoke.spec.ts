/**
 * The setup itself: signed in as the administrator, the home page's gallery mounted, the Admin menu there.
 */
import { test, expect } from '@playwright/test';

test('the dev site serves a gallery to a signed-in administrator', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.mullion-gallery').first()).toBeAttached();
  await expect(page.getByRole('button', { name: 'Admin menu' })).toBeVisible({ timeout: 30_000 });
});
