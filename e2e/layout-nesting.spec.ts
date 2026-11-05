/**
 * P81-A: a layout primitive keeps its own defaults inside one that sets them.
 *
 * Every per-instance value is an inline custom property, and custom
 * properties inherit, so an inner `Group` with no `justify` used to read its
 * parent's `space-between`. That shipped for one commit as the gallery's
 * filter chips spreading across the row. Measured in a browser, because jsdom
 * does not resolve custom properties through the cascade.
 */
import { expect, test, type Page } from '@playwright/test';

const ROOT_MARKUP = '<div id="root"></div>';
const SHOWCASE =
  '<div id="showcase"></div>\n    <script type="module" src="/src/ui/showcase/mount.tsx"></script>';

async function serveShowcase(page: Page) {
  await page.route('**/ui-showcase*', async (route) => {
    const origin = new URL(route.request().url()).origin;
    const index = await (await route.fetch({ url: `${origin}/`, maxRetries: 2 })).text();
    if (!index.includes(ROOT_MARKUP)) {
      throw new Error(`dev index page no longer contains ${ROOT_MARKUP}; update the showcase fixture`);
    }
    await route.fulfill({ status: 200, contentType: 'text/html', body: index.replace(ROOT_MARKUP, SHOWCASE) });
  });
}

for (const mount of ['shadow', 'light'] as const) {
  test(`nested layout primitives keep their own defaults (${mount} mount)`, async ({ page }) => {
    test.setTimeout(90_000);
    await serveShowcase(page);
    await page.goto(`/ui-showcase?mount=${mount}&nesting=1`);
    const inner = page.getByTestId('inline-nest-inner-group');
    await inner.waitFor();
    const read = (testId: string) =>
      page.getByTestId(testId).evaluate((el) => {
        const cs = getComputedStyle(el);
        const kids = [...el.children].map((k) => k.getBoundingClientRect());
        return {
          justify: cs.justifyContent,
          align: cs.alignItems,
          wrap: cs.flexWrap,
          padding: cs.paddingTop,
          gap: el.classList.contains('mullion-group') ? kids[1]!.left - kids[0]!.right : kids[1]!.top - kids[0]!.bottom,
        };
      });
    const group = await read('inline-nest-inner-group');
    expect(group).toMatchObject({ justify: 'flex-start', align: 'center', wrap: 'wrap', padding: '0px' });
    // The default gap is `md`, 16px at this root.
    expect(group.gap).toBeCloseTo(16, 0);
    const stack = await read('inline-nest-inner-stack');
    expect(stack).toMatchObject({ justify: 'flex-start', align: 'stretch', padding: '0px' });
    expect(stack.gap).toBeCloseTo(16, 0);

    // A grow row splits into equal columns whatever their content: a property
    // panel's rows have to agree on where the columns are (designer, 2026-10-26).
    // Both on one line, too: a long child that wrapped onto its own line would
    // also measure "equal", each filling a whole line.
    const boxes = await page
      .getByTestId('inline-nest-grow')
      .evaluate((el) => [...el.children].map((k) => k.getBoundingClientRect()).map((r) => ({ top: r.top, width: r.width })));
    expect(boxes[0]!.top).toBe(boxes[1]!.top);
    expect(boxes[0]!.width).toBeCloseTo(boxes[1]!.width, 0);

    // An inner Text reads Mantine's way: size, line height and transform from
    // the enclosing Text, weight reset to regular.
    const [outer, innerText] = await Promise.all(
      ['inline-nest-outer-text', 'inline-nest-inner-text'].map((id) =>
        page.getByTestId(id).evaluate((el) => {
          const cs = getComputedStyle(el);
          return { size: cs.fontSize, lineHeight: cs.lineHeight, weight: cs.fontWeight, transform: cs.textTransform };
        }),
      ),
    );
    expect(innerText).toEqual({ size: outer!.size, lineHeight: outer!.lineHeight, weight: '400', transform: 'uppercase' });

    // A Box paints the padding it is given, and an Alert keeps its own default
    // (sm block, md inline) inside a column that sets one.
    const pad = (id: string) =>
      page.getByTestId(id).evaluate((el) => {
        const cs = getComputedStyle(el);
        return { block: cs.paddingTop, inline: cs.paddingLeft };
      });
    expect(await pad('inline-nest-box')).toEqual({ block: '20px', inline: '20px' });
    expect(await pad('inline-nest-alert')).toEqual({ block: '12px', inline: '16px' });

    // A Card is padded md by default, as Mantine's is, and positions its
    // children; a section bleeds by the card's padding and has none of its
    // own unless given some; a Paper inside a card keeps its own default.
    const box = (id: string) =>
      page.getByTestId(id).evaluate((el) => {
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return { left: r.left, right: r.right, top: r.top, padInline: cs.paddingLeft, padBlock: cs.paddingTop, position: cs.position };
      });
    const card = await box('inline-nest-card');
    expect(card.padInline).toBe('16px');
    expect(card.position).toBe('relative');
    const section = await box('inline-nest-section');
    expect(section.left).toBeCloseTo(card.left + 1, 0);
    expect(section.top).toBeCloseTo(card.top + 1, 0);
    expect(section.padInline).toBe('0px');
    expect((await box('inline-nest-paper')).padInline).toBe('0px');
    const padded = await box('inline-nest-padded-section');
    expect(padded.left).toBeCloseTo(card.left + 1, 0);
    expect(padded.padInline).toBe('10px');

    // [P81-B] Designer, 2026-11-04: an image takes a radius only when it is given one, so one inside a rounded
    // Paper's padding keeps square corners. A swatch keeps its own circle there too.
    const radius = (id: string) => page.getByTestId(id).evaluate((el) => getComputedStyle(el).borderTopLeftRadius);
    expect.soft(await radius('inline-nest-image')).toBe('0px');
    expect.soft(await radius('inline-nest-image-sm')).toBe('4px');
    expect.soft(await radius('inline-nest-swatch')).toBe('50%');
  });
}
