/**
 * Runbook AP5 on the real site: the campaign gallery config editor closes at once when nothing changed, and asks
 * "Discard changes?" by each way out once something has. Nothing is saved.
 */
import { test, expect, type Page } from '@playwright/test';
import { qaCampaign, shotsDir } from './wp';

const TITLE = 'Mullion QA: 3:2 photos';
test.beforeAll(() => {
  qaCampaign(TITLE, { photos: [83, 84, 86, 87], spaceId: 1, cover: 84 });
});
test.use({ viewport: { width: 1280, height: 900 } });

async function openConfigEditor(page: Page) {
  const viewer = page.getByRole('dialog', { name: `Campaign details for ${TITLE}` });
  if (!(await viewer.isVisible())) {
    await page.goto('/');
    await page.getByRole('button', { name: `Open campaign ${TITLE}` }).click();
  }
  await viewer.getByRole('button', { name: `More actions for ${TITLE}` }).click();
  await page.getByRole('menuitem', { name: 'Edit campaign gallery' }).click();
  const editor = page.getByRole('dialog', { name: 'Campaign Gallery Config' });
  await expect(editor).toBeVisible();
  return editor;
}

test('AP5: the config editor closes at once unchanged, and asks before discarding a change by each way out', async ({ page }) => {
  let editor = await openConfigEditor(page);
  const ask = page.getByRole('dialog', { name: 'Discard changes?' });
  await editor.getByRole('button', { name: 'Cancel' }).click();
  await expect(editor).toBeHidden();
  await expect(ask).toHaveCount(0);

  // The change: the desktop image adapter, the first control the editor opens on.
  editor = await openConfigEditor(page);
  const adapter = editor.getByRole('combobox', { name: 'Image Adapter' });
  const before = (await adapter.textContent())!.trim();
  await adapter.click();
  const other = page.getByRole('option').filter({ hasNotText: before }).first();
  const after = (await other.textContent())!.trim();
  await other.click();
  await expect(adapter).toHaveText(after);

  const exits: Array<[string, () => Promise<void>]> = [
    ['Cancel', () => editor.getByRole('button', { name: 'Cancel' }).click()],
    ['the close', () => editor.getByRole('button', { name: 'Close' }).click()],
    ['Escape', () => page.keyboard.press('Escape')],
    ['a click outside', () => page.mouse.click(20, 450)],
  ];
  for (const [name, leave] of exits) {
    await leave();
    await expect(ask, `${name} asks`).toBeVisible();
    // The question's other answer keeps the editor, and the change in it: "Keep editing" since the designer's answer
    // of 2026-11-08 (it read "Cancel" before).
    await ask.getByRole('button', { name: /^(Keep editing|Cancel)$/ }).click({ timeout: 5_000 });
    await expect(ask).toBeHidden();
    await expect(editor, `${name}: still editing`).toBeVisible();
    await expect(adapter).toHaveText(after);
  }

  await editor.getByRole('button', { name: 'Cancel' }).click();
  await ask.getByRole('button', { name: 'Discard' }).click({ timeout: 5_000 });
  await expect(editor).toBeHidden();
  editor = await openConfigEditor(page);
  await expect(editor.getByRole('combobox', { name: 'Image Adapter' }), 'the change is gone').toHaveText(before);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('AP4: each campaign card shows Edit and its dots, and the row menu fits with every item clear of the next', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Admin menu' }).tap();
    await page.getByRole('menuitem', { name: 'Admin Panel' }).tap();
    const edit = page.getByRole('button', { name: `Edit ${TITLE}` });
    const more = page.getByRole('button', { name: `More actions for ${TITLE}` });
    await expect(edit).toBeVisible({ timeout: 30_000 });
    await more.scrollIntoViewIfNeeded();
    await expect(more).toBeVisible();
    await page.screenshot({ path: `${shotsDir()}/AP4-phone-campaign-list.png` });

    await more.tap();
    const menu = page.getByRole('menu').filter({ has: page.getByRole('menuitem', { name: 'Add media' }) });
    await expect(menu).toBeVisible();
    const box = (await menu.boundingBox())!;
    expect(box.x, 'the menu starts on screen').toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, 'and ends on it').toBeLessThanOrEqual(390);
    expect(box.y + box.height, 'nothing below the screen').toBeLessThanOrEqual(844);
    const items = await menu.getByRole('menuitem').evaluateAll((els) => els.map((el) => {
      const r = el.getBoundingClientRect();
      return { name: (el.textContent ?? '').trim(), top: r.top, bottom: r.bottom, height: r.height };
    }));
    expect(items.length).toBeGreaterThan(4);
    for (const [i, item] of items.entries()) {
      expect(item.height, `${item.name} is a 24px target at least`).toBeGreaterThanOrEqual(24);
      if (i > 0) expect(item.top, `${item.name} starts below ${items[i - 1]!.name}`).toBeGreaterThanOrEqual(items[i - 1]!.bottom - 0.5);
    }
    await page.screenshot({ path: `${shotsDir()}/AP4-phone-row-menu.png` });
  });
});
