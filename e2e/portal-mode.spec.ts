/**
 * P77-B: overlay behaviour under a hostile host page, per portal mode.
 *
 * The host page here is what a WordPress theme routinely does to the
 * shortcode's container: an element-selector stylesheet, a sticky header with
 * a large z-index, and a wrapper with a transform (any animation or
 * `will-change` does this), which makes the wrapper the containing block for
 * every `position: fixed` descendant. The gallery mounts inside that wrapper
 * and the page is scrolled before the Settings drawer opens.
 *
 * `overlay-root` must keep the drawer in the viewport, keep host CSS off it,
 * and keep dismissal working. The same checks against `?portal=shadow` show
 * the drawer 500px above the viewport, which is why that option was rejected;
 * that measurement is recorded in docs/PHASE77_REPORT.md rather than asserted
 * here, because a test that pins a defect is a trap for whoever fixes it.
 */

import { test, expect, type Page } from '@playwright/test';

async function installHostileHost(page: Page) {
  await page.addInitScript(() => {
    const g = window as Window & {
      __MULLION_AUTH_PROVIDER__?: string;
      __MULLION_API_BASE__?: string;
      __MULLION_CONFIG__?: Record<string, unknown>;
    };
    g.__MULLION_AUTH_PROVIDER__ = 'wp-jwt';
    g.__MULLION_API_BASE__ = 'http://127.0.0.1:5173';
    g.__MULLION_CONFIG__ = { enableJwt: true, restNonce: 'test-nonce' };
    localStorage.setItem('mullion_access_token', 'fake-token');
    localStorage.setItem('mullion_user', JSON.stringify({ id: '1', email: 'admin@example.com', role: 'admin' }));
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style');
      style.textContent = `
        button { background: rgb(255, 0, 0) !important; border-radius: 0 !important; }
        body { font-family: "Courier New", monospace; font-size: 23px; line-height: 3; color: rgb(0, 128, 0); }
        .host-header { position: sticky; top: 0; height: 60px; background: rgb(0, 0, 255); z-index: 9999; }
        .host-wrap { transform: translateZ(0); position: relative; z-index: 1; overflow: hidden; margin-top: 40px; }
      `;
      document.head.appendChild(style);
      const header = document.createElement('div');
      header.className = 'host-header';
      const wrap = document.createElement('div');
      wrap.className = 'host-wrap';
      const root = document.getElementById('root');
      if (!root?.parentNode) return;
      document.body.insertBefore(header, document.body.firstChild);
      root.parentNode.insertBefore(wrap, root);
      wrap.appendChild(root);
      const spacer = document.createElement('div');
      spacer.style.height = '1500px';
      document.body.appendChild(spacer);
    });
  });
  const json = (body: unknown) => (route: { fulfill: (r: { status: number; contentType: string; body: string }) => Promise<void> }) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  await page.route('**/wp-json/jwt-auth/v1/token/validate', json({}));
  await page.route('**/wp-json/mullion-gallery/v1/permissions', json({ campaignIds: [], isAdmin: true }));
  await page.route('**/wp-json/mullion-gallery/v1/settings', json({
    theme: 'default-dark',
    authBarDisplayMode: 'floating',
    settingsDrawerBlurEnabled: false,
    applyThemeEverywhere: false,
  }));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns**', json({ items: [] }));
}

/**
 * The Admin menu's Settings item, by mouse. Under Mantine the menu sat inside
 * the transformed host wrapper and the host's sticky header took this click
 * (the item measured at y=53 under a 60px header); P81-B moved the control
 * into the overlay root, and the test below holds it there.
 */
async function openSettingsItem(page: Page) {
  await page.getByRole('menuitem', { name: 'Settings' }).click();
}

test.describe('portal mode: overlay-root under a hostile host page', () => {
  test('the floating Admin control is fixed to the viewport and every item in its menu takes a click', async ({ page }) => {
    await installHostileHost(page);
    await page.goto('/?portal=overlay-root');
    const button = page.getByRole('button', { name: 'Admin menu' });
    await expect(button).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 600));

    // Inside the wrapper, its transform made the wrapper the button's containing block, not the viewport.
    const placed = await button.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const host = (el.getRootNode() as ShadowRoot).host as HTMLElement | undefined;
      const vp = document.documentElement;
      return {
        rootIsOverlay: !!host?.hasAttribute('data-mullion-overlay-root'),
        right: Math.round(vp.clientWidth - r.right),
        bottom: Math.round(vp.clientHeight - r.bottom),
      };
    });
    expect(placed).toEqual({ rootIsOverlay: true, right: 24, bottom: 24 });

    await button.click();
    const items = page.getByRole('menu', { name: 'Admin menu' }).locator('[role^="menuitem"]');
    await expect(items.first()).toBeVisible();
    const count = await items.count();
    expect(count, 'the admin menu lists its actions').toBeGreaterThan(2);
    for (let i = 0; i < count; i += 1) {
      const topmost = await items.nth(i).evaluate((el) => {
        const r = el.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        let hit: Element | null = document.elementFromPoint(x, y);
        while (hit?.shadowRoot) {
          const inner = hit.shadowRoot.elementFromPoint(x, y);
          if (!inner || inner === hit) break;
          hit = inner;
        }
        return !!hit && el.contains(hit);
      });
      expect(topmost, `menu item ${i} is the topmost element at its own centre`).toBe(true);
    }

    await openSettingsItem(page);
    await expect(page.getByRole('dialog', { name: /^Settings/ }).getByRole('tab', { name: 'Appearance' })).toBeVisible();
  });

  test('drawer stays in the viewport, isolated from host CSS, and dismisses', async ({ page }) => {
    await installHostileHost(page);
    await page.goto('/?portal=overlay-root');
    await expect(page.getByRole('button', { name: 'Admin menu' })).toBeVisible();
    const wrapped = await page.evaluate(() => !!document.querySelector('.host-wrap')?.contains(document.getElementById('root')));
    expect(wrapped, 'the fixture must wrap the mount, or the test proves nothing').toBe(true);

    await page.evaluate(() => window.scrollTo(0, 600));
    await page.getByRole('button', { name: 'Admin menu' }).click();
    await openSettingsItem(page);
    const dialog = page.getByRole('dialog', { name: /^Settings/ });
    await expect(dialog.getByRole('tab', { name: 'Appearance' })).toBeVisible();

    const drawer = await dialog.evaluate((el) => {
      // P81-A: the framework drawer is the fixed element itself; Mantine's had an inner wrapper.
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      const host = (el.getRootNode() as ShadowRoot).host as HTMLElement | undefined;
      return {
        rootIsOverlay: !!host?.hasAttribute('data-mullion-overlay-root'),
        top: Math.round(r.top),
        height: Math.round(r.height),
        mullionPrimary: cs.getPropertyValue('--mullion-color-primary').trim(),
      };
    });
    // [P81-D] The overlay root's host is a child of the body, so what the body hands down reaches the drawer unless the
    // root baseline stops it at the top of the tree. Mantine's baseline sheet did this, with its own variables, until it left.
    const inherited = await dialog.evaluate((el) => {
      const top = (el.getRootNode() as ShadowRoot).querySelector('[data-mullion-portal]')!;
      const probe = document.createElement('span');
      top.prepend(probe);
      const cs = getComputedStyle(probe);
      const got = { family: cs.fontFamily, size: cs.fontSize, lineHeight: cs.lineHeight };
      probe.style.fontFamily = 'var(--mullion-font-family)';
      const want = getComputedStyle(probe).fontFamily;
      probe.remove();
      return { ...got, want };
    });
    expect(drawer.rootIsOverlay).toBe(true);
    expect(drawer.top, 'a fixed overlay anchored to the transformed wrapper would sit above the viewport').toBe(0);
    expect(drawer.height).toBe(await page.evaluate(() => window.innerHeight));
    expect(drawer.mullionPrimary).toMatch(/^#/);
    expect(inherited.family, 'the drawer takes the theme\'s face, not the host page\'s').toBe(inherited.want);
    expect(inherited.family).not.toContain('Courier');
    expect(inherited.size, 'nor the host page\'s size').not.toBe('23px');
    expect(inherited.lineHeight, 'nor its line height').not.toBe('69px');

    const cancel = await dialog.getByRole('button', { name: 'Cancel' }).evaluate((el) => {
      const cs = getComputedStyle(el);
      return { bg: cs.backgroundColor, radius: cs.borderTopLeftRadius };
    });
    expect(cancel.bg, 'the host page paints every <button> red; the drawer must not see that rule').not.toBe('rgb(255, 0, 0)');
    expect(cancel.radius).not.toBe('0px');

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await page.getByRole('button', { name: 'Admin menu' }).click();
    await openSettingsItem(page);
    await expect(dialog.getByRole('tab', { name: 'Appearance' })).toBeVisible();
    await page.mouse.click(200, 500);
    await expect(dialog).toBeHidden();
  });

  test('a select in the drawer works from the keyboard across the shadow boundary', async ({ page }) => {
    // P81-A: the defect Phase 80 recorded. Mantine put the list in a second shadow root, where the
    // trigger's aria-controls named nothing; the framework's list mounts in its trigger's own root.
    await installHostileHost(page);
    await page.goto('/?portal=overlay-root');
    await page.getByRole('button', { name: 'Admin menu' }).click();
    await openSettingsItem(page);
    const dialog = page.getByRole('dialog', { name: /^Settings/ });
    await expect(dialog.getByRole('tab', { name: 'Appearance' })).toBeVisible();

    const trigger = dialog.locator('.mullion-select-trigger').first();
    await expect(trigger).toBeVisible();
    await trigger.focus();
    await page.keyboard.press('ArrowDown');
    const wiring = await trigger.evaluate((el) => {
      const root = el.getRootNode() as ShadowRoot;
      const id = el.getAttribute('aria-controls');
      const list = id ? root.getElementById(id) : null;
      const options = list ? [...list.querySelectorAll('[role="option"]')] : [];
      return {
        inOverlay: !!root.host?.hasAttribute('data-mullion-overlay-root'),
        resolves: !!list?.matches('[role="listbox"], [role="listbox"] *, :has([role="listbox"])'),
        count: options.length,
        selected: options.findIndex((o) => o.getAttribute('aria-selected') === 'true'),
        labels: options.map((o) => o.textContent?.trim() ?? ''),
      };
    });
    expect(wiring.inOverlay, 'the drawer is in the overlay root, so this is the shipped configuration').toBe(true);
    expect(wiring.resolves, 'aria-controls names the list in the trigger’s own root').toBe(true);
    expect(wiring.count).toBeGreaterThan(1);

    // Move to whichever end is not already chosen, so the commit is a real change.
    const toLast = wiring.selected !== wiring.count - 1;
    const before = (await trigger.textContent())?.trim() ?? '';
    await page.keyboard.press(toLast ? 'End' : 'Home');
    await page.keyboard.press('Enter');
    await expect(trigger).not.toHaveText(before);
    // The field reads the label; a rendered option may carry more, such as a theme's description.
    const after = (await trigger.textContent())?.trim() ?? '';
    expect(wiring.labels[toLast ? wiring.count - 1 : 0]!.startsWith(after) && after !== '').toBe(true);
    await expect
      .poll(() => trigger.evaluate((el) => (el.getRootNode() as ShadowRoot).activeElement === el))
      .toBe(true);
  });

  test('light mount ignores the portal mode and keeps overlays in the document', async ({ page }) => {
    await installHostileHost(page);
    await page.goto('/?shadow=0&portal=overlay-root');
    await expect(page.getByRole('button', { name: 'Admin menu' })).toBeVisible();
    await page.getByRole('button', { name: 'Admin menu' }).click();
    await openSettingsItem(page);
    const dialog = page.getByRole('dialog', { name: /^Settings/ });
    await expect(dialog.getByRole('tab', { name: 'Appearance' })).toBeVisible();
    expect(await dialog.evaluate((el) => el.getRootNode() === document)).toBe(true);
    expect(await page.evaluate(() => document.querySelectorAll('[data-mullion-overlay-root]').length)).toBe(0);
  });
});

test.describe('portal mode: overlay-root carries the builder sheets', () => {
  // The Layout Builder chunk is compiled on first request by the dev server.
  test.setTimeout(150_000);

  test('the Layout Builder is styled inside the overlay root', async ({ page }) => {
    await installHostileHost(page);
    await page.route('**/wp-json/mullion-gallery/v1/**layout-templates**', (r) =>
      r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.route('**/wp-json/mullion-gallery/v1/**assets**', (r) =>
      r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.goto('/?portal=overlay-root');
    await page.getByRole('button', { name: 'Admin menu' }).click();
    await page.getByRole('menuitem', { name: 'Admin Panel' }).click();
    await page.getByRole('tab', { name: 'Layouts' }).click();
    await page.getByRole('button', { name: 'New Layout' }).click();

    // Dockview and builder.css are document stylesheets in main.tsx; the
    // overlay root must carry them too or the builder renders unstyled
    // (measured: zero `.dv-` rules, tabs with no padding). Since P79-B they
    // arrive as an adopted sheet, which `styleSheets` does not list.
    const builder = await page.waitForFunction(() => {
      const overlay = document.querySelector('[data-mullion-overlay-root]')?.shadowRoot;
      const tab = overlay?.querySelector('.dv-tab');
      if (!tab) return null;
      let dvRules = 0;
      for (const s of [...overlay!.styleSheets, ...overlay!.adoptedStyleSheets]) for (const r of s.cssRules) if ((r as CSSStyleRule).selectorText?.includes('.dv-')) dvRules++;
      const cs = getComputedStyle(tab);
      return { dvRules, padding: cs.padding, background: cs.backgroundColor };
    }, null, { timeout: 120_000 });
    const result = await builder.jsonValue();
    expect(result.dvRules).toBeGreaterThan(100);
    expect(result.padding).not.toBe('0px');
    expect(result.background).not.toBe('rgba(0, 0, 0, 0)');

    // [P81-A] Adding a slot mounts react-rnd's Draggable, whose debug log reads `process.env`
    // unguarded; the dev server had no `process`, so the editor fell to its error screen.
    await page.getByRole('button', { name: 'Add Layer' }).last().click();
    await expect(page.getByText('Something went wrong in the Layout Editor')).toHaveCount(0);
    await expect(page.getByText(/1 layers?\b/).first()).toBeVisible();
  });
});
