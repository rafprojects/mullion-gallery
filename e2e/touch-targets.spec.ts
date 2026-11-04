/**
 * The 44px touch band (P81-A; designer, 2026-10-27 and 2026-11-03; COLOR-SPEC rule 21).
 *
 * Under a coarse pointer `src/ui/styles/touchBands.ts` grows each framework
 * control's target to 44px, stopping each band at the midpoint to its nearest
 * neighbour and inside the viewport or scroll container. These checks walk the
 * real surfaces under touch emulation and test the result, not the CSS: what a
 * tap at a point actually reaches.
 */

import { test, expect, type Page } from '@playwright/test';
import { openBuilder, zoomUntil } from './helpers/layoutBuilder';

const media = [1, 2, 3].map((n) => ({
  id: `m${n}`,
  type: 'image',
  url: `https://picsum.photos/seed/t${n}/1200/800`,
  caption: `Photo ${n}`,
  order: n,
  attachmentId: n,
}));
const campaign = {
  id: '101',
  companyId: 'acme',
  title: 'Harbour at dusk',
  description: 'Three photos',
  thumbnail: 'https://picsum.photos/seed/tt/400/300',
  coverImage: 'https://picsum.photos/seed/tc/1200/600',
  status: 'active',
  visibility: 'public',
  tags: ['coast'],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
};

async function setup(page: Page) {
  await page.addInitScript(() => {
    const g = window as Window & {
      __MULLION_AUTH_PROVIDER__?: string;
      __MULLION_API_BASE__?: string;
      __MULLION_CONFIG__?: Record<string, unknown>;
    };
    g.__MULLION_AUTH_PROVIDER__ = 'wp-jwt';
    g.__MULLION_API_BASE__ = 'http://127.0.0.1:5173';
    g.__MULLION_CONFIG__ = { enableJwt: true, restNonce: 'n' };
    localStorage.setItem('mullion_access_token', 'fake-token');
    localStorage.setItem('mullion_user', JSON.stringify({ id: '1', email: 'admin@example.com', role: 'admin' }));
  });
  const json = (body: unknown) => (route: { fulfill: (r: { status: number; contentType: string; body: string }) => Promise<void> }) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  await page.route('https://picsum.photos/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="100%" height="100%" fill="#777"/></svg>',
    }),
  );
  await page.route('**/wp-json/jwt-auth/v1/token/validate', json({}));
  await page.route('**/wp-json/mullion-gallery/v1/permissions', json({ campaignIds: ['101'], isAdmin: true }));
  await page.route('**/wp-json/mullion-gallery/v1/settings', json({ theme: 'default-dark', authBarDisplayMode: 'floating', showInContextEditors: true, advancedSettingsEnabled: true }));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns**', json({ items: [campaign], mediaByCampaign: { '101': media } }));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns/101/media**', json(media));
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Admin menu' })).toBeVisible();
  if (await page.evaluate(() => matchMedia('(pointer: coarse)').matches)) await settled(page);
}

/** Every band written, in every root, as one string. */
const bandState = (page: Page) =>
  page.evaluate(() => {
    const out: string[] = [];
    const walk = (root: Document | ShadowRoot) => {
      for (const el of root.querySelectorAll('*')) {
        if (el.hasAttribute('data-mullion-band')) out.push((el as HTMLElement).style.cssText);
        if (el.shadowRoot) walk(el.shadowRoot);
      }
    };
    walk(document);
    return out.join('|');
  });

/** Bands are measured once things settle; wait until there are some and two reads apart agree. */
async function settled(page: Page) {
  let last = '';
  await expect
    .poll(
      async () => {
        const now = await bandState(page);
        const same = now !== '' && now === last;
        last = now;
        return same;
      },
      { intervals: [250] },
    )
    .toBe(true);
}

interface Walked {
  name: string;
  framework: boolean;
  w: number;
  h: number;
  /** Points inside the drawn box that a tap would give to something else. */
  stolen: string[];
  /** The target's size across and down: drawn plus the band's reach on each side. */
  targetW: number;
  targetH: number;
}

/** Hit-test every tappable control in the page, through every shadow root. */
function walk(page: Page): Promise<Walked[]> {
  return page.evaluate(() => {
    const TAPPABLE =
      'button, a[href], input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="link"], [role="tab"], [role="checkbox"], [role="switch"], [role="radio"], [role="slider"], [role="combobox"], [role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"], [role="option"], [role="spinbutton"]';
    const all = (root: Document | ShadowRoot, out: Element[] = []) => {
      for (const el of root.querySelectorAll('*')) {
        out.push(el);
        if (el.shadowRoot) all(el.shadowRoot, out);
      }
      return out;
    };
    const hit = (x: number, y: number) => {
      let el: Element | null = document.elementFromPoint(x, y);
      while (el?.shadowRoot) {
        const inner = el.shadowRoot.elementFromPoint(x, y);
        if (!inner || inner === el) break;
        el = inner;
      }
      return el;
    };
    // A field is one target: its row, and the band its wrapper hangs behind the row.
    const unit = (el: Element) => el.closest('.mullion-field-control') ?? el;
    const owns = (target: Element, h: Element | null) =>
      !!h &&
      (target === h ||
        target.contains(h) ||
        (h.closest('label') as HTMLLabelElement | null)?.control === target ||
        (target.matches('.mullion-field-control') && h.matches('.mullion-field[data-mullion-band]') && h.contains(target)));
    const units = new Set<Element>();
    for (const el of all(document)) {
      if (!el.matches(TAPPABLE) || el.closest('[aria-hidden="true"], [inert]')) continue;
      const u = unit(el);
      const r = u.getBoundingClientRect();
      if (r.width < 4 || r.height < 4 || r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) continue;
      if (!owns(u, hit(r.left + r.width / 2, r.top + r.height / 2))) continue;
      units.add(u);
    }
    const outer = [...units].filter((u) => ![...units].some((o) => o !== u && o.contains(u)));
    const reach = (u: Element, r: DOMRect, dx: number, dy: number) => {
      let n = 0;
      for (let i = 1; i <= 30; i += 1) {
        const x = dx < 0 ? r.left - i : dx > 0 ? r.right - 1 + i : r.left + r.width / 2;
        const y = dy < 0 ? r.top - i : dy > 0 ? r.bottom - 1 + i : r.top + r.height / 2;
        if (!owns(u, hit(x, y))) break;
        n = i;
      }
      return n;
    };
    // The part of a control left visible by the boxes that clip it, such as a tab bar scrolled sideways.
    const shown = (u: Element) => {
      const r = u.getBoundingClientRect();
      let box = { left: Math.max(0, r.left), top: Math.max(0, r.top), right: Math.min(innerWidth, r.right), bottom: Math.min(innerHeight, r.bottom) };
      for (let n: Element | null = u.parentElement ?? ((u.getRootNode() as ShadowRoot).host ?? null); n; n = n.parentElement ?? ((n.getRootNode() as ShadowRoot).host ?? null)) {
        if (getComputedStyle(n).overflow === 'visible') continue;
        const c = n.getBoundingClientRect();
        box = { left: Math.max(box.left, c.left), top: Math.max(box.top, c.top), right: Math.min(box.right, c.right), bottom: Math.min(box.bottom, c.bottom) };
      }
      return box;
    };
    return outer.map((u) => {
      const r = u.getBoundingClientRect();
      const v = shown(u);
      const stolen: string[] = [];
      // A quarter in from each edge, which is inside a round control too.
      for (const fx of [0.25, 0.5, 0.75]) {
        for (const fy of [0.25, 0.5, 0.75]) {
          const x = r.left + r.width * fx;
          const y = r.top + r.height * fy;
          if (x < v.left || x > v.right || y < v.top || y > v.bottom) continue;
          const h = hit(x, y);
          if (!owns(u, h)) stolen.push(`${Math.round(x)},${Math.round(y)} by ${h?.tagName}.${String(h?.className).slice(0, 30)}`);
        }
      }
      const el = u.matches('.mullion-field-control') ? u.querySelector('input, textarea, button') ?? u : u;
      return {
        name: (el.getAttribute('aria-label') ?? u.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40),
        framework: u.hasAttribute('data-mullion-focus') || u.matches('.mullion-field-control') || /\bmullion-/.test(String(u.className)),
        w: Math.round(r.width),
        h: Math.round(r.height),
        stolen,
        targetW: Math.round(r.width) + reach(u, r, -1, 0) + reach(u, r, 1, 0),
        targetH: Math.round(r.height) + reach(u, r, 0, -1) + reach(u, r, 0, 1),
      };
    });
  });
}

async function checkSurface(page: Page, surface: string) {
  await settled(page);
  const controls = await walk(page);
  expect(controls.length, `${surface}: found no controls to walk`).toBeGreaterThan(0);
  const stolen = controls.filter((c) => c.stolen.length > 0).map((c) => `${c.name}: ${c.stolen.join('; ')}`);
  expect(stolen, `${surface}: a band takes taps from another control's drawn area`).toEqual([]);
  // Mantine's remaining controls keep the old 36/44px rule until they move; the floor is ours.
  const short = controls
    .filter((c) => c.framework && (c.targetW < 24 || c.targetH < 24))
    .map((c) => `${c.name} ${c.w}x${c.h}, target ${c.targetW}x${c.targetH}`);
  expect(short, `${surface}: a framework control's target is under the 24px floor`).toEqual([]);
  const widened = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(widened, `${surface}: a band widened the page`).toBeLessThanOrEqual(0);
  return controls;
}

const target = (controls: Walked[], name: string) => {
  const found = controls.find((c) => c.name === name);
  expect(found, `no control named ${name}`).toBeDefined();
  return found!;
};

for (const [label, viewport] of [
  ['phone', { width: 390, height: 844 }],
  ['tablet', { width: 1024, height: 768 }],
] as const) {
  test.describe(`touch targets on a ${label}`, () => {
    test.use({ viewport, hasTouch: true, isMobile: label === 'phone' });

    test('the gallery, the Admin menu, the viewer and the lightbox', async ({ page }) => {
      await setup(page);
      expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches), 'the emulated device is not a coarse pointer').toBe(true);
      await checkSurface(page, 'gallery');
      await page.getByRole('button', { name: 'Admin menu' }).click();
      await checkSurface(page, 'admin menu');
      await page.keyboard.press('Escape');
      await page.getByRole('button', { name: /Open campaign Harbour at dusk/ }).click();
      const viewer = page.getByRole('dialog', { name: /Harbour at dusk/ });
      await expect(viewer).toBeVisible();
      const inViewer = await checkSurface(page, 'viewer');
      // The designer named these: the viewer's close and the lightbox's three controls take 44px.
      const close = target(inViewer, 'Close campaign viewer');
      expect([close.targetW, close.targetH]).toEqual([44, 44]);
      await viewer.getByRole('button', { name: 'Open lightbox' }).first().click();
      await expect(page.getByRole('dialog', { name: 'Media lightbox' })).toBeVisible();
      const inLightbox = await checkSurface(page, 'lightbox');
      for (const name of ['Close lightbox', 'Previous image (lightbox)', 'Next image (lightbox)']) {
        const c = target(inLightbox, name);
        expect(Math.min(c.targetW, c.targetH), name).toBeGreaterThanOrEqual(44);
      }
    });

    test('the Settings drawer', async ({ page }) => {
      await setup(page);
      await page.getByRole('button', { name: 'Admin menu' }).click();
      await page.getByRole('menuitem', { name: 'Settings' }).click();
      const dialog = page.getByRole('dialog', { name: /Settings/ });
      await expect(dialog).toBeVisible();
      await checkSurface(page, 'settings');
      // Designer, 2026-11-03: the tabs grow to 44px under a coarse pointer; the bar scrolls, so no
      // band can do it for them.
      const tab = (await dialog.getByRole('tab', { name: 'Appearance' }).boundingBox())!;
      expect(tab.height).toBeGreaterThanOrEqual(44);
    });

    test('text fields are 16px or more, so iOS does not zoom the page on focus', async ({ page }) => {
      // Designer, 2026-11-03: an addition to rule 19. The gallery's search field is also 44px tall.
      await setup(page);
      const search = page.getByRole('textbox', { name: /Search campaigns/ });
      const field = await search.evaluate((el) => ({
        size: parseFloat(getComputedStyle(el).fontSize),
        row: el.closest('.mullion-field-control')!.getBoundingClientRect().height,
      }));
      expect(field.size).toBeGreaterThanOrEqual(16);
      expect(field.row).toBeGreaterThanOrEqual(44);
      await page.getByRole('button', { name: 'Admin menu' }).click();
      await page.getByRole('menuitem', { name: 'Settings' }).click();
      const dialog = page.getByRole('dialog', { name: /Settings/ });
      await expect(dialog.locator('input.mullion-field-input').first()).toBeVisible();
      const sizes = await dialog.locator('input.mullion-field-input, textarea.mullion-field-input').evaluateAll((els) =>
        els.map((el) => parseFloat(getComputedStyle(el).fontSize)),
      );
      expect(sizes.length).toBeGreaterThan(0);
      expect(Math.min(...sizes)).toBeGreaterThanOrEqual(16);
    });

    test('the admin panel', async ({ page }) => {
      await setup(page);
      await page.getByRole('button', { name: 'Admin menu' }).click();
      await page.getByRole('menuitem', { name: 'Admin Panel' }).click();
      // A phone gets a select for the tabs rather than the tab bar.
      await expect(page.getByRole('tab', { name: 'Campaigns' }).or(page.getByRole('combobox', { name: 'Select admin panel tab' }))).toBeVisible();
      await expect(page.getByText('Harbour at dusk').first()).toBeVisible();
      await checkSurface(page, 'admin panel');
    });

    test('a tap on a field’s band reaches its input', async ({ page }) => {
      await setup(page);
      const input = page.getByRole('textbox', { name: /Search campaigns/ });
      const row = (await input.evaluate((el) => {
        const r = el.closest('.mullion-field-control')!.getBoundingClientRect();
        return { x: r.left + r.width / 2, top: r.top };
      }))!;
      await page.touchscreen.tap(row.x, row.top - 3);
      await expect(input).toBeFocused();
    });
  });
}

test.describe('with a mouse', () => {
  test('no control takes a band: the 44px target is for touch', async ({ page }) => {
    await setup(page);
    // Longer than the manager's longest wait, had it been attached.
    await page.waitForTimeout(800);
    expect(await bandState(page)).toBe('');
  });
});

// [P81-B] Designer, 2026-11-03 (`designer-answers-canvas-and-small-2026-11-03.md`, 2.1): the slot toolbar is the
// user's hand, not the layout, so at 50% zoom its targets still meet rule 21's 24px floor. Inside the zoom they
// shrank with the artboard: 13.8px a button at the fitted 63%.
test.describe('the Layout Builder at 50% zoom', () => {
  test.setTimeout(180_000);
  test.use({ viewport: { width: 1440, height: 900 } });

  test('the slot toolbar keeps a 24px target', async ({ page }) => {
    await openBuilder(page);
    await page.getByRole('button', { name: 'Add Slot' }).last().click();
    const toolbar = page.getByRole('toolbar', { name: 'Selection actions' });
    await expect(toolbar).toBeVisible();
    // Keys reach the canvas once focus is in its panel; the readout's button puts it there.
    await page.getByRole('button', { name: /^Zoom \d+%, click to reset$/ }).click();
    // A step can pass 50 by a few points; below it the check is only stricter.
    expect(await zoomUntil(page, '-', (z) => z <= 50), 'zoomed out').toBeGreaterThanOrEqual(30);
    const names = await toolbar.getByRole('button').evaluateAll((buttons) => buttons.map((b) => b.getAttribute('aria-label')));
    const controls = (await walk(page)).filter((c) => names.includes(c.name));
    expect(controls.map((c) => c.name).sort(), 'the walk found the toolbar\'s buttons').toEqual([...names].sort());
    const short = controls.filter((c) => c.targetW < 24 || c.targetH < 24).map((c) => `${c.name} ${c.w}x${c.h}, target ${c.targetW}x${c.targetH}`);
    expect(short, 'a toolbar button\'s target is under 24px').toEqual([]);
  });
});
