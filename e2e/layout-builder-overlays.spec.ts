/**
 * The Layout Builder's canvas, part 2 (P81-B; designer, 2026-11-03 and 2026-11-04): what the builder draws over the
 * artboard. Guides, drop targets and the marquee take the ring's two tones, a `primaryStroke` core in a `focusHalo`
 * edge, so one tone separates from whatever is behind; an object's bounds take a neutral pair, `borderStrong` in
 * `surface`; all of it at screen scale; and a slot whose image fails shows the brand placeholder. Mantine's blue,
 * teal, red, green and violet, and the guides' fixed hexes, are gone from the canvas.
 */

import { test, expect, type Locator, type Page } from '@playwright/test';
import { openBuilder, settledZoom } from './helpers/layoutBuilder';

test.describe.configure({ timeout: 180_000 });
test.use({ viewport: { width: 1440, height: 900 } });

interface Tokens { stroke: string; halo: string; surface: string; borderStrong: string; fill: string; on: string; text: string; ground: string }

/** The framework's roles as the browser computes them inside the canvas. */
function tokens(artboard: Locator): Promise<Tokens> {
  return artboard.evaluate((art) => {
    const resolve = (token: string) => {
      const probe = document.createElement('span');
      probe.style.color = `var(${token})`;
      art.appendChild(probe);
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    };
    return {
      stroke: resolve('--mullion-color-primary-stroke'), halo: resolve('--mullion-color-focus-halo'),
      surface: resolve('--mullion-color-surface'), borderStrong: resolve('--mullion-color-border-strong'),
      fill: resolve('--mullion-color-primary'), on: resolve('--mullion-color-primary-on'),
      text: resolve('--mullion-color-text'), ground: resolve('--mullion-color-background'),
    };
  });
}

/** The canvas's zoom, from the artboard's drawn width over its layout width. */
const scaleOf = (artboard: Locator) => artboard.evaluate((el) => el.getBoundingClientRect().width / (el as HTMLElement).offsetWidth);

/** Every SVG line in the root's subtree as "stroke width-on-screen", with each line's two tones next to each other. */
function lines(root: Locator, scale: number) {
  return root.evaluate((el, s) => [...el.querySelectorAll('line')].map((l) => {
    const cs = getComputedStyle(l);
    return `${cs.stroke} ${Math.round(parseFloat(cs.strokeWidth) * s * 2) / 2}`;
  }), scale);
}

async function addSlot(page: Page) {
  await page.getByRole('button', { name: 'Add Layer' }).last().click();
  await expect(page.getByRole('img', { name: /^Layer 1:/ })).toBeVisible();
}

test('the marquee is drawn in the two tones, and the canvas stands on the builder\'s ground', async ({ page }) => {
  const artboard = await openBuilder(page);
  await addSlot(page);
  await settledZoom(page);
  const t = await tokens(artboard);
  const ground = await artboard.evaluate((el) => {
    let n: Element | null = el.parentElement;
    while (n && getComputedStyle(n).overflow === 'visible') n = n.parentElement;
    // The clipping box sits inside the canvas area, whose ground shows round the artboard.
    for (let a: Element | null = n; a; a = a.parentElement) if (getComputedStyle(a).backgroundColor !== 'rgba(0, 0, 0, 0)') return getComputedStyle(a).backgroundColor;
    return '';
  });
  expect(ground, 'the canvas surround').toBe(t.ground);

  const board = (await artboard.boundingBox())!;
  await page.mouse.move(board.x + board.width * 0.5, board.y + board.height * 0.4);
  await page.mouse.down();
  await page.mouse.move(board.x + board.width * 0.8, board.y + board.height * 0.8, { steps: 5 });
  const marquee = await artboard.evaluate((art) => {
    const m = art.querySelector<HTMLElement>('[data-lb-marquee]');
    if (!m) return null;
    const cs = getComputedStyle(m);
    return { edge: cs.borderTopColor, style: cs.borderTopStyle, halo: cs.boxShadow };
  });
  await page.mouse.up();
  expect(marquee, 'the marquee').toEqual({ edge: t.stroke, style: 'dashed', halo: expect.stringContaining(t.halo) });
});

test('a guide and its controls take the two tones at screen scale, and its delete is neutral', async ({ page }) => {
  const artboard = await openBuilder(page);
  await settledZoom(page);
  const t = await tokens(artboard);
  // [P81-B] From View since part 3c.
  await page.getByRole('button', { name: 'View', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Add vertical guide' }).click();
  const overlay = artboard.locator('svg', { has: page.locator('line') }).first();
  const scale = await scaleOf(artboard);
  // Unselected: a 1px core in a 1px halo either side.
  expect(await lines(overlay, scale), 'an unselected guide').toEqual([`${t.halo} 3`, `${t.stroke} 1`]);
  // Selected by a click on its line, its controls show.
  const box = (await overlay.locator('rect[fill="transparent"]').first().boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  const remove = artboard.getByRole('button', { name: 'Delete guide' });
  await expect(remove).toBeVisible();
  expect(await lines(overlay, scale), 'a selected guide').toEqual([`${t.halo} 4`, `${t.stroke} 2`]);
  const look = await remove.evaluate((g, s) => {
    const pill = g.querySelector('rect:not([fill="transparent"])')!;
    const glyph = g.querySelector('path')!;
    return {
      pill: getComputedStyle(pill).fill, edge: getComputedStyle(pill).stroke, glyph: getComputedStyle(glyph).stroke,
      size: Math.round(pill.getBoundingClientRect().width), target: Math.round(g.getBoundingClientRect().width * 1),
      scale: s,
    };
  }, scale);
  expect({ pill: look.pill, edge: look.edge, glyph: look.glyph }, 'the guide\'s delete').toEqual({ pill: t.surface, edge: t.stroke, glyph: t.text });
  expect(look.size, 'the control at screen scale').toBe(16);
  expect(look.target, 'its target, rule 21').toBeGreaterThanOrEqual(24);
});

test('smart guides take the two tones while a slot is dragged, each kind keeping its dash', async ({ page }) => {
  const artboard = await openBuilder(page);
  await addSlot(page);
  await settledZoom(page);
  const t = await tokens(artboard);
  const scale = await scaleOf(artboard);
  const slot = page.getByRole('img', { name: /^Layer 1:/ });
  const s = (await slot.boundingBox())!;
  const board = (await artboard.boundingBox())!;
  // Drag the slot's centre to the artboard's centre, where the centre guides show.
  await page.mouse.move(s.x + s.width / 2, s.y + s.height / 2);
  await page.mouse.down();
  await page.mouse.move(board.x + board.width / 2, board.y + board.height / 2, { steps: 12 });
  const guides = artboard.locator('[data-lb-smart-guides]');
  await expect(guides.locator('line').first()).toBeAttached();
  const drawn = await lines(guides, scale);
  await page.mouse.up();
  expect(drawn.length % 2, 'every guide drawn in two tones').toBe(0);
  for (let i = 0; i < drawn.length; i += 2) {
    expect([drawn[i], drawn[i + 1]], `guide ${i / 2 + 1}`).toEqual([`${t.halo} 3`, `${t.stroke} 1`]);
  }
});

// Per-breakpoint editing and text layers are Pro features.
test('the breakpoint band and its label take the ring\'s roles at screen scale', async ({ page }) => {
  const artboard = await openBuilder(page, { pro: true });
  await settledZoom(page);
  const t = await tokens(artboard);
  await page.getByRole('radiogroup', { name: 'Breakpoint edit mode' }).getByRole('radio', { name: 'Tablet' }).click();
  const band = artboard.locator('[data-lb-band]');
  await expect(band).toBeAttached();
  const look = await band.evaluate((el) => {
    const [left] = [...el.querySelectorAll<HTMLElement>('[data-lb-band-edge]')];
    const label = el.querySelector<HTMLElement>('[data-lb-band-label]')!;
    const cs = getComputedStyle(left!);
    return {
      edge: cs.borderLeftColor, style: cs.borderLeftStyle, halo: cs.boxShadow,
      label: { background: getComputedStyle(label).backgroundColor, color: getComputedStyle(label).color },
      height: Math.round(label.getBoundingClientRect().height),
    };
  });
  expect({ edge: look.edge, style: look.style }).toEqual({ edge: t.stroke, style: 'dashed' });
  expect(look.halo).toContain(t.halo);
  expect(look.label, 'the band\'s label').toEqual({ background: t.fill, color: t.on });
  expect(look.height, 'the label at screen scale, as at 100%').toBeGreaterThanOrEqual(17);
});

test('a text layer takes the slot\'s selection, and unselected shows the neutral bounds', async ({ page }) => {
  const artboard = await openBuilder(page, { pro: true });
  await settledZoom(page);
  const t = await tokens(artboard);
  await page.locator('.dv-tab', { hasText: 'Layers' }).click();
  await page.getByRole('button', { name: 'Add text' }).click();
  const text = artboard.locator('[data-text-id]').first();
  await expect(text).toBeAttached();
  const scale = await scaleOf(artboard);
  const shadow = (el: Locator) => el.evaluate((n, s) => [...getComputedStyle(n).boxShadow.matchAll(/(rgba?\([^)]*\)) 0px 0px 0px ([\d.]+)px/g)]
    .map((m) => `${m[1]} ${Math.round(Number(m[2]) * s * 2) / 2}`), scale);
  expect(await shadow(text), 'a selected text layer').toEqual([`${t.stroke} 2`, `${t.halo} 4`]);
  const board = (await artboard.boundingBox())!;
  await page.mouse.click(board.x + board.width * 0.9, board.y + board.height * 0.9);
  await page.mouse.move(5, 5);
  const bounds = await text.evaluate((n) => ({ color: getComputedStyle(n).outlineColor, style: getComputedStyle(n).outlineStyle }));
  expect(bounds, 'an unselected text layer\'s bounds').toEqual({ color: t.borderStrong, style: 'dashed' });
  expect((await shadow(text))[0], 'its halo').toBe(`${t.surface} 2`);
});

test('measurements take the two tones, with their labels on the primary fill', async ({ page }) => {
  const artboard = await openBuilder(page);
  await addSlot(page);
  await settledZoom(page);
  const t = await tokens(artboard);
  // [P81-B] From View since part 3c.
  await page.getByRole('button', { name: 'View', exact: true }).click();
  await page.getByRole('menuitemcheckbox', { name: 'Show measurements' }).click();
  const overlay = artboard.locator('[data-testid="measurement-overlay"]');
  await expect(overlay.locator('line').first()).toBeAttached();
  const scale = await scaleOf(artboard);
  const drawn = await lines(overlay, scale);
  for (let i = 0; i < drawn.length; i += 2) expect([drawn[i], drawn[i + 1]]).toEqual([`${t.halo} 3`, `${t.stroke} 1`]);
  const label = await overlay.evaluate((svg) => {
    const rect = svg.querySelector('rect')!;
    const text = svg.querySelector('text')!;
    return { fill: getComputedStyle(rect).fill, text: getComputedStyle(text).fill };
  });
  expect(label).toEqual({ fill: t.fill, text: t.on });
});

test('a slot whose file is gone shows the brand placeholder, named for its media', async ({ page }) => {
  await openBuilder(page, {
    media: [{ id: 'm1', type: 'image', url: 'https://example.com/pier.jpg', thumbnail: 'https://example.com/pier-t.jpg', caption: 'Pier at dusk', order: 1, attachmentId: 1 }],
  });
  await addSlot(page);
  const slot = page.getByRole('img', { name: /^Layer 1:/ });
  await page.getByRole('button', { name: /unassigned$/ }).first().dragTo(slot);
  await expect(slot).toHaveAccessibleName(/^Layer 1: .+, not found$/);
  const look = await slot.evaluate((el) => ({
    broken: [...el.querySelectorAll('img')].length,
    placeholder: !!el.querySelector('[data-lb-placeholder]'),
    title: el.getAttribute('title'),
  }));
  expect(look.broken, 'the browser\'s broken image and its alt').toBe(0);
  expect(look.placeholder).toBe(true);
  expect(look.title, 'the media\'s name, in the tooltip').toBeTruthy();
  // In the editor it says so (designer, 2026-11-04): the warning glyph opposite the index badge, at screen size.
  const mark = await page.locator('[data-slot-id]').first().evaluate((el) => {
    const m = el.querySelector<HTMLElement>('[data-lb-missing]');
    const slotBox = el.getBoundingClientRect();
    const box = m?.getBoundingClientRect();
    return m && box ? {
      title: m.getAttribute('title'), size: Math.round(box.width),
      corner: box.right <= slotBox.right + 1 && box.bottom <= slotBox.bottom + 1 && box.left > slotBox.left + slotBox.width / 2,
    } : null;
  });
  expect(mark, 'the missing-file mark').toEqual({ title: 'File not found', size: 20, corner: true });
  // And on the slot's row in Layers, where a covered slot can still be found (designer, 2026-11-04).
  await page.locator('.dv-tab', { hasText: 'Layers' }).click();
  const slotId = await page.locator('[data-slot-id]').first().getAttribute('data-slot-id');
  const row = page.locator(`[data-layer-id="${slotId}"]`);
  await expect(row.getByRole('img', { name: 'File not found' })).toBeVisible();
});
