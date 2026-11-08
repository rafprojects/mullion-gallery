/**
 * Runbook ST1 on the real site, in its real theme: every Settings tab with every section opened, at a desktop and a
 * phone width. Nothing sideways-scrolls, nothing is cut off at the drawer's edges, and each focus ring's reach stays
 * inside the box that clips it. A screenshot of each tab goes to the review sheet. Nothing is saved.
 */
import { test, expect, type Locator, type Page } from '@playwright/test';
import { shotsDir } from './wp';

const WIDTHS = [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'phone', width: 390, height: 844 },
];

async function openSettings(page: Page): Promise<Locator> {
  await page.goto('/');
  await page.getByRole('button', { name: 'Admin menu' }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  const dialog = page.getByRole('dialog', { name: /^Settings/ });
  await expect(dialog.getByRole('tab').first()).toBeVisible();
  return dialog;
}

/**
 * Open each section of the visible panel in turn, sections inside sections too, and run `check` after each. One at a
 * time, since some groups keep only one section open.
 */
async function eachSection(dialog: Locator, check: (section: string) => Promise<void>) {
  const visited = new Set<string>();
  for (let step = 0; step < 80; step++) {
    // Section headers only: a select's trigger and an info button also report `aria-expanded`, and open popups.
    const closed = dialog.locator('[role="tabpanel"]:visible button[aria-expanded="false"]:not([role="combobox"]):not([aria-haspopup]):visible');
    const names = await closed.evaluateAll((buttons) => buttons.map((b) => (b.textContent ?? '').trim()));
    const next = names.findIndex((name) => !visited.has(name));
    if (next < 0) return;
    visited.add(names[next]!);
    await closed.nth(next).click();
    await check(names[next]!);
  }
}

/** What overflows: the drawer's own sideways scroll, and visible controls past its left or right edge. */
function overflowIn(dialog: Locator) {
  return dialog.evaluate((root) => {
    const box = root.getBoundingClientRect();
    // The tab strip scrolls sideways by design: the tabs past its edge are reached by scrolling it.
    const inTabs = (el: Element) => el.closest('[role="tablist"]') !== null;
    const scrollers = [root, ...Array.from(root.querySelectorAll('*'))].filter((el) => {
      if (inTabs(el) || el.querySelector(':scope > [role="tablist"]')) return false;
      const cs = getComputedStyle(el);
      return (cs.overflowX === 'auto' || cs.overflowX === 'scroll') && el.scrollWidth > el.clientWidth + 1;
    });
    const cut = Array.from(root.querySelectorAll('input, button, [role="combobox"], [role="switch"], [role="slider"], label'))
      .filter((el) => (el as HTMLElement).offsetParent !== null && !inTabs(el))
      .map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 0 && (r.left < box.left - 0.5 || r.right > box.right + 0.5))
      .map(({ el, r }) => `${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 30)}" ${Math.round(r.left)}-${Math.round(r.right)} in ${Math.round(box.left)}-${Math.round(box.right)}`);
    return { sideways: scrollers.map((el) => `${el.tagName.toLowerCase()}.${String((el as HTMLElement).className).slice(0, 40)} ${el.scrollWidth}>${el.clientWidth}`), cut };
  });
}

/** Tab through the panel; for each focused control, whether its ring's reach leaves the box that clips it sideways. */
async function clippedRings(page: Page, dialog: Locator, presses: number): Promise<string[]> {
  const clipped: string[] = [];
  await dialog.getByRole('tab', { selected: true }).focus();
  for (let i = 0; i < presses; i++) {
    await page.keyboard.press('Tab');
    const found = await page.evaluate(() => {
      let el: Element | null = document.activeElement;
      while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
      if (!el || !el.closest('[role="dialog"]')) return { done: true, clipped: null as string | null };
      const ring = (target: Element) => {
        const cs = getComputedStyle(target);
        const shadow = Math.max(0, ...Array.from(cs.boxShadow.matchAll(/(-?\d+(?:\.\d+)?)px(?=\s*(?:,|$))/g), (m) => Number(m[1])));
        const outline = cs.outlineStyle === 'none' ? 0 : parseFloat(cs.outlineOffset) + parseFloat(cs.outlineWidth);
        return Math.max(shadow, outline);
      };
      // The ring is drawn on the control or on its field's frame.
      const host = el.closest('.mullion-field-control') ?? el;
      const reach = Math.max(ring(el), ring(host));
      const r = host.getBoundingClientRect();
      let clip: Element | null = host.parentElement;
      while (clip && !['hidden', 'clip', 'auto', 'scroll'].includes(getComputedStyle(clip).overflowX)) clip = clip.parentElement;
      if (!clip || reach === 0) return { done: false, clipped: null };
      const c = clip.getBoundingClientRect();
      const out = r.left - reach < c.left - 0.5 || r.right + reach > c.right + 0.5;
      const name = (el.getAttribute('aria-label') ?? el.textContent ?? el.tagName).trim().slice(0, 30);
      return { done: false, clipped: out ? `${name}: ${Math.round(r.left - reach)}-${Math.round(r.right + reach)} in ${Math.round(c.left)}-${Math.round(c.right)}` : null };
    });
    if (found.done) break;
    if (found.clipped && !clipped.includes(found.clipped)) clipped.push(found.clipped);
  }
  return clipped;
}

for (const size of WIDTHS) {
  test(`ST1: every Settings tab and section at the ${size.name} width`, async ({ page }) => {
    test.setTimeout(600_000);
    await page.setViewportSize({ width: size.width, height: size.height });
    const dialog = await openSettings(page);
    const tabs = await dialog.getByRole('tab').allTextContents();
    expect(tabs.length).toBeGreaterThan(5);
    const problems: string[] = [];
    for (const tab of tabs) {
      await dialog.getByRole('tab', { name: tab, exact: true }).click();
      const check = async (where: string) => {
        const { sideways, cut } = await overflowIn(dialog);
        for (const found of [...sideways.map((s) => `scrolls sideways: ${s}`), ...cut.map((c) => `cut off: ${c}`)]) {
          const line = `${tab}, ${where}: ${found}`;
          if (!problems.includes(line)) problems.push(line);
        }
      };
      await check('as it opens');
      await eachSection(dialog, check);
      problems.push(...(await clippedRings(page, dialog, 250)).map((c) => `${tab}: ring clipped: ${c}`));
      await dialog.screenshot({ path: `${shotsDir()}/ST1-${size.name}-${tab.replace(/[^A-Za-z]+/g, '-')}.png` });
    }
    expect(problems).toEqual([]);
  });
}
