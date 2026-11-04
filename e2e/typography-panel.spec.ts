/**
 * P81-B: the Typography panel, measured in a browser (designer, 2026-11-03).
 *
 * An empty field shows the theme's value, read from the element's specimen;
 * the specimen shows the element in its current style, on the gallery theme's
 * ground even while the drawer's chrome is locked to the brand palette. jsdom
 * resolves no custom properties, so none of this can be seen there.
 */

import { test, expect, type Locator, type Page } from '@playwright/test';

async function openElement(page: Page, theme: string, element = 'Gallery Title'): Promise<Locator> {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript(() => {
    const g = window as Window & Record<string, unknown>;
    g.__MULLION_AUTH_PROVIDER__ = 'wp-jwt';
    g.__MULLION_API_BASE__ = 'http://127.0.0.1:5173';
    g.__MULLION_CONFIG__ = { enableJwt: true, restNonce: 'test-nonce' };
    localStorage.setItem('mullion_access_token', 'fake-token');
    localStorage.setItem('mullion_user', JSON.stringify({ id: '1', email: 'admin@example.com', role: 'admin' }));
  });
  const json = (body: unknown) => (route: { fulfill: (r: { status: number; contentType: string; body: string }) => Promise<void> }) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  await page.route('**/wp-json/jwt-auth/v1/token/validate', json({}));
  await page.route('**/wp-json/mullion-gallery/v1/permissions', json({ campaignIds: [], isAdmin: true }));
  await page.route('**/wp-json/mullion-gallery/v1/settings', json({ theme, authBarDisplayMode: 'floating', applyThemeEverywhere: false, galleryTitleText: 'Harbour Gallery' }));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns**', json({ items: [] }));
  await page.route('**/wp-json/mullion-gallery/v1/**fonts**', json([]));
  await page.goto('/');
  await page.getByRole('button', { name: 'Admin menu' }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  const dialog = page.getByRole('dialog', { name: /^Settings/ });
  await dialog.getByRole('tab', { name: 'Typography' }).click();
  await dialog.getByRole('button', { name: new RegExp(`^${element}`) }).click();
  return dialog;
}

/** The visible specimen's styled part: the first target outside the measuring twin. */
const specimen = (dialog: Locator) => dialog.locator('[data-typography-target]').first();

test('an empty field shows the theme value its specimen measures, and the specimen follows an edit', async ({ page }) => {
  const dialog = await openElement(page, 'default-dark');
  await expect(specimen(dialog)).toHaveText('Harbour Gallery');
  const computed = await specimen(dialog).evaluate((el) => {
    const cs = getComputedStyle(el);
    return { size: Math.round(parseFloat(cs.fontSize) * 10) / 10, weight: cs.fontWeight };
  });
  const size = dialog.getByRole('textbox', { name: /^Font Size/ }).first();
  await expect(size).toHaveAttribute('placeholder', `${computed.size} · theme`);
  await expect(dialog.locator('.mullion-field', { hasText: 'Font Weight' }).first().locator('.mullion-select-placeholder'))
    .toHaveText(`${computed.weight} · theme`);

  await size.fill('28');
  await size.press('Tab');
  await expect.poll(() => specimen(dialog).evaluate((el) => getComputedStyle(el).fontSize)).toBe('28px');
  await expect(dialog.getByRole('button', { name: 'Reset Gallery Title' })).toBeVisible();

  // The effects are flat sections inside the element's card, not cards of their own (rule 13's ceiling).
  const stroke = dialog.getByRole('button', { name: /^Stroke/ });
  expect(await stroke.evaluate((el) => getComputedStyle(el.closest('.mullion-accordion-item')!).borderInlineStartWidth)).toBe('0px');
  // A child section never outweighs its parent: 500 inside an element's section (designer, 2026-11-03).
  expect(await stroke.evaluate((el) => getComputedStyle(el).fontWeight)).toBe('500');
});

// [P81-B] Designer, 2026-11-03 (`designer-answers-typography-third-2026-11-03.md`, Q3): a placeholder speaks in the
// unit its slot shows, and converts with it. The badges' `0.24px · theme` was 80px of text in a 72px field; in the
// em the slot shows it is the brand brief's 0.02.
test('the access badge\'s Letter Spacing reads its theme value in em, converts with the unit, and fits', async ({ page }) => {
  const dialog = await openElement(page, 'default-dark', 'Access Badge Text');
  const spacing = dialog.getByRole('textbox', { name: /^Letter Spacing/ }).first();
  await expect(spacing).toHaveAttribute('placeholder', '0.02 · theme');
  const room = await spacing.evaluate((input: HTMLInputElement) => {
    const cs = getComputedStyle(input);
    const ctx = document.createElement('canvas').getContext('2d')!;
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    return { text: ctx.measureText(input.placeholder).width, room: input.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) };
  });
  expect(room.text, `${Math.round(room.text)}px of text in ${Math.round(room.room)}px`).toBeLessThanOrEqual(room.room);

  const field = dialog.locator('.mullion-field').filter({ has: page.getByRole('textbox', { name: /^Letter Spacing/ }) }).first();
  await field.getByRole('combobox', { name: 'Unit' }).click();
  await page.getByRole('option', { name: 'px', exact: true }).click();
  await expect(spacing).toHaveAttribute('placeholder', '0.24 · theme');
});

test('the specimen is drawn on the gallery theme while the drawer keeps the brand chrome', async ({ page }) => {
  const dialog = await openElement(page, 'default-light');
  const grounds = await specimen(dialog).evaluate((el) => {
    const lum = (rgb: string) => {
      const [r, g, b] = (rgb.match(/[\d.]+/g) ?? []).map(Number);
      return (0.2126 * r! + 0.7152 * g! + 0.0722 * b!) / 255;
    };
    let ground: Element | null = el;
    while (ground && getComputedStyle(ground).backgroundColor === 'rgba(0, 0, 0, 0)') ground = ground.parentElement;
    const drawer = el.closest('[role="dialog"]')!;
    return { specimen: lum(getComputedStyle(ground!).backgroundColor), drawer: lum(getComputedStyle(drawer).backgroundColor) };
  });
  expect(grounds.specimen, 'the light gallery theme').toBeGreaterThan(0.8);
  expect(grounds.drawer, 'the brand chrome, which is dark').toBeLessThan(0.3);
});

// [P81-B] Designer, 2026-11-03: a click on a label sets nothing off. Base UI's scrub area locked the pointer on
// every press, which in Chrome showed "Press Esc to show your cursor". A drag starts past 3px, with capture.
test('a click on a number label focuses its field and locks nothing; a drag on it moves the value', async ({ page }) => {
  // Counted at the call, since a headless browser does not report every lock as a `pointerlockchange`.
  await page.addInitScript(() => {
    const w = window as unknown as { __locks: number };
    w.__locks = 0;
    const request = Element.prototype.requestPointerLock;
    Element.prototype.requestPointerLock = function (this: Element, ...args: Parameters<typeof request>) {
      w.__locks += 1;
      return request.apply(this, args);
    };
  });
  const dialog = await openElement(page, 'default-dark');
  const label = dialog.locator('.mullion-field-label-scrub', { hasText: 'Font Size' }).first();
  const input = dialog.getByRole('textbox', { name: /^Font Size/ }).first();
  await label.click();
  await expect(input).toBeFocused();
  expect(await page.evaluate(() => (window as unknown as { __locks: number }).__locks), 'pointer lock requests on a click').toBe(0);

  // Hovered first, which waits for the label to stop moving. It failed 3 runs in 30 without this, and a probe of
  // one failure found the label 86px lower after the drag than when it was measured.
  await label.hover({ position: { x: 4, y: 6 } });
  const box = (await label.boundingBox())!;
  await page.mouse.move(box.x + 4, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 34, box.y + box.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(input).toHaveValue('15');
  expect(await page.evaluate(() => (window as unknown as { __locks: number }).__locks), 'pointer lock requests on a drag').toBe(0);
});

