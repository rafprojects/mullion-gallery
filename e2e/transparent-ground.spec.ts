/**
 * [P81-D] A transparent gallery ground shows the page through, so nothing of ours may read straight off it: the page's
 * colour is not ours and no pair on it is audited (designer, 2026-11-09). Every word, icon and spinner in the gallery
 * must have a ground of its own between it and the gallery's root, in each state the listing can be in.
 */
import { expect, test, type Page, type Route } from '@playwright/test';

const json = (body: unknown) => (route: Route) =>
  route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });

const campaign = (n: number) => ({
  id: String(100 + n), companyId: '', title: `Campaign ${n}`, description: `Photographs from place ${n}`,
  thumbnail: '', coverImage: '', status: 'active', visibility: 'public', tags: ['harbour'],
  createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z',
});

interface Open {
  settings?: Record<string, unknown>;
  count?: number;
  signedIn?: boolean;
  /** Hold the campaigns request so the listing stays in its loading state. */
  holdCampaigns?: boolean;
  /** The listing's layout template; without one its request fails. */
  template?: Record<string, unknown>;
}

async function openGallery(page: Page, { settings = {}, count = 3, signedIn = true, holdCampaigns = false, template }: Open) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript((isIn) => {
    const g = window as Window & Record<string, unknown>;
    g.__MULLION_AUTH_PROVIDER__ = 'wp-jwt';
    g.__MULLION_API_BASE__ = 'http://127.0.0.1:5173';
    g.__MULLION_CONFIG__ = { enableJwt: true, restNonce: 'n' };
    if (isIn) {
      localStorage.setItem('mullion_access_token', 'fake-token');
      localStorage.setItem('mullion_user', JSON.stringify({ id: '1', email: 'admin@example.com', role: 'admin' }));
    }
  }, signedIn);
  const items = Array.from({ length: count }, (_, i) => campaign(i + 1));
  const campaigns = holdCampaigns ? () => new Promise<void>(() => undefined) : json({ items });
  await page.route('https://example.com/**', (route) => route.fulfill({ status: 404, body: '' }));
  await page.route('**/wp-json/jwt-auth/v1/token/validate', json({}));
  await page.route('**/wp-json/mullion-gallery/v1/permissions', json({ campaignIds: items.map((c) => c.id), isAdmin: true }));
  await page.route('**/wp-json/mullion-gallery/v1/settings', json({
    authBarDisplayMode: 'floating', viewerBgType: 'transparent', showGallerySubtitle: true, gallerySubtitleText: 'A subtitle',
    ...settings,
  }));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns', campaigns);
  await page.route('**/wp-json/mullion-gallery/v1/campaigns?**', campaigns);
  await page.route('**/wp-json/mullion-gallery/v1/campaigns/*/media', json([]));
  await page.route('**/wp-json/mullion-gallery/v1/**layout-templates**', template ? json(template) : (route) => route.fulfill({ status: 404, body: '{}' }));
  await page.goto('/');
}

/**
 * Each visible word, icon and spinner under the gallery's root with no ground of its own on the way up: no ancestor,
 * itself included, with a background image or a background colour at 90% or more (the header's own is 92%).
 */
async function bareReaders(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const roots: (Document | ShadowRoot)[] = [document];
    for (const el of document.querySelectorAll('*')) if (el.shadowRoot) roots.push(el.shadowRoot);
    const gallery = roots.map((r) => r.querySelector('.mullion-gallery')).find((g): g is Element => g !== null);
    if (!gallery) return ['no gallery root'];
    const alpha = (color: string) => {
      if (color === 'transparent') return 0;
      const m = /rgba?\(([^)]+)\)/.exec(color);
      if (!m) return 1;
      const parts = m[1]!.split(/[\s,/]+/).filter(Boolean);
      return parts.length > 3 ? Number(parts[3]) : 1;
    };
    const out: string[] = [];
    for (const el of gallery.querySelectorAll('*')) {
      if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
      const text = [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
      // A slide dot is a tab with no words, drawn by its own colour.
      const graphic = el.tagName.toLowerCase() === 'svg' || el.classList.contains('mullion-loader')
        || (el.getAttribute('role') === 'tab' && !el.textContent?.trim());
      if (!text && !graphic) continue;
      const box = el.getBoundingClientRect();
      if (box.width < 2 || box.height < 2) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility !== 'visible' || cs.clip === 'rect(0px, 0px, 0px, 0px)') continue;
      let grounded = false;
      for (let n: Element | null = el; n && n !== gallery; n = n.parentElement) {
        const s = getComputedStyle(n);
        if (Number(s.opacity) === 0) { grounded = true; break; }
        if (s.backgroundImage !== 'none' || alpha(s.backgroundColor) >= 0.9) { grounded = true; break; }
      }
      // The slide arrows paint their own ground from a setting (45% black under white by default, 3.36:1 at worst,
      // on a white page), which a transparent gallery ground does not override.
      if (grounded || el.closest('button[aria-label^="Previous"], button[aria-label^="Next"]')) continue;
      const label = (el.textContent ?? '').trim().slice(0, 40) || el.getAttribute('aria-label') || '';
      const cls = typeof el.className === 'string' ? el.className.split(/\s+/).filter(Boolean).slice(0, 2).join('.') : '';
      out.push(`${el.tagName.toLowerCase()}${cls ? `.${cls}` : ''} "${label}"`);
    }
    return out;
  });
}

async function expectGrounded(page: Page) {
  await page.waitForTimeout(400);
  expect(await bareReaders(page), 'nothing reads straight off the page').toEqual([]);
}

test.describe('a transparent gallery ground', () => {
  test('the listing, with its header and cards', async ({ page }) => {
    await openGallery(page, {});
    await page.getByText('Campaign 1').first().waitFor();
    await expectGrounded(page);
  });

  test('a borderless header', async ({ page }) => {
    await openGallery(page, { settings: { showViewerBorder: false } });
    await page.getByText('Campaign 1').first().waitFor();
    await expectGrounded(page);
  });

  test('the empty state', async ({ page }) => {
    await openGallery(page, { count: 0 });
    await page.getByRole('status').filter({ hasText: /campaigns/i }).first().waitFor();
    await expectGrounded(page);
    // The ground it takes is the theme's `surface` with the floating edge, as a toast's.
    const panel = await page.locator('.mullion-own-ground').first().evaluate((el) => {
      const token = (name: string) => {
        const probe = document.createElement('div');
        probe.style.color = `var(${name})`;
        el.appendChild(probe);
        const value = getComputedStyle(probe).color;
        probe.remove();
        return value;
      };
      const cs = getComputedStyle(el);
      return {
        ground: cs.backgroundColor, surface: token('--mullion-color-surface'),
        edge: `${cs.borderTopWidth} ${cs.borderTopColor}`, floating: `1px ${token('--mullion-floating-bd')}`,
      };
    });
    expect(panel.ground).toBe(panel.surface);
    expect(panel.edge).toBe(panel.floating);
  });

  test('on a theme ground, the marked elements draw no panel', async ({ page }) => {
    await openGallery(page, { count: 0, settings: { viewerBgType: 'theme' } });
    await page.getByRole('status').filter({ hasText: /campaigns/i }).first().waitFor();
    // Polled: the listing re-renders once the settings arrive, which replaces the node.
    await expect.poll(() => page.locator('.mullion-own-ground').first().evaluate((el) => {
      const cs = getComputedStyle(el);
      return `${cs.backgroundColor} ${cs.borderTopStyle}`;
    })).toBe('rgba(0, 0, 0, 0) none');
  });

  test('loading the campaigns', async ({ page }) => {
    await openGallery(page, { holdCampaigns: true });
    await page.getByText(/Loading campaigns/).waitFor();
    await expectGrounded(page);
  });

  test('pages, with the dots and the page count', async ({ page }) => {
    await openGallery(page, { count: 9, settings: { cardDisplayMode: 'paginated', cardRowsPerPage: 1, cardPageDotNav: true } });
    await page.getByText(/Page 1 of/).waitFor();
    await expectGrounded(page);
  });

  test('load more', async ({ page }) => {
    await openGallery(page, { count: 15, settings: { cardDisplayMode: 'load-more' } });
    await page.getByRole('button', { name: /Load 3 more/ }).waitFor();
    await expectGrounded(page);
  });

  for (const adapter of ['classic', 'justified', 'masonry', 'layout-builder'] as const) {
    test(`the ${adapter} listing`, async ({ page }) => {
      await openGallery(page, {
        count: 5,
        settings: { campaignListingAdapterId: adapter, campaignListingLayoutTemplateId: 'missing', dotNavPosition: 'below' },
      });
      await page.getByText(adapter === 'layout-builder' ? /layout template/i : 'Campaign 1').first().waitFor({ timeout: 15_000 });
      await expectGrounded(page);
    });
  }

  // Three slots for one campaign: the two empty slots draw their placeholder on the layout's own canvas colour.
  test('a layout with empty slots', async ({ page }) => {
    const slot = (id: string, x: number) => ({
      id, x, y: 10, width: 25, height: 60, zIndex: 0, shape: 'rectangle', borderRadius: 4, borderWidth: 0,
      borderColor: '#ffffff', objectFit: 'cover', objectPosition: '50% 50%', clickAction: 'lightbox', hoverEffect: 'pop',
    });
    await openGallery(page, {
      count: 1,
      settings: { campaignListingAdapterId: 'layout-builder', campaignListingLayoutTemplateId: 'tpl-1' },
      template: {
        id: 'tpl-1', name: 'Three', schemaVersion: 3, canvasAspectRatio: 16 / 9, canvasMinWidth: 320, canvasMaxWidth: 0,
        backgroundColor: '#102530', slots: [slot('a', 5), slot('b', 37), slot('c', 69)], overlays: [], texts: [],
        createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z', tags: [],
      },
    });
    await page.getByRole('button', { name: 'Open campaign Campaign 1' }).waitFor();
    await expectGrounded(page);
  });

  test('signed out', async ({ page }) => {
    await openGallery(page, { signedIn: false, count: 0 });
    await page.getByText(/Sign in to view campaigns/).waitFor();
    await expectGrounded(page);
  });
});
