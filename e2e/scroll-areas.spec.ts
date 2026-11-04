/**
 * The framework's ScrollArea where the product uses it (P81-A).
 *
 * Mantine's plain ScrollArea sized its viewport at `height: 100%`, which a
 * `max-height` on its root cannot resolve, so a list given only a maximum
 * height was clipped rather than scrolled. These checks scroll the builder's
 * two lists with the wheel, the way a user would.
 */

import { test, expect, type Locator, type Page } from '@playwright/test';
import { openBuilder } from './helpers/layoutBuilder';

/** Whether the element lies wholly inside every box that clips it, across shadow boundaries. */
const shown = (target: Locator) =>
  target.evaluate((el) => {
    const r = el.getBoundingClientRect();
    let n: Element | null = el;
    for (;;) {
      n = n.parentElement ?? ((n.getRootNode() as ShadowRoot).host || null);
      // A body's overflow applies to the window (a modal's scroll lock sets it), not to its own box.
      if (!n || n === document.body) return r.top >= -1 && r.bottom <= innerHeight + 1;
      if (getComputedStyle(n).overflow === 'visible') continue;
      const c = n.getBoundingClientRect();
      if (r.top < c.top - 1 || r.bottom > c.bottom + 1 || r.left < c.left - 1 || r.right > c.right + 1) return false;
    }
  });

async function addSlots(page: Page, count: number) {
  // The Add Slot button shows only while nothing is selected; N adds one at any time.
  await page.getByRole('button', { name: 'Add Slot' }).last().click();
  for (let i = 1; i < count; i++) {
    await page.keyboard.press('n');
    await expect(page.getByRole('img', { name: new RegExp(`^Slot ${i + 1}:`) })).toBeAttached();
  }
}

test.describe('the Layout Builder\'s scroll areas', () => {
  test.setTimeout(180_000);
  test.use({ viewport: { width: 1440, height: 900 } });

  test('the history list, given only a maximum height, scrolls to its oldest entry', async ({ page }) => {
    await openBuilder(page);
    await addSlots(page, 16);
    await page.getByRole('button', { name: 'Open history' }).click();
    const oldest = page.getByTestId('history-dropdown-entry-0');
    await expect(oldest).toBeAttached();
    expect(await shown(oldest), 'the oldest entry already shows, so the list does not overflow').toBe(false);

    await page.getByTestId('history-dropdown-entry-15').hover();
    await page.mouse.wheel(0, 3000);
    await expect.poll(() => shown(oldest), { message: 'the wheel did not bring the oldest entry into view' }).toBe(true);
  });

  test('the history list draws its own scrollbar while it overflows, not the browser\'s', async ({ page }) => {
    await openBuilder(page);
    await addSlots(page, 16);
    await page.getByRole('button', { name: 'Open history' }).click();
    const viewport = page.getByTestId('history-dropdown-entry-0').locator('xpath=ancestor::*[contains(@class, "mullion-scroll-area-viewport")]');
    await expect(viewport).toBeAttached();
    // Base UI hides the native bar with a class whose stylesheet must reach the shadow root.
    expect(await viewport.evaluate((el) => getComputedStyle(el).scrollbarWidth)).toBe('none');
    // `type="auto"`: the thumb shows whenever the content overflows, without a hover.
    await page.mouse.move(0, 0);
    const thumb = viewport.locator('xpath=..').locator('.mullion-scroll-area-thumb');
    await expect(thumb).toBeVisible();
    expect((await thumb.boundingBox())!.height).toBeGreaterThan(10);
  });

  test('the layer list, sized to its content up to a maximum, scrolls to its last layer', async ({ page }) => {
    await openBuilder(page);
    await addSlots(page, 20);
    await page.locator('.dv-tab', { hasText: 'Layers' }).click();
    // Twenty slots and the background.
    const rows = page.locator('[data-layer-id]');
    await expect(rows).toHaveCount(21);
    const last = rows.last();
    expect(await shown(last), 'every layer already shows, so the list does not overflow').toBe(false);

    await rows.first().hover();
    await page.mouse.wheel(0, 3000);
    await expect.poll(() => shown(last), { message: 'the wheel did not bring the last layer into view' }).toBe(true);

    // [P81-B] The rows hold the list's one tab stop (part 3d); an overflowing viewport must not add a second.
    const viewport = last.locator('xpath=ancestor::*[contains(@class, "mullion-scroll-area-viewport")]');
    expect(await viewport.locator('xpath=..').getAttribute('tabindex')).toBe('-1');
    expect(await viewport.getAttribute('tabindex')).toBe('-1');
    await expect(page.getByRole('treegrid', { name: 'Layers' }).locator('[tabindex="0"]')).toHaveCount(1);
  });
});
