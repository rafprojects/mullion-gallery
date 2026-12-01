/**
 * P81-J: the card gallery's cards. A card you can open sat in the framework's inline-flex button, which sized it to its
 * content, so each card took its cover image's width (221 to 372px in 372px columns on the dev site) while a locked
 * card filled its column; heights followed the text, so a row's counts sat at different heights. And the pagination
 * shell clipped in every display mode, cutting the top of a hovered top-row card.
 */

import { test, expect, type Page } from '@playwright/test';

const json = (body: unknown) => (route: { fulfill: (r: { status: number; contentType: string; body: string }) => Promise<void> }) =>
  route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });

const base = {
  companyId: '',
  status: 'active',
  visibility: 'public',
  tags: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
};
const cover = (w: number, h: number) => `https://example.com/cover-${w}x${h}.svg`;
const long = 'Harbour photos from the spring shoot, with the boats coming in at dawn and the market after.';
const campaigns = [
  { ...base, id: '401', title: 'Wide cover', description: long, thumbnail: cover(1200, 400), coverImage: cover(1200, 400) },
  { ...base, id: '402', title: 'Portrait cover', description: '', thumbnail: cover(300, 600), coverImage: cover(300, 600) },
  { ...base, id: '403', title: 'No cover', description: 'Short words.', thumbnail: '', coverImage: '' },
  { ...base, id: '404', title: 'Locked one', description: '', visibility: 'private', thumbnail: cover(400, 300), coverImage: cover(400, 300) },
  { ...base, id: '405', title: 'Four by three', description: '', thumbnail: cover(400, 300), coverImage: cover(400, 300) },
  { ...base, id: '406', title: 'Square cover', description: long, thumbnail: cover(500, 500), coverImage: cover(500, 500) },
];

async function openGallery(page: Page, settings: Record<string, unknown> = {}, shown = campaigns.length) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route('https://example.com/**', (route) => {
    const [, w, h] = /cover-(\d+)x(\d+)\.svg/.exec(route.request().url()) ?? [];
    return w
      ? route.fulfill({ status: 200, contentType: 'image/svg+xml', body: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#7a8a99"/></svg>` })
      : route.fulfill({ status: 404, body: '' });
  });
  if (Object.keys(settings).length) await page.route('**/wp-json/mullion-gallery/v1/settings', json(settings));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns**', json({
    items: campaigns,
    mediaByCampaign: Object.fromEntries(campaigns.map((c) => [c.id, []])),
  }));
  await page.goto('/');
  const grid = page.getByTestId('card-gallery-grid');
  await expect(grid.locator(':scope > *')).toHaveCount(shown);
  // Every cover decoded, so a card's content width is what it will be.
  await expect.poll(() => grid.evaluate((g) => [...g.querySelectorAll('img')].every((i) => i.complete && i.naturalWidth > 0))).toBe(true);
  return grid;
}

/** Each card's column, its card, and its counts, grouped into rows by their top. */
async function cardBoxes(page: Page) {
  return page.getByTestId('card-gallery-grid').evaluate((g) => {
    const rows = new Map<number, Array<{ title: string; column: number; width: number; height: number; countsFromFoot: number }>>();
    for (const cell of [...g.children] as HTMLElement[]) {
      const card = cell.querySelector('.mullion-card') as HTMLElement;
      const counts = [...cell.querySelectorAll('span')].find((s) => /\d+ videos?$/.test(s.textContent ?? '')) as HTMLElement;
      const c = cell.getBoundingClientRect();
      const r = card.getBoundingClientRect();
      const top = Math.round(c.top);
      rows.set(top, [...(rows.get(top) ?? []), {
        title: (cell.textContent ?? '').slice(0, 24),
        column: Math.round(c.width),
        width: Math.round(r.width),
        height: Math.round(r.height),
        countsFromFoot: Math.round(r.bottom - counts.getBoundingClientRect().bottom),
      }]);
    }
    return [...rows.values()];
  });
}

/** How far a clipping ancestor cuts into the card on each side, 0 where nothing does. */
async function hoverCut(page: Page) {
  const cell = page.getByTestId('card-gallery-grid').locator(':scope > *').first();
  await cell.hover();
  const card = cell.locator(':scope > *').first();
  await expect.poll(() => card.evaluate((el) => getComputedStyle(el).transform)).toBe('matrix(1.02, 0, 0, 1.02, 0, -2)');
  return card.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const cut = { top: 0, right: 0, bottom: 0, left: 0 };
    for (let a = el.parentElement; a; a = a.parentElement) {
      const cs = getComputedStyle(a);
      const b = a.getBoundingClientRect();
      if (cs.overflowY !== 'visible') {
        cut.top = Math.max(cut.top, b.top - r.top);
        cut.bottom = Math.max(cut.bottom, r.bottom - b.bottom);
      }
      if (cs.overflowX !== 'visible') {
        cut.left = Math.max(cut.left, b.left - r.left);
        cut.right = Math.max(cut.right, r.right - b.right);
      }
    }
    return Object.fromEntries(Object.entries(cut).map(([k, v]) => [k, Math.max(0, Math.round(v))]));
  });
}

test('every card is its column\'s width, a row\'s cards one height, their counts at the foot', async ({ page }) => {
  await openGallery(page);
  const rows = await cardBoxes(page);
  expect(rows.length, 'two rows of three').toBe(2);
  for (const row of rows) {
    for (const c of row) expect(Math.abs(c.width - c.column), `${c.title}: ${c.width}px in a ${c.column}px column`).toBeLessThanOrEqual(1);
    const heights = row.map((c) => c.height);
    expect(Math.max(...heights) - Math.min(...heights), `row heights ${heights.join(', ')}`).toBeLessThanOrEqual(1);
    const feet = row.map((c) => c.countsFromFoot);
    expect(Math.max(...feet) - Math.min(...feet), `counts from the foot ${feet.join(', ')}`).toBeLessThanOrEqual(1);
  }
});

test('a hovered card in the top row is whole', async ({ page }) => {
  await openGallery(page);
  expect(await hoverCut(page)).toEqual({ top: 0, right: 0, bottom: 0, left: 0 });
});

test('in paginated mode, a hovered card is whole and a page slide is still clipped', async ({ page }) => {
  await openGallery(page, { cardDisplayMode: 'paginated', cardRowsPerPage: 1, cardPageTransitionMs: 4000 }, 3);
  expect(await hoverCut(page)).toEqual({ top: 0, right: 0, bottom: 0, left: 0 });

  const shell = page.getByLabel(/^Card gallery page \d+ of/);
  await page.getByRole('button', { name: 'Next page' }).click();
  // Mid-slide (four seconds): the page moving out is clipped at the shell's sides.
  await expect.poll(() => shell.evaluate((el) => getComputedStyle(el).overflowX)).toMatch(/hidden|clip/);
});
