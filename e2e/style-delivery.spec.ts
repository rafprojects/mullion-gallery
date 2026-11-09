/**
 * P77-A, rewritten for P79-B: the style-delivery contract, checked against
 * the live page.
 *
 * Since P79-B there is one registration list (`src/appStyles.ts` on top of
 * the framework's `src/ui/styles/uiStyles.ts`), built once per page into a
 * constructable stylesheet that `MullionProvider` adopts into every tree it
 * paints. This spec proves, in the browser, that the list reaches the gallery
 * shadow root, the overlay root and a light-mount document; that the three
 * roots on a page share one parsed sheet object; and that the rules paint,
 * not merely arrive: the drawer's active tab, the Theme select's checked
 * option, a CSS module whose only consumer portals into the overlay root, and
 * the root baseline each tree inherits (P81-D, `rootBaseline` in tokenSheet.ts).
 *
 * Reading note: `root.styleSheets` lists `<style>` and `<link>` sheets only.
 * Adopted sheets live in `root.adoptedStyleSheets`, and a helper that forgets
 * the second list reports every framework rule as missing.
 */

import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';

const STYLES_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'styles');

function compiledSelectors(file: string): string[] {
  const full = path.join(STYLES_DIR, file);
  const css = sass.compileString(readFileSync(full, 'utf8'), { loadPaths: [STYLES_DIR] }).css;
  const out: string[] = [];
  let buf = '';
  for (const ch of css.replace(/\/\*[\s\S]*?\*\//g, '')) {
    if (ch === '{') {
      const prelude = buf.trim();
      if (prelude && !prelude.startsWith('@')) out.push(prelude.replace(/\s+/g, ' '));
      buf = '';
    } else if (ch === '}' || ch === ';') {
      buf = '';
    } else {
      buf += ch;
    }
  }
  return out;
}

const GLOBAL = compiledSelectors('global.scss');

/**
 * [P81-D] What an unstyled element inherits at the top of a tree, against the tokens it should come from. The probe
 * goes into `where`'s tree as its first child; each token is resolved through a probe of its own beside it.
 */
async function baselineIn(page: Page, where: 'gallery' | 'overlay' | 'light') {
  return page.evaluate((which) => {
    const top = which === 'gallery'
      ? document.getElementById('root')?.shadowRoot?.querySelector('[data-mullion-mount]')
      : which === 'overlay'
        ? document.querySelector('[data-mullion-overlay-root]')?.shadowRoot?.querySelector('[data-mullion-portal]')
        : document.querySelector('body > [data-mullion-portal]');
    if (!top) return null;
    const probe = document.createElement('span');
    top.prepend(probe);
    const token = (name: string, property: 'fontFamily' | 'fontSize' | 'lineHeight' | 'color') => {
      const p = document.createElement('span');
      p.style[property] = `var(${name})`;
      top.prepend(p);
      const value = getComputedStyle(p)[property];
      p.remove();
      return value;
    };
    const cs = getComputedStyle(probe);
    const out = {
      got: { fontFamily: cs.fontFamily, fontSize: cs.fontSize, lineHeight: cs.lineHeight, color: cs.color, boxSizing: cs.boxSizing },
      want: {
        fontFamily: token('--mullion-font-family', 'fontFamily'),
        fontSize: token('--mullion-font-size-md', 'fontSize'),
        lineHeight: token('--mullion-line-height-md', 'lineHeight'),
        color: token('--mullion-color-text', 'color'),
        boxSizing: 'border-box',
      },
    };
    probe.remove();
    return out;
  }, where);
}

async function installAdminSession(page: Page) {
  await page.addInitScript(() => {
    const g = window as Window & {
      __MULLION_AUTH_PROVIDER__?: string;
      __MULLION_API_BASE__?: string;
      __MULLION_CONFIG__?: Record<string, unknown>;
    };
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
  // The shipped default: chrome locked to the brand palette. See the
  // theme-qa fixture trap noted in e2e/theme-qa.spec.ts.
  await page.route('**/wp-json/mullion-gallery/v1/settings', json({
    theme: 'default-dark',
    authBarDisplayMode: 'floating',
    settingsDrawerBlurEnabled: false,
    advancedSettingsEnabled: true,
    applyThemeEverywhere: false,
  }));
  await page.route('**/wp-json/mullion-gallery/v1/campaigns**', json({ items: [] }));
  await page.route('**/wp-json/mullion-gallery/v1/spaces', json(ONE_SPACE));
  await page.route('**/wp-json/mullion-gallery/v1/**templates**', json([]));
}

async function openSettingsDrawer(page: Page) {
  await page.getByRole('button', { name: 'Admin menu' }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await expect(page.getByRole('tab', { name: 'Appearance' })).toBeVisible();
}

type Tree = 'document' | 'shadow' | 'overlay';

/** Every selector text reachable from a tree's sheets, element-held and adopted alike, whitespace-normalised. */
async function selectorsIn(page: Page, tree: Tree): Promise<string[]> {
  return page.evaluate((which) => {
    const out: string[] = [];
    const walk = (rules: CSSRuleList) => {
      for (const r of rules) {
        if ('selectorText' in r && typeof r.selectorText === 'string') out.push(r.selectorText.replace(/\s+/g, ' ').trim());
        if ('cssRules' in r) walk((r as CSSGroupingRule).cssRules);
      }
    };
    const root: Document | ShadowRoot | null | undefined = which === 'document'
      ? document
      : which === 'overlay'
        ? document.querySelector('[data-mullion-overlay-root]')?.shadowRoot
        : document.getElementById('root')?.shadowRoot;
    for (const s of [...(root?.styleSheets ?? []), ...(root?.adoptedStyleSheets ?? [])]) {
      try { walk(s.cssRules); } catch { /* cross-origin sheet */ }
    }
    return out;
  }, tree);
}

/**
 * The framework's shared sheet is recognisable by its first rule: the cascade
 * layer statement from src/ui/styles/base.css. Per tree: how many adopted
 * sheets start with it, whether any hand-written `<style data-mullion>` copy
 * survives, and whether the fallback `<style>` was used instead.
 */
async function sheetShape(page: Page) {
  return page.evaluate(() => {
    const isFramework = (s: CSSStyleSheet) => {
      const first = s.cssRules[0];
      return !!first && first.constructor.name === 'CSSLayerStatementRule'
        && Array.from((first as CSSLayerStatementRule).nameList).join(',') === 'mullion.vendor,mullion.base,mullion.components';
    };
    const describe = (root: Document | ShadowRoot | null | undefined) => {
      if (!root) return null;
      const frameworkSheets = root.adoptedStyleSheets.filter(isFramework);
      const parent = root instanceof Document ? root.head : root;
      return {
        adopted: root.adoptedStyleSheets.length,
        frameworkSheets: frameworkSheets.length,
        legacyCopies: parent.querySelectorAll('style[data-mullion]').length,
        fallbacks: parent.querySelectorAll('style[data-mullion-ui-styles]').length,
      };
    };
    const gallery = document.getElementById('root')?.shadowRoot;
    const overlay = document.querySelector('[data-mullion-overlay-root]')?.shadowRoot;
    const sharedObject = !!gallery && !!overlay
      && gallery.adoptedStyleSheets.some(isFramework)
      && gallery.adoptedStyleSheets.filter(isFramework)[0] === overlay.adoptedStyleSheets.filter(isFramework)[0];
    return { document: describe(document), gallery: describe(gallery), overlay: describe(overlay), sharedObject };
  });
}

const ONE_SPACE = [{
  id: 1, slug: 'main', name: 'Main', isolationMode: 'open', isDefault: true, archived: false, grantCount: 0, userLevel: 'admin',
}];

const missingFrom = (haystack: string[], needles: string[]) => needles.filter((n) => !haystack.includes(n));

test.describe('style delivery contract', () => {
  test('the compiled fixture is non-trivial', () => {
    expect(GLOBAL.length).toBeGreaterThan(10);
  });

  test('shadow mount: global.scss reaches the gallery and the overlay root, not the document', async ({ page }) => {
    await installAdminSession(page);
    await page.goto('/');
    await expect.poll(() => page.evaluate(() => !!document.getElementById('root')?.shadowRoot)).toBe(true);
    await openSettingsDrawer(page);

    // P77-I flipped the shipped default to the overlay root, so the drawer no
    // longer renders under document.body. Pin where it actually is: inside the
    // overlay root's shadow tree, whose host is a direct child of body. Both
    // halves matter. The shadow tree is what blocks host-page CSS, and the
    // body-level host is what keeps the drawer out of any transformed ancestor
    // (the containing-block failure P77-B measured for option (a)).
    const placement = await page.evaluate(() => {
      const host = document.querySelector('[data-mullion-overlay-root]');
      const dialog = document.querySelector('[role="dialog"]')
        ?? host?.shadowRoot?.querySelector('[role="dialog"]');
      return {
        hostExists: !!host,
        hostIsBodyChild: host?.parentElement === document.body,
        dialogInOverlay: !!dialog && !!host && dialog.getRootNode() === host.shadowRoot,
        dialogInDocument: !!dialog && dialog.getRootNode() === document,
      };
    });
    expect(placement.hostExists, 'the overlay root must exist under the shipped default').toBe(true);
    expect(placement.hostIsBodyChild, 'the overlay root host must be a direct child of body').toBe(true);
    expect(placement.dialogInOverlay, 'the Settings drawer must render inside the overlay root').toBe(true);
    expect(placement.dialogInDocument, 'the drawer must no longer render directly in the document').toBe(false);

    const doc = await selectorsIn(page, 'document');
    const shadow = await selectorsIn(page, 'shadow');
    const overlay = await selectorsIn(page, 'overlay');

    expect(missingFrom(shadow, GLOBAL), 'global.scss selectors missing from the shadow root').toEqual([]);
    // What the overlay root bought: global.scss now reaches portaled chrome.
    // Before P77-B this was the defect class behind P76-I-2 and P77-C.
    expect(missingFrom(overlay, GLOBAL), 'global.scss selectors missing from the overlay root').toEqual([]);
    expect(GLOBAL.filter((s) => doc.includes(s)), 'global.scss must not be loaded into the document under a shadow mount').toEqual([]);
    // [P81-D] Mantine's baseline sheet styled the host page's body and every element on it; nothing of ours may.
    // Ours are the sheets the app delivers (Vite's injected styles and adopted sheets), not the dev page's own.
    const ours = await page.evaluate(() => {
      const out: string[] = [];
      const walk = (rules: CSSRuleList) => {
        for (const r of rules) {
          if ('selectorText' in r && typeof r.selectorText === 'string') out.push(r.selectorText.replace(/\s+/g, ' ').trim());
          if ('cssRules' in r) walk((r as CSSGroupingRule).cssRules);
        }
      };
      const delivered = [...document.styleSheets].filter((sheet) => sheet.ownerNode instanceof Element && sheet.ownerNode.hasAttribute('data-vite-dev-id'));
      for (const sheet of [...delivered, ...document.adoptedStyleSheets]) walk(sheet.cssRules);
      return { selectors: out, sheets: delivered.length };
    });
    expect(ours.sheets, 'the app delivers sheets into the document (dockview, builder), so the check reads something').toBeGreaterThan(0);
    expect(ours.selectors.filter((s) => /(^|,\s*)(\*|body|html|:root)(\s*,|$)/.test(s)), 'no rule of ours may style the host page\'s body or every element').toEqual([]);
  });

  // [P81-D] The root baseline: what the top of each tree inherits, so a drawer's text is in the theme's face and
  // size rather than the host page's, and every box sizes by its border. Mantine's baseline sheet did this until it left.
  test('shadow mount: the top of the gallery and of the overlay root inherit the theme\'s text, not the page\'s', async ({ page }) => {
    await installAdminSession(page);
    await page.goto('/');
    await openSettingsDrawer(page);
    for (const tree of ['gallery', 'overlay'] as const) {
      const baseline = await baselineIn(page, tree);
      expect(baseline, `no top element in the ${tree} tree`).not.toBeNull();
      expect(baseline!.want.fontFamily, `the ${tree} tree's font token resolves`).not.toBe('');
      expect(baseline!.got, `the ${tree} tree's root baseline`).toEqual(baseline!.want);
    }
  });

  // P79-B: the acceptance criterion "one parsed sheet per page rather than
  // one per mount", measured. The gallery root and the overlay root hold the
  // same CSSStyleSheet object; neither carries a hand-written copy any more;
  // Chromium has constructable sheets, so the `<style>` fallback is unused.
  test('shadow mount: the gallery root and the overlay root adopt one shared framework sheet', async ({ page }) => {
    await installAdminSession(page);
    await page.goto('/');
    await openSettingsDrawer(page);
    const shape = await sheetShape(page);
    expect(shape.gallery).toEqual({ adopted: expect.any(Number), frameworkSheets: 1, legacyCopies: 0, fallbacks: 0 });
    expect(shape.overlay).toEqual({ adopted: expect.any(Number), frameworkSheets: 1, legacyCopies: 0, fallbacks: 0 });
    expect(shape.sharedObject, 'both roots must hold the same parsed sheet').toBe(true);
    expect(shape.document?.frameworkSheets, 'under a shadow mount the document is not a painted tree').toBe(0);

    // Dockview's sheet was overlay-only until P79-B; one list means it is in
    // the gallery tree too, where nothing reads it, and still in the overlay.
    const shadow = await selectorsIn(page, 'shadow');
    const overlay = await selectorsIn(page, 'overlay');
    expect(shadow.filter((s) => s.includes('.dv-')).length).toBeGreaterThan(100);
    expect(overlay.filter((s) => s.includes('.dv-')).length).toBeGreaterThan(100);
  });

  // P79-B finding: TemplatePickerModal.module.scss was listed as document-only
  // because the modal used to portal to document.body. Since P77-I it paints
  // in the overlay root, where that module never arrived: the hover glow on
  // the template cards was dead in the shipped mount. One list fixes it; this
  // measures the paint rather than the sheet list.
  test('shadow mount: a CSS module consumed only by portaled chrome paints in the overlay root', async ({ page }) => {
    await installAdminSession(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'Admin menu' }).click();
    await page.getByRole('menuitem', { name: 'Admin Panel' }).click();
    await expect(page.getByRole('tab', { name: 'Campaigns' })).toBeVisible();
    await page.getByRole('combobox', { name: 'Active space' }).click();
    await page.getByRole('option', { name: /Main/ }).click();
    await page.getByRole('button', { name: 'Create new campaign' }).click();

    const dialog = page.getByRole('dialog', { name: /starting point/i });
    await expect(dialog).toBeVisible();
    // P81-A: a stable attribute of ours, not the component library's class (Decision D).
    const card = dialog.getByTestId('template-picker-card').first();
    const painted = await card.evaluate((el) => ({
      inOverlay: el.getRootNode() === document.querySelector('[data-mullion-overlay-root]')?.shadowRoot,
      // The module's own class, not the framework card's `mullion-card`, which also says "card".
      moduleClass: [...el.classList].some((c) => c !== 'mullion-card' && /card/.test(c)),
      transitionProperty: getComputedStyle(el).transitionProperty,
    }));
    expect(painted.inOverlay, 'the picker must render inside the overlay root').toBe(true);
    expect(painted.moduleClass, 'the card must carry the module class').toBe(true);
    expect(painted.transitionProperty, 'the module rule must paint: transition from TemplatePickerModal.module.scss').toContain('box-shadow');
    expect(painted.transitionProperty).toContain('transform');
  });

  // P77-C: the rules moved out of global.scss must not only be present in the
  // document, they must paint. The Theme select's checked option and the
  // drawer's active tab are the two parts a reader can see. P81-A: both are the
  // framework's now, so the framework sheet paints them in the overlay root.
  test('shadow mount: the moved state rules paint on portaled chrome', async ({ page }) => {
    await installAdminSession(page);
    await page.goto('/');
    await expect.poll(() => page.evaluate(() => !!document.getElementById('root')?.shadowRoot)).toBe(true);
    await openSettingsDrawer(page);
    const dialog = page.getByRole('dialog', { name: /^Settings/ });

    // P81-A: the tabs are the framework's too, so the active tab's ink and underline come from its sheet.
    const activeTab = dialog.getByRole('tab', { name: 'Appearance' });
    await expect(activeTab).toHaveAttribute('aria-selected', 'true');
    const tab = await activeTab.evaluate((el) => {
      // Each token resolved in the tab's own tree through a probe, with a fallback no theme uses.
      const resolve = (token: string) => {
        const probe = document.createElement('span');
        probe.style.color = `var(${token}, rgb(1, 2, 3))`;
        el.appendChild(probe);
        const value = getComputedStyle(probe).color;
        probe.remove();
        return value;
      };
      const indicator = el.closest('[role="tablist"]')!.querySelector('.mullion-tabs-indicator')!;
      return {
        inOverlay: el.getRootNode() === document.querySelector('[data-mullion-overlay-root]')?.shadowRoot,
        color: getComputedStyle(el).color,
        activeColor: resolve('--mullion-tab-active-color'),
        underline: getComputedStyle(indicator).backgroundColor,
        indicatorColor: resolve('--mullion-tab-indicator-color'),
      };
    });
    expect(tab.inOverlay, 'the drawer must render inside the overlay root').toBe(true);
    expect(tab.activeColor, 'the active tab colour token must resolve').not.toBe('rgb(1, 2, 3)');
    expect(tab.color, 'the framework sheet must paint the active tab in its token').toBe(tab.activeColor);
    expect(tab.indicatorColor, 'the indicator token must resolve').not.toBe('rgb(1, 2, 3)');
    expect(tab.underline, 'the framework sheet must paint the underline in its token').toBe(tab.indicatorColor);

    await dialog.getByRole('combobox', { name: 'Theme' }).click();
    const chosen = page.locator('.mullion-select-item[data-selected]').first();
    await expect(chosen).toBeVisible();
    const option = await chosen.evaluate((el) => {
      // The token resolved in the option's own tree, through a probe, so the two colours compare as
      // computed. The fallback keeps a missing token from inheriting the row's colour and passing.
      const probe = document.createElement('span');
      probe.style.color = 'var(--mullion-primary-text, rgb(1, 2, 3))';
      el.appendChild(probe);
      const expected = getComputedStyle(probe).color;
      probe.remove();
      return {
        inOverlay: el.getRootNode() === document.querySelector('[data-mullion-overlay-root]')?.shadowRoot,
        color: getComputedStyle(el).color,
        expected,
        checked: !!el.querySelector('.mullion-select-item-indicator'),
      };
    });
    expect(option.inOverlay, 'the list must render inside the overlay root, beside its trigger').toBe(true);
    expect(option.color, 'the framework sheet must paint the chosen row in primary-text').toBe(option.expected);
    expect(option.checked, 'the chosen row carries the check, so it is not colour alone').toBe(true);
  });

  test('light mount: global.scss and the root baseline both reach the document', async ({ page }) => {
    await installAdminSession(page);
    await page.goto('/?shadow=0');
    await expect(page.getByRole('button', { name: 'Admin menu' })).toBeVisible();
    await openSettingsDrawer(page);

    const hasShadow = await page.evaluate(() => !!document.getElementById('root')?.shadowRoot);
    expect(hasShadow).toBe(false);

    const doc = await selectorsIn(page, 'document');
    expect(missingFrom(doc, GLOBAL), 'global.scss reaches a light-mount document through the adopted framework sheet').toEqual([]);

    // The document is the painted tree under a light mount, so it adopts the shared sheet exactly once.
    const shape = await sheetShape(page);
    expect(shape.document).toEqual({ adopted: expect.any(Number), frameworkSheets: 1, legacyCopies: 0, fallbacks: 0 });

    // [P81-D] The drawer's container sits on the body, so without the baseline its text takes the page's.
    const baseline = await baselineIn(page, 'light');
    expect(baseline, 'no portal container on the body').not.toBeNull();
    expect(baseline!.got, 'the light mount\'s root baseline').toEqual(baseline!.want);
  });
});
