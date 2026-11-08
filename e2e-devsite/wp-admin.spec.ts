/**
 * Runbook WP1 on the real site, under WordPress's own admin styles (P77-B's list, criterion C10): on Gallery Spaces,
 * the Settings drawer over the admin menu, a select's list inside it, a dialog opened from inside it, and Escape and a
 * click outside dismissing each, with focus returned to what opened it. Nothing is saved.
 */
import { test, expect, type Locator, type Page } from '@playwright/test';
import { qaSpace, shotsDir } from './wp';

const NAME = 'Mullion QA Archive';
test.use({ viewport: { width: 1440, height: 900 } });
test.beforeAll(() => { qaSpace('mullion-qa-archive', NAME); });

/** Whether the point at the middle of `target`'s box is drawn by `target` or something inside it, shadow roots too. */
async function onTop(target: Locator): Promise<boolean> {
  return target.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
    let hit: Element | null = document.elementFromPoint(x, y);
    while (hit?.shadowRoot) {
      const inner = hit.shadowRoot.elementFromPoint(x, y);
      if (!inner || inner === hit) break;
      hit = inner;
    }
    for (let n: Node | null = hit; n; n = n.parentNode ?? (n as ShadowRoot).host ?? null) if (n === el) return true;
    return false;
  });
}

/** The element that has focus, through shadow roots. */
const focused = (page: Page) => page.evaluate(() => {
  let el: Element | null = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el ? `${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 40)}"` : 'none';
});

async function openDrawer(page: Page) {
  const configure = page.getByRole('button', { name: 'Configure display settings' });
  await configure.click();
  const drawer = page.getByRole('dialog', { name: /^Settings/ });
  await expect(drawer.getByRole('tab').first()).toBeVisible();
  return { configure, drawer };
}

test('WP1: the Settings drawer, a list inside it and a dialog from inside it, under the WordPress admin', async ({ page }) => {
  await page.goto('/wp-admin/edit.php?post_type=mullion_campaign&page=mullion-spaces');
  await page.getByRole('button', { name: NAME, exact: true }).click();
  await page.getByRole('tab', { name: 'Settings' }).click();
  const opened = await openDrawer(page);
  const { configure } = opened;
  let { drawer } = opened;

  // Over the admin bar's height and the admin menu: its close, beside the bar, and its tabs are drawn by the drawer.
  // Polled: an overlay takes no pointer hits until its entrance has finished.
  await expect.poll(() => onTop(drawer.getByRole('button', { name: 'Close' })), { message: 'the close, not the admin bar', timeout: 5_000 }).toBe(true);
  await expect.poll(() => onTop(drawer.getByRole('tab').first()), { message: 'the first tab', timeout: 5_000 }).toBe(true);
  await page.screenshot({ path: `${shotsDir()}/WP1-drawer.png` });

  // WordPress's own rules do not reach ours: its input border is #8c8f94, its heading ink #1d2327 and its heading and
  // paragraph margins 1em. Each heading is read against the drawer's ground.
  const leaks = await drawer.evaluate((root) => {
    const found: string[] = [];
    const input = root.querySelector('input');
    if (input && getComputedStyle(input).borderTopColor === 'rgb(140, 143, 148)') found.push('input border is WordPress\'s grey');
    for (const el of Array.from(root.querySelectorAll('h1, h2, h3, h4, p'))) {
      const cs = getComputedStyle(el);
      const what = `${el.tagName.toLowerCase()} "${(el.textContent ?? '').trim().slice(0, 24)}"`;
      if (cs.color === 'rgb(29, 35, 39)') found.push(`${what}: WordPress's heading ink`);
      if (parseFloat(cs.marginTop) > 0 && !el.closest('[data-mullion-keep-margin]')) found.push(`${what}: a ${cs.marginTop} top margin`);
    }
    return Array.from(new Set(found)).slice(0, 12);
  });
  expect.soft(leaks, 'WordPress\'s styles inside the drawer').toEqual([]);

  // A select's list opens above the drawer, and Escape returns focus to its trigger.
  const select = drawer.getByRole('combobox').first();
  await select.click();
  const list = page.getByRole('listbox');
  await expect(list).toBeVisible();
  await expect.poll(() => onTop(list.getByRole('option').first()), { message: 'the list over the drawer', timeout: 5_000 }).toBe(true);
  // Placed beside its trigger under the admin bar (designer, 2026-11-08: keep the admin-bar check under the new mount).
  await list.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)));
  const [l, t] = [(await list.boundingBox())!, (await select.boundingBox())!];
  expect(l.y >= t.y + t.height - 1 || l.y + l.height <= t.y + 1, 'the list beside its select, not over it').toBe(true);
  await page.screenshot({ path: `${shotsDir()}/WP1-list.png` });
  await page.keyboard.press('Escape');
  await expect(list).toBeHidden();
  await expect(drawer).toBeVisible();
  expect(await focused(page)).toBe(await select.evaluate((el) => `${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 40)}"`));

  // A dialog from inside the drawer: on top, Escape closes it alone, and focus returns to its button.
  await drawer.getByRole('tab', { name: 'Gallery Layout' }).click();
  const edit = drawer.getByRole('button', { name: 'Edit Responsive Config' });
  await edit.click();
  const editor = page.getByRole('dialog', { name: 'Responsive Gallery Config' });
  await expect(editor).toBeVisible();
  await expect.poll(() => onTop(editor.getByRole('button', { name: 'Cancel' })), { message: 'the editor over the drawer', timeout: 5_000 }).toBe(true);
  await page.screenshot({ path: `${shotsDir()}/WP1-dialog-from-drawer.png` });
  await page.keyboard.press('Escape');
  await expect(editor).toBeHidden();
  await expect(drawer).toBeVisible();
  await expect(edit).toBeFocused();

  // Escape closes the drawer, and focus returns to Configure display settings.
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(configure).toBeFocused();

  // A click outside closes it too, away from the admin menu.
  ({ drawer } = await openDrawer(page));
  const box = (await drawer.boundingBox())!;
  await page.mouse.click(Math.max(box.x - 200, 300), 600);
  await expect(drawer).toBeHidden();
});

test('WP1: the Asset Library mounts in a shadow root of its own, out of reach of WordPress\'s rules', async ({ page }) => {
  await page.goto('/wp-admin/edit.php?post_type=mullion_campaign&page=mullion-assets');
  const host = page.locator('#mullion-assets-admin');
  await expect(host).toBeAttached({ timeout: 30_000 });
  await expect.poll(() => host.evaluate((el) => el.shadowRoot?.childElementCount ?? 0), { timeout: 30_000 }).toBeGreaterThan(0);
  const leaks = await host.evaluate((el) => {
    const found: string[] = [];
    for (const node of Array.from(el.shadowRoot!.querySelectorAll('h1, h2, h3, h4, p'))) {
      const cs = getComputedStyle(node);
      const what = `${node.tagName.toLowerCase()} "${(node.textContent ?? '').trim().slice(0, 24)}"`;
      if (cs.color === 'rgb(29, 35, 39)') found.push(`${what}: WordPress's heading ink`);
      if (parseFloat(cs.marginTop) > 0) found.push(`${what}: a ${cs.marginTop} top margin`);
    }
    return found.slice(0, 8);
  });
  expect(leaks).toEqual([]);
  await page.screenshot({ path: `${shotsDir()}/WP1-asset-library.png` });
});
