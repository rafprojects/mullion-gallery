/**
 * P81-B: the Settings panel, measured in a browser.
 *
 * The panel was reported cut off on its right by about 20px (2026-09-14), under
 * Mantine. It moved to the framework drawer in P81-A; these tests hold that
 * nothing in it passes its content box on any tab, at two widths, with every
 * section open. They also drive the unit field, which became a part of the
 * framework's number field here, by keyboard and by its scrub label.
 */

import { test, expect, type Locator, type Page } from '@playwright/test';

async function admin(page: Page) {
  await page.addInitScript(() => {
    const g = window as Window & { __MULLION_AUTH_PROVIDER__?: string; __MULLION_API_BASE__?: string; __MULLION_CONFIG__?: Record<string, unknown> };
    g.__MULLION_AUTH_PROVIDER__ = 'wp-jwt';
    g.__MULLION_API_BASE__ = 'http://127.0.0.1:5173';
    g.__MULLION_CONFIG__ = { enableJwt: true, restNonce: 'test-nonce' };
    localStorage.setItem('mullion_access_token', 'fake-token');
    localStorage.setItem('mullion_user', JSON.stringify({ id: '1', email: 'admin@example.com', role: 'admin' }));
  });
  const json = (body: unknown) => (route: { fulfill: (r: { status: number; contentType: string; body: string }) => Promise<void> }) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  await page.route('**/wp-json/jwt-auth/v1/token/validate', json({}));
  await page.route('**/wp-json/mullion-gallery/v1/permissions', json({ campaignIds: [], isAdmin: true }));
  await page.route('**/wp-json/mullion-gallery/v1/settings', json({ theme: 'default-dark', authBarDisplayMode: 'floating', advancedSettingsEnabled: true }));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns**', json({ items: [] }));
}

async function openSettings(page: Page): Promise<Locator> {
  await page.goto('/');
  await page.getByRole('button', { name: 'Admin menu' }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  const dialog = page.getByRole('dialog', { name: /^Settings/ });
  await expect(dialog.getByRole('tab', { name: 'Appearance' })).toBeVisible();
  return dialog;
}

/**
 * Open each section of the visible tab in turn, from inside the page, and call `check` after each.
 * Some tabs allow one open section at a time, so opening them all at once would leave only the last.
 */
async function eachSection(dialog: Locator, check: (section: string) => Promise<void>) {
  const headers = '[role="tabpanel"]:not([hidden]) .mullion-accordion-header button';
  const count = await dialog.locator(headers).count();
  for (let i = 0; i < count; i += 1) {
    // [P81-B] Read afresh each time: under a full run's load the panel can re-render between the count and the read,
    // which once left an index past the end (2026-11-08).
    const name = await dialog.evaluate((el, [selector, index]) => {
      const button = el.querySelectorAll<HTMLButtonElement>(selector as string)[index as number];
      if (!button) return null;
      if (button.getAttribute('aria-expanded') === 'false') button.click();
      return (button.textContent ?? '').trim();
    }, [headers, i] as const);
    if (name === null) continue;
    await dialog.page().waitForTimeout(250);
    await check(name);
  }
}

async function openSection(dialog: Locator, name: string) {
  const header = dialog.getByRole('button', { name, exact: true });
  if ((await header.getAttribute('aria-expanded')) === 'false') await header.click();
  await expect(header).toHaveAttribute('aria-expanded', 'true');
}

/** Field rows and labels past the dialog's content box, and any sideways scroll inside it. */
function overflow(dialog: Locator) {
  return dialog.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const right = box.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight);
    const past = Array.from(el.querySelectorAll<HTMLElement>('.mullion-field-control, .mullion-field-label'))
      .filter((node) => node.getClientRects().length > 0 && node.getBoundingClientRect().right > right + 0.5)
      .map((node) => (node.closest('.mullion-field')?.textContent ?? '').trim().slice(0, 40));
    const sideways = Array.from(el.querySelectorAll<HTMLElement>('*'))
      .filter((node) => !node.matches('[role="tablist"]'))
      .filter((node) => ['auto', 'scroll'].includes(getComputedStyle(node).overflowX) && node.scrollWidth > node.clientWidth + 1)
      .map((node) => node.className.toString().slice(0, 40));
    return { inViewport: box.right <= window.innerWidth + 0.5 && box.left >= -0.5, past, sideways };
  });
}

for (const width of [1280, 480]) {
  test(`at ${width}px, nothing in the panel passes its edge on any tab with every section open`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: 900 });
    await admin(page);
    const dialog = await openSettings(page);
    const tabs = (await dialog.getByRole('tab').allTextContents()).map((name) => name.trim());
    expect(tabs.length, 'the panel lists its tabs').toBeGreaterThan(5);
    let sections = 0;
    for (const name of tabs) {
      await dialog.getByRole('tab', { name }).click();
      await eachSection(dialog, async (section) => {
        sections += 1;
        expect(await overflow(dialog), `${name}, ${section}`).toEqual({ inViewport: true, past: [], sideways: [] });
      });
    }
    expect(sections, 'the walk opened the panel\'s sections').toBeGreaterThan(20);
  });
}

test('a unit is chosen from the keyboard, from a list in the drawer\'s own root', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await admin(page);
  const dialog = await openSettings(page);
  await dialog.getByRole('tab', { name: 'Campaign Viewer' }).click();
  await openSection(dialog, 'Open Mode & Sizing');
  const field = dialog.locator('.mullion-field', { hasText: 'Content Max Width' }).filter({ hasNotText: 'Fullscreen' }).first();
  const picker = field.getByRole('combobox', { name: 'Unit' });
  await expect(picker).toHaveText('px');

  await picker.focus();
  await page.keyboard.press('ArrowDown');
  const list = page.getByRole('listbox', { name: 'Unit' });
  await expect(list).toBeVisible();
  const sameRoot = await picker.evaluate((el, listEl) => el.getRootNode() === (listEl as Element).getRootNode(), await list.elementHandle());
  expect(sameRoot, 'the list mounts in its trigger\'s root, so its ARIA references resolve').toBe(true);

  // Under a full run's load, End once came before the list was ready and Enter kept px; wait for the highlight to move.
  await page.keyboard.press('End');
  await expect(list.getByRole('option').last()).toHaveAttribute('data-highlighted', '');
  await page.keyboard.press('Enter');
  await expect(list).toBeHidden();
  await expect(picker).not.toHaveText('px');
  await expect(dialog.getByRole('button', { name: 'Save', exact: true })).toBeEnabled();
});

// [P81-B] Designer, 2026-11-03 (rule 4): one ring at a time. The number takes the field's ring; the unit takes
// its own inset ring, and the field shows that focus is inside it with its primaryStroke border alone.
test('the unit field draws one ring at a time: the row for the number, the unit\'s own for the unit', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await admin(page);
  const dialog = await openSettings(page);
  await dialog.getByRole('tab', { name: 'Campaign Viewer' }).click();
  await openSection(dialog, 'Open Mode & Sizing');
  const field = dialog.locator('.mullion-field', { hasText: 'Content Max Width' }).filter({ hasNotText: 'Fullscreen' }).first();
  const input = field.getByRole('textbox');
  const picker = field.getByRole('combobox', { name: 'Unit' });
  const rings = () => field.evaluate((el) => {
    const row = el.querySelector<HTMLElement>('.mullion-field-control')!;
    const unit = el.querySelector<HTMLElement>('.mullion-field-unit-picker')!;
    const probe = document.createElement('span');
    probe.style.color = 'var(--mullion-color-primary-stroke)';
    row.appendChild(probe);
    const stroke = getComputedStyle(probe).color;
    probe.remove();
    const drawn = (node: HTMLElement) => {
      const cs = getComputedStyle(node);
      return cs.outlineStyle !== 'none' || cs.boxShadow !== 'none';
    };
    return { row: drawn(row), unit: drawn(unit), border: getComputedStyle(row).borderTopColor === stroke };
  });

  await input.focus();
  await page.keyboard.press('Tab');
  await expect(picker).toBeFocused();
  expect(await rings(), 'the unit has focus').toEqual({ row: false, unit: true, border: true });

  await page.keyboard.press('Shift+Tab');
  await expect(input).toBeFocused();
  expect(await rings(), 'the number has focus').toEqual({ row: true, unit: false, border: true });
});

// [P81-B] Designer, 2026-11-03: within a panel every number label drags or none does. Typography drags on all of
// its number labels; every other Settings section on none, the viewer's width fields included.
test('no Settings section outside Typography drags its number labels', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await admin(page);
  const dialog = await openSettings(page);
  const tabs = (await dialog.getByRole('tab').allTextContents()).map((name) => name.trim()).filter((name) => name !== 'Typography');
  let numbers = 0;
  for (const name of tabs) {
    await dialog.getByRole('tab', { name }).click();
    await eachSection(dialog, async (section) => {
      const found = await dialog.evaluate((el) => ({
        numbers: el.querySelectorAll('[role="tabpanel"]:not([hidden]) .mullion-field [aria-roledescription="Number field"]').length,
        dragging: Array.from(el.querySelectorAll('[role="tabpanel"]:not([hidden]) .mullion-field-label-scrub')).map((l) => l.textContent?.trim()),
      }));
      numbers = Math.max(numbers, found.numbers);
      expect(found.dragging, `${name}, ${section}`).toEqual([]);
    });
  }
  expect(numbers, 'the walk met number fields').toBeGreaterThan(0);
});

// [P81-B] The info buttons' texts were English in every language: they lived outside the string catalogue. Each is
// now a `set_tip_` entry, so a locale's translation, injected by WordPress as for every string, reaches the button.
test('a setting\'s info button reads its text in the site\'s language', async ({ page }) => {
  const german = 'Maximale Dateigröße (MB) für einen einzelnen Medien-Upload.';
  await page.addInitScript((text) => {
    (window as Window & { __MULLION_I18N__?: unknown }).__MULLION_I18N__ = { locale: 'de_DE', strings: { set_tip_uploadMaxSizeMb: text } };
  }, german);
  await admin(page);
  await page.route('**/wp-json/mullion-gallery/v1/permissions', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ campaignIds: [], isAdmin: true, isSystemAdmin: true }) }));
  const dialog = await openSettings(page);
  await dialog.getByRole('tab', { name: 'System & Admin' }).click();
  await openSection(dialog, 'Upload / Media');
  await expect(dialog.getByRole('button', { name: german })).toBeVisible();
});

// [P81-B] Designer, 2026-11-06: the settings that lost their info buttons in April get their explanation back where
// the label leaves a question. In Card Internals the explanation is a visible description, as its neighbours'
// are, and the four sliders had no accessible name either: their labels were text beside them, tied to nothing.
test('the card opacity sliders are named by their labels and say what they do', async ({ page }) => {
  await admin(page);
  const dialog = await openSettings(page);
  await dialog.getByRole('tab', { name: 'Cards' }).click();
  await openSection(dialog, 'Card Internals');
  for (const [name, says] of [
    ['Locked Card Opacity', /no access to its campaign/],
    ['Gradient Start Opacity', /top of the thumbnail/],
    ['Gradient End Opacity', /bottom of the thumbnail/],
    ['Page Transition Opacity', /slides to another page/],
  ] as const) {
    const slider = dialog.getByRole('slider', { name });
    await expect(slider, name).toHaveCount(1);
    await expect(slider).toHaveAccessibleDescription(says);
    const description = (await slider.getAttribute('aria-describedby'))!;
    await expect(dialog.locator(`[id="${description}"]`), `${name}'s description is on screen`).toBeVisible();
  }
});

// [P81-B] Designer, 2026-11-06: eight settings nothing read are removed. Each was saved and offered, and changed
// nothing, which teaches a site owner to distrust the panel. Every section of both tabs is opened and searched.
test('the eight settings that did nothing are gone from the panel', async ({ page }) => {
  await admin(page);
  const dialog = await openSettings(page);
  const gone: Record<string, string[]> = {
    'Campaign Viewer': ['Cover Mobile Ratio', 'Cover Tablet Ratio', 'Close Button Size (px)', 'Close Button Background', 'Description Line Height', 'Mobile Breakpoint (px)'],
    Appearance: ['Auth Bar Backdrop Blur (px)', 'Auth Bar Mobile Breakpoint (px)'],
  };
  for (const [tab, labels] of Object.entries(gone)) {
    await dialog.getByRole('tab', { name: tab }).click();
    let sections = 0;
    await eachSection(dialog, async () => {
      sections += 1;
      for (const label of labels) await expect(dialog.getByText(label, { exact: true }), `${tab}: ${label}`).toHaveCount(0);
    });
    expect(sections, `${tab} has sections to open`).toBeGreaterThan(1);
  }
});

// [P81-G] One value the panel does not know (a newer version's option) used to fail its read of the whole gallery
// config, which it replaced with the defaults; the next save then wrote those over the stored config. A save of an
// unrelated change now sends the stored config back as it was, less only the value it cannot read.
test('a save keeps the stored gallery config when one value in it is unknown', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await admin(page);
  const galleryConfig = {
    mode: 'per-type',
    breakpoints: {
      desktop: {
        image: { adapterId: 'masonry', common: { viewportBgType: 'pattern', sectionPadding: 40 } },
        video: { adapterId: 'justified' },
      },
    },
  };
  let saved: Record<string, unknown> | null = null;
  await page.route('**/wp-json/mullion-gallery/v1/settings', async (route) => {
    const request = route.request();
    if (request.method() !== 'GET') {
      saved = request.postDataJSON() as Record<string, unknown>;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(saved) });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ theme: 'default-dark', authBarDisplayMode: 'floating', galleryConfig }) });
  });

  const dialog = await openSettings(page);
  const toggle = dialog.getByRole('switch').first();
  await toggle.click();
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect.poll(() => saved).not.toBeNull();

  const sent = (saved as unknown as { galleryConfig: typeof galleryConfig }).galleryConfig;
  expect(sent.breakpoints.desktop.image.adapterId).toBe('masonry');
  expect(sent.breakpoints.desktop.image.common.sectionPadding).toBe(40);
  expect(sent.breakpoints.desktop.video.adapterId).toBe('justified');
});

// [P81-B] Found by the dev-site runbook run (2026-11-08): the panel raised its "Unsaved settings found" question as
// soon as it was asked to open, two frames before its drawer opened, so the drawer became the top of the modal stack
// and made the question inert, under it. Neither Restore nor Discard could be used. The question now comes first.
test('the restore question over a reopened Settings panel can be answered', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await admin(page);
  let dialog = await openSettings(page);
  const items = dialog.getByRole('textbox', { name: 'Items Per Page' });
  await items.fill((await items.inputValue()) === '12' ? '13' : '12');
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
  // A later visit: the panel reads its draft when it mounts.
  await page.reload();

  await page.getByRole('button', { name: 'Admin menu' }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  dialog = page.getByRole('dialog', { name: /^Settings/ });
  const asked = page.getByRole('dialog', { name: 'Unsaved settings found' });
  await expect(asked).toBeVisible();
  await expect(dialog).toHaveCount(0);
  await asked.getByRole('button', { name: 'Discard' }).click({ timeout: 5_000 });
  await expect(asked).toBeHidden();
  await expect(dialog).toBeVisible();
  await expect(page.locator('.mullion-toast').filter({ hasText: 'Unsaved settings discarded.' })).toHaveCount(1);
});

// [P81-B] Designer, 2026-11-08 (`designer-answers-runbook-2026-11-08.md`): once a change brings in Reset, the header
// no longer fits a phone's row; the title went behind Cancel and the close half off the screen. It becomes two rows,
// by measured width: the title, its badge and the close on the first, the actions on the second, at the end.
for (const width of [390, 1280]) {
  test(`at ${width}px with a change made, the header ${width === 390 ? 'takes two rows' : 'keeps one row'}, hiding nothing`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await admin(page);
    const dialog = await openSettings(page);
    const items = dialog.getByRole('textbox', { name: 'Items Per Page' });
    await items.fill((await items.inputValue()) === '12' ? '13' : '12');
    const reset = dialog.getByRole('button', { name: 'Reset' });
    await expect(reset).toBeVisible();
    // Measured once the drawer has finished sliding in: under a full run's load it can still be on its way.
    await dialog.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)));
    const box = async (name: string) => (await dialog.getByRole('button', { name, exact: true }).boundingBox())!;
    const [cancel, save, close] = [await box('Cancel'), await box('Save'), await box('Close')];
    const title = (await dialog.locator('.mullion-overlay-title').boundingBox())!;
    const natural = await dialog.locator('.mullion-overlay-title').evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getBoundingClientRect().width;
    });
    expect(close.x + close.width, 'the close on the screen').toBeLessThanOrEqual(width);
    expect(title.width, 'the title is not squeezed').toBeGreaterThanOrEqual(natural - 1);
    expect(save.x, 'Save last').toBeGreaterThan(cancel.x);
    if (width === 390) {
      expect(cancel.y, 'the actions on a second row').toBeGreaterThanOrEqual(title.y + title.height - 1);
      expect(Math.abs(close.y + close.height / 2 - (title.y + title.height / 2)), 'the close on the title\'s row').toBeLessThan(12);
    } else {
      expect(Math.abs(cancel.y + cancel.height / 2 - (title.y + title.height / 2)), 'one row').toBeLessThan(12);
    }
  });
}
