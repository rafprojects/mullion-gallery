/**
 * Runbook IR1, on the real site with real photos: the viewer's slides take Settings, Gallery Style, Image Border
 * Radius (8px by default, square at 0), and the library picker's thumbnails are square inside their card's clip. The
 * QA campaign is made once, as test data, from the library's 3:2 photos. The radius is set in the Settings panel and
 * saved, as the runbook does; on the home page that saves to the default space's overrides, which are put back.
 */
import { test, expect, type Locator, type Page } from '@playwright/test';
import { keepSettings, keepSpace, qaCampaign, shotsDir } from './wp';
import { pixel, sameColour } from './measure';

const TITLE = 'Mullion QA: 3:2 photos';
const HOME_SPACE = 1;
let restores: Array<() => void> = [];
test.beforeAll(() => {
  qaCampaign(TITLE, { photos: [83, 84, 86, 87], spaceId: HOME_SPACE, cover: 84 });
});
test.beforeEach(() => { restores = [keepSettings(), keepSpace(HOME_SPACE)]; });
test.afterEach(() => restores.forEach((restore) => restore()));

const corners = (el: Element) => {
  const cs = getComputedStyle(el);
  return [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius];
};

async function openViewer(page: Page): Promise<Locator> {
  await page.goto('/');
  await page.getByRole('button', { name: `Open campaign ${TITLE}` }).click();
  const viewer = page.getByRole('dialog', { name: `Campaign details for ${TITLE}` });
  await expect(viewer.getByRole('group', { name: 'Slide 1 of 4' })).toBeVisible();
  return viewer;
}

/**
 * Whether the slide's top-left corner is cut: its corner pixel is the ground just outside the slide rather than the
 * photo. Measured, since the radius is painted by a clipping container, not by the image.
 */
async function cornerIsCut(page: Page, slide: Locator): Promise<boolean> {
  await expect(slide).toHaveJSProperty('complete', true);
  await page.waitForTimeout(600);
  const box = (await slide.boundingBox())!;
  return sameColour(await pixel(page, box.x + 0.5, box.y + 0.5), await pixel(page, box.x - 2, box.y - 2));
}

test.use({ viewport: { width: 1280, height: 900 } });

test('IR1: the slides take the Image Border Radius, 8px by default and square at 0', async ({ page }) => {
  let viewer = await openViewer(page);
  const slide = () => page.getByRole('group', { name: 'Slide 1 of 4' }).getByRole('img');
  expect(await cornerIsCut(page, slide()), 'the default, 8px, rounds the corner').toBe(true);
  await viewer.screenshot({ path: `${shotsDir()}/IR1-slides-default.png` });

  await page.goto('/');
  await page.getByRole('button', { name: 'Admin menu' }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  const settings = page.getByRole('dialog', { name: /^Settings/ });
  await settings.getByRole('tab', { name: 'Gallery Style' }).click();
  const radius = settings.getByRole('textbox', { name: 'Image Border Radius' });
  await expect(radius).toHaveValue('8');
  await radius.fill('0');
  const saved = page.waitForResponse((r) => /\/mullion-gallery\/v1\/(spaces\/\d+\/)?settings/.test(r.url()) && r.request().method() !== 'GET');
  await settings.getByRole('button', { name: 'Save', exact: true }).click();
  expect((await saved).status()).toBe(200);
  // An open panel is reopened after a reload, so it is closed first.
  await settings.getByRole('button', { name: 'Close' }).click();
  await expect(settings).toBeHidden();

  viewer = await openViewer(page);
  expect(await cornerIsCut(page, slide()), 'at 0 the corner pixel is the photo').toBe(false);
  await viewer.screenshot({ path: `${shotsDir()}/IR1-slides-0px.png` });
});

test('IR1: the library picker\'s thumbnails are square inside their card\'s clip', async ({ page }) => {
  const viewer = await openViewer(page);
  await viewer.getByRole('button', { name: 'Edit campaign' }).click();
  const editor = page.getByRole('dialog', { name: 'Edit Campaign', exact: true });
  await editor.getByRole('tab', { name: /Media/ }).click();
  await editor.getByRole('button', { name: 'Load Library' }).click();
  const card = editor.getByRole('button', { name: /^Add image media:/ }).first();
  await expect(card).toBeVisible();
  const thumb = card.locator('img');
  await expect(thumb).toHaveJSProperty('complete', true);
  // The card clips the thumbnail's top to its own corners; the thumbnail's foot, which meets the label, is square.
  expect(await thumb.evaluate(corners)).toEqual(['0px', '0px', '0px', '0px']);
  expect(await card.evaluate((el) => getComputedStyle(el).overflow)).toBe('hidden');
  expect((await card.evaluate(corners))[0]).not.toBe('0px');
  await card.screenshot({ path: `${shotsDir()}/IR1-library-thumbnail.png` });
});
