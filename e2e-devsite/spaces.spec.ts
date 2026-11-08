/**
 * Runbook SP2 on the real site: archiving and restoring a space, as the system admin on wp-admin's Gallery Spaces and
 * as an editor granted the space, and that an editor with no grant never sees it. The space, its campaign and the two
 * QA editors are test data, made once; each run sets the QA editors a fresh password and leaves the space active.
 */
import { test, expect, type Browser, type Page } from '@playwright/test';
import { qaCampaign, qaPage, qaSpace, qaUser, rest, wp } from './wp';

const SLUG = 'mullion-qa-archive';
const NAME = 'Mullion QA Archive';
let spaceId = 0;
let spacePage = '';
let granted: { id: number; login: string; password: string };
let ungranted: { id: number; login: string; password: string };

test.beforeAll(() => {
  spaceId = qaSpace(SLUG, NAME);
  rest('POST', `/spaces/${spaceId}/restore`, {});
  qaCampaign('Mullion QA: in the archive space', { photos: 2, spaceId });
  granted = qaUser('mullion-qa-editor', 'mullion_editor');
  ungranted = qaUser('mullion-qa-editor-no-grant', 'mullion_editor');
  rest('POST', `/spaces/${spaceId}/access`, { userId: granted.id });
  // The editor's way in is a gallery in the space their grant is for.
  spacePage = qaPage('mullion-qa-archive-space', 'Mullion QA: the archive space', [`[mullion-gallery space="${SLUG}"]`]);
});
test.afterAll(() => { rest('POST', `/spaces/${spaceId}/restore`, {}); });

async function signedIn(browser: Browser, user: { login: string; password: string }): Promise<Page> {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, storageState: { cookies: [], origins: [] } });
  const page = await context.newPage();
  await page.goto('/wp-login.php');
  await page.fill('#user_login', user.login);
  await page.fill('#user_pass', user.password);
  await Promise.all([page.waitForURL((url) => !url.pathname.endsWith('wp-login.php')), page.click('#wp-submit')]);
  return page;
}

const restoredInAudit = () => wp('db', 'query',
  `SELECT COUNT(*) FROM ${wp('db', 'prefix')}mullion_audit_log WHERE action LIKE 'space.restored%' AND created_at > NOW() - INTERVAL 10 MINUTE`,
  '--skip-column-names');

test('SP2: the system admin archives and restores a space on Gallery Spaces', async ({ page }) => {
  await page.goto('/wp-admin/edit.php?post_type=mullion_campaign&page=mullion-spaces');
  const archive = page.getByRole('button', { name: `Archive ${NAME}` });
  await expect(archive).toBeVisible({ timeout: 30_000 });
  expect(await archive.getAttribute('data-mullion-tone'), 'a neutral action').not.toBe('danger');
  await archive.click();
  await expect(page.getByText(`Space "${NAME}" archived`)).toBeVisible();
  await expect(page.getByRole('button', { name: NAME, exact: true })).toHaveCount(0);

  await page.getByRole('switch', { name: 'Include archived' }).click();
  const row = page.locator('tr', { hasText: NAME });
  await expect(row).toContainText('Archived');
  await expect(page.getByRole('button', { name: NAME, exact: true }), 'an archived space is not chosen').toHaveCount(0);
  await page.getByRole('button', { name: `Restore ${NAME}` }).click();
  await expect(page.getByText(`Space "${NAME}" restored`)).toBeVisible();
  await expect(row).not.toContainText('Archived');

  // Intact: its slug, its campaign and the editor's grant.
  const spaces = rest<Array<{ id: number | string; slug: string }>>('GET', '/spaces').data;
  expect(spaces.find((s) => Number(s.id) === spaceId)?.slug).toBe(SLUG);
  expect(rest<{ items: Array<{ title: string }> }>('GET', `/campaigns?space=${spaceId}`).data.items.map((c) => c.title)).toContain('Mullion QA: in the archive space');
  const grants = rest<{ items: Array<{ userId: number | string }> }>('GET', `/spaces/${spaceId}/access`).data.items;
  expect(grants.map((g) => Number(g.userId))).toContain(granted.id);
  expect(Number(restoredInAudit()), 'the audit log has "Space restored"').toBeGreaterThan(0);
});

test('SP2: an editor granted the space archives and restores it; one with no grant never sees it', async ({ browser }) => {
  const editor = await signedIn(browser, granted);
  await editor.goto(spacePage);
  await editor.getByRole('button', { name: 'Admin menu' }).click();
  await editor.getByRole('menuitem', { name: 'Admin Panel' }).click();
  await editor.getByRole('button', { name: /Manage spaces/i }).click();
  const dialog = editor.getByRole('dialog', { name: /spaces/i });
  await dialog.getByRole('button', { name: `Archive ${NAME}` }).click();
  await expect(editor.getByText(`Space "${NAME}" archived`)).toBeVisible();
  await dialog.getByRole('switch', { name: 'Include archived' }).click();
  await dialog.getByRole('button', { name: `Restore ${NAME}` }).click();
  await expect(editor.getByText(`Space "${NAME}" restored`)).toBeVisible();
  await editor.context().close();

  const other = await signedIn(browser, ungranted);
  await other.goto(spacePage);
  await other.getByRole('button', { name: 'Admin menu' }).click();
  await expect(other.getByRole('menuitemradio', { name: NAME })).toHaveCount(0);
  await other.context().close();
  // The list that editor's session is given, archived spaces included, has no such space.
  const theirs = rest<Array<{ slug: string }>>('GET', '/spaces?include_archived=1', undefined, ungranted.login);
  expect(theirs.status).toBe(200);
  expect(theirs.data.map((s) => s.slug)).not.toContain(SLUG);
  const grantedList = rest<Array<{ slug: string }>>('GET', '/spaces', undefined, granted.login).data.map((s) => s.slug);
  expect(grantedList, 'while the granted editor\'s list has it').toContain(SLUG);
});
