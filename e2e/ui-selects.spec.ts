/**
 * P80-B: the select family, proved where the constraint is observable.
 *
 * The unit suite can say which node a listbox was portaled into. It cannot
 * say whether a keyboard user can actually operate the control in the shipped
 * configuration, and that is the whole question here: every Mantine dropdown
 * in the product is keyboard-inoperable today because the default portal mode
 * puts the popup in a second shadow root, where the trigger's `aria-controls`
 * and `aria-activedescendant` name nothing. This suite runs against that same
 * default, inside the gallery shadow root, and drives the controls with keys.
 *
 * The fixture is `src/ui/showcase/mount.tsx` with `?selects=1`, opt-in for the
 * same reason the overlays are: every existing URL renders what it rendered
 * before, so the `ui-showcase` and `theme-qa` baselines are untouched.
 */

import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const ROOT_MARKUP = '<div id="root"></div>';
const SHOWCASE =
  '<div id="showcase"></div>\n    <script type="module" src="/src/ui/showcase/mount.tsx"></script>';

type Mount = 'shadow' | 'light';

async function serveShowcase(page: Page) {
  await page.route('**/ui-showcase*', async (route) => {
    const origin = new URL(route.request().url()).origin;
    // Playwright reuses keep-alive sockets, and one the dev server has just closed resets (P80-F).
    const index = await (await route.fetch({ url: `${origin}/`, maxRetries: 2 })).text();
    if (!index.includes(ROOT_MARKUP)) {
      throw new Error(`dev index page no longer contains ${ROOT_MARKUP}; update the showcase fixture`);
    }
    await route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: index.replace(ROOT_MARKUP, SHOWCASE),
    });
  });
}

async function open(
  page: Page,
  { mount = 'shadow', theme = 'default-dark', host = '' }: { mount?: Mount; theme?: string; host?: string } = {},
) {
  await serveShowcase(page);
  const hostParam = host ? `&host=${host}` : '';
  await page.goto(`/ui-showcase?selects=1&mount=${mount}&chrome=lock&theme=${theme}${hostParam}`);
  await page.locator('[data-testid="inline-selects"]').waitFor();
}

/** The inline set lives in the scope under test; Playwright pierces open shadow roots. */
const inline = (page: Page, id: string) => page.locator(`[data-testid="inline-${id}"]`);

/**
 * Warm the dev server. The first request for this fixture compiles the whole
 * module graph, which outruns a 30s test timeout on a cold start; the overlay
 * suite pays the same cost the same way.
 */
test.beforeAll(async ({ browser }) => {
  test.setTimeout(180_000);
  const page = await browser.newPage();
  try {
    await open(page);
  } finally {
    await page.close();
  }
});

// ---------------------------------------------------------------------------
// The binding constraint
// ---------------------------------------------------------------------------

test.describe('the listbox stays in its trigger’s root', () => {
  for (const mount of ['shadow', 'light'] as const) {
    test(`on the ${mount} mount, the popup and the trigger share a root`, async ({ page }) => {
      await open(page, { mount });
      await inline(page, 'select-trigger').click();
      await page.getByRole('listbox').waitFor();

      const result = await page.evaluate(() => {
        function walk(node: Document | ShadowRoot, selector: string): Element | null {
          const hit = node.querySelector(selector);
          if (hit) return hit;
          for (const el of Array.from(node.querySelectorAll('*'))) {
            if (el.shadowRoot) {
              const nested = walk(el.shadowRoot, selector);
              if (nested) return nested;
            }
          }
          return null;
        }
        const trigger = walk(document, '[data-testid="inline-select-trigger"]');
        const list = walk(document, '[role="listbox"]');
        if (!trigger || !list) return { found: false };
        const id = trigger.getAttribute('aria-controls');
        const root = trigger.getRootNode() as Document | ShadowRoot;
        return {
          found: true,
          sameRoot: list.getRootNode() === root,
          controls: id,
          // The decisive one: does the ID reference resolve where the
          // accessibility tree will look for it?
          resolves: id ? root.getElementById(id) !== null : false,
          // And it must NOT be in the overlay root, which is where every other
          // popup in the framework goes.
          inOverlayRoot: !!(list.getRootNode() as ShadowRoot).host?.hasAttribute?.(
            'data-mullion-overlay-root',
          ),
        };
      });

      expect(result.found, 'fixture did not render').toBe(true);
      expect(result.sameRoot, 'the listbox is in a different root from its trigger').toBe(true);
      expect(result.controls, 'the trigger does not name its listbox').toBeTruthy();
      expect(result.resolves, 'aria-controls names an id that does not resolve in the trigger’s root').toBe(true);
      expect(result.inOverlayRoot, 'the listbox was portaled into the overlay root').toBe(false);
    });
  }

  test('a searchable field’s active option resolves the same way', async ({ page }) => {
    await open(page);
    await inline(page, 'select-search').click();
    await page.getByRole('listbox').waitFor();
    await page.keyboard.press('ArrowDown');

    const result = await page.evaluate(() => {
      function walk(node: Document | ShadowRoot, selector: string): Element | null {
        const hit = node.querySelector(selector);
        if (hit) return hit;
        for (const el of Array.from(node.querySelectorAll('*'))) {
          if (el.shadowRoot) {
            const nested = walk(el.shadowRoot, selector);
            if (nested) return nested;
          }
        }
        return null;
      }
      const input = walk(document, '[data-testid="inline-select-search"]');
      if (!input) return { found: false };
      const active = input.getAttribute('aria-activedescendant');
      const root = input.getRootNode() as Document | ShadowRoot;
      return { found: true, active, resolves: active ? root.getElementById(active) !== null : false };
    });

    expect(result.found).toBe(true);
    // A combobox with an input navigates by id, not by moving focus. This is
    // the exact wiring the product's dropdowns get wrong.
    expect(result.active, 'no active option is named after ArrowDown').toBeTruthy();
    expect(result.resolves, 'aria-activedescendant names an id in another root').toBe(true);
  });
});

// ---------------------------------------------------------------------------
// The keyboard contract
// ---------------------------------------------------------------------------

test.describe('a keyboard can operate it', () => {
  test('arrow keys move the highlight and Enter commits', async ({ page }) => {
    await open(page);
    const trigger = inline(page, 'select-trigger');
    await trigger.focus();
    await page.keyboard.press('ArrowDown');
    await page.getByRole('listbox').waitFor();

    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');

    await expect(page.getByRole('listbox')).toHaveCount(0);
    await expect(trigger).toContainText(/Administrator|Editor|Viewer/);
    await expect(trigger).toBeFocused();
  });

  test('Escape closes and returns focus across the shadow boundary', async ({ page }) => {
    await open(page);
    const trigger = inline(page, 'select-trigger');
    await trigger.click();
    await page.getByRole('listbox').waitFor();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox')).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test('typing filters a searchable field and Enter picks the match', async ({ page }) => {
    await open(page);
    const input = inline(page, 'select-search');
    await input.click();
    await page.getByRole('listbox').waitFor();
    await input.pressSequentially('georg', { delay: 20 });
    await expect(page.getByRole('option')).toHaveCount(1);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(input).toHaveValue('Georgia');
  });

  test('a tags input adds what was typed', async ({ page }) => {
    await open(page);
    const input = inline(page, 'tags-input');
    await input.click();
    await input.fill('landscape');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Remove landscape' })).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// What it paints
// ---------------------------------------------------------------------------

test.describe('the painted result', () => {
  /** What the highlighted option paints, next to a resting one: grounds, the rail, and the ring. */
  const optionMarks = (page: Page) =>
    page.locator('.mullion-select-item[data-highlighted]').evaluate((row) => {
      const resting = Array.from(row.parentElement?.children ?? []).find(
        (r) => r !== row && !r.hasAttribute('data-highlighted'),
      );
      const rail = getComputedStyle(row, '::before');
      return {
        highlightedGround: getComputedStyle(row).backgroundColor,
        restingGround: resting ? getComputedStyle(resting).backgroundColor : null,
        rail: rail.content !== 'none' ? rail.width : null,
        railColor: rail.backgroundColor,
        ring: /inset/.test(getComputedStyle(row).boxShadow),
      };
    });

  /*
   * One mark per input mode (P80-G): the pointer gets the rail and a focused
   * option gets the inset ring, because the rail covers the ring's inner halo.
   * Only a plain Select focuses its options; a searchable field keeps focus in
   * its input, so its rail is the only keyboard mark it has and must stay.
   */
  /*
   * [P81-A] One ring, on the field. The trigger and the search input carried
   * the inset marker, and focus.css loads after the field sheet, so each drew
   * a second ring inside the field's own.
   */
  for (const id of ['select-trigger', 'select-search'] as const) {
    test(`a focused ${id === 'select-trigger' ? 'select' : 'search field'} draws one ring, on its field`, async ({
      page,
    }) => {
      await open(page);
      await page.keyboard.press('Shift');
      await inline(page, id).focus();
      const rings = await inline(page, id).evaluate((el) => {
        const row = el.closest('.mullion-field-control')!;
        return {
          own: getComputedStyle(el).boxShadow,
          ownOutline: getComputedStyle(el).outlineStyle,
          row: getComputedStyle(row).outlineStyle,
        };
      });
      expect(rings.own, 'the control drew a ring of its own inside the field').toBe('none');
      expect(rings.ownOutline).toBe('none');
      expect(rings.row, 'the field lost its ring').toBe('solid');
    });
  }

  for (const id of ['select-trigger', 'select-search'] as const) {
    test(`the ${id === 'select-trigger' ? 'select' : 'search field'}’s list lines up with its field, border and all`, async ({
      page,
    }) => {
      // [P81-A] Anchored to the control inside the row's border, the list was 2px narrower than the
      // field, and the fields under it showed a sliver of edge at its left.
      await open(page);
      await inline(page, id).click();
      await page.getByRole('listbox').waitFor();
      const edges = await inline(page, id).evaluate((el) => {
        const row = el.closest('.mullion-field-control')!.getBoundingClientRect();
        // The positioner, not the popup, which opens from 98% scale and would measure mid-transition.
        const root = el.getRootNode() as Document | ShadowRoot;
        const popup = root.querySelector('[role="listbox"]')!.closest('.mullion-overlay-positioner')!.getBoundingClientRect();
        return { rowLeft: Math.round(row.left), popupLeft: Math.round(popup.left), rowWidth: Math.round(row.width), popupWidth: Math.round(popup.width) };
      });
      expect(edges.popupLeft).toBe(edges.rowLeft);
      expect(edges.popupWidth).toBeGreaterThanOrEqual(edges.rowWidth);
    });
  }

  test('a list too wide for the space to its right keeps the field’s right edge instead', async ({ page }) => {
    // [P81-A] Designer, 2026-10-27: lists grow right from the field's left edge, and flip at the viewport.
    await open(page);
    const trigger = inline(page, 'select-trigger');
    await trigger.evaluate((el) => {
      const field = el.closest('.mullion-field') as HTMLElement;
      Object.assign(field.style, { position: 'fixed', top: '120px', right: '16px', width: '120px' });
    });
    await trigger.click();
    await page.getByRole('listbox').waitFor();
    const edges = await trigger.evaluate((el) => {
      const row = el.closest('.mullion-field-control')!.getBoundingClientRect();
      const root = el.getRootNode() as Document | ShadowRoot;
      const popup = root.querySelector('[role="listbox"]')!.closest('.mullion-overlay-positioner')!.getBoundingClientRect();
      return { rowRight: Math.round(row.right), popupRight: Math.round(popup.right), rowWidth: row.width, popupWidth: popup.width, vw: innerWidth };
    });
    expect(edges.popupWidth, 'the list did not grow past the narrow field').toBeGreaterThan(edges.rowWidth);
    expect(edges.popupRight).toBe(edges.rowRight);
    expect(edges.popupRight).toBeLessThanOrEqual(edges.vw);
  });

  test('a select’s chevron is drawn at its own width, and its clear button keeps 24px', async ({ page }) => {
    // [P81-A] Designer, 2026-10-27: the whole field opens the list, so the chevron is a picture of
    // what the field does, not a target. The clear button is the only pointer route to clearing.
    await open(page);
    const widths = await inline(page, 'select-small').evaluate((el) => {
      const row = el.closest('.mullion-field-control')!;
      const icon = row.querySelector('.mullion-select-icon')!.getBoundingClientRect();
      const clear = row.querySelector('.mullion-select-clear')!.getBoundingClientRect();
      const font = parseFloat(getComputedStyle(row.querySelector('.mullion-select-icon')!).fontSize);
      return { icon: icon.width, clear: clear.width, clearHeight: clear.height, font };
    });
    expect(widths.icon, 'the chevron area').toBeCloseTo(widths.font * 1.5, 1);
    expect(widths.icon).toBeLessThan(24);
    expect(widths.clear, 'the clear button').toBeGreaterThanOrEqual(24);
  });

  test('a chosen option lines up with the others', async ({ page }) => {
    // [P81-A] Base UI unmounts the check on every row but the chosen one, and a rule that read that
    // as "no check column" moved every other row's text 26px left.
    await open(page);
    const trigger = inline(page, 'select-trigger');
    await trigger.click();
    await page.getByRole('option').nth(1).click();
    await trigger.click();
    await page.getByRole('listbox').waitFor();
    const lefts = await page
      .locator('.mullion-select-item-text')
      .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)));
    expect(lefts.length).toBeGreaterThan(1);
    expect(new Set(lefts).size, `option text starts at ${lefts.join(', ')}`).toBe(1);
  });

  test('a plain Select option under the pointer takes the rail, no ring, and moves no ground', async ({
    page,
  }) => {
    await open(page);
    await inline(page, 'select-trigger').click();
    const option = page.getByRole('option', { name: 'Editor' });
    await option.hover();
    await expect(option).toHaveAttribute('data-highlighted', '');
    const marks = await optionMarks(page);
    expect(marks.highlightedGround).toBe(marks.restingGround);
    expect(marks.rail).toBe('3px');
    expect(marks.railColor).not.toBe('rgba(0, 0, 0, 0)');
    expect(marks.ring, 'a pointer highlight painted the keyboard ring').toBe(false);
  });

  test('a plain Select option under the keyboard takes the ring and no rail', async ({ page }) => {
    await open(page);
    await inline(page, 'select-trigger').focus();
    await page.keyboard.press('ArrowDown');
    await page.getByRole('listbox').waitFor();
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(150);
    const marks = await optionMarks(page);
    expect(marks.highlightedGround).toBe(marks.restingGround);
    // A keyboard move focuses the option for real, so the inset ring paints.
    expect(marks.ring, 'the focused option has no ring').toBe(true);
    expect(marks.rail, 'the rail still paints under keyboard focus, over the ring\'s halo').toBeNull();
  });

  test('a searchable field keeps the rail under the keyboard, because its options never take focus', async ({
    page,
  }) => {
    await open(page);
    await inline(page, 'select-search').focus();
    await page.keyboard.press('ArrowDown');
    await page.getByRole('listbox').waitFor();
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(150);
    await expect(inline(page, 'select-search')).toBeFocused();
    const marks = await optionMarks(page);
    expect(marks.rail, 'the only keyboard mark a searchable option has is gone').toBe('3px');
  });

  /*
   * P80-G, the designer's §6. The popup is never narrower than its field, as
   * wide as its longest label, and capped; past the cap a label wraps. A list
   * you choose from must never cut part of a choice off with an ellipsis.
   */
  const optionLayout = (page: Page, name: string) =>
    page.getByRole('option', { name }).evaluate((row) => {
      const text = row.querySelector('.mullion-select-item-text') as HTMLElement;
      const check = row.querySelector('.mullion-select-item-indicator svg');
      const lineHeight = parseFloat(getComputedStyle(text).lineHeight) || text.getBoundingClientRect().height;
      const t = text.getBoundingClientRect();
      const popup = row.closest('.mullion-select-popup')!.getBoundingClientRect();
      return {
        lines: Math.round(t.height / lineHeight),
        clipped: text.scrollWidth > text.clientWidth + 1,
        insidePopup: t.right <= popup.right + 0.5,
        popupWidth: popup.width,
        checkMid: check ? check.getBoundingClientRect().top + check.getBoundingClientRect().height / 2 - t.top : null,
        lineHeight,
      };
    });

  test('the popup grows past a narrow field to show its longest label whole', async ({ page }) => {
    await open(page);
    const trigger = inline(page, 'select-trigger');
    const fieldWidth = (await trigger.boundingBox())!.width;
    await trigger.click();
    const admin = await optionLayout(page, 'Administrator');
    expect(admin.clipped, 'the longest label is cut off').toBe(false);
    expect(admin.lines, 'it fits on one line once the popup grows').toBe(1);
    expect(admin.insidePopup).toBe(true);
    expect(admin.popupWidth).toBeGreaterThanOrEqual(fieldWidth - 0.5);
  });

  test('past the cap a label wraps, whole, with its check on the first line', async ({ page }) => {
    // The light mount, so a page style can stand in for a cap the label exceeds.
    await open(page, { mount: 'light' });
    await page.addStyleTag({
      content: '.mullion-select-popup { min-inline-size: 0 !important; max-inline-size: 5.5rem !important; }',
    });
    const trigger = inline(page, 'select-trigger');
    await trigger.click();
    await page.getByRole('option', { name: 'Administrator' }).click();
    await trigger.click();
    const admin = await optionLayout(page, 'Administrator');
    expect(admin.lines, 'the label did not wrap at the cap').toBeGreaterThanOrEqual(2);
    expect(admin.clipped, 'a wrapped label is still cut').toBe(false);
    expect(admin.checkMid, 'the check left the first line').not.toBeNull();
    expect(admin.checkMid!).toBeLessThan(admin.lineHeight);
  });

  test('a selected row is marked by a shape as well as a colour', async ({ page }) => {
    await open(page);
    const trigger = inline(page, 'select-trigger');
    await trigger.click();
    await page.getByRole('option', { name: 'Editor' }).click();
    await trigger.click();

    const selected = page.getByRole('option', { name: 'Editor' });
    await expect(selected).toHaveAttribute('data-selected', '');
    await expect(selected.locator('.mullion-select-item-indicator')).toBeVisible();
  });

  test('the popup survives a hostile host', async ({ page }) => {
    // The P77-B probe: a transformed ancestor, the page scrolled, and a sticky
    // header at z-index 9999. An overlay escapes it by leaving the tree; a
    // listbox may not leave, so this is the case that has to be measured.
    await open(page, { host: 'hostile' });
    await page.mouse.wheel(0, 600);
    const trigger = inline(page, 'select-trigger');
    await trigger.click();
    const list = page.getByRole('listbox');
    await list.waitFor();

    const box = await list.boundingBox();
    expect(box, 'the listbox has no box').not.toBeNull();
    expect(box!.height, 'the listbox is collapsed or clipped to nothing').toBeGreaterThan(20);

    const onTop = await page.evaluate(() => {
      function walk(node: Document | ShadowRoot, selector: string): Element | null {
        const hit = node.querySelector(selector);
        if (hit) return hit;
        for (const el of Array.from(node.querySelectorAll('*'))) {
          if (el.shadowRoot) {
            const nested = walk(el.shadowRoot, selector);
            if (nested) return nested;
          }
        }
        return null;
      }
      const list = walk(document, '[role="listbox"]') as HTMLElement | null;
      if (!list) return { found: false };
      const rect = list.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + Math.min(12, rect.height / 2);
      // `elementsFromPoint` returns shadow hosts, so the popup's own host
      // counts as a hit even across the boundary.
      const stack = document.elementsFromPoint(x, y);
      const reached = stack.some((el) => el === list || el.contains(list) || list.contains(el)
        || (el as HTMLElement).shadowRoot?.contains(list));
      return { found: true, reached, top: stack[0]?.tagName ?? null };
    });

    expect(onTop.found).toBe(true);
    expect(onTop.reached, `something covers the listbox; topmost was ${onTop.top}`).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// The structural axe gate
// ---------------------------------------------------------------------------

test.describe('the axe gate', () => {
  test('an open listbox has valid roles, names and ARIA', async ({ page }) => {
    await open(page, { mount: 'light' });
    await inline(page, 'select-trigger').click();
    await page.getByRole('listbox').waitFor();
    // As every scoped gate does since P80-F: scan after the open transition, and prove the scan reached it.
    await page
      .locator('.mullion-select-popup')
      .evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)));

    const results = await new AxeBuilder({ page })
      .include('[role="listbox"]')
      .analyze();
    const scanned = [...results.passes, ...results.violations].flatMap((r) => r.nodes);
    expect(scanned.some((n) => n.html.includes('role="listbox"')), 'axe never reached the listbox').toBe(true);

    const serious = results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
    expect(
      serious,
      serious.map((v) => `${v.id} (${v.impact}): ${v.help}`).join('\n'),
    ).toHaveLength(0);
  });
});
