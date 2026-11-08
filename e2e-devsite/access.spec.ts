/**
 * The designer's Access tab reading (2026-11-08), checked on live data: "Total users:" with a number, a grant whose
 * user was deleted named as one, each resolved request with its own word, tone and email, and the source badge sized
 * to its word. The data is made once on a private QA campaign: two grants, one to a user since deleted, and a pending,
 * an approved and a denied request. Mail is off for every call that makes it.
 */
import { test, expect } from '@playwright/test';
import { qaCampaign, qaUser, rest, shotsDir, wp } from './wp';

const TITLE = 'Mullion QA: access';
let id = 0;
test.beforeAll(() => {
  id = qaCampaign(TITLE, { photos: 1, spaceId: 1, visibility: 'private' });
  const grant = (userId: number) => rest('POST', `/campaigns/${id}/access`, { userId, source: 'campaign', action: 'grant', access_level: 'viewer' });
  const grants = rest<{ items: Array<{ userId: number; user?: unknown }> }>('GET', `/campaigns/${id}/access`).data.items;
  const editor = qaUser('mullion-qa-editor', 'mullion_editor');
  if (!grants.some((g) => Number(g.userId) === editor.id)) grant(editor.id);
  if (!grants.some((g) => !g.user)) {
    const temp = qaUser('mullion-qa-deleted', 'subscriber');
    grant(temp.id);
    wp('user', 'delete', String(temp.id), '--yes');
  }
  const requests = rest<Array<{ email: string; status: string; token: string }>>('GET', `/campaigns/${id}/access-requests`).data;
  const other = qaUser('mullion-qa-editor-no-grant', 'mullion_editor');
  for (const email of ['qa-pending@example.invalid', 'qa-denied@example.invalid', `${other.login}@example.invalid`]) {
    if (!requests.some((r) => r.email === email)) rest('POST', `/campaigns/${id}/access-requests`, { email });
  }
  for (const r of rest<Array<{ email: string; status: string; token: string }>>('GET', `/campaigns/${id}/access-requests`).data) {
    if (r.status !== 'pending') continue;
    if (r.email === 'qa-denied@example.invalid') rest('POST', `/campaigns/${id}/access-requests/${r.token}/deny`, {});
    if (r.email === `${other.login}@example.invalid`) rest('POST', `/campaigns/${id}/access-requests/${r.token}/approve`, {});
  }
});
test.use({ viewport: { width: 1440, height: 900 } });

test('the Access tab on live data, as the designer read it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Admin menu' }).click();
  await page.getByRole('menuitem', { name: 'Admin Panel' }).click();
  await page.getByRole('tab', { name: 'Access' }).click();
  const campaign = page.getByRole('combobox', { name: /campaign/i }).first();
  await campaign.click();
  await page.getByRole('option', { name: TITLE }).click();

  const deleted = page.getByRole('row').filter({ hasText: 'Deleted user' });
  await expect(deleted, 'a grant whose user was deleted').toHaveCount(1);
  await expect(deleted).toContainText(/User #\d+/);
  await expect(page.getByText('Total users:').locator('..')).toHaveText(/Total users:\s*3$/);

  const badge = page.getByRole('row').filter({ hasText: 'mullion-qa-editor@example.invalid' }).locator('.mullion-badge').filter({ hasText: 'Campaign' }).first();
  const cell = badge.locator('xpath=ancestor::td[1]');
  const [b, c] = [(await badge.boundingBox())!, (await cell.boundingBox())!];
  expect(b.width, 'the source badge sizes to its word').toBeLessThan(c.width * 0.6);

  // The request's row, not the grant's: the approved requester holds a grant too.
  const resolved = (email: string) => page.getByRole('row').filter({ hasText: email }).filter({ hasText: /approved|denied/i }).locator('.mullion-badge').first();
  await expect(resolved('mullion-qa-editor-no-grant@example.invalid')).toHaveAttribute('data-mullion-tone', 'success');
  await expect(resolved('qa-denied@example.invalid')).toHaveAttribute('data-mullion-tone', 'danger');
  await expect(page.getByRole('row').filter({ hasText: 'qa-pending@example.invalid' })).toHaveCount(1);
  await page.screenshot({ path: `${shotsDir()}/access-tab-live.png`, fullPage: true });
});
