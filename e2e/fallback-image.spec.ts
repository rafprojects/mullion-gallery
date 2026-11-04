/**
 * The gallery's "no image" fallback (P81-B; the carried row "The gallery's fallback image"). It was a grey gradient with
 * "Mullion" in Arial on every theme, printing the product's name on the site owner's page. It is now the brand
 * placeholder, three panes in the theme's `border` on `surface`, wherever a campaign has no image or its file fails, the
 * card's thumbnail included, which showed the browser's broken image. The viewer drops its photo band instead.
 */

import { test, expect, type Locator, type Page } from '@playwright/test';

const CAMPAIGNS_URL = '**/wp-json/mullion-gallery/v1/campaigns**';

const base = {
  companyId: 'acme',
  description: 'Harbour photos',
  status: 'active',
  visibility: 'public',
  tags: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
};
const empty = { ...base, id: '301', title: 'No photos yet', thumbnail: '', coverImage: '' };
const broken = { ...base, id: '302', title: 'Moved photos', thumbnail: 'https://example.com/gone.jpg', coverImage: 'https://example.com/gone-cover.jpg' };

async function openGallery(page: Page, theme: string) {
  const json = (body: unknown) => (route: { fulfill: (r: { status: number; contentType: string; body: string }) => Promise<void> }) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  // The page starts on the theme WordPress injects, as the plugin does.
  await page.addInitScript((id) => { (window as Window & { __mullionThemeId?: string }).__mullionThemeId = id; }, theme);
  await page.route('https://example.com/**', (route) => route.fulfill({ status: 404, body: '' }));
  await page.route(CAMPAIGNS_URL, json({ items: [empty, broken], mediaByCampaign: { '301': [], '302': [] } }));
  await page.goto('/');
}

/** The placeholder an image shows, decoded, with the theme's `surface` and `border` as the page resolves them. */
async function placeholderOf(img: Locator) {
  await expect(img).toHaveAttribute('src', /^data:image\/svg\+xml/);
  return img.evaluate((el) => {
    const probe = (token: string) => {
      const span = document.createElement('span');
      span.style.color = `var(${token})`;
      el.parentElement!.appendChild(span);
      const color = getComputedStyle(span).color;
      span.remove();
      return color;
    };
    const svg = decodeURIComponent((el as HTMLImageElement).getAttribute('src')!.replace(/^data:image\/svg\+xml;utf8,/, ''));
    const fills = [...svg.matchAll(/fill="(#[0-9a-f]{6})"/gi)].map((m) => m[1]!);
    const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;
    return { svg, fills: fills.map(rgb), surface: probe('--mullion-color-surface'), border: probe('--mullion-color-border') };
  });
}

for (const theme of ['default-light', 'default-dark']) {
  test(`a campaign with no image, or a failed one, shows the brand placeholder in the theme (${theme})`, async ({ page }) => {
    await openGallery(page, theme);
    for (const title of [empty.title, broken.title]) {
      const thumb = page.getByRole('button', { name: `Open campaign ${title}` }).locator('img');
      const { svg, fills, surface, border } = await placeholderOf(thumb);
      expect(svg, title).toContain('data-mullion-fallback');
      expect(svg, 'no name drawn').not.toMatch(/<text/);
      expect(fills, `${title}: border panes on surface`).toEqual([surface, border]);
      // The theme under test, so a run that lands on the other theme fails rather than passing on it.
      const light = surface.match(/\d+/g)!.slice(0, 3).reduce((sum, c) => sum + Number(c), 0) / 3 > 128;
      expect(light, `${theme} surface ${surface}`).toBe(theme.endsWith('light'));
      await expect(thumb).toHaveAttribute('alt', title);
    }

    // [P81-B] Designer, 2026-11-05: the viewer drops the photo band rather than show the panes at cover size, which
    // read as the product's mark; the badge and the close sit in a plain row above the title.
    for (const title of [empty.title, broken.title]) {
      await page.getByRole('button', { name: `Open campaign ${title}` }).click();
      const viewer = page.getByRole('dialog', { name: new RegExp(title) });
      await expect(viewer.getByText(title, { exact: true }).first()).toBeVisible();
      await expect(viewer.getByRole('img', { name: title }), `${title}: no photo band`).toHaveCount(0);
      const close = viewer.getByRole('button', { name: 'Close campaign viewer' });
      const row = viewer.locator('[data-cv-header-row]');
      await expect(row.getByRole('button', { name: 'Close campaign viewer' })).toBeVisible();
      await expect(row).toContainText('Acme');
      const [r, heading] = [(await row.boundingBox())!, (await viewer.getByRole('heading', { name: title }).boundingBox())!];
      expect(heading.y, 'the title follows the row').toBeGreaterThan(r.y + r.height - 1);
      expect(heading.y - (await viewer.boundingBox())!.y, 'with no band above it').toBeLessThan(120);
      await close.click();
      await expect(viewer).toHaveCount(0);
    }
  });
}
