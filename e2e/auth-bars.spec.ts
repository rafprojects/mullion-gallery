/**
 * P81-B: the auth bars by keyboard and under axe, once they moved onto the
 * framework.
 *
 * The page declares two gallery spaces, so the space switcher is a control
 * rather than a label, and every walk and scan below has to reach it.
 */

import { test, expect, type Locator, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function installAdmin(
  page: Page,
  mode: 'floating' | 'minimal' | 'draggable' | 'bar',
  { galleries = 1, sharedRoot = false, theme = 'default-dark' }: { galleries?: 1 | 2; sharedRoot?: boolean; theme?: string } = {},
) {
  await page.addInitScript(({ galleries, sharedRoot, theme }) => {
    const g = window as Window & {
      __MULLION_AUTH_PROVIDER__?: string;
      __MULLION_API_BASE__?: string;
      __MULLION_CONFIG__?: Record<string, unknown>;
      __MULLION_PAGE_SPACES__?: unknown[];
      __mullionThemeId?: string;
    };
    // The page starts on the theme WordPress injects, as the plugin does.
    g.__mullionThemeId = theme;
    g.__MULLION_AUTH_PROVIDER__ = 'wp-jwt';
    g.__MULLION_API_BASE__ = 'http://127.0.0.1:5173';
    g.__MULLION_CONFIG__ = { enableJwt: true, restNonce: 'test-nonce', sharedRoot };
    g.__MULLION_PAGE_SPACES__ = [
      { instanceId: 'space-a', id: 1, slug: 'hero', name: 'Hero Gallery' },
      { instanceId: 'space-b', id: 2, slug: 'products', name: 'Products' },
    ];
    localStorage.setItem('mullion_access_token', 'fake-token');
    localStorage.setItem('mullion_user', JSON.stringify({ id: '1', email: 'admin@example.com', role: 'admin' }));
    // The mount reads its config before DOMContentLoaded, so stamp it as the host is parsed. Two
    // galleries are two `.mullion-gallery` hosts, the shortcode's markup, in place of the dev `#root`.
    new MutationObserver((_, observer) => {
      const root = document.getElementById('root');
      if (!root) return;
      root.setAttribute('data-mullion-config', JSON.stringify({ instanceId: 'space-a' }));
      if (galleries === 2) {
        root.removeAttribute('id');
        root.className = 'mullion-gallery';
        const second = document.createElement('div');
        second.className = 'mullion-gallery';
        second.setAttribute('data-mullion-config', JSON.stringify({ instanceId: 'space-b' }));
        root.after(second);
      }
      observer.disconnect();
    }).observe(document, { childList: true, subtree: true });
  }, { galleries, sharedRoot, theme });
  const json = (body: unknown) => (route: { fulfill: (r: { status: number; contentType: string; body: string }) => Promise<void> }) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  await page.route('**/wp-json/jwt-auth/v1/token/validate', json({}));
  await page.route('**/wp-json/mullion-gallery/v1/permissions', json({ campaignIds: [], isAdmin: true }));
  await page.route('**/wp-json/mullion-gallery/v1/settings', json({
    theme,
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

// [P81-B] Designer, 2026-11-03: the floating button opens the minimal bar's menu, so the two walk alike.
test('the floating Admin menu: Enter opens it, the arrows walk it, a choice keeps it open, Escape returns focus', async ({ page }) => {
  await installAdmin(page, 'floating');
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Admin menu' });
  await button.focus();
  await page.keyboard.press('Enter');
  const menu = page.getByRole('menu', { name: 'Admin menu' });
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
  await expect(menu.getByRole('group', { name: 'Space' })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  expect(await focusedName(page)).toBe('Admin menu');
});

// [P81-B] Designer, 2026-11-03: every gallery drew a button at the same corner, and only the topmost
// took a click. Held in both mounts: one React root per gallery, and one root with a portal each.
for (const sharedRoot of [false, true]) {
  test(`two galleries draw one Admin button, whose Space group reaches both (${sharedRoot ? 'shared root' : 'a root each'})`, async ({ page }) => {
    await installAdmin(page, 'floating', { galleries: 2, sharedRoot });
    await page.goto('/');
    await expect(page.locator('body > .mullion-gallery')).toHaveCount(2);
    // Both galleries have mounted when both skip links are there.
    await expect(page.getByRole('link', { name: 'Skip to admin menu' })).toHaveCount(2);
    await expect(page.getByRole('button', { name: 'Admin menu' })).toHaveCount(1);

    await page.getByRole('button', { name: 'Admin menu' }).click();
    const group = page.getByRole('menu', { name: 'Admin menu' }).getByRole('group', { name: 'Space' });
    await expect(group.getByRole('menuitemradio')).toHaveText(['Hero Gallery', 'Products']);
  });
}

// [P81-B] Two of P81-B's acceptance criteria, on the product rather than the showcase: on a page with two galleries
// one `notify.show` renders one toast and one `confirm()` opens one dialog; and a toast raised with `autoClose: 0`, as
// `useBroadcastStaleness` raises the stale-tab warning, stays until it is dismissed. The calls go through the app's
// own module, as a call site's do.
for (const sharedRoot of [false, true]) {
  test(`two galleries: one toast per notify and one dialog per confirm (${sharedRoot ? 'shared root' : 'a root each'})`, async ({ page }) => {
    await installAdmin(page, 'floating', { galleries: 2, sharedRoot });
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Skip to admin menu' })).toHaveCount(2);
    const ui = '/src/ui/index.ts';

    await page.evaluate(async (url) => {
      const { notify } = await import(/* @vite-ignore */ url);
      notify.show({ title: 'Template updated in another tab', message: 'Close and reopen it to edit.', autoClose: 0 });
    }, ui);
    const toast = page.locator('.mullion-toast').filter({ hasText: 'Template updated in another tab' });
    await expect(toast).toHaveCount(1);
    // Past the 4 second default by half again: a zero-length timer would have closed it at once.
    await page.waitForTimeout(6000);
    await expect(toast).toBeVisible();
    await toast.getByRole('button').click();
    await expect(toast).toHaveCount(0);

    await page.evaluate(async (url) => {
      const { confirm } = await import(/* @vite-ignore */ url);
      void confirm({ title: 'Remove this space?', labels: { confirm: 'Remove', cancel: 'Keep' } });
    }, ui);
    const dialog = page.getByRole('dialog', { name: 'Remove this space?' });
    await expect(dialog).toHaveCount(1);
    await dialog.getByRole('button', { name: 'Keep' }).click();
    await expect(dialog).toHaveCount(0);
  });
}

// [P81-B] Designer, 2026-11-03 (WCAG 2.4.1): the button is the last thing on the page.
test('an admin skips from the start of the gallery to the Admin button', async ({ page }) => {
  await installAdmin(page, 'floating');
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Admin menu' });
  await expect(button).toBeVisible();
  const skip = page.getByRole('link', { name: 'Skip to admin menu' });
  const size = () => skip.evaluate((el) => Math.round(el.getBoundingClientRect().width));
  expect(await size(), 'out of sight until it has focus').toBeLessThanOrEqual(1);

  await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
  expect(await size(), 'shown once it has focus').toBeGreaterThan(40);
  await page.keyboard.press('Enter');
  await expect(button).toBeFocused();
});

test('a drag moves the draggable Admin button without opening its menu, and a click opens it', async ({ page }) => {
  await installAdmin(page, 'draggable');
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Admin menu' });
  await expect(button).toBeVisible();
  const before = await button.boundingBox();
  await page.mouse.move(before!.x + 22, before!.y + 22);
  await page.mouse.down();
  await page.mouse.move(before!.x - 100, before!.y - 120, { steps: 6 });
  await page.mouse.up();
  const after = await button.boundingBox();
  expect(Math.round(before!.y - after!.y), 'the button moved with the pointer').toBeGreaterThan(80);
  await page.waitForTimeout(300);
  await expect(page.getByRole('menu')).toHaveCount(0);

  await button.click();
  await expect(page.getByRole('menu', { name: 'Admin menu' })).toBeVisible();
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
  await expect(page.getByRole('group', { name: 'Space' })).toBeVisible();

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
    .some((n) => JSON.stringify(n.target).includes(reach) || n.html.includes(reach));
  expect(reached, `axe never reached ${reach}`).toBe(true);
  return results.violations
    .filter((v) => v.impact === 'critical' || v.impact === 'serious')
    .map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

test('the floating Admin menu with the spaces in it passes the axe gate', async ({ page }) => {
  await installAdmin(page, 'floating');
  await page.goto('/');
  await page.getByRole('button', { name: 'Admin menu' }).click();
  const menu = page.getByRole('menu', { name: 'Admin menu' });
  await expect(menu.getByRole('group', { name: 'Space' })).toBeVisible();
  await awaitFullyPainted(menu);
  expect(await seriousViolations(page, 'mullion-menu')).toEqual([]);
});

test('the skip link passes the axe gate once it has focus', async ({ page }) => {
  await installAdmin(page, 'floating');
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Admin menu' })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to admin menu' })).toBeFocused();
  expect(await seriousViolations(page, 'Skip to admin menu')).toEqual([]);
});

test('the minimal bar menu with the spaces in it passes the axe gate', async ({ page }) => {
  await installAdmin(page, 'minimal');
  await page.goto('/');
  await page.getByRole('button', { name: 'User menu' }).click();
  const menu = page.getByRole('menu');
  await expect(menu.getByRole('group', { name: 'Space' })).toBeVisible();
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
  // [P81-B] The space ring went with the accent (designer, 2026-11-03).
  expect(before.length, 'the drop shadow and the white ring').toBe(2);
  expect(after.length).toBe(before.length + 1);
  expect(after[0].startsWith(focused.halo), `the halo leads: ${after[0]}`).toBe(true);
  expect(after.slice(1)).toEqual(before);
});

/** A computed colour as [r, g, b, alpha], from either `rgb()` or the `color(srgb ...)` Chrome gives a mix. */
function channels(value: string): number[] {
  const srgb = value.match(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)/);
  if (srgb) return [...srgb.slice(1, 4).map((c) => Math.round(Number(c) * 255)), Number(srgb[4] ?? 1)];
  const rgb = value.match(/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/);
  if (!rgb) throw new Error(`not a colour: ${value}`);
  return [...rgb.slice(1, 4).map(Number), Number(rgb[4] ?? 1)];
}

// [P81-B] Rule 13: a bar on the page sits on the page's ground and is divided from it by `border`, as the
// gallery's own sticky header is. Mantine's `body` was white on a light theme, a grey between rungs on a dark one.
for (const mode of ['bar', 'minimal'] as const) {
  for (const theme of ['default-light', 'default-dark'] as const) {
    test(`the ${mode} auth bar sits on the page's ground with the theme's divider (${theme})`, async ({ page }) => {
      await installAdmin(page, mode, { theme });
      await page.goto('/');
      const nav = page.getByRole('navigation', { name: 'User navigation' });
      await expect(nav).toBeVisible();
      const read = await nav.evaluate((el) => {
        const token = (name: string) => {
          const probe = document.createElement('span');
          probe.style.color = `var(${name})`;
          el.appendChild(probe);
          const value = getComputedStyle(probe).color;
          probe.remove();
          return value;
        };
        const cs = getComputedStyle(el);
        return { ground: cs.backgroundColor, divider: cs.borderBottomColor, background: token('--mullion-color-background'), border: token('--mullion-color-border') };
      });
      const [r, g, b, a] = channels(read.ground);
      const [br, bg, bb] = channels(read.background);
      expect([r, g, b], `${read.ground} against the background ${read.background}`).toEqual([br, bg, bb]);
      expect(a).toBeCloseTo(0.92, 2);
      expect(read.divider).toBe(read.border);
    });
  }
}

// [P81-B] Since the auth bar batch the button sits beside the dialogs, where the modal stack hid it
// from assistive technology but left it focusable (axe's aria-hidden-focus). It is now inert there too.
test('behind an open Settings drawer the Admin button takes no focus, and gets it back on close', async ({ page }) => {
  await installAdmin(page, 'floating');
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Admin menu' });
  await button.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('menuitem', { name: 'Settings' }).press('Enter');
  const dialog = page.getByRole('dialog', { name: /^Settings/ });
  await expect(dialog.getByRole('tab', { name: 'Appearance' })).toBeVisible();

  const behind = page.locator('[aria-label="Admin menu"]');
  await behind.evaluate((el) => (el as HTMLElement).focus());
  expect(await focusedName(page), 'focus landed on the button behind the drawer').not.toBe('Admin menu');

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect.poll(() => focusedName(page)).toBe('Admin menu');
});

// [P81-B] Found on the dev site (2026-11-08): with WordPress's admin bar, which pushes the page down with
// `html { margin-top: 32px }`, every popup in the overlay root opened 32px too high: the Admin menu 40px above its
// button, and a select's list over its own trigger. The overlay root's host had no position, so the popups were
// placed from the document's origin, corrected for the root element's offset.
test('under WordPress\'s admin bar margin, the Admin menu opens beside its button and a list below its select', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await installAdmin(page, 'floating');
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style');
      style.textContent = 'html { margin-top: 32px !important; }';
      document.head.append(style);
    });
  });
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Admin menu' });
  await button.click();
  const menu = page.getByRole('menu').filter({ has: page.getByRole('menuitem', { name: 'Admin Panel' }) });
  await expect(menu).toBeVisible();
  await menu.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)));
  const [m, b] = [(await menu.boundingBox())!, (await button.boundingBox())!];
  const gap = b.y - (m.y + m.height);
  expect(gap, `the menu's foot ${Math.round(gap)}px above the button`).toBeGreaterThanOrEqual(4);
  expect(gap).toBeLessThanOrEqual(12);

  await menu.getByRole('menuitem', { name: 'Settings' }).click();
  const settings = page.getByRole('dialog', { name: /^Settings/ });
  const select = settings.getByRole('combobox').first();
  await select.click();
  const list = page.getByRole('listbox');
  await expect(list).toBeVisible();
  await list.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)));
  const [l, s] = [(await list.boundingBox())!, (await select.boundingBox())!];
  expect(l.y, 'the list starts below its select, not over it').toBeGreaterThanOrEqual(s.y + s.height);
});
