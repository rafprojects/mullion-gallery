/**
 * The Layout Builder's canvas (P81-A; designer, 2026-11-03, the builder pass's first item).
 *
 * At 1440 wide each side panel took about 480px and left the canvas a third of
 * the screen; the artboard opened at 100%, so only its middle third showed and
 * a new slot at X 0 sat off the left edge; the footer's single centred row
 * overflowed and hid its left end. These checks hold the fixes.
 */

import { test, expect, type Page } from '@playwright/test';
import { openBuilder, settledZoom, zoomUntil } from './helpers/layoutBuilder';

/** The canvas's visible area: the box that clips the artboard. */
const viewOf = (page: Page) =>
  page.getByRole('application', { name: 'Layout canvas' }).evaluate((el) => {
    let n: Element | null = el.parentElement;
    while (n && getComputedStyle(n).overflow === 'visible') n = n.parentElement;
    const r = n!.getBoundingClientRect();
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width };
  });

const inside = (inner: { x: number; y: number; width: number; height: number }, outer: { left: number; top: number; right: number; bottom: number }) =>
  inner.x >= outer.left - 1 && inner.y >= outer.top - 1 && inner.x + inner.width <= outer.right + 1 && inner.y + inner.height <= outer.bottom + 1;

test.describe('the Layout Builder canvas at 1440 wide', () => {
  test.setTimeout(180_000);
  test.use({ viewport: { width: 1440, height: 900 } });

  test('the canvas takes most of the width, and the artboard opens fitted to it', async ({ page }) => {
    const artboard = await openBuilder(page);
    const view = await viewOf(page);
    // Side panels start at 320px each, so the canvas gets about 800px rather than 480.
    expect(view.width).toBeGreaterThan(740);
    await expect.poll(async () => inside((await artboard.boundingBox())!, view), { message: 'the artboard does not fit its view' }).toBe(true);
  });

  test('a new slot shows, and selecting one from the Layers panel brings it into view', async ({ page }) => {
    await openBuilder(page);
    await page.getByRole('button', { name: 'Add Layer' }).last().click();
    const slot = page.getByRole('img', { name: /^Layer 1:/ });
    await expect(slot).toBeVisible();
    const view = await viewOf(page);
    expect(inside((await slot.boundingBox())!, view), 'the new slot is outside the canvas view').toBe(true);

    // At 100% the artboard is wider than its view and the slot at X 0 is off its left edge.
    await page.getByRole('button', { name: /^\d+%, reset zoom to 100%$/ }).click();
    await expect.poll(async () => inside((await slot.boundingBox())!, view)).toBe(false);
    // The slot is still selected: choosing it again from the Layers panel must still reveal it.
    // Dockview's tabs are not exposed as tabs: a finding for the builder batch.
    await page.locator('.dv-tab', { hasText: 'Layers' }).click();
    await page.locator('[data-layer-id]').first().click();
    await expect.poll(async () => inside((await slot.boundingBox())!, view), { message: 'selecting the slot did not bring it into view' }).toBe(true);
  });

  // P81-I, I19: the zoom library's own double-click zoom ran on the same double-click that adds a slot, so each one
  // added zoomed further in.
  test('adding slots by double-clicking the canvas leaves the zoom where it was', async ({ page }) => {
    const artboard = await openBuilder(page);
    const before = await settledZoom(page);
    const box = (await artboard.boundingBox())!;
    for (const [fx, fy] of [[0.3, 0.4], [0.6, 0.5]] as const) {
      await page.mouse.dblclick(box.x + box.width * fx, box.y + box.height * fy);
      expect(await settledZoom(page), 'the zoom after adding a slot').toBe(before);
    }
    await expect(page.getByRole('img', { name: /^Layer 2:/ })).toBeVisible();
  });

  // [P81-L] The add and the move to the pointer were two history steps: one Ctrl+Z moved the layer, the next removed it.
  test('a layer added by double-clicking the canvas goes with one undo', async ({ page }) => {
    const artboard = await openBuilder(page);
    const box = (await artboard.boundingBox())!;
    await page.mouse.dblclick(box.x + box.width * 0.6, box.y + box.height * 0.5);
    const layer = page.getByRole('img', { name: /^Layer 1:/ });
    await expect(layer).toBeVisible();
    await page.locator('[data-lb-header]').getByRole('button', { name: 'Undo' }).focus();
    await page.keyboard.press('ControlOrMeta+z');
    await expect(layer, 'one undo takes the layer away whole').toHaveCount(0);
  });

  // P81-I, I19: in place of the zoom, Options offers to centre each new slot at the zoom it is at. At the fitted zoom a
  // new slot is already in view, so only the choice can move it. Run with some other spec files at once it has failed, the
  // view never moving although the centring is asked for (P81-I, I25); alone, in its file and in the full run it passes.
  test('with "Center on new layer" on, a slot added is centred in the view without a change of zoom', async ({ page }) => {
    const artboard = await openBuilder(page);
    const view = await viewOf(page);
    const offCentre = async (name: RegExp) => {
      const b = (await page.getByRole('img', { name }).boundingBox())!;
      return Math.round(Math.abs(b.x + b.width / 2 - (view.left + view.right) / 2));
    };
    const before = await settledZoom(page);

    await page.getByRole('button', { name: 'Add Layer', exact: true }).click();
    await expect(page.getByRole('img', { name: /^Layer 1:/ })).toBeVisible();
    await page.waitForTimeout(400);
    expect(await offCentre(/^Layer 1:/), 'off, a new slot in view stays where it is').toBeGreaterThan(40);

    await page.getByRole('button', { name: 'Options', exact: true }).click();
    await page.getByRole('menuitemcheckbox', { name: 'Center on new layer' }).click();
    await page.getByRole('button', { name: 'Options', exact: true }).click();
    await expect(page.getByRole('menuitemcheckbox', { name: 'Center on new layer' }), 'the choice is on').toHaveAttribute('aria-checked', 'true');
    await page.keyboard.press('Escape');
    // The properties panel offers Add Layer while nothing is selected: a click on empty artboard clears Layer 1.
    const box = (await artboard.boundingBox())!;
    await page.mouse.click(box.x + box.width * 0.92, box.y + box.height * 0.92);
    await page.getByRole('button', { name: 'Add Layer', exact: true }).click();
    await expect(page.getByRole('img', { name: /^Layer 2:/ })).toBeVisible();
    await expect.poll(() => offCentre(/^Layer 2:/), { message: 'on, the new slot is centred across the view' }).toBeLessThan(4);
    expect(await settledZoom(page), 'the zoom').toBe(before);
  });

  // P81-I, I8: the live size readout hung inside the slot's clipped box and was scaled about its top, so below about
  // 150% zoom it did not show at all, and above it showed cut by the slot's bottom edge.
  test('a slot\'s live size readout shows whole, below the slot, while a corner is dragged at the fitted zoom', async ({ page }) => {
    await openBuilder(page);
    await page.getByRole('button', { name: 'Add Layer' }).last().click();
    const slot = page.locator('[data-slot-id]').first();
    await expect(slot).toBeVisible();
    const dot = await slot.evaluate((el) => {
      const dots = [...el.querySelectorAll<HTMLElement>('[data-lb-handle-dot]')].map((d) => d.getBoundingClientRect());
      const corner = dots.reduce((a, b) => (b.right + b.bottom > a.right + a.bottom ? b : a));
      return { x: corner.left + corner.width / 2, y: corner.top + corner.height / 2 };
    });
    await page.mouse.move(dot.x, dot.y);
    await page.mouse.down();
    await page.mouse.move(dot.x + 30, dot.y + 20, { steps: 6 });
    const readout = page.locator('[data-lb-live-info]');
    await expect(readout).toBeVisible();
    const seen = await readout.evaluate((el) => {
      const r = el.getBoundingClientRect();
      // It ignores the pointer, which hit testing would skip; made hit-testable for the measurement only.
      (el as HTMLElement).style.pointerEvents = 'auto';
      const slotBox = el.closest('[data-slot-id]')!.getBoundingClientRect();
      const top = el.getRootNode() instanceof ShadowRoot ? (el.getRootNode() as ShadowRoot).elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const desc = (n: Element | null) => n ? `${n.tagName.toLowerCase()}${[...n.attributes].filter((a) => a.name.startsWith('data-') || a.name === 'class' || a.name === 'role').map((a) => `[${a.name}=${a.value.slice(0, 30)}]`).join('')}` : 'none';
      (el as HTMLElement).style.pointerEvents = '';
      return { height: r.height, gap: r.top - slotBox.bottom, onTop: !!top && (top === el || el.contains(top)), what: desc(top) };
    });
    await page.mouse.up();
    expect(seen.height, 'legible').toBeGreaterThan(10);
    expect(seen.gap, 'below the slot, not over its edge').toBeGreaterThanOrEqual(0);
    expect(seen.onTop, `not clipped or covered (on top: ${seen.what})`).toBe(true);
  });

  test('the slot properties fit the 320px panel', async ({ page }) => {
    // At 320px the Size row's H field and the Border row's colour field ran past the panel's edge.
    await openBuilder(page);
    await page.getByRole('button', { name: 'Add Layer' }).last().click();
    // The slot's own Name field, named since P81-B; before, this matched only the layout's "Template name".
    const name = page.getByRole('textbox', { name: 'Name', exact: true });
    await expect(name).toBeVisible();
    const over = await name.evaluate((el) => {
      // The Properties panel is the rightmost, so its edge is the screen's.
      const edge = innerWidth;
      const root = el.getRootNode() as ShadowRoot | Document;
      return [...root.querySelectorAll('input, button, [role="combobox"]')]
        .filter((c) => c.getAttribute('aria-hidden') !== 'true' && c.getBoundingClientRect().width > 1)
        .filter((c) => c.getBoundingClientRect().right > edge + 1)
        .map((c) => c.getAttribute('aria-label') ?? c.tagName);
    });
    expect(over, 'controls past the properties panel\'s edge').toEqual([]);
  });

  test('the canvas footer never hides a control', async ({ page }) => {
    await openBuilder(page);
    // [P81-B] The footer has its own hook since part 3c moved its grid switch into View.
    const clipped = await page.locator('[data-lb-footer]').evaluate((footer) => {
      // The footer can be wider than the panel; what clips it is the nearest box that hides overflow.
      let clip: Element | null = footer;
      while (clip && getComputedStyle(clip).overflow === 'visible') clip = clip.parentElement;
      const outer = footer.getBoundingClientRect();
      const panel = clip!.getBoundingClientRect();
      const box = { left: Math.max(outer.left, panel.left), right: Math.min(outer.right, panel.right) };
      const controls = [...footer.querySelectorAll('button, input, [role="switch"], [role="radio"], [role="slider"]')];
      return controls
        .map((c) => ({ c, r: c.getBoundingClientRect() }))
        // Skip the 1px inputs a switch or segmented control hides behind its visible box.
        .filter(({ c, r }) => r.width > 1 && c.getAttribute('aria-hidden') !== 'true')
        .filter(({ r }) => r.left < box.left - 1 || r.right > box.right + 1)
        .map(({ c }) => c.getAttribute('aria-label') ?? c.textContent?.trim() ?? c.tagName);
    });
    expect(clipped, 'footer controls outside the footer').toEqual([]);
  });

  // [P81-B] Designer, 2026-11-03 (`designer-answers-canvas-and-small-2026-11-03.md`, 2.1): the editor's chrome belongs
  // to the user's hand, not to the layout, so it is the same size on screen at every zoom. At the fitted 63% the
  // slot toolbar's buttons were 13.8px with 8.8px icons, the corner handles 5px and the chip's line 11.7px.
  test('the editor\'s chrome is drawn at screen scale, the same at every zoom', async ({ page }) => {
    await openBuilder(page);
    await page.getByRole('button', { name: 'Add Layer' }).last().click();
    await expect(page.getByRole('img', { name: /^Layer 1:/ })).toBeVisible();
    const zoom = page.getByRole('button', { name: /^\d+%, reset zoom to 100%$/ });
    expect(await settledZoom(page), 'the fitted zoom').toBeLessThan(80);
    const fitted = await chromeSizes(page);
    // Fitted, the chip above the artboard is inside the canvas's view, not cut off by its top edge.
    const chip = page.getByRole('application', { name: 'Layout canvas' }).locator('xpath=..').getByText(/\d+ layer$/);
    expect(inside((await chip.boundingBox())!, await viewOf(page)), 'the chip is outside the canvas view').toBe(true);
    await zoom.click();
    expect(await zoomUntil(page, '=', (z) => z >= 150), 'zoomed in').toBeGreaterThanOrEqual(150);
    const zoomedIn = await chromeSizes(page);
    expect(fitted, 'at the fitted zoom').toEqual({ button: 22, icon: 14, handle: 8, rotate: 22, badge: 18, chip: fitted.chip });
    expect(zoomedIn, 'zoomed in, the same as fitted').toEqual(fitted);
    expect(fitted.chip, 'the chip\'s line, at its xs text').toBeGreaterThanOrEqual(16);
  });

  // [P81-B] Designer, 2026-11-03 (`designer-answers-canvas-and-small-2026-11-03.md`, 2.2): the selection is drawn as
  // the focus ring is, a 2px `primaryStroke` core in the `focusHalo`, so one tone always separates from the photo.
  // Handles are `surface` with a 1.5px `primaryStroke` edge; the selected index badge is `primaryFill`; an unselected
  // slot shows a 1px `primaryStroke` outline on hover. No Mantine blue anywhere.
  test('the selection, its handles and its badge take the ring\'s roles', async ({ page }) => {
    const artboard = await openBuilder(page);
    await page.getByRole('button', { name: 'Add Layer' }).last().click();
    await expect(page.getByRole('img', { name: /^Layer 1:/ })).toBeVisible();
    const look = await page.getByRole('application', { name: 'Layout canvas' }).evaluate((art) => {
      // A token's colour as the browser computes it, to compare with computed styles.
      const resolve = (token: string) => {
        const probe = document.createElement('span');
        probe.style.color = `var(${token})`;
        art.appendChild(probe);
        const value = getComputedStyle(probe).color;
        probe.remove();
        return value;
      };
      const selected = art.querySelector<HTMLElement>('[data-slot-id]')!;
      const scale = selected.getBoundingClientRect().width / selected.offsetWidth;
      const shadows = (value: string) => [...value.matchAll(/(rgba?\([^)]*\)) 0px 0px 0px ([\d.]+)px/g)]
        .map((m) => `${m[1]} ${Math.round(Number(m[2]) * scale * 2) / 2}`);
      const dot = selected.querySelector<HTMLElement>('[data-lb-handle-dot]');
      const badge = selected.querySelector<HTMLElement>('[data-lb-index]');
      const rotate = selected.querySelector<HTMLElement>('[title^="Rotation"]');
      const blue = [...art.querySelectorAll('*')].filter((el) => {
        const cs = getComputedStyle(el);
        return /51, 154, 240|34, 139, 230|28, 126, 214/.test(`${cs.color} ${cs.backgroundColor} ${cs.boxShadow} ${cs.borderColor}`);
      }).length;
      return {
        tokens: { stroke: resolve('--mullion-color-primary-stroke'), halo: resolve('--mullion-color-focus-halo'), surface: resolve('--mullion-color-surface'), fill: resolve('--mullion-color-primary'), on: resolve('--mullion-color-primary-on'), text: resolve('--mullion-color-text') },
        ring: shadows(getComputedStyle(selected).boxShadow),
        dot: dot && { background: getComputedStyle(dot).backgroundColor, edge: getComputedStyle(dot).borderTopColor, width: Math.round(parseFloat(getComputedStyle(dot).borderTopWidth) * scale * 2) / 2 },
        badge: badge && { background: getComputedStyle(badge).backgroundColor, color: getComputedStyle(badge).color },
        rotate: rotate && { background: getComputedStyle(rotate).backgroundColor, edge: getComputedStyle(rotate).borderTopColor, glyph: getComputedStyle(rotate.querySelector('svg')!).stroke },
        blue,
        scale,
      };
    });
    const { tokens } = look;
    expect(tokens.stroke, 'the builder resolves the framework\'s roles').toMatch(/^rgb/);
    // The core's inner edge on the slot's edge and the halo outside only (designer, 2026-11-04): the frame is the bound.
    expect(look.ring, 'the selection ring').toEqual([`${tokens.stroke} 2`, `${tokens.halo} 4`]);
    expect(look.dot, 'a corner handle').toEqual({ background: tokens.surface, edge: tokens.stroke, width: 1.5 });
    expect(look.badge, 'the selected slot\'s index badge').toEqual({ background: tokens.fill, color: tokens.on });
    expect(look.rotate, 'the rotate handle').toEqual({ background: tokens.surface, edge: tokens.stroke, glyph: tokens.text });
    expect(look.blue, 'elements drawn in Mantine\'s blue').toBe(0);

    // Deselected by a click on the empty artboard (the slot is the left quarter), then hovered: a 1px outline, no halo.
    const board = (await artboard.boundingBox())!;
    await page.mouse.click(board.x + board.width * 0.8, board.y + board.height * 0.5);
    await expect(page.getByRole('toolbar', { name: 'Selection actions' })).toHaveCount(0);
    // A corner resizes only where its dot shows (designer, 2026-11-04): neither before the pointer reaches the slot.
    const handles = (state: string) => page.locator('[data-slot-id]').first().evaluate((slot, label) => ({
      label,
      dots: slot.querySelectorAll('[data-lb-handle-dot]').length,
      corners: [...slot.querySelectorAll('div')].filter((d) => /^(nw|ne|sw|se)-resize$/.test(getComputedStyle(d).cursor)).length,
    }), state);
    expect(await handles('unselected, away')).toEqual({ label: 'unselected, away', dots: 0, corners: 0 });
    const first = page.getByRole('img', { name: /^Layer 1:/ });
    await first.hover();
    expect(await handles('unselected, hovered')).toEqual({ label: 'unselected, hovered', dots: 4, corners: 4 });
    const hover = await first.evaluate((el) => {
      const slot = el.closest<HTMLElement>('[data-slot-id]')!;
      const scale = slot.getBoundingClientRect().width / slot.offsetWidth;
      return [...getComputedStyle(slot).boxShadow.matchAll(/(rgba?\([^)]*\)) 0px 0px 0px ([\d.]+)px/g)]
        .map((m) => `${m[1]} ${Math.round(Number(m[2]) * scale * 2) / 2}`);
    });
    expect(hover, 'an unselected slot under the pointer').toEqual([`${tokens.stroke} 1`]);
  });
});

// [P81-B] In a short window the artboard fits by its height, with 24px above it, and the chip, drawn at screen size,
// needs about 30px there. The fit leaves it room.
test.describe('the Layout Builder canvas in a short window', () => {
  test.setTimeout(180_000);
  test.use({ viewport: { width: 1440, height: 640 } });

  test('the fitted artboard leaves its chip room above it', async ({ page }) => {
    const artboard = await openBuilder(page);
    await settledZoom(page);
    const view = await viewOf(page);
    const chip = artboard.locator('xpath=..').getByText(/\d+ layer/);
    expect(inside((await chip.boundingBox())!, view), 'the chip is outside the canvas view').toBe(true);
    expect(inside((await artboard.boundingBox())!, view), 'the artboard is outside the canvas view').toBe(true);
  });
});

// [P81-B] Designer, 2026-11-04: with no hover on a touch screen, a press on an unselected slot's corner selects the
// slot, as a press anywhere on it would; resizing starts once its dots show. A corner with no dot never resizes.
test.describe('the Layout Builder canvas on a touch screen', () => {
  test.setTimeout(180_000);
  test.use({ viewport: { width: 1440, height: 900 }, hasTouch: true });

  test('a press on an unselected slot\'s corner selects it, and only then does the corner resize', async ({ page }) => {
    const artboard = await openBuilder(page);
    await page.getByRole('button', { name: 'Add Layer' }).last().click();
    const slot = page.locator('[data-slot-id]').first();
    await expect(slot).toBeVisible();
    await settledZoom(page);
    const board = (await artboard.boundingBox())!;
    await page.touchscreen.tap(board.x + board.width * 0.8, board.y + board.height * 0.5);
    await expect(page.getByRole('toolbar', { name: 'Selection actions' })).toHaveCount(0);
    // Synthetic touch drags resized nothing even on a selected slot, which a mouse drag does resize, so this checks
    // the handles a press can reach rather than a resize; a real touch screen is BC2 in the runbook.
    const corners = () => slot.evaluate((el) => [...el.querySelectorAll('div')]
      .filter((d) => /^(nw|ne|sw|se)-resize$/.test(getComputedStyle(d).cursor)).length);
    expect(await corners(), 'an unselected slot\'s corners can resize on touch').toBe(0);
    const box = (await slot.boundingBox())!;
    await page.touchscreen.tap(box.x + box.width - 3, box.y + box.height - 3);
    await expect(page.getByRole('toolbar', { name: 'Selection actions' }), 'the press on the corner selected the slot').toBeVisible();
    const after = (await slot.boundingBox())!;
    expect([Math.round(after.width), Math.round(after.height)], 'the press resized the slot').toEqual([Math.round(box.width), Math.round(box.height)]);
    expect(await corners(), 'the selected slot\'s corners').toBe(4);
  });
});

/** The editor's chrome as drawn on screen, in px rounded to a whole pixel. */
function chromeSizes(page: Page) {
  return page.getByRole('application', { name: 'Layout canvas' }).evaluate((art) => {
    const size = (el: Element | null | undefined, axis: 'width' | 'height' = 'width') =>
      el ? Math.round(el.getBoundingClientRect()[axis]) : null;
    const toolbar = art.querySelector('[role="toolbar"][aria-label="Selection actions"]');
    const button = toolbar?.querySelector('button');
    const slot = art.querySelector('[data-slot-id]');
    const chip = [...(art.parentElement?.querySelectorAll('span') ?? [])].find((s) => /layer$/.test(s.textContent ?? ''));
    return {
      button: size(button),
      icon: size(button?.querySelector('svg')),
      handle: size(slot?.querySelector('[data-lb-handle-dot]')),
      rotate: size(slot?.querySelector('[title^="Rotation"]')),
      badge: size(slot?.querySelector('[data-lb-index]')),
      chip: size(chip, 'height'),
    };
  });
}

// P81-I, I9: on a tablet, dragging the selected slot's corner moved the slot. Real touch events, through the DevTools
// protocol as a touch screen sends them: the slot must grow from that corner and keep its top-left.
test.describe('the Layout Builder canvas on a touch screen', () => {
  test.setTimeout(180_000);
  test.use({ viewport: { width: 1280, height: 800 }, hasTouch: true });

  test('dragging the selected slot\'s corner dot resizes it, and does not move it', async ({ page }) => {
    await openBuilder(page);
    await page.getByRole('button', { name: 'Add Layer' }).last().click();
    const slot = page.locator('[data-slot-id]').first();
    await expect(slot).toBeVisible();
    const before = (await slot.boundingBox())!;
    const dot = await slot.evaluate((el) => {
      const dots = [...el.querySelectorAll<HTMLElement>('[data-lb-handle-dot]')].map((d) => d.getBoundingClientRect());
      const corner = dots.reduce((a, b) => (b.right + b.bottom > a.right + a.bottom ? b : a));
      return { x: corner.left + corner.width / 2, y: corner.top + corner.height / 2 };
    });
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x: number, y: number) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    await touch('touchStart', dot.x, dot.y);
    for (let i = 1; i <= 8; i++) await touch('touchMove', dot.x + i * 6, dot.y + i * 4);
    await touch('touchEnd', dot.x + 48, dot.y + 32);
    await page.waitForTimeout(300);
    const after = (await slot.boundingBox())!;
    expect(Math.round(after.x - before.x), 'the left edge stays').toBe(0);
    expect(Math.round(after.y - before.y), 'the top edge stays').toBe(0);
    expect(after.width - before.width, 'it grew from the corner').toBeGreaterThan(30);
  });

  // P81-I, I10: with a slot selected, a tap on empty canvas moved the selected slot to the tap.
  test('a tap on empty canvas leaves the selected slot where it is', async ({ page }) => {
    const artboard = await openBuilder(page);
    await page.getByRole('button', { name: 'Add Layer' }).last().click();
    const slot = page.locator('[data-slot-id]').first();
    await expect(slot).toBeVisible();
    const cdp = await page.context().newCDPSession(page);
    const tap = async (x: number, y: number) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(250);
    };
    const s = (await slot.boundingBox())!;
    await tap(s.x + s.width / 2, s.y + s.height / 2);
    // A touch drag of the slot first, as on the tablet: the tap after it must not be read as that drag's end.
    const from = { x: s.x + s.width / 2, y: s.y + s.height / 2 };
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...from, id: 1 }] });
    for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x + i * 5, y: from.y + i * 3, id: 1 }] });
    // Android cancels a touch it takes over (a scroll, a long press); react-draggable did not listen for that.
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    await page.waitForTimeout(300);
    const before = (await slot.boundingBox())!;
    const box = (await artboard.boundingBox())!;
    await tap(box.x + box.width * 0.85, box.y + box.height * 0.85);
    const after = (await slot.boundingBox())!;
    expect({ x: Math.round(after.x), y: Math.round(after.y) }, 'the slot did not move').toEqual({ x: Math.round(before.x), y: Math.round(before.y) });
  });
});
