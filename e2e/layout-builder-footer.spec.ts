/**
 * The builder's footer (P81-B, part 3c; designer, 2026-11-03, the builder pass's footer row). It wrapped onto a
 * second line with eleven groups. Now it is one row, the breakpoint at the left and the hand tool, Fit and the zoom
 * readout at the right; the view toggles are checkable items in View, and the canvas's width and grid size are in the
 * properties panel's Canvas section. Snap stays in the footer until the designer answers how its sensitivity works.
 */

import { test, expect, type Page } from '@playwright/test';
import { openBuilder } from './helpers/layoutBuilder';

test.describe.configure({ timeout: 180_000 });
test.use({ viewport: { width: 1440, height: 900 } });

const footer = (page: Page) => page.locator('[data-lb-footer]');

test('the footer is one row: the breakpoint at the left, the hand tool, Fit and zoom at the right', async ({ page }) => {
  await openBuilder(page, { pro: true });
  const bar = footer(page);
  await expect(bar).toBeVisible();
  const box = (await bar.boundingBox())!;
  expect(box.height, 'one row').toBeLessThan(48);

  await expect(bar.getByRole('switch')).toHaveCount(0);
  await expect(bar.getByRole('button', { name: /guide/i })).toHaveCount(0);
  await expect(bar.getByRole('textbox', { name: /width|grid/i })).toHaveCount(0);
  await expect(bar.getByRole('button', { name: /container/i })).toHaveCount(0);

  await expect(bar.getByRole('radiogroup', { name: 'Breakpoint edit mode' })).toBeVisible();
  const breakpoint = (await bar.getByText('Breakpoint:', { exact: true }).boundingBox())!;
  const hand = bar.getByRole('button', { name: 'Hand tool' });
  const fit = bar.getByRole('button', { name: 'Fit', exact: true });
  const zoom = (await bar.getByRole('button', { name: /^Zoom \d+%/ }).boundingBox())!;
  expect(breakpoint.x - box.x, 'the breakpoint at the left').toBeLessThan(40);
  expect(box.x + box.width - (zoom.x + zoom.width), 'zoom at the right').toBeLessThan(40);
  expect((await hand.boundingBox())!.x, 'the hand tool with zoom').toBeGreaterThan(box.x + box.width / 2);
  await expect(fit).toHaveAttribute('aria-keyshortcuts', 'F');
  await fit.hover();
  await expect(page.locator('.mullion-tooltip', { hasText: 'Fit (F)' })).toBeVisible();
});

// [P81-B] A toggle keeps its name and reports its state, with the checked chip's look (designer, 2026-11-04).
test('the hand tool is a toggle with the checked look', async ({ page }) => {
  await openBuilder(page);
  const hand = footer(page).getByRole('button', { name: 'Hand tool' });
  await expect(hand).toHaveAttribute('aria-pressed', 'false');
  await hand.click();
  await expect(hand).toHaveAttribute('aria-pressed', 'true');
  await page.mouse.move(700, 400);
  const [edge, stroke] = await hand.evaluate(async (el) => {
    await Promise.all(el.getAnimations().map((a) => a.finished));
    const probe = document.createElement('span');
    probe.style.color = 'var(--mullion-color-primary-stroke)';
    el.appendChild(probe);
    const s = getComputedStyle(probe).color;
    probe.remove();
    return [getComputedStyle(el).borderTopColor, s];
  });
  expect(edge).toBe(stroke);
  await expect(hand).not.toHaveAttribute('data-variant', 'filled');
});

test('View shows the grid, and the Canvas section sets its size and the canvas width', async ({ page }) => {
  await openBuilder(page);
  await expect(page.getByTestId('canvas-grid')).toHaveCount(0);
  await page.getByRole('button', { name: 'View', exact: true }).click();
  await page.getByRole('menuitemcheckbox', { name: 'Show grid' }).click();
  await expect(page.getByTestId('canvas-grid')).toHaveCount(1);

  const grid = page.getByRole('textbox', { name: 'Grid size' });
  await expect(grid).toBeVisible();
  const width = page.getByRole('textbox', { name: 'Max width' });
  await width.fill('900');
  await width.press('Tab');
  await expect(width).toHaveValue('900');
  const use = page.getByRole('button', { name: 'Use container width' });
  await use.click();
  await expect(width).toHaveValue('0');
  await expect(use).toBeDisabled();
});

// [P81-B] Fit … to canvas moves slots, so it left the footer for Edit's Arrange group and the selection toolbar,
// named for what it moves (designer, 2026-11-03). It was a footer button in the Pro breakpoint switcher only.
test('Fit … to canvas is in Edit and on the selection toolbar, named for what it moves', async ({ page }) => {
  await openBuilder(page, { pro: true });
  await expect(footer(page).getByRole('button', { name: /to canvas|to viewport/ })).toHaveCount(0);

  const edit = page.getByRole('button', { name: 'Edit', exact: true });
  await edit.click();
  const arrange = page.getByRole('group', { name: 'Arrange' });
  await expect(arrange.getByRole('menuitem', { name: 'Fit all slots to canvas' })).toHaveAttribute('data-disabled');
  await page.keyboard.press('Escape');

  // Two slots: Add Slot shows only while nothing is selected, and N adds one at any time.
  await page.getByRole('button', { name: 'Add Slot' }).last().click();
  await page.keyboard.press('n');
  await expect(page.getByRole('img', { name: /^Slot 2:/ })).toBeAttached();
  await edit.click();
  await expect(arrange.getByRole('menuitem', { name: 'Fit selection to canvas' })).toBeVisible();
  await page.keyboard.press('Escape');

  // Both slots, from Layers: a Control-click adds a row to the selection.
  await page.locator('.dv-tab', { hasText: 'Layers' }).click();
  const rows = page.locator('[data-layer-id]');
  await rows.nth(0).click();
  await rows.nth(1).click({ modifiers: ['Control'] });
  await expect(page.getByRole('toolbar', { name: 'Selection actions' }).getByRole('button', { name: 'Fit selection to canvas' })).toBeVisible();

  await page.getByTestId('breakpoint-edit-selector').getByRole('radio', { name: 'Tablet' }).click();
  await edit.click();
  await expect(arrange.getByRole('menuitem', { name: 'Fit selection to Tablet' })).toBeVisible();
});

/** The colour a token resolves to inside `el`, as a probe reads it. */
async function tokenColor(el: import('@playwright/test').Locator, token: string) {
  return el.evaluate((node, tok) => {
    const probe = document.createElement('span');
    probe.style.color = `var(${tok})`;
    node.appendChild(probe);
    const c = getComputedStyle(probe).color;
    probe.remove();
    return c;
  }, token);
}

// [P81-B] Snap stays in the footer, mode and sensitivity together (designer, 2026-11-05). The slider ends in its value,
// and while snap is off it is disabled with rule 16's ink, since a sensitivity for nothing should not look adjustable.
test('snap sensitivity ends in its value and is disabled while snap is off', async ({ page }) => {
  await openBuilder(page);
  const bar = footer(page);
  const slider = bar.getByRole('slider', { name: 'Snap sensitivity' });
  const readout = bar.locator('.mullion-slider-readout');
  const value = await slider.getAttribute('aria-valuenow');
  await expect(readout).toHaveText(`${value}px`);
  await expect(slider).toBeEnabled();

  await bar.getByRole('radiogroup', { name: 'Snap mode' }).getByRole('radio', { name: 'Off' }).click();
  await expect(slider).toBeDisabled();
  await expect(readout, 'the value stays in view').toHaveText(`${value}px`);
  const disabledInk = await tokenColor(bar, '--mullion-color-border-strong');
  expect(await readout.evaluate((el) => getComputedStyle(el).color)).toBe(disabledInk);
  expect(await bar.getByText('Sensitivity:').evaluate((el) => getComputedStyle(el).color)).toBe(disabledInk);
  expect((await bar.boundingBox())!.height, 'still one row').toBeLessThan(48);
});

// [P81-B] Teal is for Save and selection (designer, 2026-11-05): the preview bar's fit and zoom were still primary.
test('the fit and zoom of the preview bar are neutral, and the fit is the one Fit', async ({ page }) => {
  await openBuilder(page);
  await page.locator('[data-lb-header]').getByRole('button', { name: 'Preview' }).click();
  const bar = page.getByTestId('preview-preset-bar');
  const fit = bar.getByRole('button', { name: 'Fit', exact: true });
  const zoom = bar.getByRole('button', { name: /^Zoom \d+%/ });
  await expect(fit).toHaveAttribute('aria-keyshortcuts', 'F');
  const text = await tokenColor(bar, '--mullion-color-text');
  for (const control of [fit, zoom]) {
    await expect(control).toHaveAttribute('data-mullion-tone', 'default');
    expect(await control.evaluate((el) => getComputedStyle(el).color)).toBe(text);
  }
});
