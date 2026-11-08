/**
 * P81-B: the Admin panel batch.
 *
 * The campaign table's rows take the campaign viewer's form (Edit plus a More
 * actions menu, designer 2026-11-03), and the Media tab's toolbar controls keep
 * their whole focus ring, which standing rule 8 asks of every control: three of
 * them sat flush with a box that clips (designer, live Admin Panel, 2026-09-14).
 */

import { test, expect, type Locator, type Page, type Route } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const json = (body: unknown, status = 200) => (route: Route) =>
  route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

const campaign = (id: string, title: string, status = 'active') => ({
  id, companyId: 'acme', title, description: `About ${title}`,
  thumbnail: 'https://example.com/thumb.jpg', coverImage: 'https://example.com/cover.jpg',
  status, visibility: 'private', tags: ['harbour'], createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z',
});

const photo = (id: string, order: number) => ({
  id, type: 'image', source: 'upload', provider: 'wordpress', url: `https://example.com/${id}.jpg`,
  thumbnail: `https://example.com/${id}.jpg`, caption: `Photo ${id}`, order,
});

async function openAdminPanel(page: Page) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript(() => {
    const g = window as Window & Record<string, unknown>;
    g.__MULLION_AUTH_PROVIDER__ = 'wp-jwt';
    g.__MULLION_API_BASE__ = 'http://localhost:5173';
    g.__MULLION_CONFIG__ = { enableJwt: true };
    localStorage.setItem('mullion_access_token', 'fake-token');
    localStorage.setItem('mullion_user', JSON.stringify({ id: '1', email: 'admin@example.com', role: 'admin' }));
  });
  const campaigns = { items: [campaign('101', 'Harbour at dusk'), campaign('102', 'Old town'), campaign('103', 'Winter coast', 'archived')] };
  await page.route('**/wp-json/jwt-auth/v1/token/validate', json({}));
  await page.route('**/wp-json/mullion-gallery/v1/permissions', json({ campaignIds: ['101', '102', '103'], isAdmin: true }));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns', json(campaigns));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns?**', json(campaigns));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns/*/media', json([photo('m1', 1), photo('m2', 2)]));
  await page.goto('/');
  await page.getByRole('button', { name: 'Admin menu' }).click();
  await page.getByRole('menuitem', { name: 'Admin Panel' }).click();
}

/** How far a focused control's ring reaches past each box that clips it, across shadow boundaries. */
function ringCut(control: Locator) {
  return control.evaluate((focused) => {
    // A field draws its ring on its control row, a parent of the focused input.
    let el: Element = focused;
    for (let n: Element | null = focused, i = 0; n && i < 3; n = n.parentElement, i++) {
      if (getComputedStyle(n).outlineStyle !== 'none') { el = n; break; }
    }
    const cs = getComputedStyle(el);
    const halo = Math.max(0, ...Array.from(cs.boxShadow.matchAll(/(-?\d+(?:\.\d+)?)px(?=\s*(?:,|$))/g), (m) => Number(m[1])));
    const outline = cs.outlineStyle === 'none' ? 0 : parseFloat(cs.outlineOffset) + parseFloat(cs.outlineWidth);
    const reach = Math.max(outline, halo);
    const box = el.getBoundingClientRect();
    const cut: string[] = [];
    let n: Element | null = el;
    while (n) {
      const next: Element | null = n.parentElement ?? ((n.getRootNode() as ShadowRoot).host ?? null);
      n = next;
      if (!n || n === document.body || n === document.documentElement) break;
      const s = getComputedStyle(n);
      if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
      const clip = n.getBoundingClientRect();
      const sides = {
        left: clip.left - (box.left - reach),
        right: box.right + reach - clip.right,
        top: clip.top - (box.top - reach),
        bottom: box.bottom + reach - clip.bottom,
      };
      for (const [side, px] of Object.entries(sides)) if (px > 0.5) cut.push(`${side} ${px.toFixed(1)}px`);
    }
    return { reach, cut };
  });
}

test('each campaign row offers Edit and a More actions menu, on one line', async ({ page }) => {
  await openAdminPanel(page);
  const table = page.getByRole('table', { name: 'Campaign list' });
  const row = table.getByRole('row').filter({ hasText: 'Harbour at dusk' });
  await expect(row).toBeVisible();
  await expect(row.getByRole('button')).toHaveText(['Edit', '']);
  await expect(row.getByRole('button', { name: 'More actions for Harbour at dusk' })).toBeVisible();
  const archived = table.getByRole('row').filter({ hasText: 'Winter coast' });
  await expect(archived.locator('[data-variant="filled"]')).toHaveCount(0);

  // Designer: rows went from about 135px to one line.
  const heights = await table.locator('tbody tr').evaluateAll((rows) => rows.map((r) => r.getBoundingClientRect().height));
  for (const h of heights) expect(h, 'a row is one line of controls').toBeLessThan(80);

  await archived.getByRole('button', { name: 'More actions for Winter coast' }).click();
  const menu = page.getByRole('menu');
  await expect(menu.getByRole('menuitem')).toHaveText([
    'Add media', 'Clone', 'Export as ZIP (includes media)', 'Export as JSON (data only)', 'Restore', 'Delete',
  ]);
  const results = await new AxeBuilder({ page })
    .exclude({ fromShadowDom: ['#root', '[data-base-ui-focus-guard]'] })
    .exclude({ fromShadowDom: ['[data-mullion-overlay-root]', '[data-base-ui-focus-guard]'] })
    .analyze();
  const reached = [...results.passes, ...results.violations].flatMap((r) => r.nodes).some((n) => n.html.includes('More actions for Harbour'));
  expect(reached, 'axe reached the table').toBe(true);
  expect(results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => v.id)).toEqual([]);
  await page.keyboard.press('Escape');

  await row.getByRole('button', { name: 'Edit Harbour at dusk' }).click();
  const editor = page.getByRole('dialog', { name: 'Edit Campaign', exact: true });
  await expect(editor).toBeVisible();
  // [P81-B] Designer, 2026-11-03: `md` either side of a `border` divider between Save and the close.
  const header = await editor.evaluate((dialog) => {
    const actions = dialog.querySelector('.mullion-overlay-actions')!;
    const save = Array.from(actions.querySelectorAll('button')).at(-1)!.getBoundingClientRect();
    const close = dialog.querySelector('.mullion-overlay-header > button:last-child')!.getBoundingClientRect();
    // The group's end padding is `md`, so it gives the token's size in pixels.
    const md = parseFloat(getComputedStyle(actions).paddingInlineEnd);
    const divider = actions.getBoundingClientRect().right;
    return { before: divider - 1 - save.right, after: close.left - divider, md, width: getComputedStyle(actions).borderInlineEndWidth };
  });
  expect(header.width).toBe('1px');
  expect(header.md).toBeGreaterThanOrEqual(12);
  expect(Math.round(header.before)).toBe(Math.round(header.md));
  expect(Math.round(header.after)).toBe(Math.round(header.md));
});

test('the Media tab\'s toolbar controls keep their whole focus ring, at every width', async ({ page }) => {
  await openAdminPanel(page);
  await page.getByRole('tab', { name: 'Media' }).click();
  const addMedia = page.getByRole('button', { name: 'Add Media' });
  await expect(addMedia).toBeVisible();
  // Which control meets the clipping edge depends on how the toolbar wraps.
  for (const width of [1440, 1280, 1024, 900]) {
    await page.setViewportSize({ width, height: 900 });
    for (const control of [
      page.getByRole('button', { name: 'Rescan Types' }),
      page.getByRole('combobox', { name: 'Media sort mode' }),
      addMedia,
    ]) {
      await control.focus();
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      await expect(control).toBeFocused();
      const { reach, cut } = await ringCut(control);
      expect(reach, 'the ring was found').toBeGreaterThan(0);
      const name = (await control.getAttribute('aria-label')) ?? (await control.textContent());
      expect.soft(cut, `${name}'s ring is cut at ${width}px`).toEqual([]);
    }
  }
});

/** The campaign a multipart upload was sent for. */
function campaignOf(route: Route): string | undefined {
  return /name="campaign_id"\r?\n\r?\n(\w+)/.exec(route.request().postData() ?? '')?.[1];
}

async function chooseFiles(page: Page, dialog: Locator, names: string[]) {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), dialog.getByRole('button', { name: /^Choose file/ }).click()]);
  await chooser.setFiles(names.map((name) => ({ name, mimeType: 'image/jpeg', buffer: Buffer.from(name) })));
}

// [P81-B] User decision, 2026-11-03: a list kept behind a dialog closed mid-upload belongs to the campaign it was
// started for. Adding media to another campaign opens that campaign's own list, and the first upload goes on.
test('each campaign row\'s Add media keeps its own list', async ({ page }) => {
  await openAdminPanel(page);
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const sent: Array<string | undefined> = [];
  await page.route('**/wp-json/mullion-gallery/v1/media/upload', async (route) => {
    sent.push(campaignOf(route));
    await gate;
    await route.abort('connectionreset');
  });
  const table = page.getByRole('table', { name: 'Campaign list' });
  const addMedia = async (title: string) => {
    await table.getByRole('button', { name: `More actions for ${title}` }).click();
    await page.getByRole('menuitem', { name: 'Add media' }).click();
    return page.getByRole('dialog', { name: new RegExp(`${title}$`) });
  };

  const harbour = await addMedia('Harbour at dusk');
  await chooseFiles(page, harbour, ['harbour.jpg', 'dusk.jpg']);
  await harbour.getByRole('button', { name: 'Upload 2 files' }).click();
  await expect.poll(() => sent.length).toBe(1);
  await harbour.getByRole('button', { name: 'Close', exact: true }).last().click();
  await expect(harbour).toBeHidden();

  const oldTown = await addMedia('Old town');
  await expect(oldTown).toBeVisible();
  await expect(oldTown.getByText('harbour.jpg')).toHaveCount(0);
  await expect(oldTown.getByRole('button', { name: /^Retry/ })).toHaveCount(0);
  await expect(oldTown.getByRole('button', { name: /^Upload/ })).toBeDisabled();
  await oldTown.getByRole('button', { name: 'Close', exact: true }).last().click();

  release();
  const toast = page.locator('.mullion-toast', { hasText: 'The connection dropped before the upload finished.' });
  await toast.getByRole('button', { name: 'Open' }).click();
  await expect(harbour.getByRole('button', { name: 'Retry 2 files' })).toBeVisible();
  expect(sent).toEqual(['101']);
});

// [P81-B] The same decision on the Media tab, whose campaign is chosen above the list: a retry goes to the
// campaign its files were for, and a list stays with its campaign when another is chosen.
test('the Media tab keeps a list per campaign, and a retry goes where its files were going', async ({ page }) => {
  await openAdminPanel(page);
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const sent: Array<string | undefined> = [];
  await page.route('**/wp-json/mullion-gallery/v1/media/upload', async (route) => {
    sent.push(campaignOf(route));
    if (sent.length === 1) {
      await gate;
      return route.abort('connectionreset');
    }
    return json({ results: ['harbour.jpg', 'dusk.jpg'].map((name, i) => ({ filename: name, success: true, attachmentId: i + 1, url: `https://example.com/${name}` })) }, 201)(route);
  });
  await page.route('**/wp-json/mullion-gallery/v1/campaigns/*/media/batch', async (route) => {
    const body = route.request().postDataJSON() as { items?: Array<Record<string, unknown>> };
    await json({ added: (body.items ?? []).map((item, i) => ({ id: `n${i}`, ...item })), failed: [] }, 201)(route);
  });
  await page.getByRole('tab', { name: 'Media' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add Media' });

  await page.getByRole('button', { name: 'Add Media' }).click();
  await chooseFiles(page, dialog, ['harbour.jpg', 'dusk.jpg']);
  await dialog.getByRole('button', { name: 'Upload 2 files' }).click();
  await expect.poll(() => sent.length).toBe(1);
  await dialog.getByRole('button', { name: 'Close', exact: true }).last().click();
  await expect(dialog).toBeHidden();

  await page.getByRole('combobox', { name: 'Campaign' }).click();
  await page.getByRole('option', { name: 'Old town (acme)' }).click();
  await page.getByRole('button', { name: 'Add Media' }).click();
  await expect(dialog.getByText('harbour.jpg')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Close', exact: true }).last().click();

  release();
  const toast = page.locator('.mullion-toast', { hasText: 'The connection dropped before the upload finished.' });
  await toast.getByRole('button', { name: 'Open' }).click();
  await dialog.getByRole('button', { name: 'Retry 2 files' }).click();
  await expect(dialog).toBeHidden();
  expect(sent).toEqual(['101', '101']);
  // "Open" showed the campaign the list was for; the open dialog hid the tab behind it until now.
  await expect(page.getByRole('combobox', { name: 'Campaign' })).toHaveText(/Harbour at dusk/);
});

// [P81-B] The carried row "wp-admin Spaces": a space was chosen only by clicking its bare row, which the keyboard
// could not reach, and the chosen row was Mantine's blue ground. Each name is now a button, and the chosen row takes
// the selected-row rail in `primary-stroke` with its name in `primary-text`, on an unchanged ground.
test('a space is chosen from the keyboard, and the chosen row takes the selected-row rail', async ({ page }) => {
  const space = (id: number, name: string, isDefault = false) => ({
    id, slug: name.toLowerCase().replace(/\s+/g, '-'), name, isolationMode: 'open', isDefault, archived: false,
    grantCount: 0, effectiveLevel: 'owner', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
  });
  await page.route('**/wp-json/mullion-gallery/v1/spaces**', json([space(1, 'Default', true), space(2, 'Harbour'), space(3, 'Old town')]));
  await openAdminPanel(page);
  await page.getByRole('button', { name: 'Manage spaces' }).click();
  const dialog = page.getByRole('dialog', { name: /Manage spaces/ });
  const harbour = dialog.getByRole('button', { name: 'Harbour', exact: true });
  await expect(harbour).toBeVisible();
  const row = harbour.locator('xpath=ancestor::tr[1]');
  const groundBefore = await row.evaluate((tr) => getComputedStyle(tr).backgroundColor);

  // The tab, its panel (a tab stop), the Include archived switch, then each space's name in turn.
  await dialog.getByRole('tab', { name: 'Spaces' }).focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('switch', { name: 'Include archived' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Default', exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(harbour).toBeFocused();
  const { reach, cut } = await ringCut(harbour);
  expect(reach, 'the ring was found').toBeGreaterThan(0);
  expect(cut, 'the ring is whole').toEqual([]);
  // Designer, 2026-11-05: padded 2px all round so the ring clears the glyphs, and pulled back so the name stays put.
  const name = await harbour.evaluate((button) => {
    const cs = getComputedStyle(button);
    const range = document.createRange();
    range.selectNodeContents(button);
    const cell = button.closest('td')!;
    const ccs = getComputedStyle(cell);
    return {
      padding: `${cs.paddingTop} ${cs.paddingLeft}`,
      textLeft: range.getBoundingClientRect().left,
      cellStart: cell.getBoundingClientRect().left + parseFloat(ccs.borderLeftWidth) + parseFloat(ccs.paddingLeft),
    };
  });
  expect(name.padding).toBe('2px 2px');
  expect(Math.abs(name.textLeft - name.cellStart), 'the name starts where the cell\'s content does').toBeLessThan(1);

  await expect(dialog.getByRole('tab', { name: 'Settings' })).toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.press('Enter');
  await expect(harbour).toHaveAttribute('aria-current', 'true');
  // Designer, 2026-11-05: on the chosen row with its name focused, the ring and the rail both show (rule 4). The
  // ring's core stops short of the rail; its halo, 6px out, still meets the rail's inner half pixel (the letter).
  const clearance = await harbour.evaluate((button) => {
    const cs = getComputedStyle(button);
    const core = parseFloat(cs.outlineOffset) + parseFloat(cs.outlineWidth);
    const cell = button.closest('td')!;
    const railEnd = cell.getBoundingClientRect().left + parseFloat(getComputedStyle(cell).borderLeftWidth) + 3;
    return button.getBoundingClientRect().left - core - railEnd;
  });
  expect(clearance, 'the ring\'s core clears the rail').toBeGreaterThanOrEqual(0);
  await expect(dialog.getByRole('tab', { name: 'Settings' })).not.toHaveAttribute('aria-disabled', 'true');

  const drawn = await row.evaluate((tr) => {
    const probe = (token: string) => {
      const span = document.createElement('span');
      span.style.color = `var(${token})`;
      tr.appendChild(span);
      const color = getComputedStyle(span).color;
      span.remove();
      return color;
    };
    const name = tr.querySelector('button')!;
    return {
      rail: getComputedStyle(tr.querySelector('td')!).boxShadow,
      stroke: probe('--mullion-color-primary-stroke'),
      name: getComputedStyle(name).color,
      primaryText: probe('--mullion-primary-text'),
      ground: getComputedStyle(tr).backgroundColor,
    };
  });
  expect(drawn.rail, 'a 3px rail in primary-stroke').toBe(`${drawn.stroke} 3px 0px 0px 0px inset`);
  expect(drawn.name, 'the name in primary-text').toBe(drawn.primaryText);
  expect(drawn.ground, 'the ground is the row\'s own').toBe(groundBefore);
});

// [P81-B] Designer, 2026-11-05: Archive was a red bin, and nothing could undo it. An archived space is now listed under
// "Include archived" with a Restore, which brings it back as a space that can be chosen.
test('an archived space is listed under Include archived, and restoring it brings it back', async ({ page }) => {
  const space = (id: number, name: string, isDefault = false) => ({
    id, slug: name.toLowerCase().replace(/\s+/g, '-'), name, isolationMode: 'open', isDefault, archived: false,
    grantCount: 0, effectiveLevel: 'owner', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
  });
  const spaces = [space(1, 'Default', true), space(2, 'Harbour'), space(3, 'Old town')];
  await page.route('**/wp-json/mullion-gallery/v1/spaces**', async (route) => {
    const url = new URL(route.request().url());
    const method = route.request().method();
    const restore = /\/spaces\/(\d+)\/restore$/.exec(url.pathname);
    const item = /\/spaces\/(\d+)$/.exec(url.pathname);
    if (method === 'POST' && restore) {
      spaces.find((s) => s.id === Number(restore[1]))!.archived = false;
      return json(spaces.find((s) => s.id === Number(restore[1])))(route);
    }
    if (method === 'DELETE' && item) {
      spaces.find((s) => s.id === Number(item[1]))!.archived = true;
      return json({ deleted: true, archived: true })(route);
    }
    const all = url.searchParams.get('include_archived') === '1';
    return json(spaces.filter((s) => all || !s.archived))(route);
  });
  await openAdminPanel(page);
  await page.getByRole('button', { name: 'Manage spaces' }).click();
  const dialog = page.getByRole('dialog', { name: /Manage spaces/ });
  await dialog.getByRole('button', { name: 'Archive Harbour' }).click();
  await expect(dialog.getByRole('button', { name: 'Harbour', exact: true })).toHaveCount(0);

  await dialog.getByRole('switch', { name: 'Include archived' }).click();
  const archived = dialog.getByRole('row').filter({ hasText: 'harbour' });
  await expect(archived).toContainText('Archived');
  await archived.getByRole('button', { name: 'Restore Harbour' }).click();
  await expect(dialog.getByRole('button', { name: 'Harbour', exact: true }), 'chosen like any space again').toBeVisible();
  await expect(dialog.getByRole('row').filter({ hasText: 'harbour' })).not.toContainText('Archived');
});

// [P81-B] On a phone, New Campaign and Import sit in the Actions menu, disabled while every space is shown, with no
// reason given there: the desktop's "Pick a space first" line was not in the menu. A note above them says why.
test('on a phone, the Actions menu says why New Campaign is off', async ({ page }) => {
  await openAdminPanel(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Actions menu' }).click();
  const menu = page.getByRole('menu');
  await expect(menu.getByText('Pick a space first')).toBeVisible();
  const create = menu.getByRole('menuitem', { name: 'New Campaign' });
  await expect(create).toHaveAttribute('aria-disabled', 'true');
  await expect(create).toHaveAccessibleDescription('Pick a space first');
});

// [P81-B] Designer, 2026-11-08 (`designer-answers-emoji-built-2026-11-08.md`), on the Access tab: the CAMPAIGN source
// badge stretched across its cell, as a column stack's child, while VIEWER beside it sized to its word.
test('the Access tab\'s badges size to their word', async ({ page }) => {
  const grant = {
    userId: 7, access_level: 'viewer', source: 'campaign', campaignId: '101', grantedAt: '2026-11-01T10:00:00Z',
    user: { displayName: 'Dana Reyes', email: 'dana@example.com', login: 'dana' },
  };
  await page.route('**/wp-json/mullion-gallery/v1/campaigns/101/access**', json({ items: [grant], total: 1, page: 1, per_page: 50, total_pages: 1 }));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns/101/access-requests**', json([]));
  await openAdminPanel(page);
  await page.getByRole('tab', { name: 'Access' }).click();
  const row = page.getByRole('row').filter({ hasText: 'Dana Reyes' });
  await expect(row).toBeVisible();
  for (const word of ['Campaign', 'Viewer']) {
    const badge = row.locator('.mullion-badge').filter({ hasText: word }).first();
    const fit = await badge.evaluate((el) => {
      // The visible word only: the badge also carries a visually hidden description for a screen reader.
      let content = 0;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (node.parentElement?.closest('.mullion-visually-hidden') || !node.textContent?.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        content += range.getBoundingClientRect().width;
      }
      const cs = getComputedStyle(el);
      return { box: el.getBoundingClientRect().width, need: content + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth) };
    });
    expect(fit.box, `${word}: ${Math.round(fit.box)}px for ${Math.round(fit.need)}px of word`).toBeLessThanOrEqual(fit.need + 2);
  }
  await expect(page.getByText('Total users:').locator('..')).toHaveText(/Total users:\s*1$/);
});
