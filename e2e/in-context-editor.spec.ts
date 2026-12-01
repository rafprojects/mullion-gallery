/**
 * P81-B: the header gear's in-context editor keeps every control's whole focus ring.
 *
 * Its controls sit in a scroll area, whose viewport clips. Show Title and Show
 * Subtitle were flush with its left edge, so the outset ring and its halo lost
 * their left side (a P80 follow-on, carried into P81-B's Settings batch).
 */

import { test, expect } from '@playwright/test';

test('every control in the header gear keeps its focus ring inside the scroll area', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript(() => {
    const g = window as Window & { __MULLION_AUTH_PROVIDER__?: string; __MULLION_API_BASE__?: string; __MULLION_CONFIG__?: Record<string, unknown> };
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
  await page.route('**/wp-json/mullion-gallery/v1/settings', json({ theme: 'default-dark', authBarDisplayMode: 'floating', showInContextEditors: true }));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns**', json({ items: [] }));

  await page.goto('/');
  await page.getByRole('button', { name: 'Edit settings' }).first().click();
  await expect(page.getByRole('switch', { name: 'Show Title' })).toBeVisible();

  for (const name of ['Show Title', 'Show Subtitle']) {
    const control = page.getByRole('switch', { name });
    await control.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(control).toBeFocused();
    const cut = await control.evaluate((input) => {
      // The ring is drawn on the switch's visible track, the element carrying the outline.
      const nodes = [input, ...Array.from(input.parentElement?.querySelectorAll('*') ?? [])] as HTMLElement[];
      const ring = nodes.find((n) => getComputedStyle(n).outlineStyle !== 'none') ?? (input as HTMLElement);
      const cs = getComputedStyle(ring);
      const halo = Number((cs.boxShadow.match(/(\d+(?:\.\d+)?)px\s*$/) ?? [0, 0])[1]);
      const reach = Math.max(parseFloat(cs.outlineOffset) + parseFloat(cs.outlineWidth), halo);
      const box = ring.getBoundingClientRect();
      let clip: DOMRect | null = null;
      for (let n: Element | null = ring.parentElement; n && !clip; n = n.parentElement) {
        const s = getComputedStyle(n);
        if (s.overflowX !== 'visible' || s.overflowY !== 'visible') clip = n.getBoundingClientRect();
      }
      if (!clip) return { reach, cut: [] };
      const sides = {
        left: clip.left - (box.left - reach),
        right: box.right + reach - clip.right,
        top: clip.top - (box.top - reach),
        bottom: box.bottom + reach - clip.bottom,
      };
      return { reach, cut: Object.entries(sides).filter(([, px]) => px > 0.5).map(([side, px]) => `${side} ${px.toFixed(1)}px`) };
    });
    expect(cut.reach, 'the ring was found').toBeGreaterThan(0);
    expect(cut.cut, `${name}'s ring is cut`).toEqual([]);
  }
});

// [P81-B] Designer, 2026-11-03: read the inherited value from the element wherever it is drawn. The heading's gear
// popover sits beside the heading it styles, so its empty fields show the theme's values, not "Default".
test('the heading gear popover shows the theme value in an empty Typography field', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript(() => {
    const g = window as Window & { __MULLION_AUTH_PROVIDER__?: string; __MULLION_API_BASE__?: string; __MULLION_CONFIG__?: Record<string, unknown> };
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
  await page.route('**/wp-json/mullion-gallery/v1/settings', json({ theme: 'default-dark', authBarDisplayMode: 'floating', showInContextEditors: true }));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns**', json({ items: [] }));

  await page.goto('/');
  await page.getByRole('button', { name: 'Edit settings' }).first().click();
  await page.getByRole('button', { name: /^Title Typography/ }).click();
  const size = page.getByRole('textbox', { name: /^Font Size/ }).first();
  await expect(size).toBeVisible();
  // The heading itself, measured where it is drawn, in the px its slot shows and without saying px again.
  const heading = await page.getByRole('heading', { level: 1 }).first().evaluate((el) => Math.round(parseFloat(getComputedStyle(el).fontSize) * 10) / 10);
  await expect(size).toHaveAttribute('placeholder', `${heading} · theme`);
});


// [P81-B] Designer, 2026-11-03 (`designer-answers-typography-followups-2026-11-03.md`): a placeholder is a value the
// field could take, so an inherited `normal` letter spacing reads 0; the fields keep clear of the scroll bar, as the
// history list's do. Their next ruling (`designer-answers-typography-third-2026-11-03.md`) folds the typography into
// a flat section, collapsed by default, with its count and its Reset on the section's row.
test('the heading gear popover: the typography folds under its title, Letter Spacing reads 0, fields clear the bar', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript(() => {
    const g = window as Window & { __MULLION_AUTH_PROVIDER__?: string; __MULLION_API_BASE__?: string; __MULLION_CONFIG__?: Record<string, unknown> };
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
  await page.route('**/wp-json/mullion-gallery/v1/settings', json({
    theme: 'default-dark', authBarDisplayMode: 'floating', showInContextEditors: true,
    typographyOverrides: { viewerTitle: { fontWeight: 700 } },
  }));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns**', json({ items: [] }));

  await page.goto('/');
  await page.getByRole('button', { name: 'Edit settings' }).first().click();
  const popover = page.getByRole('dialog', { name: 'Edit settings' }).first();
  await expect(popover.getByText('Gallery Header Settings')).toBeVisible();

  // Closed, the section's row says what is set and resets it, as an element's row does in Settings.
  const section = popover.getByRole('button', { name: /^Title Typography/ });
  await expect(section).toHaveAttribute('aria-expanded', 'false');
  await expect(section).toHaveAccessibleName(/^Title Typography ?, 1 set$/);
  await expect(popover.getByRole('textbox', { name: /^Font Size/ })).toHaveCount(0);
  const reset = popover.getByRole('button', { name: 'Reset Title Typography' });
  const [h, r] = [(await section.boundingBox())!, (await reset.boundingBox())!];
  expect(Math.abs((h.y + h.height / 2) - (r.y + r.height / 2)), 'Reset sits on the section\'s row').toBeLessThan(4);
  // The levels inside a popover (designer, 2026-11-04): its title 14px/600, a flat section 14px/500, a nested section
  // and a field label 12px/500. Nothing outweighs its parent, and the section sits above the labels it holds.
  const font = (el: Element) => `${parseFloat(getComputedStyle(el).fontSize)}px/${getComputedStyle(el).fontWeight}`;
  await expect.poll(() => popover.getByText('Gallery Header Settings').evaluate(font), 'the popover\'s title').toBe('14px/600');
  expect(await section.evaluate(font), 'a flat section').toBe('14px/500');
  expect(await popover.getByText('Title Text', { exact: true }).evaluate(font), 'a field label').toBe('12px/500');
  // And the section keeps the popover's one left edge, as the fields above it do.
  // Measured together, since the popover moves by a fraction of a pixel when the section opens and it grows.
  const control = (name: RegExp) => popover.getByRole('textbox', { name }).locator('xpath=ancestor::*[contains(@class, "mullion-field-control")][1]');
  const left = async (locator: typeof section) => (await locator.boundingBox())!.x;
  expect(Math.abs((await left(section.locator('svg').first())) - (await left(control(/^Title Text$/)))), 'the chevron starts at the popover\'s edge').toBeLessThan(1);
  const right = async (locator: typeof section) => { const b = (await locator.boundingBox())!; return b.x + b.width; };
  expect(Math.abs((await right(reset)) - (await right(control(/^Title Text$/)))), 'Reset ends at the popover\'s edge').toBeLessThan(1);
  await section.click();
  await expect(popover.getByRole('textbox', { name: /^Letter Spacing/ })).toHaveAttribute('placeholder', '0 · theme');
  expect(await popover.getByRole('button', { name: /^Stroke/ }).evaluate(font), 'a nested section').toBe('12px/500');
  expect(Math.abs((await left(control(/^Font Size/))) - (await left(control(/^Title Text$/)))), 'the section\'s fields keep the popover\'s edge').toBeLessThan(1);

  const bar = popover.locator('.mullion-scroll-area-scrollbar[data-orientation="vertical"]');
  await expect(bar, 'the popover overflows, so its bar shows').toBeVisible();
  const barLeft = (await bar.boundingBox())!.x;
  for (const name of ['Title Text', 'Subtitle Text']) {
    const field = popover.getByRole('textbox', { name, exact: true });
    const right = await field.evaluate((el) => el.closest('.mullion-field-control')!.getBoundingClientRect().right);
    expect(right, `${name} runs under the bar`).toBeLessThanOrEqual(barLeft);
  }

  // In the 340px popover, two or three fields a row left Letter Spacing no room for its text at all.
  const cramped = await popover.evaluate((root) => Array.from(root.querySelectorAll<HTMLInputElement>('input[placeholder]'))
    .filter((input) => input.offsetParent !== null)
    .map((input) => {
      const cs = getComputedStyle(input);
      const ctx = document.createElement('canvas').getContext('2d')!;
      ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const room = input.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      return { name: input.labels?.[0]?.textContent ?? input.placeholder, text: ctx.measureText(input.placeholder).width, room };
    })
    .filter((field) => field.text > field.room)
    .map((field) => `${field.name}: ${Math.round(field.text)}px of text in ${Math.round(field.room)}px`));
  expect(cramped, 'a placeholder is cut off').toEqual([]);
});
