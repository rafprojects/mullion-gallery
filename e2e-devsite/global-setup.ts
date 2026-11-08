/**
 * Sign in to the dev site once, as the administrator, and keep the session for every check.
 */
import { chromium, type FullConfig } from '@playwright/test';
import { mkdirSync } from 'node:fs';

export default async function globalSetup(config: FullConfig) {
  const user = process.env.MULLION_DEVSITE_USER;
  const password = process.env.MULLION_DEVSITE_PASSWORD;
  if (!user || !password) throw new Error('Set MULLION_DEVSITE_USER and MULLION_DEVSITE_PASSWORD (see the /see-wp skill).');
  const baseURL = config.projects[0]!.use.baseURL!;
  mkdirSync('e2e-devsite/.auth', { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ ignoreHTTPSErrors: true });
  await page.goto(`${baseURL}/wp-login.php`);
  await page.fill('#user_login', user);
  await page.fill('#user_pass', password);
  await Promise.all([page.waitForURL(/wp-admin/), page.click('#wp-submit')]);
  await page.context().storageState({ path: 'e2e-devsite/.auth/admin.json' });
  await browser.close();
}
