/**
 * The manual QA runbook's automatable checks, run against the real dev site rather than the Vite dev server: a real
 * WordPress theme around the gallery, the real REST API and PHP, and wp-admin's own styles. Not part of CI, since it
 * needs that site; run it before a release and record each result in docs/testing/PHASE81_MANUAL_QA_RUNBOOK.md.
 *
 *   MULLION_DEVSITE_USER=... MULLION_DEVSITE_PASSWORD=... MULLION_DEVSITE_WP_PATH=/path/to/wordpress \
 *     npx playwright test -c playwright.devsite.config.ts
 *
 * The credentials and the WordPress path are the `/see-wp` skill's. WP-CLI must be on the PATH: the checks set up
 * their own test data and put back every setting they change. Screenshots for the checks a person judges land in
 * DEVSITE_OUT (default test-results/devsite-shots).
 */
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e-devsite',
  timeout: 90_000,
  retries: 0,
  // The checks share one site, its settings and its test data, so they run one at a time.
  workers: 1,
  fullyParallel: false,
  globalSetup: './e2e-devsite/global-setup.ts',
  use: {
    baseURL: process.env.MULLION_DEVSITE_URL ?? 'https://wordpress.lan',
    ignoreHTTPSErrors: true,
    storageState: 'e2e-devsite/.auth/admin.json',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, testIgnore: /firefox\.spec\.ts/ },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] }, testMatch: /firefox\.spec\.ts/ },
  ],
});
