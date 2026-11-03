/**
 * P81-B: what an upload dialog offers after a failure (designer, 2026-11-03).
 *
 * The button names what pressing it does, and Retry is offered only where
 * retrying can work: files a dropped connection left are retried; a file the
 * server refused stays listed with its reason and is not sent again; Done once
 * only refusals remain. Driven in a browser on the Media tab's Add Media dialog,
 * with the connection really dropped (`route.abort`), since that is the failure
 * a mocked transport can only describe.
 */

import { test, expect, type Page, type Route } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const json = (body: unknown, status = 200) => (route: Route) =>
  route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

async function openAddMedia(page: Page, upload: (route: Route) => Promise<void>) {
  await page.addInitScript(() => {
    const g = window as Window & Record<string, unknown>;
    g.__MULLION_AUTH_PROVIDER__ = 'wp-jwt';
    g.__MULLION_API_BASE__ = 'http://localhost:5173';
    g.__MULLION_CONFIG__ = { enableJwt: true };
    localStorage.setItem('mullion_access_token', 'fake-token');
    localStorage.setItem('mullion_user', JSON.stringify({ id: '1', email: 'admin@example.com', role: 'admin' }));
  });
  const campaigns = {
    items: [{
      id: '101', companyId: 'acme', title: 'Admin Campaign', description: 'd',
      thumbnail: 'https://example.com/thumb.jpg', coverImage: 'https://example.com/cover.jpg',
      status: 'active', visibility: 'private', tags: [], createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z',
    }],
  };
  await page.route('**/wp-json/jwt-auth/v1/token/validate', json({}));
  await page.route('**/wp-json/mullion-gallery/v1/permissions', json({ campaignIds: ['101'], isAdmin: true }));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns', json(campaigns));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns?**', json(campaigns));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns/101/media', json([]));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns/101/media/batch', async (route) => {
    const body = route.request().postDataJSON() as { items?: Array<Record<string, unknown>> };
    const added = (body.items ?? []).map((item, i) => ({ id: `m${i + 1}`, ...item }));
    await json({ added, failed: [] }, 201)(route);
  });
  await page.route('**/wp-json/mullion-gallery/v1/media/upload', upload);

  await page.goto('/');
  await page.getByRole('button', { name: 'Admin menu' }).click();
  await page.getByRole('menuitem', { name: 'Admin Panel' }).click();
  await page.getByRole('tab', { name: 'Media' }).click();
  await page.getByRole('button', { name: 'Add Media' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add Media' });
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), dialog.getByRole('button', { name: 'Choose file' }).click()]);
  await chooser.setFiles([
    { name: 'harbour.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('harbour') },
    { name: 'dusk.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('dusk') },
  ]);
  return dialog;
}

const arrived = (name: string, id: number) => ({ filename: name, success: true, attachmentId: id, url: `https://example.com/${name}`, thumbnail: `https://example.com/${name}` });

test('a dropped connection keeps both files and offers to retry them, and the retry finishes', async ({ page }) => {
  let attempts = 0;
  const dialog = await openAddMedia(page, async (route) => {
    attempts += 1;
    if (attempts === 1) return route.abort('connectionreset');
    return json({ results: [arrived('harbour.jpg', 1), arrived('dusk.jpg', 2)] }, 201)(route);
  });
  await dialog.getByRole('button', { name: 'Upload 2 files' }).click();

  const retry = dialog.getByRole('button', { name: 'Retry 2 files' });
  await expect(retry).toBeVisible();
  await expect(dialog.getByRole('alert')).toHaveText('The connection dropped before the upload finished.');
  // [P81-B] The line replaces the toast while the dialog is open (designer, 2026-11-03).
  await expect(page.locator('.mullion-toast')).toHaveCount(0);
  await retry.click();
  await expect(dialog).toBeHidden();
  expect(attempts).toBe(2);
});

test('a refused file stays listed with its reason and a remove button, and the footer Close ends it', async ({ page }) => {
  const dialog = await openAddMedia(page, json({
    results: [arrived('harbour.jpg', 1), { filename: 'dusk.jpg', success: false, error: 'File type not allowed' }],
  }, 201));
  await dialog.getByRole('button', { name: 'Upload 2 files' }).click();

  await expect(dialog.getByText('File type not allowed')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Remove dusk.jpg' })).toBeVisible();
  await expect(dialog.getByText('harbour.jpg')).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: /^(Upload|Retry|Done)/ })).toHaveCount(0);

  const results = await new AxeBuilder({ page })
    .exclude({ fromShadowDom: ['#root', '[data-base-ui-focus-guard]'] })
    .exclude({ fromShadowDom: ['[data-mullion-overlay-root]', '[data-base-ui-focus-guard]'] })
    .analyze();
  const reached = [...results.passes, ...results.violations].flatMap((r) => r.nodes).some((n) => n.html.includes('Remove dusk.jpg'));
  expect(reached, 'axe reached the dialog').toBe(true);
  expect(results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => v.id)).toEqual([]);

  await dialog.getByRole('button', { name: 'Close', exact: true }).last().click();
  await expect(dialog).toBeHidden();
});

// [P81-B] Designer, 2026-11-03: closing mid-upload hides the list, the upload goes on, and its toast offers
// "Open", which brings the list back as it was left.
test('a dialog closed mid-upload is reopened from its toast, with the files to retry', async ({ page }) => {
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const dialog = await openAddMedia(page, async (route) => {
    await gate;
    await route.abort('connectionreset');
  });
  await dialog.getByRole('button', { name: 'Upload 2 files' }).click();
  await dialog.getByRole('button', { name: 'Close', exact: true }).last().click();
  await expect(dialog).toBeHidden();

  release();
  const toast = page.locator('.mullion-toast', { hasText: 'The connection dropped before the upload finished.' });
  await expect(toast).toBeVisible();
  await toast.getByRole('button', { name: 'Open' }).click();
  await expect(dialog.getByRole('button', { name: 'Retry 2 files' })).toBeVisible();
});

// [P81-B] User decision, 2026-11-03: a kept list belongs to the campaign it was started for. Manage Media for another
// campaign opens on that campaign's own list; opened again for the first, it shows the kept list, and a retry goes
// to the campaign the files were for.
test('Manage Media keeps a list per campaign', async ({ page }) => {
  await page.addInitScript(() => {
    const g = window as Window & Record<string, unknown>;
    g.__MULLION_AUTH_PROVIDER__ = 'wp-jwt';
    g.__MULLION_API_BASE__ = 'http://localhost:5173';
    g.__MULLION_CONFIG__ = { enableJwt: true };
    localStorage.setItem('mullion_access_token', 'fake-token');
    localStorage.setItem('mullion_user', JSON.stringify({ id: '1', email: 'admin@example.com', role: 'admin' }));
  });
  const campaign = (id: string, title: string) => ({
    id, companyId: 'acme', title, description: 'd', thumbnail: 'https://example.com/thumb.jpg', coverImage: 'https://example.com/cover.jpg',
    status: 'active', visibility: 'private', tags: [], createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z',
  });
  const campaigns = { items: [campaign('101', 'Harbour'), campaign('102', 'Old town')] };
  await page.route('**/wp-json/jwt-auth/v1/token/validate', json({}));
  await page.route('**/wp-json/mullion-gallery/v1/permissions', json({ campaignIds: ['101', '102'], isAdmin: true }));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns', json(campaigns));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns?**', json(campaigns));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns/*/media', json([]));
  const batches: string[] = [];
  await page.route('**/wp-json/mullion-gallery/v1/campaigns/*/media/batch', async (route) => {
    batches.push(/campaigns\/(\w+)\/media\/batch/.exec(route.request().url())![1]!);
    const body = route.request().postDataJSON() as { items?: Array<Record<string, unknown>> };
    await json({ added: (body.items ?? []).map((item, i) => ({ id: `n${i}`, ...item })), failed: [] }, 201)(route);
  });
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let attempts = 0;
  await page.route('**/wp-json/mullion-gallery/v1/media/upload', async (route) => {
    attempts += 1;
    if (attempts === 1) {
      await gate;
      return route.abort('connectionreset');
    }
    return json({ results: [arrived('harbour.jpg', 1), arrived('dusk.jpg', 2)] }, 201)(route);
  });

  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Manage Media' });
  const manageMedia = async (title: string) => {
    const closeViewer = page.getByRole('button', { name: 'Close campaign viewer' });
    if (await closeViewer.isVisible()) await closeViewer.click();
    await page.getByRole('button', { name: `Open campaign ${title}` }).click();
    await page.getByRole('button', { name: `More actions for ${title}` }).click();
    await page.getByRole('menuitem', { name: 'Manage media' }).click();
    await expect(dialog).toBeVisible();
  };
  const closeDialog = async () => {
    await dialog.getByRole('button', { name: 'Close', exact: true }).last().click();
    await expect(dialog).toBeHidden();
  };

  await manageMedia('Harbour');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), dialog.getByRole('button', { name: /^Choose file/ }).click()]);
  await chooser.setFiles(['harbour.jpg', 'dusk.jpg'].map((name) => ({ name, mimeType: 'image/jpeg', buffer: Buffer.from(name) })));
  await dialog.getByRole('button', { name: 'Upload 2 files' }).click();
  await expect.poll(() => attempts).toBe(1);
  await closeDialog();

  await manageMedia('Old town');
  await expect(dialog.getByText('harbour.jpg')).toHaveCount(0);
  await closeDialog();

  await manageMedia('Harbour');
  await expect(dialog.getByText('harbour.jpg')).toBeVisible();
  await closeDialog();

  release();
  const toast = page.locator('.mullion-toast', { hasText: 'The connection dropped before the upload finished.' });
  await toast.getByRole('button', { name: 'Open' }).click();
  await dialog.getByRole('button', { name: 'Retry 2 files' }).click();
  await expect(dialog).toBeHidden();
  expect(batches).toEqual(['101']);
});
