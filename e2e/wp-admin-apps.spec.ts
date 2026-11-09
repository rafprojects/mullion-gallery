/**
 * P81-H: the wp-admin apps out of reach of WordPress's admin styles.
 *
 * WordPress's admin rules are unlayered, so in the light DOM they beat every layered rule of the framework: on the dev
 * site the Gallery Spaces page's Settings drawer took WordPress's heading ink, #1d2327 on its dark ground, and its 1em
 * heading and paragraph margins (runbook WP1, 2026-11-08). The page here stands in for wp-admin: the dev page's root
 * becomes the Spaces page's host, and the document carries WordPress's own heading and paragraph rules.
 */
import { test, expect, type Page, type Route } from '@playwright/test';

const json = (body: unknown) => (route: Route) =>
  route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });

const SPACE = {
  id: 1, slug: 'harbour', name: 'Harbour', isolationMode: 'open', isDefault: true, archived: false, grantCount: 0,
  effectiveLevel: 'admin', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
};

/**
 * WordPress's admin rules that reached the light-DOM app, as measured on the dev site, and the admin bar's room, which
 * wp-admin makes with `padding-top` on the root element.
 */
const WP_ADMIN_CSS = `
  html { padding-top: 32px; }
  h1, h2, h3, h4 { color: #1d2327; margin: 1em 0; font-size: 1.3em; }
  p { margin: 1em 0; font-size: 13px; line-height: 1.5; }
`;

async function openSpacesPage(page: Page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript((css) => {
    const g = window as Window & Record<string, unknown>;
    g.__MULLION_API_BASE__ = 'http://localhost:5173';
    g.__MULLION_CONFIG__ = { restNonce: 'n' };
    new MutationObserver((_, observer) => {
      const root = document.getElementById('root');
      if (!root) return;
      root.id = 'mullion-spaces-admin';
      observer.disconnect();
    }).observe(document, { childList: true, subtree: true });
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style');
      style.textContent = css;
      document.head.append(style);
    });
  }, WP_ADMIN_CSS);
  await page.route('**/wp-json/mullion-gallery/v1/**', json([]));
  await page.route('**/wp-json/mullion-gallery/v1/spaces**', json([SPACE]));
  await page.route('**/wp-json/mullion-gallery/v1/spaces/1/access**', json({ items: [], total: 0, page: 1, per_page: 50, total_pages: 1 }));
  await page.route('**/wp-json/mullion-gallery/v1/spaces/1/library**', json({ asset: [], font: [] }));
  await page.route('**/wp-json/mullion-gallery/v1/settings**', json({ theme: 'default-dark', applyThemeEverywhere: true }));
  await page.goto('/');
  await expect(page.getByRole('tab', { name: 'Spaces' })).toBeVisible();
}

test('the Gallery Spaces app mounts in a shadow root of its own', async ({ page }) => {
  await openSpacesPage(page);
  const inShadow = await page.locator('#mullion-spaces-admin').evaluate((host) => host.shadowRoot?.querySelector('[role="tablist"]') !== null && host.shadowRoot !== null);
  expect(inShadow).toBe(true);
});

// [P81-D] Designer, 2026-11-09: the app paints the theme's `background`, edge to edge, so its inks sit on a ground the
// colour spec audits rather than on wp-admin's grey.
test('the app paints the theme\'s background across its whole area', async ({ page }) => {
  await openSpacesPage(page);
  const ground = await page.locator('#mullion-spaces-admin').evaluate((host) => {
    const root = host.shadowRoot!.querySelector('[data-mullion-admin-ground]')!;
    const probe = document.createElement('div');
    probe.style.color = 'var(--mullion-color-background)';
    root.appendChild(probe);
    const background = getComputedStyle(probe).color;
    probe.remove();
    const a = root.getBoundingClientRect();
    const h = host.getBoundingClientRect();
    return { painted: getComputedStyle(root).backgroundColor, background, sameBox: a.left === h.left && a.width === h.width && a.top === h.top };
  });
  expect(ground.painted).toBe(ground.background);
  expect(ground.sameBox, 'the ground spans the host').toBe(true);
});

test('WordPress\'s heading and paragraph rules do not reach the Settings drawer', async ({ page }) => {
  await openSpacesPage(page);
  await page.getByRole('button', { name: 'Harbour', exact: true }).click();
  await page.getByRole('tab', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Configure display settings' }).click();
  const drawer = page.getByRole('dialog', { name: /^Settings/ });
  await expect(drawer.getByRole('tab').first()).toBeVisible();
  const leaks = await drawer.evaluate((root) => {
    const found: string[] = [];
    for (const el of Array.from(root.querySelectorAll('h1, h2, h3, h4, p'))) {
      const cs = getComputedStyle(el);
      const what = `${el.tagName.toLowerCase()} "${(el.textContent ?? '').trim().slice(0, 24)}"`;
      if (cs.color === 'rgb(29, 35, 39)') found.push(`${what}: WordPress's heading ink`);
      if (parseFloat(cs.marginTop) > 0) found.push(`${what}: a ${cs.marginTop} top margin`);
    }
    return Array.from(new Set(found)).slice(0, 8);
  });
  expect(leaks).toEqual([]);
});

// [P81-B] Designer, 2026-11-08: the admin bar once put every popup 32px out of place (P81-B's runbook section); keep
// that check under the new mount. Here the bar's room is the root element's padding, as wp-admin makes it.
test('under the admin bar\'s room, a select\'s list in the Settings drawer opens below its trigger', async ({ page }) => {
  await openSpacesPage(page);
  await page.getByRole('button', { name: 'Harbour', exact: true }).click();
  await page.getByRole('tab', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Configure display settings' }).click();
  const drawer = page.getByRole('dialog', { name: /^Settings/ });
  const select = drawer.getByRole('combobox').first();
  await select.click();
  const list = page.getByRole('listbox');
  await expect(list).toBeVisible();
  await list.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)));
  const [l, s] = [(await list.boundingBox())!, (await select.boundingBox())!];
  expect(l.y, 'the list starts below its select, not over it').toBeGreaterThanOrEqual(s.y + s.height);
});
