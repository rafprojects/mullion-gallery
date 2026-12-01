/**
 * One selection at a time across the builder's kinds of layer (P81-K). A text layer, a graphic, the background, a mask
 * and a guide each keep their selection apart from the slots', so every way of selecting something must clear the
 * others; a plain click never leaves two layers selected, and only Ctrl, Cmd or Shift adds to a selection.
 */

import { test, expect, type Page } from '@playwright/test';
import { openBuilder } from './helpers/layoutBuilder';

test.describe.configure({ timeout: 180_000 });
test.use({ viewport: { width: 1440, height: 900 } });

const tree = (page: Page) => page.getByRole('treegrid', { name: 'Layers' });
const mediaRow = (page: Page) => tree(page).getByRole('row', { name: /^Layer 1\b.*media/ });
const textRow = (page: Page) => tree(page).getByRole('row', { name: /^Layer 1\b.*text/ });
const selectedRows = (page: Page) => tree(page).locator('[role="row"][aria-selected="true"]');

/** The names of the selected rows, so a failure says what stayed selected. */
async function selectedNames(page: Page) {
  return selectedRows(page).evaluateAll((rows) => rows.map((r) => r.getAttribute('aria-label')));
}

/** A slot and a text layer, with the text layer selected as it is once added. */
async function slotAndText(page: Page) {
  const artboard = await openBuilder(page, { pro: true });
  await page.locator('.dv-tab', { hasText: 'Layers' }).click();
  await page.getByRole('button', { name: 'Add layer', exact: true }).click();
  await expect(mediaRow(page)).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('button', { name: 'Add text' }).click();
  await expect(textRow(page)).toHaveAttribute('aria-selected', 'true');
  return artboard;
}

async function selectText(page: Page) {
  await textRow(page).click();
  await expect.poll(() => selectedNames(page), 'only the text layer is selected').toEqual([expect.stringMatching(/text/)]);
}

test('a layer chosen in the list takes the selection from a text layer, and back', async ({ page }) => {
  await slotAndText(page);
  await expect.poll(() => selectedNames(page), 'the new text layer alone').toEqual([expect.stringMatching(/text/)]);

  await mediaRow(page).click();
  await expect.poll(() => selectedNames(page), 'the slot alone, the text layer let go').toEqual([expect.stringMatching(/media/)]);
  await expect(page.locator('[data-text-id][data-selected="true"], [data-text-id][aria-selected="true"]')).toHaveCount(0);

  await textRow(page).click();
  await expect.poll(() => selectedNames(page), 'the text layer alone, the slot let go').toEqual([expect.stringMatching(/text/)]);
});

test('every other way of selecting lets a selected text layer go', async ({ page }) => {
  await slotAndText(page);
  const slot = page.getByRole('img', { name: /^Layer 1:/ });

  await selectText(page);
  // Its centre: a hovered layer shows its corner handles, which take a press there.
  await slot.click({ modifiers: ['ControlOrMeta'] });
  await expect.poll(() => selectedNames(page), 'Ctrl+click on the canvas').toEqual([expect.stringMatching(/media/)]);

  await selectText(page);
  await page.getByRole('button', { name: 'Add layer', exact: true }).click();
  await expect.poll(() => selectedNames(page), 'the Layers panel\'s Add layer').toEqual([expect.stringMatching(/^Layer 2\b.*media/)]);

  await selectText(page);
  await page.locator('[data-lb-header]').getByRole('button', { name: 'Undo' }).focus();
  await page.keyboard.press('n');
  await expect.poll(() => selectedNames(page), 'N adds a layer').toEqual([expect.stringMatching(/^Layer 3\b.*media/)]);

  await selectText(page);
  await tree(page).getByRole('row', { name: /^Background/ }).click();
  // Choosing the background shows its assets, in the Layers panel's tab group.
  await page.locator('.dv-tab', { hasText: 'Layers' }).click();
  await expect.poll(() => selectedNames(page), 'the Background row').toEqual([expect.stringMatching(/^Background/)]);
});

test('Escape lets a selected text layer go and leaves the builder open', async ({ page }) => {
  const artboard = await slotAndText(page);
  await selectText(page);
  await page.locator('[data-lb-header]').getByRole('button', { name: 'Undo' }).focus();
  await page.keyboard.press('Escape');
  await expect(artboard, 'the builder is still open').toBeVisible();
  await expect.poll(() => selectedNames(page), 'Escape clears the selection').toEqual([]);
  await page.keyboard.press('Escape');
  await expect(artboard, 'with nothing selected, Escape closes the builder as before').toBeHidden();
});

test('a layer chosen on the canvas lets a selected mask go', async ({ page }) => {
  await openBuilder(page);
  await page.locator('.dv-tab', { hasText: 'Layers' }).click();
  await page.getByRole('button', { name: 'Add layer', exact: true }).click();
  await page.getByRole('button', { name: 'Add mask to selected layer' }).click();
  await expect.poll(() => selectedNames(page), 'the new mask').toEqual([expect.stringMatching(/^Mask/)]);

  // Its centre: the selected layer's corners carry resize handles.
  await page.getByRole('img', { name: /^Layer 1:/ }).click();
  await expect.poll(() => selectedNames(page), 'the layer alone, its mask let go').toEqual([expect.stringMatching(/media/)]);
});
