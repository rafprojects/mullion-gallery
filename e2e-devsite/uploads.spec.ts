/**
 * Runbook UP1 on the real site, for a campaign row's Add media: a connection dropped mid-upload keeps the files
 * listed with the reason above the button and "Retry 3 files"; back online, Retry finishes and each photo arrives
 * once. The browser's own offline switch drops it, with the upload held long enough to be caught in flight. The
 * photos are made fresh for each run, so the near-duplicate check has nothing to say, and removed afterwards.
 */
import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { deleteAttachmentsThroughSite, qaCampaign, rest, shotsDir } from './wp';

const TITLE = 'Mullion QA: uploads';
let campaignId = 0;
let mediaBefore: string[] = [];
test.beforeAll(() => { campaignId = qaCampaign(TITLE, { photos: 1, spaceId: 1 }); });
test.beforeEach(() => {
  mediaBefore = rest<{ items: Array<{ id: string }> }>('GET', `/campaigns/${campaignId}/media`).data.items.map((m) => m.id);
});
test.afterEach(async ({ page }) => {
  // Remove what the check added: the campaign's new media items, then their attachments and files, through the site.
  const now = rest<{ items: Array<{ id: string; attachmentId?: number }> }>('GET', `/campaigns/${campaignId}/media`).data.items;
  const added = now.filter((m) => !mediaBefore.includes(m.id));
  for (const item of added) rest('DELETE', `/campaigns/${campaignId}/media/${item.id}`);
  await deleteAttachmentsThroughSite(page.request, added.flatMap((m) => (m.attachmentId ? [m.attachmentId] : [])));
});
test.use({ viewport: { width: 1280, height: 900 } });

/** Three small photos with content of their own, made for this run. */
function freshPhotos(dir: string): string[] {
  mkdirSync(dir, { recursive: true });
  const stamp = Date.now();
  const script = [
    'import sys, random',
    'from PIL import Image, ImageDraw',
    'for i, path in enumerate(sys.argv[1:]):',
    '    random.seed(f"{path}")',
    '    img = Image.new("RGB", (600, 400), tuple(random.randrange(256) for _ in range(3)))',
    '    d = ImageDraw.Draw(img)',
    '    for _ in range(40):',
    '        x0, y0 = random.randrange(560), random.randrange(360)',
    '        d.rectangle([x0, y0, x0 + random.randrange(1, 200), y0 + random.randrange(1, 150)], fill=tuple(random.randrange(256) for _ in range(3)))',
    '    img.save(path, quality=90)',
  ].join('\n');
  const paths = [1, 2, 3].map((n) => `${dir}/qa-upload-${stamp}-${n}.jpg`);
  execFileSync('python3', ['-c', script, ...paths]);
  return paths;
}

test('UP1: a dropped connection keeps three files to retry, and the retry brings each in once', async ({ page, context }, testInfo) => {
  const photos = freshPhotos(testInfo.outputDir);
  let attempt = 0;
  await page.route('**/wp-json/mullion-gallery/v1/media/upload**', async (route) => {
    attempt += 1;
    if (attempt === 1) {
      // Held in flight, then the connection goes, as DevTools' Offline would take it.
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await context.setOffline(true);
      await route.abort('internetdisconnected');
      return;
    }
    await route.continue();
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Admin menu' }).click();
  await page.getByRole('menuitem', { name: 'Admin Panel' }).click();
  await page.getByRole('button', { name: `More actions for ${TITLE}` }).click();
  await page.getByRole('menuitem', { name: 'Add media' }).click();
  const dialog = page.getByRole('dialog', { name: /Add media/i });
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), dialog.getByRole('button', { name: /Choose file/i }).click()]);
  await chooser.setFiles(photos);
  await dialog.getByRole('button', { name: 'Upload 3 files' }).click();

  await expect(dialog.getByRole('alert')).toContainText('connection dropped');
  await expect(dialog.getByRole('button', { name: 'Retry 3 files' })).toBeVisible();
  for (const photo of photos) await expect(dialog.getByText(photo.split('/').pop()!)).toBeVisible();
  await dialog.screenshot({ path: `${shotsDir()}/UP1-row-add-media-dropped.png` });

  await context.setOffline(false);
  await dialog.getByRole('button', { name: 'Retry 3 files' }).click();
  await expect(dialog).toBeHidden({ timeout: 60_000 });

  const added = rest<{ items: Array<{ id: string }> }>('GET', `/campaigns/${campaignId}/media`).data.items.filter((m) => !mediaBefore.includes(m.id));
  expect(added, 'each photo once').toHaveLength(3);
});
