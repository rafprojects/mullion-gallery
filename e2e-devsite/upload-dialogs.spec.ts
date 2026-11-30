/**
 * Runbook UP1, UP2 and AP1 on the real site, in the upload dialogs a person used to check by hand (checklist M4 to M6).
 * UP1: a dropped connection keeps the files to retry, and the retry brings each in once. UP2: a dialog closed while
 * its upload runs lets it finish, and a toast reports it or offers the list back. AP1: a list kept behind a closed
 * dialog stays with the campaign it was started for. The connection is dropped with the browser's own offline switch,
 * under an upload held in flight. Every photo is made fresh and removed afterwards, through the site.
 */
import { test, expect } from '@playwright/test';
import { keepTemplate, qaCampaign, qaTemplate, shotsDir } from './wp';
import { chooseAndUpload, fileName, freshPhotos, holdNextUpload, mediaAdded, mediaIds, openAdminPanel, openUploadDialog, removeAddedMedia, type UploadPlace } from './upload-helpers';

const A = 'Mullion QA: uploads';
const B = 'Mullion QA: uploads B';
const TEMPLATE = 'Mullion QA: uploads layout';
let idA = 0;
let idB = 0;
let beforeA: string[] = [];
let beforeB: string[] = [];
let restoreTemplate: () => void = () => {};

test.beforeAll(() => {
  idA = qaCampaign(A, { photos: 1, spaceId: 1 });
  idB = qaCampaign(B, { photos: 1, spaceId: 1 });
});
test.beforeEach(() => {
  beforeA = mediaIds(idA);
  beforeB = mediaIds(idB);
  restoreTemplate = keepTemplate(qaTemplate(TEMPLATE));
});
test.afterEach(async ({ page, context }) => {
  await context.setOffline(false);
  await removeAddedMedia(page, idA, beforeA);
  await removeAddedMedia(page, idB, beforeB);
  restoreTemplate();
});
test.use({ viewport: { width: 1280, height: 900 } });

const OTHER_THREE: UploadPlace[] = ['media-tab', 'manage-media', 'builder'];
const ALL_FOUR: UploadPlace[] = ['row', ...OTHER_THREE];

for (const place of OTHER_THREE) {
  test(`UP1 in ${place}: a dropped connection keeps three files to retry, and the retry brings each in once`, async ({ page, context }, testInfo) => {
    const photos = freshPhotos(testInfo.outputDir);
    await holdNextUpload(page, context, 'drop');
    const dialog = await openUploadDialog(page, place, A, { template: TEMPLATE });
    await chooseAndUpload(page, dialog, photos);

    await expect(dialog.getByRole('alert')).toContainText('connection dropped', { timeout: 30_000 });
    await expect(dialog.getByRole('button', { name: 'Retry 3 files' })).toBeVisible();
    for (const photo of photos) await expect(dialog.getByText(fileName(photo))).toBeVisible();
    await dialog.screenshot({ path: `${shotsDir()}/UP1-${place}-dropped.png` });

    await context.setOffline(false);
    await dialog.getByRole('button', { name: 'Retry 3 files' }).click();
    await expect.poll(() => mediaAdded(idA, beforeA).length, { timeout: 60_000, message: 'each photo once' }).toBe(3);
    await page.waitForTimeout(2000);
    expect(mediaAdded(idA, beforeA), 'no photo twice').toHaveLength(3);
    expect(mediaAdded(idB, beforeB), 'nothing in the other campaign').toHaveLength(0);
  });
}

/** The toasts on screen: what a closed dialog's upload raises when it ends. */
function toasts(page: import('@playwright/test').Page) {
  return page.locator('.mullion-toast');
}
async function toastTexts(page: import('@playwright/test').Page): Promise<string> {
  return (await toasts(page).allTextContents()).map((t) => t.trim()).join(' | ') || '(no toast)';
}

for (const place of ALL_FOUR) {
  test(`UP2 in ${place}, run 1: closed while uploading, the upload carries on and a toast says how many arrived`, async ({ page, context }, testInfo) => {
    const photos = freshPhotos(testInfo.outputDir);
    const released = await holdNextUpload(page, context, 'slow', 4000);
    const dialog = await openUploadDialog(page, place, A, { template: TEMPLATE });
    await chooseAndUpload(page, dialog, photos);
    await dialog.getByRole('button', { name: 'Close' }).first().click();
    await expect(dialog).toBeHidden();
    expect(released(), 'the request was still in flight when the dialog closed').toBe(false);

    const toast = toasts(page).filter({ hasText: /\b3\b/ });
    await expect(toast, `a toast with the count; on screen: ${await toastTexts(page)}`).toBeVisible({ timeout: 60_000 });
    console.log(`UP2 ${place} run 1 toast: ${(await toast.first().textContent())?.trim()}`);
    await expect.poll(() => mediaAdded(idA, beforeA).length, { timeout: 60_000 }).toBe(3);
  });

  test(`UP2 in ${place}, run 2: closed and then dropped, the toast offers Open and stays, and Open brings the list back`, async ({ page, context }, testInfo) => {
    const photos = freshPhotos(testInfo.outputDir);
    await holdNextUpload(page, context, 'drop', 4000);
    const dialog = await openUploadDialog(page, place, A, { template: TEMPLATE });
    await chooseAndUpload(page, dialog, photos);
    await dialog.getByRole('button', { name: 'Close' }).first().click();
    await expect(dialog).toBeHidden();

    const open = toasts(page).getByRole('button', { name: 'Open', exact: true });
    try {
      await expect(open).toBeVisible({ timeout: 30_000 });
    } finally {
      console.log(`UP2 ${place} run 2 toasts: ${await toastTexts(page)}`);
    }
    await page.waitForTimeout(15_000);
    await expect(open, 'the toast stays until it is dismissed').toBeVisible();

    await context.setOffline(false);
    await open.click();
    const back = page.getByRole('dialog', { name: place === 'manage-media' ? 'Manage Media' : /Add media/i });
    await expect(back).toBeVisible();
    for (const photo of photos) await expect(back.getByText(fileName(photo))).toBeVisible();
    await expect(back.getByRole('button', { name: 'Retry 3 files' })).toBeVisible();
    await back.screenshot({ path: `${shotsDir()}/UP2-${place}-reopened.png` });

    await back.getByRole('button', { name: 'Retry 3 files' }).click();
    await expect.poll(() => mediaAdded(idA, beforeA).length, { timeout: 60_000 }).toBe(3);
  });

  test(`UP2 in ${place}, run 3: closed and then dropped, the dialog opened the ordinary way shows the same list`, async ({ page, context }, testInfo) => {
    const photos = freshPhotos(testInfo.outputDir);
    await holdNextUpload(page, context, 'drop', 4000);
    const dialog = await openUploadDialog(page, place, A, { template: TEMPLATE });
    await chooseAndUpload(page, dialog, photos);
    await dialog.getByRole('button', { name: 'Close' }).first().click();
    await expect(dialog).toBeHidden();
    await expect(toasts(page).getByRole('button', { name: 'Open', exact: true })).toBeVisible({ timeout: 30_000 });
    await context.setOffline(false);

    // Not through the toast: the same campaign's dialog, opened the way a person opens it.
    const again = await openUploadDialog(page, place, A, { template: TEMPLATE, fresh: false });
    for (const photo of photos) await expect(again.getByText(fileName(photo))).toBeVisible();
    await again.getByRole('button', { name: 'Retry 3 files' }).click();
    await expect.poll(() => mediaAdded(idA, beforeA).length, { timeout: 60_000 }).toBe(3);
  });
}

/**
 * AP1 (user decision, 2026-11-03): a list kept behind a closed dialog belongs to the campaign it was started for. A's
 * upload is held in flight long enough to open B's dialog, then the connection drops under it.
 */
for (const place of ['row', 'media-tab', 'manage-media'] as UploadPlace[]) {
  test(`AP1 in ${place}: a kept list stays with campaign A, and B's dialog is empty`, async ({ page, context }, testInfo) => {
    const photos = freshPhotos(testInfo.outputDir);
    await holdNextUpload(page, context, 'drop', 9000);
    const dialogA = await openUploadDialog(page, place, A);
    await chooseAndUpload(page, dialogA, photos);
    await dialogA.getByRole('button', { name: 'Close' }).first().click();
    await expect(dialogA).toBeHidden();

    if (place === 'manage-media') await page.keyboard.press('Escape'); // A's viewer, so B's card can be opened
    const dialogB = await openUploadDialog(page, place, B, { fresh: false });
    for (const photo of photos) await expect(dialogB.getByText(fileName(photo)), "B's dialog never lists A's files").toHaveCount(0);
    await expect(dialogB.getByRole('button', { name: /Retry/ })).toHaveCount(0);
    if (place === 'media-tab') {
      for (const photo of photos) await expect(page.getByText(fileName(photo)), "B's grid never shows A's photos").toHaveCount(0);
    }
    await dialogB.getByRole('button', { name: 'Close' }).first().click();
    await expect(dialogB).toBeHidden();

    const open = toasts(page).getByRole('button', { name: 'Open', exact: true });
    await expect(open).toBeVisible({ timeout: 30_000 });
    await context.setOffline(false);
    await open.click();
    const back = page.getByRole('dialog', { name: place === 'manage-media' ? 'Manage Media' : /Add media/i });
    await expect(back).toBeVisible();
    if (place === 'row') await expect(back).toHaveAccessibleName(new RegExp(A.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'));
    if (place === 'media-tab') await expect(page.getByRole('combobox', { name: 'Campaign', exact: true, includeHidden: true })).toHaveText(A);
    for (const photo of photos) await expect(back.getByText(fileName(photo))).toBeVisible();
    await back.getByRole('button', { name: 'Retry 3 files' }).click();
    await expect.poll(() => mediaAdded(idA, beforeA).length, { timeout: 60_000 }).toBe(3);
    expect(mediaAdded(idB, beforeB), 'nothing reached B').toHaveLength(0);
  });
}

test('AP1 in the campaign editor: an upload left running in A never shows in B, and lands in A', async ({ page, context }, testInfo) => {
  const photos = freshPhotos(testInfo.outputDir);
  const stem = (path: string) => fileName(path).replace(/\.jpg$/, '');
  const released = await holdNextUpload(page, context, 'slow', 9000);
  await openAdminPanel(page);

  const closeEditor = async (editor: import('@playwright/test').Locator) => {
    await editor.getByRole('button', { name: 'Close' }).first().click();
    const discard = page.getByRole('button', { name: 'Discard', exact: true });
    if (await discard.isVisible({ timeout: 1500 }).catch(() => false)) await discard.click();
    await expect(editor).toBeHidden();
  };
  const openEditorMedia = async (title: string) => {
    await page.getByRole('button', { name: `Edit ${title}`, exact: true }).click();
    const editor = page.getByRole('dialog', { name: 'Edit Campaign' });
    await editor.getByRole('tab', { name: /^Media/ }).click();
    return editor;
  };

  const editorA = await openEditorMedia(A);
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), editorA.getByRole('button', { name: /^Choose up to \d+ files$/ }).click()]);
  await chooser.setFiles(photos);
  await closeEditor(editorA);

  const editorB = await openEditorMedia(B);
  expect(released(), "B's editor was opened while A's upload still ran").toBe(false);
  for (const photo of photos) await expect(editorB.getByRole('group', { name: new RegExp(stem(photo)) })).toHaveCount(0);
  await closeEditor(editorB);

  await expect.poll(() => mediaAdded(idA, beforeA).length, { timeout: 60_000 }).toBe(3);
  expect(mediaAdded(idB, beforeB), 'nothing reached B').toHaveLength(0);
  const editorAgain = await openEditorMedia(A);
  for (const photo of photos) await expect(editorAgain.getByRole('group', { name: new RegExp(stem(photo)) })).toHaveCount(1);
  await closeEditor(editorAgain);
});
