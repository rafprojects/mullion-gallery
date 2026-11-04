/**
 * The Layout Builder's properties panel (P81-B; designer, 2026-11-03, `designer-builder-pass-2026-11-03.md` §4.2
 * and §4.3). It had three levels drawn the same way: "SLOT PROPERTIES", its sections and the groups inside them were
 * all 12px uppercase in muted ink, and the groups had a rule the sections did not. Now the selection is in the panel's
 * header, sections are flat rows in `text`, groups keep their small capitals with no rule, and labels are `text`.
 */

import { test, expect, type Locator, type Page } from '@playwright/test';
import { openBuilder, settledZoom } from './helpers/layoutBuilder';

test.describe.configure({ timeout: 180_000 });
test.use({ viewport: { width: 1440, height: 900 } });

/** The Properties panel's dock tab. */
const propertiesTab = (page: Page) => page.locator('.dv-tab').filter({ hasText: /^Properties/ });

/** The dock view that holds an element of the Properties panel. */
const panelOf = (inner: Locator) => inner.locator('xpath=ancestor::*[contains(@class, "dv-view")][1]');

/** A role as the browser computes it in the panel. */
const resolve = (panel: Locator, token: string) => panel.evaluate((el, name) => {
  const probe = document.createElement('span');
  probe.style.color = `var(${name})`;
  el.appendChild(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}, token);

const type = (el: Locator) => el.evaluate((n) => {
  const cs = getComputedStyle(n);
  return `${parseFloat(cs.fontSize)}px/${cs.fontWeight} ${cs.textTransform}`;
});

test('the selection is in the panel\'s header, not a line inside it', async ({ page }) => {
  await openBuilder(page);
  await settledZoom(page);
  await expect(propertiesTab(page)).toHaveText('Properties · Canvas');
  await page.getByRole('button', { name: 'Add Slot' }).last().click();
  await expect(propertiesTab(page)).toHaveText('Properties · Slot');
  await expect(page.getByText('SLOT PROPERTIES', { exact: true })).toHaveCount(0);
  await expect(page.getByText('CANVAS', { exact: true })).toHaveCount(0);
});

test('sections, groups and labels are three levels drawn three ways', async ({ page }) => {
  await openBuilder(page);
  await page.getByRole('button', { name: 'Add Slot' }).last().click();
  // The slot's Position group; its fields have no names of their own to find them by yet.
  const anchor = page.getByText('Position', { exact: true }).first();
  await expect(anchor).toBeVisible();
  const panel = panelOf(anchor);
  const text = await resolve(panel, '--mullion-color-text');
  const muted = await resolve(panel, '--mullion-color-text-muted');
  const border = await resolve(panel, '--mullion-color-border');

  // Sections: 14px/600 in sentence case and `text`, with a `border` rule above every one but the first.
  const layout = panel.getByRole('button', { name: 'Layout', exact: true });
  const image = panel.getByRole('button', { name: 'Image', exact: true });
  expect(await type(layout), 'a section').toBe('14px/600 none');
  expect(await layout.evaluate((n) => getComputedStyle(n).color)).toBe(text);
  const rules = await panel.evaluate((el) => [...el.querySelectorAll('.mullion-accordion-item')]
    .map((item) => `${getComputedStyle(item).borderTopWidth} ${getComputedStyle(item).borderTopColor}`));
  expect(rules[0], 'no rule above the first section').toMatch(/^0px/);
  expect(rules.slice(1).every((r) => r === `1px ${border}`), `rules above the later sections: ${rules.join('; ')}`).toBe(true);
  await expect(image).toBeVisible();

  // Groups: 12px/600 uppercase in `textMuted`, no rule, 16px above and 6px below.
  const position = panel.getByText('Position', { exact: true });
  expect(await type(position), 'a group').toBe('12px/600 uppercase');
  const group = await position.evaluate((n) => {
    const box = n.getBoundingClientRect();
    const prev = n.previousElementSibling!.getBoundingClientRect();
    const next = n.nextElementSibling!.getBoundingClientRect();
    const cs = getComputedStyle(n);
    return { color: cs.color, rule: cs.borderBottomWidth, above: Math.round(box.top - prev.bottom), below: Math.round(next.top - box.bottom) };
  });
  expect(group).toEqual({ color: muted, rule: '0px', above: 16, below: 6 });

  // Field labels: 12px/500 in `text` (rule 19).
  const label = panel.getByText('Name', { exact: true });
  expect(await type(label), 'a field label').toBe('12px/500 none');
  expect(await label.evaluate((n) => getComputedStyle(n).color)).toBe(text);
});

test('a text layer\'s groups take the same form, with no separator', async ({ page }) => {
  await openBuilder(page, { pro: true });
  await page.locator('.dv-tab', { hasText: 'Layers' }).click();
  await page.getByRole('button', { name: 'Add text' }).click();
  await expect(propertiesTab(page)).toHaveText('Properties · Text layer');
  const typography = page.getByText('Typography', { exact: true }).first();
  await expect(typography).toBeVisible();
  const panel = panelOf(typography);
  expect(await type(typography)).toBe('12px/600 uppercase');
  await expect(panel.getByRole('separator')).toHaveCount(0);
});
