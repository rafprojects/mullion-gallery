/**
 * Guides by keyboard (P81-B; designer, 2026-11-05, `designer-answers-builder-layers-2026-11-05.md`). A guide was reachable
 * only by a pointer, and its lock and delete only once a pointer had selected it. A guide is a position along one axis, so
 * by keyboard it is a slider: a tab stop after the canvas's content, vertical guides first, the arrows nudging it as they
 * nudge a slot, L locking it and Delete removing it. Focus draws the ring's two tones along the line and shows the
 * guide's controls, without selecting it.
 */

import { test, expect, type Page } from '@playwright/test';
import { openBuilder, addSlots } from './helpers/layoutBuilder';

test.describe.configure({ timeout: 180_000 });
test.use({ viewport: { width: 1440, height: 900 } });

async function addGuide(page: Page, axis: 'vertical' | 'horizontal') {
  await page.getByRole('button', { name: 'View', exact: true }).click();
  await page.getByRole('menuitem', { name: `Add ${axis} guide` }).click();
  await expect(page.getByRole('menu')).toHaveCount(0);
}

test('each guide is a slider: vertical first, the arrows nudge it, focus draws the ring and its controls', async ({ page }) => {
  await openBuilder(page);
  await addGuide(page, 'horizontal');
  await addGuide(page, 'vertical');
  const sliders = page.getByRole('slider', { name: /guide/ });
  await expect(sliders).toHaveCount(2);
  const vertical = page.getByRole('slider', { name: 'Vertical guide' });
  const horizontal = page.getByRole('slider', { name: 'Horizontal guide' });

  // Tab from the Canvas tab's panel reaches the guides after the canvas's content, the vertical one first.
  await page.getByRole('tabpanel', { name: 'Canvas', exact: true }).focus();
  for (let i = 0; i < 12 && !(await sliders.evaluateAll((els) => els.some((el) => el.matches(':focus')))); i++) {
    await page.keyboard.press('Tab');
  }
  await expect(vertical).toBeFocused();
  await expect(vertical).toHaveAttribute('aria-valuetext', '50%');
  await expect(page.locator('[data-lb-guide-ring]'), 'the ring along the line').toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Delete guide' }), 'its controls, as for a pointer').toBeVisible();
  // Focus is not selection: the core stays 1px, a third of its halo, where a selected guide's is 2px in 4.
  const widths = await vertical.locator(':scope > line').evaluateAll((lines) => lines.map((l) => Number(l.getAttribute('stroke-width'))));
  expect(widths[0]! / widths[1]!).toBeCloseTo(3);

  await page.keyboard.press('ArrowRight');
  await expect(vertical).toHaveAttribute('aria-valuetext', '51%');
  await page.keyboard.press('Shift+ArrowLeft');
  await expect(vertical).toHaveAttribute('aria-valuetext', '41%');
  await page.keyboard.press('ArrowUp');
  await expect(vertical, 'a vertical guide moves only across').toHaveAttribute('aria-valuetext', '41%');

  await page.keyboard.press('Tab');
  await expect(horizontal, 'vertical guides come first, then horizontal').toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(horizontal).toHaveAttribute('aria-valuetext', '51%');
});

test('L locks a guide so the arrows leave it; Delete removes it, one undo step, and leaves the slots alone', async ({ page }) => {
  await openBuilder(page);
  await addSlots(page, 1);
  await addGuide(page, 'vertical');
  const guide = page.getByRole('slider', { name: 'Vertical guide' });
  await guide.focus();
  await page.keyboard.press('l');
  const locked = page.getByRole('slider', { name: 'Vertical guide, locked' });
  await expect(locked).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(locked).toHaveAttribute('aria-valuetext', '50%');

  await page.keyboard.press('Delete');
  await expect(page.getByRole('slider', { name: /guide/ })).toHaveCount(0);
  await expect(page.getByRole('img', { name: /^Layer 1:/ }), 'the selected slot stays').toBeAttached();
  await page.keyboard.press('Control+z');
  await expect(page.getByRole('slider', { name: 'Vertical guide, locked' })).toHaveCount(1);
});
