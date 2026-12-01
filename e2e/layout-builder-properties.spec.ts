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
  await page.getByRole('button', { name: 'Add Layer' }).last().click();
  await expect(propertiesTab(page)).toHaveText('Properties · Layer');
  await expect(page.getByText('SLOT PROPERTIES', { exact: true })).toHaveCount(0);
  await expect(page.getByText('CANVAS', { exact: true })).toHaveCount(0);
});

test('sections, groups and labels are three levels drawn three ways', async ({ page }) => {
  await openBuilder(page);
  await page.getByRole('button', { name: 'Add Layer' }).last().click();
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

// [P81-B] The designer's answer of 2026-11-04: the stacking arrows were centred in the panel, and Remove spanned it.
test('a text layer\'s Stacking starts where its fields do', async ({ page }) => {
  await openBuilder(page, { pro: true });
  await page.locator('.dv-tab', { hasText: 'Layers' }).click();
  await page.getByRole('button', { name: 'Add text' }).click();
  const rotation = page.getByRole('textbox', { name: 'Rotation' });
  const order = page.getByRole('group', { name: 'Order' });
  await order.scrollIntoViewIfNeeded();
  await expect(order.getByRole('button')).toHaveCount(4);

  const field = rotation.locator('xpath=ancestor::*[contains(@class, "mullion-field")][@data-label-position="start"][1]');
  const left = async (l: Locator) => (await l.boundingBox())!.x;
  const labelLeft = await left(field.locator('.mullion-field-label'));
  expect(await left(order.getByText('Order', { exact: true })), 'the Order label').toBeCloseTo(labelLeft, 0);
  expect(await left(order.getByRole('button').first()), 'the first arrow').toBeCloseTo(await left(field.locator('.mullion-field-control')), 0);
  const remove = page.getByRole('button', { name: 'Remove text layer' });
  expect(await left(remove.locator('svg')), 'Remove\'s icon').toBeCloseTo(labelLeft, 0);
  const width = (await remove.boundingBox())!.width;
  expect(width, 'Remove is its own width, not the row\'s').toBeLessThan((await order.boundingBox())!.width / 2 + 60);
});

// [P81-B] The builder pass's §4.4 to §4.7 and its properties rows (designer, 2026-11-03): one form for every number
// pair, a focus grid that is a radio group, a value at the end of every slider, a switch for a yes or no, segments
// with their track, at most two fields a row, and labels that drag and name their fields.
test.describe('the slot\'s fields', () => {
  async function slotPanel(page: Page) {
    await openBuilder(page);
    await page.getByRole('button', { name: 'Add Layer' }).last().click();
    const anchor = page.getByText('Position', { exact: true }).first();
    await expect(anchor).toBeVisible();
    return panelOf(anchor);
  }
  /** The x of each part of a number field: its letter or label, its value, its unit, its steppers. */
  const parts = (field: Locator) => field.evaluate((input) => {
    const control = input.closest('.mullion-field-control')!;
    const x = (sel: string) => { const el = control.querySelector(sel); return el ? Math.round(el.getBoundingClientRect().left) : null; };
    return {
      section: control.querySelector('.mullion-field-section')?.textContent?.trim() ?? null,
      unit: control.querySelector('.mullion-field-unit')?.textContent?.trim() ?? null,
      order: [x('.mullion-field-section'), Math.round(input.getBoundingClientRect().left), x('.mullion-field-unit'), x('.mullion-field-stepper, .mullion-field-step')],
    };
  });
  const ordered = (xs: (number | null)[]) => xs.filter((n): n is number => n !== null).every((n, i, a) => i === 0 || n > a[i - 1]!);

  test('number pairs carry their letter inside, then value, unit and steppers', async ({ page }) => {
    const panel = await slotPanel(page);
    for (const [name, letter] of [['X position', 'X'], ['Y position', 'Y'], ['Width %', 'W'], ['Height %', 'H']] as const) {
      const field = panel.getByRole('textbox', { name });
      const p = await parts(field);
      expect({ name, section: p.section, unit: p.unit }).toEqual({ name, section: letter, unit: '%' });
      expect(ordered(p.order), `${name}: letter, value, unit, steppers`).toBe(true);
    }
    await expect(panel.getByText('X %', { exact: true })).toHaveCount(0);
    const rotation = await parts(panel.getByRole('textbox', { name: 'Rotation degrees' }));
    expect(rotation.unit, 'rotation\'s unit').toBe('°');
    expect(ordered(rotation.order), 'rotation: value, unit, steppers').toBe(true);
  });

  test('every number field drags on its label or its letter', async ({ page }) => {
    const panel = await slotPanel(page);
    await panel.getByRole('switch', { name: 'Shadow' }).click();
    const loose = await panel.evaluate((root) => [...root.querySelectorAll<HTMLInputElement>('.mullion-field-control input')]
      .filter((input) => input.closest('.mullion-field')?.querySelector('[aria-roledescription], .mullion-field-step, .mullion-field-stepper'))
      .filter((input) => input.getAttribute('aria-label') !== 'Rotation degrees')
      .filter((input) => !input.closest('.mullion-field')!.querySelector('.mullion-field-label-scrub, .mullion-field-section-scrub'))
      .map((input) => input.getAttribute('aria-label') ?? input.closest('.mullion-field')?.querySelector('label')?.textContent ?? '?'));
    expect(loose, 'number fields that do not drag').toEqual([]);
  });

  test('the focus grid is a radio group: a 6px text dot on the primary wash, and arrow keys by row and column', async ({ page }) => {
    const panel = await slotPanel(page);
    const grid = panel.getByRole('radiogroup', { name: 'Focus' });
    await expect(grid.getByRole('radio')).toHaveCount(9);
    const centre = grid.getByRole('radio', { name: 'Center', exact: true });
    await expect(centre).toHaveAttribute('aria-checked', 'true');
    const stroke = await resolve(panel, '--mullion-color-primary-stroke');
    const text = await resolve(panel, '--mullion-color-text');
    const border = await resolve(panel, '--mullion-color-border');
    const muted = await resolve(panel, '--mullion-color-text-muted');
    const cell = (radio: Locator) => radio.evaluate((el) => {
      const dot = el.querySelector('span')!;
      return { edge: getComputedStyle(el).borderTopColor, dot: Math.round(dot.getBoundingClientRect().width), ink: getComputedStyle(dot).backgroundColor, ground: getComputedStyle(el).backgroundColor };
    });
    const on = await cell(centre);
    const off = await cell(grid.getByRole('radio', { name: 'Top left', exact: true }));
    expect({ edge: on.edge, dot: on.dot, ink: on.ink }, 'the selected cell').toEqual({ edge: stroke, dot: 6, ink: text });
    expect({ edge: off.edge, dot: off.dot, ink: off.ink }, 'an unselected cell').toEqual({ edge: border, dot: 2, ink: muted });
    expect(on.ground, 'the selected cell takes the wash').not.toBe(off.ground);
    await centre.focus();
    await page.keyboard.press('ArrowRight');
    await expect(grid.getByRole('radio', { name: 'Right center', exact: true })).toHaveAttribute('aria-checked', 'true');
    await page.keyboard.press('ArrowDown');
    await expect(grid.getByRole('radio', { name: 'Bottom right', exact: true })).toHaveAttribute('aria-checked', 'true');
    await expect(grid.getByRole('radio', { name: 'Bottom right', exact: true })).toBeFocused();
  });

  test('every slider ends in its value, and a yes or no is a switch', async ({ page }) => {
    const panel = await slotPanel(page);
    const text = await resolve(panel, '--mullion-color-text');
    const sliders = await panel.evaluate((root) => [...root.querySelectorAll('.mullion-slider')].map((s) => {
      const r = s.querySelector<HTMLElement>('.mullion-slider-readout');
      return r ? { width: Math.round(r.getBoundingClientRect().width), size: getComputedStyle(r).fontSize, nums: getComputedStyle(r).fontVariantNumeric, color: getComputedStyle(r).color } : null;
    }));
    expect(sliders.length, 'the panel\'s sliders').toBeGreaterThan(8);
    for (const s of sliders) expect(s).toEqual({ width: 40, size: '12px', nums: 'tabular-nums', color: text });
    await expect(panel.getByRole('slider', { name: 'Bright' })).toBeAttached();
    expect(await panel.getByText('100%', { exact: true }).count(), 'Bright and its kin read 100%').toBeGreaterThan(0);

    const shadow = panel.getByRole('switch', { name: 'Shadow' });
    await expect(shadow).not.toBeChecked();
    await expect(panel.getByRole('textbox', { name: 'X offset' })).toHaveCount(0);
    await shadow.click();
    await expect(panel.getByRole('textbox', { name: 'X offset' })).toBeVisible();
    await expect(panel.getByRole('switch', { name: '3D tilt' })).toBeAttached();
  });

  test('segments show their track, and Radius and Width share a row with Color on its own', async ({ page }) => {
    const panel = await slotPanel(page);
    const ground = await panel.evaluate((root) => {
      let n: Element | null = root.querySelector('.mullion-accordion');
      while (n && getComputedStyle(n).backgroundColor === 'rgba(0, 0, 0, 0)') n = n.parentElement;
      return n ? getComputedStyle(n).backgroundColor : '';
    });
    const track = await panel.getByRole('radiogroup', { name: 'Click' }).evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(track, 'the track is not the panel\'s own ground').not.toBe(ground);
    const top = async (name: string) => (await panel.getByRole('textbox', { name }).boundingBox())!.y;
    expect(Math.abs((await top('Radius')) - (await top('Border width'))), 'Radius and Width on one row').toBeLessThan(2);
    const colour = (await panel.getByRole('textbox', { name: 'Border color' }).boundingBox())!.y;
    expect(colour, 'Color on a row of its own').toBeGreaterThan((await top('Border width')) + 10);
  });

  test('every field is named by its label', async ({ page }) => {
    const panel = await slotPanel(page);
    await expect(panel.getByRole('textbox', { name: 'Name', exact: true })).toBeVisible();
    await expect(panel.getByRole('combobox', { name: 'Fit' })).toBeVisible();
    await expect(panel.getByRole('combobox', { name: 'Preset' })).toBeVisible();
  });
});
