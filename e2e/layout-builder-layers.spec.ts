/**
 * The Layers rows by keyboard and their look (P81-B, the frame batch, part 3d; designer, 2026-11-04). The rows are a
 * treegrid with one tab stop: the arrows move focus, Enter selects, and the selected rows are reported. A row's actions
 * show on hover and focus, active states and the missing-file warning always show, the delete is neutral, and the
 * selected row takes the rail and `primary-text` in place of Mantine's blue ground.
 */

import { test, expect, type Locator, type Page } from '@playwright/test';
import { openBuilder, addSlots as addSlotsFromHelper } from './helpers/layoutBuilder';

test.describe.configure({ timeout: 180_000 });
test.use({ viewport: { width: 1440, height: 900 } });

const tree = (page: Page) => page.getByRole('treegrid', { name: 'Layers' });
const row = (page: Page, name: string | RegExp) => tree(page).getByRole('row', { name });

async function addSlots(page: Page, count: number) {
  await addSlotsFromHelper(page, count);
  await page.locator('.dv-tab', { hasText: 'Layers' }).click();
}

/** The colour a token resolves to inside `el`. */
async function tokenColor(el: Locator, token: string) {
  return el.evaluate((node, tok) => {
    const probe = document.createElement('span');
    probe.style.color = `var(${tok})`;
    node.appendChild(probe);
    const c = getComputedStyle(probe).color;
    probe.remove();
    return c;
  }, token);
}

test('the rows are one tab stop; the arrows move focus without selecting or moving a slot', async ({ page }) => {
  await openBuilder(page);
  await addSlots(page, 3);
  const third = row(page, 'Media Layer 3');
  await expect(third, 'the last slot added is selected').toHaveAttribute('aria-selected', 'true');
  const slotBox = async () => (await page.getByRole('img', { name: /^Slot 3:/ }).boundingBox())!;
  const before = await slotBox();

  await page.getByRole('textbox', { name: /Filter layers/ }).focus();
  await page.keyboard.press('Tab');
  await expect(third, 'Tab lands on the selected row').toBeFocused();

  await page.keyboard.press('ArrowDown');
  const second = row(page, 'Media Layer 2');
  await expect(second).toBeFocused();
  await expect(third, 'focus moved, the selection did not').toHaveAttribute('aria-selected', 'true');
  await expect(second).toHaveAttribute('aria-selected', 'false');
  expect(await slotBox(), 'the arrow did not nudge the selected slot').toEqual(before);

  await page.keyboard.press('Enter');
  await expect(second).toHaveAttribute('aria-selected', 'true');
  await expect(third).toHaveAttribute('aria-selected', 'false');

  await page.keyboard.press('Tab');
  await expect(tree(page).locator(':focus'), 'one Tab leaves the list').toHaveCount(0);
});

test('the right arrow reaches the actions, F2 renames, and focus comes back to the row', async ({ page }) => {
  await openBuilder(page);
  await addSlots(page, 2);
  const first = row(page, 'Media Layer 1');
  await first.click();
  await first.focus();
  await page.keyboard.press('ArrowRight');
  await expect(first.getByRole('button', { name: 'Hide layer' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(row(page, 'Media Layer 1, Locked'), 'the lock is pressed from the keyboard').toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(row(page, 'Media Layer 1, Locked')).toBeFocused();

  await page.keyboard.press('F2');
  const field = page.getByRole('textbox', { name: 'Layer name' });
  await expect(field).toBeFocused();
  await field.fill('Hero');
  await page.keyboard.press('Enter');
  await expect(row(page, 'Hero, Locked')).toBeFocused();
});

// [P81-B] Designer, 2026-11-04: the names were cut to "Media L…" because the four icons always took the row's width.
test('actions show on hover and focus; active states always show; the delete is neutral', async ({ page }) => {
  await openBuilder(page);
  await addSlots(page, 2);
  const first = row(page, 'Media Layer 1');
  const second = row(page, 'Media Layer 2');
  await first.hover();
  await first.getByRole('button', { name: 'Lock layer' }).click();
  await page.mouse.move(700, 450);
  await expect(row(page, 'Media Layer 1, Locked').getByRole('button', { name: 'Hide layer' }),
    'a click leaves no actions behind once the pointer goes').toBeHidden();
  await page.getByRole('textbox', { name: /Filter layers/ }).focus();

  const locked = row(page, 'Media Layer 1, Locked');
  await expect(locked.getByRole('button', { name: 'Unlock layer' }), 'an active state always shows').toBeVisible();
  await expect(locked.getByRole('button', { name: 'Hide layer' })).toBeHidden();
  await expect(second.getByRole('button', { name: 'Delete layer' })).toBeHidden();

  await second.hover();
  const del = second.getByRole('button', { name: 'Delete layer' });
  await expect(del).toBeVisible();
  await page.mouse.move(700, 450);
  await expect(del).toBeHidden();
  // Media Layer 2 is selected, so Tab from the filter field lands on it.
  await page.getByRole('textbox', { name: /Filter layers/ }).focus();
  await page.keyboard.press('Tab');
  await expect(second).toBeFocused();
  await expect(del, 'shown while the row has keyboard focus').toBeVisible();
  const text = await tokenColor(second, '--mullion-color-text');
  expect(await del.evaluate((el) => getComputedStyle(el).color), 'the delete is neutral').toBe(text);

  // With the actions away, the name has the row's width.
  await page.getByRole('textbox', { name: /Filter layers/ }).focus();
  const name = second.getByText('Media Layer 2', { exact: true });
  expect(await name.evaluate((el) => el.scrollWidth <= el.clientWidth), 'the name is not cut').toBe(true);
});

test('the selected row takes the rail and primary-text, on no ground of its own', async ({ page }) => {
  await openBuilder(page);
  await addSlots(page, 2);
  const selected = row(page, 'Media Layer 2');
  await expect(selected).toHaveAttribute('aria-selected', 'true');
  await page.mouse.move(700, 450);
  const [stroke, primaryText] = [
    await tokenColor(selected, '--mullion-color-primary-stroke'),
    await tokenColor(selected, '--mullion-primary-text'),
  ];
  const look = await selected.evaluate((el) => ({
    rail: getComputedStyle(el, '::before').backgroundColor,
    railWidth: getComputedStyle(el, '::before').width,
    ground: getComputedStyle(el).backgroundColor,
    ink: getComputedStyle(el.querySelector('[title]')!).color,
  }));
  expect(look.rail).toBe(stroke);
  expect(look.railWidth).toBe('3px');
  expect(look.ground, 'no filled ground').toBe('rgba(0, 0, 0, 0)');
  expect(look.ink).toBe(primaryText);

  // The rows fill the panel: they were held to 220px in a 320px panel.
  const panel = (await tree(page).boundingBox())!;
  expect((await selected.boundingBox())!.width).toBeGreaterThan(panel.width - 2);
});

// [P81-B] Designer, 2026-11-05: a count describes its row, so it sits beside the row's name, "Group 2" in textMuted.
// At the row's far end it was where hover and focus now put the actions.
test('a group row carries its count beside its name, in the muted ink', async ({ page }) => {
  await openBuilder(page);
  await addSlots(page, 2);
  const rows = page.locator('[data-layer-id]');
  await rows.nth(0).click();
  await rows.nth(1).click({ modifiers: ['Control'] });
  await page.keyboard.press('Control+g');
  const group = tree(page).getByRole('row', { name: 'Group' });
  await expect(group).toBeVisible();
  const name = group.getByText('Group', { exact: true });
  const count = group.getByText('2', { exact: true });
  // The name's text, not its box: the box stretches across the row.
  const textEnd = await name.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return range.getBoundingClientRect().right;
  });
  const c = (await count.boundingBox())!;
  expect(c.x - textEnd, 'the count follows the name').toBeLessThanOrEqual(8);
  const muted = await tokenColor(group, '--mullion-color-text-muted');
  expect(await count.evaluate((el) => getComputedStyle(el).color)).toBe(muted);
});

// [P81-B] Designer, 2026-11-05: the group row takes a layer row's controls, and Ungroup and Rename go in its menu.
test('a group row has a layer row\'s controls, renames from its menu, and deletes in one undo step', async ({ page }) => {
  await openBuilder(page);
  await addSlots(page, 3);
  const rows = page.locator('[data-layer-id]');
  await rows.filter({ hasText: 'Media Layer 1' }).first().click();
  await rows.filter({ hasText: 'Media Layer 2' }).first().click({ modifiers: ['Control'] });
  await page.keyboard.press('Control+g');
  const group = tree(page).getByRole('row', { name: /^Group/ });
  await group.hover();
  const names = await group.getByRole('button').evaluateAll((els) => els.map((el) => el.getAttribute('aria-label')));
  expect(names).toEqual(['Hide group', 'Lock group', 'Group options', 'Delete group']);

  // Hidden: the crossed eye stays when the pointer goes.
  await group.getByRole('button', { name: 'Hide group' }).click();
  await page.mouse.move(700, 450);
  await expect(tree(page).getByRole('row', { name: 'Group, Hidden' }).getByRole('button', { name: 'Show group' })).toBeVisible();
  // Its members are hidden with it: muted names, and no crossed eye of their own (designer, 2026-11-05). Selected rows
  // keep the selection's ink, so the selection moves to the third slot first.
  await rows.filter({ hasText: 'Media Layer 3' }).first().click();
  await page.mouse.move(700, 450);
  const member = tree(page).getByRole('row', { name: 'Media Layer 2, Hidden with its group' });
  const muted = await tokenColor(member, '--mullion-color-text-muted');
  expect(await member.getByText('Media Layer 2', { exact: true }).evaluate((el) => getComputedStyle(el).color)).toBe(muted);
  await expect(member.getByRole('button', { name: 'Hide layer' })).toBeHidden();

  // Rename from the menu: focus goes to the field, not back to the menu's button.
  const hidden = tree(page).getByRole('row', { name: 'Group, Hidden' });
  await hidden.hover();
  await hidden.getByRole('button', { name: 'Group options' }).click();
  await page.getByRole('menuitem', { name: 'Rename' }).click();
  const field = page.getByRole('textbox', { name: 'Layer name' });
  await expect(field).toBeFocused();
  await field.fill('Header');
  await page.keyboard.press('Enter');
  const renamed = tree(page).getByRole('row', { name: 'Header, Hidden' });
  await expect(renamed).toBeVisible();

  // Delete takes the group and its two slots, and Undo brings all three back in one step.
  await renamed.hover();
  await renamed.getByRole('button', { name: 'Delete group' }).click();
  await expect(renamed).toHaveCount(0);
  await expect(page.getByRole('img', { name: /^Slot \d:/ })).toHaveCount(1);
  await page.locator('[data-lb-header]').getByRole('button', { name: 'Undo' }).click();
  await expect(tree(page).getByRole('row', { name: 'Header, Hidden' })).toBeVisible();
  await expect(page.getByRole('img', { name: /^Slot \d:/ })).toHaveCount(3);
});

// P81-I, I17: the row's options menu chased the pointer. The trigger shows only while its row is hovered, so moving
// towards the menu hid it, its anchor collapsed and the menu jumped; rows crossed lit up instead. The pointer travels
// here as a hand moves it, in steps, from the trigger to the item.
test('a row\'s options menu stays put while the pointer travels to an item, and the item works', async ({ page }) => {
  await openBuilder(page);
  await addSlots(page, 4);
  const rows = page.locator('[data-layer-id]');
  const target = rows.filter({ hasText: 'Media Layer 2' }).first();
  await target.hover();
  await target.getByRole('button', { name: /options/i }).click();
  const menu = page.getByRole('menu').last();
  await expect(menu).toBeVisible();
  // Measured once it has finished opening: its entrance scales it in, so two reads 100ms apart must agree.
  let before = (await menu.boundingBox())!;
  await expect.poll(async () => {
    await page.waitForTimeout(100);
    const now = (await menu.boundingBox())!;
    const same = now.width === before.width && now.height === before.height && now.x === before.x;
    before = now;
    return same;
  }).toBe(true);
  const item = menu.getByRole('menuitem', { name: 'Send to Back' });
  const box = (await item.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 25 });
  const after = (await menu.boundingBox())!;
  expect(Math.abs(after.x - before.x) + Math.abs(after.y - before.y), 'the menu moved under the pointer').toBeLessThan(2);
  await item.click();
  await expect(menu).toBeHidden();
  await expect(rows.filter({ hasNotText: 'Background' }).last(), 'the item took effect: the layer went to the back').toContainText('Media Layer 2');
});

// P81-I, I16: with NVDA, Right Arrow on a group's row never reached its buttons, though it did on a layer's row.
test('Right Arrow on an expanded group\'s row moves into its buttons, as on a layer\'s row', async ({ page }) => {
  await openBuilder(page);
  await addSlots(page, 3);
  const rows = page.locator('[data-layer-id]');
  await rows.filter({ hasText: 'Media Layer 1' }).first().click();
  await rows.filter({ hasText: 'Media Layer 2' }).first().click({ modifiers: ['Control'] });
  await page.keyboard.press('Control+g');
  const group = tree(page).getByRole('row', { name: /^Group/ });
  await group.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(group).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('ArrowRight');
  await expect(group).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(group.getByRole('button', { name: 'Hide group' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(group.getByRole('button', { name: 'Lock group' })).toBeFocused();
});

// A row reached by a click, as NVDA's browse mode activates it, is not :focus-visible, and its buttons were display:none.
test('Right Arrow reaches a row\'s buttons after the row was focused by a click', async ({ page }) => {
  await openBuilder(page);
  await addSlots(page, 2);
  const layer = tree(page).getByRole('row', { name: /^Media Layer 1/ });
  await layer.click();
  await page.mouse.move(700, 450);
  await expect(layer).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(layer.getByRole('button', { name: 'Hide layer' })).toBeFocused();
});
