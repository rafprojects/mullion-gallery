/**
 * P81-B: the auth bars by keyboard and under axe, once they moved onto the
 * framework.
 *
 * The page declares two gallery spaces, so the space switcher is a control
 * rather than a label, and every walk and scan below has to reach it.
 */

import { test, expect, type Locator, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function installAdmin(page: Page, mode: 'floating' | 'minimal') {
  await page.addInitScript(() => {
    const g = window as Window & {
      __MULLION_AUTH_PROVIDER__?: string;
      __MULLION_API_BASE__?: string;
      __MULLION_CONFIG__?: Record<string, unknown>;
      __MULLION_PAGE_SPACES__?: unknown[];
    };
    g.__MULLION_AUTH_PROVIDER__ = 'wp-jwt';
    g.__MULLION_API_BASE__ = 'http://127.0.0.1:5173';
    g.__MULLION_CONFIG__ = { enableJwt: true, restNonce: 'test-nonce' };
    g.__MULLION_PAGE_SPACES__ = [
      { instanceId: 'space-a', id: 1, slug: 'hero', name: 'Hero Gallery' },
      { instanceId: 'space-b', id: 2, slug: 'products', name: 'Products' },
    ];
    localStorage.setItem('mullion_access_token', 'fake-token');
    localStorage.setItem('mullion_user', JSON.stringify({ id: '1', email: 'admin@example.com', role: 'admin' }));
    // The mount reads its config before DOMContentLoaded, so stamp it as the host is parsed.
    new MutationObserver((_, observer) => {
      const root = document.getElementById('root');
      if (!root) return;
      root.setAttribute('data-mullion-config', JSON.stringify({ instanceId: 'space-a' }));
      observer.disconnect();
    }).observe(document, { childList: true, subtree: true });
  });
  const json = (body: unknown) => (route: { fulfill: (r: { status: number; contentType: string; body: string }) => Promise<void> }) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  await page.route('**/wp-json/jwt-auth/v1/token/validate', json({}));
  await page.route('**/wp-json/mullion-gallery/v1/permissions', json({ campaignIds: [], isAdmin: true }));
  await page.route('**/wp-json/mullion-gallery/v1/settings', json({
    theme: 'default-dark',
    authBarDisplayMode: mode,
    settingsDrawerBlurEnabled: false,
    applyThemeEverywhere: false,
  }));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns**', json({ items: [] }));
}

/** The focused element's name, followed through shadow roots. */
async function focusedName(page: Page): Promise<string> {
  return page.evaluate(() => {
    let el: Element | null = document.activeElement;
    while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
    if (!el) return '';
    return (el.getAttribute('aria-label') ?? el.textContent ?? '').trim() || el.tagName;
  });
}

test('the floating Admin menu: Enter opens it, Tab walks it, the switcher takes the arrows, Escape returns focus', async ({ page }) => {
  await installAdmin(page, 'floating');
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Admin menu' });
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Admin menu' })).toBeVisible();

  const walk = [await focusedName(page)];
  for (let i = 0; i < 2; i += 1) {
    await page.keyboard.press('Tab');
    walk.push(await focusedName(page));
  }
  expect(walk).toEqual(['Admin Panel', 'Settings', 'Target space Hero Gallery']);

  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitemradio', { name: 'Hero Gallery' })).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('ArrowDown');
  expect(await focusedName(page)).toBe('Products');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menu')).toBeHidden();
  expect(await focusedName(page), 'a choice hands focus back to the switcher, now naming it').toBe('Target space Products');

  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Admin menu' })).toBeHidden();
  expect(await focusedName(page)).toBe('Admin menu');
});

test('the minimal bar menu: the arrows reach the spaces as its own items, and a choice keeps it open', async ({ page }) => {
  await installAdmin(page, 'minimal');
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'User menu' });
  await trigger.focus();
  await page.keyboard.press('Enter');
  const menu = page.getByRole('menu');
  await expect(menu).toBeVisible();

  const walk = [await focusedName(page)];
  for (let i = 0; i < 4; i += 1) {
    await page.keyboard.press('ArrowDown');
    walk.push(await focusedName(page));
  }
  expect(walk).toEqual(['Admin Panel', 'Settings', 'Hero Gallery', 'Products', 'Sign out']);

  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(menu).toBeVisible();
  await expect(page.getByRole('menuitemradio', { name: 'Products' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('group', { name: 'Target space' })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  expect(await focusedName(page)).toBe('User menu');
});


/** Popups fade in, and axe blends a mid-fade opacity into its contrast maths. */
async function awaitFullyPainted(locator: Locator) {
  await expect.poll(() => locator.evaluate((el) => {
    for (let node: Element | null = el; node; node = node.parentElement) {
      if (parseFloat(getComputedStyle(node).opacity) < 1) return false;
    }
    return true;
  })).toBe(true);
}

/**
 * The whole page, through both shadow roots, less Base UI's focus guards: `aria-hidden` spans with
 * `tabindex="0"` that hand focus on at once, which `aria-hidden-focus` cannot see (P80-A).
 */
async function seriousViolations(page: Page, reach: string) {
  const results = await new AxeBuilder({ page })
    .exclude({ fromShadowDom: ['#root', '[data-base-ui-focus-guard]'] })
    .exclude({ fromShadowDom: ['[data-mullion-overlay-root]', '[data-base-ui-focus-guard]'] })
    .analyze();
  const reached = [...results.passes, ...results.violations]
    .flatMap((r) => r.nodes)
    .some((n) => JSON.stringify(n.target).includes(reach));
  expect(reached, `axe never reached ${reach}`).toBe(true);
  return results.violations
    .filter((v) => v.impact === 'critical' || v.impact === 'serious')
    .map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

test('the floating Admin menu and its space switcher pass the axe gate', async ({ page }) => {
  await installAdmin(page, 'floating');
  await page.goto('/');
  await page.getByRole('button', { name: 'Admin menu' }).click();
  await page.getByRole('button', { name: /^Target space/ }).click();
  const switcher = page.getByRole('menu');
  await expect(switcher).toBeVisible();
  await awaitFullyPainted(switcher);
  expect(await seriousViolations(page, 'mullion-menu')).toEqual([]);
});

test('the minimal bar menu with the spaces in it passes the axe gate', async ({ page }) => {
  await installAdmin(page, 'minimal');
  await page.goto('/');
  await page.getByRole('button', { name: 'User menu' }).click();
  const menu = page.getByRole('menu');
  await expect(menu.getByRole('group', { name: 'Target space' })).toBeVisible();
  await awaitFullyPainted(menu);
  expect(await seriousViolations(page, 'mullion-menu')).toEqual([]);
});

/** Top-level comma-separated layers of a computed `box-shadow`. */
function shadowLayers(value: string): string[] {
  return value === 'none' ? [] : value.split(/,(?![^(]*\))/).map((layer) => layer.trim());
}

// [P81-B] The button's own shadow lives in its module so the ring's halo is drawn with it: inline, it
// replaced the halo, on the one control that always sits over a photo.
test('the floating Admin button keeps its shadow and adds the focus halo when focused', async ({ page }) => {
  await installAdmin(page, 'floating');
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Admin menu' });
  await expect(button).toBeVisible();
  const read = () => button.evaluate((el) => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--mullion-color-focus-halo)';
    el.parentElement!.appendChild(probe);
    const halo = getComputedStyle(probe).color;
    probe.remove();
    return { shadow: getComputedStyle(el).boxShadow, halo };
  });
  const rest = await read();
  await button.focus();
  await expect(button).toBeFocused();
  const focused = await read();

  const before = shadowLayers(rest.shadow);
  const after = shadowLayers(focused.shadow);
  expect(before.length, 'the drop shadow, the white ring and the space ring').toBe(3);
  expect(after.length).toBe(before.length + 1);
  expect(after[0].startsWith(focused.halo), `the halo leads: ${after[0]}`).toBe(true);
  expect(after.slice(1)).toEqual(before);
});
