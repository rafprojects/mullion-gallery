/**
 * What the upload checks share: photos made fresh for each run, a campaign's media before and after, the upload held
 * in flight so the connection can be dropped under it, and the four upload dialogs opened the way a person opens them.
 */
import { expect, type BrowserContext, type Locator, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { deleteAttachmentsThroughSite, rest } from './wp';

/** Three small photos with content of their own, made for this run, so the near-duplicate check has nothing to say. */
export function freshPhotos(dir: string, count = 3): string[] {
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
  const paths = Array.from({ length: count }, (_, n) => `${dir}/qa-upload-${stamp}-${n + 1}.jpg`);
  execFileSync('python3', ['-c', script, ...paths]);
  return paths;
}

export function fileName(path: string): string {
  return path.split('/').pop() ?? path;
}

type MediaItem = { id: string; attachmentId?: number };

/** The campaign's media item ids now. */
export function mediaIds(campaignId: number): string[] {
  return rest<{ items: MediaItem[] }>('GET', `/campaigns/${campaignId}/media`).data.items.map((m) => m.id);
}

/** The campaign's media items added since `before`. */
export function mediaAdded(campaignId: number, before: string[]): MediaItem[] {
  return rest<{ items: MediaItem[] }>('GET', `/campaigns/${campaignId}/media`).data.items.filter((m) => !before.includes(m.id));
}

/** Remove what a check added to a campaign: its new media items, then their attachments and files, through the site. */
export async function removeAddedMedia(page: Page, campaignId: number, before: string[]): Promise<void> {
  const added = mediaAdded(campaignId, before);
  for (const item of added) rest('DELETE', `/campaigns/${campaignId}/media/${item.id}`);
  await deleteAttachmentsThroughSite(page.request, added.flatMap((m) => (m.attachmentId ? [m.attachmentId] : [])));
}

/**
 * Hold the next upload request in flight. `drop` takes the connection away under it after `holdMs`, as DevTools'
 * Offline would; `slow` lets it through after `holdMs`, long enough to close a dialog while it runs. Later requests
 * pass straight through. Returns a function that says whether the held request has been let through or dropped.
 */
export async function holdNextUpload(page: Page, context: BrowserContext, mode: 'drop' | 'slow', holdMs = 2500): Promise<() => boolean> {
  let held = 0;
  let settled = false;
  await page.route(/\/wp-json\/mullion-gallery\/v1\/(media\/upload|campaigns\/\d+\/media\/upload|admin\/media)/, async (route) => {
    held += 1;
    if (held > 1) {
      await route.continue();
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, holdMs));
    if (mode === 'drop') {
      await context.setOffline(true);
      await route.abort('internetdisconnected');
    } else {
      await route.continue();
    }
    settled = true;
  });
  return () => settled;
}

/** Choose files in an upload dialog's drop zone and start the upload. */
export async function chooseAndUpload(page: Page, dialog: Locator, files: string[]): Promise<void> {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), dialog.getByRole('button', { name: /Choose files/i }).click()]);
  await chooser.setFiles(files);
  await dialog.getByRole('button', { name: new RegExp(`^Upload( ${files.length} files?)?$`) }).click();
}

/** The home page with no panel restored from storage (cleared where no gallery can write it back). */
export async function home(page: Page): Promise<void> {
  await page.goto('/robots.txt');
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.goto('/');
}

export async function openAdminPanel(page: Page): Promise<void> {
  await home(page);
  await page.getByRole('button', { name: 'Admin menu' }).click();
  await page.getByRole('menuitem', { name: 'Admin Panel' }).click();
  await expect(page.getByRole('tab', { name: /^Campaigns/ })).toBeVisible({ timeout: 30_000 });
}

export type UploadPlace = 'row' | 'media-tab' | 'manage-media' | 'builder';

/**
 * Open a place's upload dialog for a campaign, as a person would, and return it. The builder's dialog uploads into
 * the campaign chosen in its "Add to" list. `fresh` false reopens from where the page already is.
 */
export async function openUploadDialog(page: Page, place: UploadPlace, title: string, options: { template?: string; fresh?: boolean } = {}): Promise<Locator> {
  const fresh = options.fresh ?? true;
  if (place === 'row') {
    if (fresh) await openAdminPanel(page);
    await page.getByRole('button', { name: `More actions for ${title}`, exact: true }).click();
    await page.getByRole('menuitem', { name: 'Add media' }).click();
    return page.getByRole('dialog', { name: /Add media/i });
  }
  if (place === 'media-tab') {
    if (fresh) {
      await openAdminPanel(page);
      await page.getByRole('tab', { name: /^Media/ }).click();
    }
    await chooseCampaignAboveList(page, title);
    await page.getByRole('button', { name: 'Add Media', exact: true }).click();
    return page.getByRole('dialog', { name: /Add media/i });
  }
  if (place === 'manage-media') {
    if (fresh) await home(page);
    // Reopened from where the page is, the campaign's viewer may still be open over its card.
    const viewerOpen = await page.getByRole('button', { name: `More actions for ${title}`, exact: true }).last().isVisible().catch(() => false);
    if (fresh || !viewerOpen) await page.getByRole('button', { name: `Open campaign ${title}`, exact: true }).click();
    await page.getByRole('button', { name: `More actions for ${title}`, exact: true }).last().click();
    await page.getByRole('menuitem', { name: /Manage media/i }).click();
    return page.getByRole('dialog', { name: 'Manage Media' });
  }
  if (fresh) {
    await openAdminPanel(page);
    await page.getByRole('tab', { name: /^Layouts/ }).click();
    await page.getByRole('button', { name: new RegExp(`^Edit (layout )?${escapeRegExp(options.template ?? '')}$`) }).first().click();
    await expect(page.getByRole('application', { name: 'Layout canvas' })).toBeVisible({ timeout: 60_000 });
  }
  await page.getByRole('button', { name: /^Add media$/i }).first().click();
  const dialog = page.getByRole('dialog', { name: /Add media/i });
  await dialog.getByRole('combobox', { name: /Add to/i }).click();
  await page.getByRole('option', { name: title, exact: true }).click();
  return dialog;
}

/** The Media tab's campaign, chosen in the list above its grid. */
export async function chooseCampaignAboveList(page: Page, title: string): Promise<void> {
  const select = page.getByRole('combobox', { name: 'Campaign', exact: true });
  if ((await select.textContent())?.trim() === title) return;
  await select.click();
  await page.getByRole('option', { name: title, exact: true }).click();
  await expect(select).toHaveText(title);
}

export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
