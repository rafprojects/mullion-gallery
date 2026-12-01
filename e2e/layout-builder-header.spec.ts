/**
 * The builder's header (P81-B; designer, 2026-11-03, the builder pass §4.8). Save is its one primary and everything
 * else is neutral, in preview too. The unsaved dot has words, and its painted colour clears 3:1 on the painted
 * header in a dark and a light theme: as Mantine's yellow it measured 1.56:1 on light.
 */

import { test, expect, type Page } from '@playwright/test';
import { openBuilder } from './helpers/layoutBuilder';

test.describe.configure({ timeout: 180_000 });
test.use({ viewport: { width: 1440, height: 900 } });

/** Reads painted pixels by decoding a screenshot in the page. */
async function pixels(page: Page, points: [number, number][]): Promise<number[][]> {
  const png = (await page.screenshot()).toString('base64');
  return page.evaluate(async ({ png, points }) => {
    const img = new Image();
    img.src = `data:image/png;base64,${png}`;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    return points.map(([x, y]) => Array.from(ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data.slice(0, 3)));
  }, { png, points });
}

const luminance = (rgb: number[]) => {
  const [r, g, b] = rgb.map((v) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const ratio = (a: number[], b: number[]) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (hi! + 0.05) / (lo! + 0.05);
};

/** Every live button in the header, with its ink and variant, and the theme's text colour there. */
async function headerButtons(page: Page) {
  // A control fades its colours, so one that just turned live reads between its two inks.
  await page.locator('[data-lb-header]').evaluate((header) =>
    Promise.all(header.getAnimations({ subtree: true }).map((a) => a.finished)));
  return page.locator('[data-lb-header]').evaluate((header) => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--mullion-color-text)';
    header.appendChild(probe);
    const text = getComputedStyle(probe).color;
    probe.remove();
    const buttons = [...header.querySelectorAll('button')].filter((b) => !b.disabled).map((b) => ({
      name: b.getAttribute('aria-label') ?? b.textContent!.trim(),
      ink: getComputedStyle(b).color,
      variant: b.getAttribute('data-variant'),
    }));
    return { text, buttons };
  });
}

test('Save is the header\'s one primary, and the rest of it is neutral, in preview too', async ({ page }) => {
  await openBuilder(page);
  await page.getByRole('button', { name: 'Add Layer' }).last().click();
  await page.mouse.move(700, 600);

  for (const state of ['editing', 'preview']) {
    if (state === 'preview') {
      await page.locator('[data-lb-header]').getByRole('button', { name: 'Preview' }).click();
      await page.mouse.move(700, 600);
    }
    const { text, buttons } = await headerButtons(page);
    expect(buttons.find((b) => b.name === 'Save')?.variant, state).toBe('filled');
    const others = buttons.filter((b) => b.name !== 'Save');
    // History's name carries its entry count (P81-B), which differs by state.
    const expected = ['Undo', 'History', 'File', 'Edit', 'View', 'Options', 'Close', 'Preview'];
    expect(others.map((b) => b.name.replace(/^History \(\d+\)$/, 'History')), state).toEqual(expect.arrayContaining(expected));
    for (const b of others) {
      expect(b.variant, `${state}: ${b.name}`).not.toBe('filled');
      // Preview's on state is the checked chip's primary wash, whose icon keeps the tone (control.css, the icon exception).
      if (state === 'preview' && b.name === 'Preview') expect(b.variant).toBe('light');
      else expect(b.ink, `${state}: ${b.name}`).toBe(text);
    }
  }
});

// [P81-B] Designer, 2026-11-04: Preview is a toggle, so its on state is the checked chip's, the wash and a 1px
// `primaryStroke` edge; hover deepens the wash and keeps the edge (rule 17). Its name stays put and `aria-pressed` says
// which state it is in, so a screen reader never hears "Exit preview, pressed".
test('Preview is a toggle whose on state is the checked chip\'s', async ({ page }) => {
  await openBuilder(page);
  const preview = page.locator('[data-lb-header]').getByRole('button', { name: 'Preview' });
  await expect(preview).toHaveAttribute('aria-pressed', 'false');
  await preview.click();
  await expect(preview).toHaveAttribute('aria-pressed', 'true');

  const look = () => preview.evaluate(async (el) => {
    await Promise.all(el.getAnimations().map((a) => a.finished));
    const probe = (prop: string, value: string) => {
      const span = document.createElement('span');
      span.style.setProperty(prop, value);
      el.appendChild(span);
      const read = getComputedStyle(span).getPropertyValue(prop);
      span.remove();
      return read;
    };
    const cs = getComputedStyle(el);
    return {
      edge: cs.borderTopColor,
      ground: cs.backgroundColor,
      stroke: probe('color', 'var(--mullion-color-primary-stroke)'),
      wash: probe('background-color', 'var(--mullion-tone-wash)'),
      washStrong: probe('background-color', 'var(--mullion-tone-wash-strong)'),
    };
  });

  await page.mouse.move(700, 600);
  const rest = await look();
  expect(rest.edge, 'the edge at rest').toBe(rest.stroke);
  expect(rest.ground, 'the wash at rest').toBe(rest.wash);
  await preview.hover();
  const hovered = await look();
  expect(hovered.edge, 'the edge on hover').toBe(hovered.stroke);
  expect(hovered.ground, 'the deeper wash on hover').toBe(hovered.washStrong);

  await preview.click();
  await expect(preview).toHaveAttribute('aria-pressed', 'false');
});

for (const [scheme, settings] of [
  ['dark', {}],
  ['light', { theme: 'default-light', applyThemeEverywhere: true }],
] as const) {
  // [P81-B] Designer, 2026-11-05: the words the builder pass asked for were only in the dot's tooltip, which a keyboard
  // never opens. The dot and "Unsaved", in the warning text ink, follow the template's name.
  test(`the unsaved mark is a dot and a word after the name, each clearing its contrast on the ${scheme} header`, async ({ page }) => {
    await openBuilder(page, { settings });
    const header = page.locator('[data-lb-header]');
    const word = header.getByText('Unsaved', { exact: true });
    await expect(word).toHaveCount(0);
    await page.getByRole('button', { name: 'Add Layer' }).last().click();
    await expect(word).toBeVisible();
    const dot = header.locator('[data-lb-unsaved]');
    await expect(dot).toHaveAttribute('aria-hidden', 'true');
    const name = (await header.getByRole('textbox', { name: 'Template name' }).boundingBox())!;
    const [d, w] = [(await dot.boundingBox())!, (await word.boundingBox())!];
    expect(d.x, 'the dot follows the name').toBeGreaterThanOrEqual(name.x + name.width - 1);
    expect(w.x, 'the word follows the dot').toBeGreaterThan(d.x + d.width);

    const [ink, ground] = await pixels(page, [
      [d.x + d.width / 2, d.y + d.height / 2],
      [d.x + d.width / 2, d.y - 4],
    ]);
    // The theme under test, so a light run cannot pass by measuring the dark header.
    if (scheme === 'light') expect(luminance(ground!), 'the header is light').toBeGreaterThan(0.6);
    else expect(luminance(ground!), 'the header is dark').toBeLessThan(0.1);
    expect(ratio(ink!, ground!), `dot ${ink} on ${ground}`).toBeGreaterThanOrEqual(3);
    const wordInk = await word.evaluate((el) => {
      const probe = document.createElement('span');
      probe.style.color = 'var(--mullion-warning-text)';
      el.parentElement!.appendChild(probe);
      const want = getComputedStyle(probe).color;
      probe.remove();
      return { color: getComputedStyle(el).color, want };
    });
    expect(wordInk.color, 'the word in the warning text ink').toBe(wordInk.want);
    const rgb = wordInk.color.match(/\d+/g)!.slice(0, 3).map(Number);
    expect(ratio(rgb, ground!), `word ${wordInk.color} on ${ground}`).toBeGreaterThanOrEqual(4.5);
  });
}

// [P81-B] Designer, 2026-11-05: the unsaved mark follows the name's text, `xs` after it, so the title field sizes to
// its content, between about the width of "Untitled Layout" and the room before the divider, truncating past that.
test('the template name sizes to its text, and the unsaved mark follows it', async ({ page }) => {
  await openBuilder(page);
  const header = page.locator('[data-lb-header]');
  const name = header.getByRole('textbox', { name: 'Template name' });
  await page.getByRole('button', { name: 'Add Layer' }).last().click();
  const dot = header.locator('[data-lb-unsaved]');
  await expect(dot).toBeVisible();

  /** Where the name's text ends, from the input's own font, and where the field and the dot are. */
  const geometry = () => name.evaluate((input: HTMLInputElement) => {
    const cs = getComputedStyle(input);
    const probe = document.createElement('span');
    probe.textContent = input.value;
    probe.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font:${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    input.parentElement!.appendChild(probe);
    const text = probe.getBoundingClientRect().width;
    probe.remove();
    const field = input.closest('.mullion-field')!.getBoundingClientRect();
    const control = input.closest('.mullion-field-control')!;
    const ccs = getComputedStyle(control);
    const halo = Math.max(0, ...Array.from(ccs.boxShadow.matchAll(/(-?\d+(?:\.\d+)?)px(?=\s*(?:,|$))/g), (m) => Number(m[1])));
    const ringReach = Math.max(halo, ccs.outlineStyle === 'none' ? 0 : parseFloat(ccs.outlineOffset) + parseFloat(ccs.outlineWidth));
    const box = input.getBoundingClientRect();
    const host = input.closest('[data-lb-header]')!;
    const dotBox = host.querySelector('[data-lb-unsaved]')!.getBoundingClientRect();
    const spacing = getComputedStyle(host).getPropertyValue('--mullion-spacing-xs');
    const xs = (() => { const s = document.createElement('div'); s.style.width = `var(--mullion-spacing-xs, ${spacing})`; host.appendChild(s); const w = s.getBoundingClientRect().width; s.remove(); return w; })();
    return {
      textEnd: box.left + parseFloat(cs.paddingLeft) + text,
      fieldWidth: field.width,
      fieldRight: field.right,
      ringRight: control.getBoundingClientRect().right + ringReach,
      dotLeft: dotBox.left,
      xs,
      scrolled: input.scrollWidth > input.clientWidth,
      title: input.title,
    };
  });

  const start = await geometry();
  // xs after the field, whose end padding and border follow the text, so the mark stays clear of the focus ring.
  expect(Math.abs(start.dotLeft - start.fieldRight - start.xs), `the dot sits xs (${start.xs}px) after the field`).toBeLessThanOrEqual(1);
  expect(start.dotLeft - start.textEnd, 'and close to the text').toBeLessThan(28);
  const minimum = start.fieldWidth;

  await name.fill('Harbour at dusk, the long autumn edit');
  const longer = await geometry();
  expect(longer.fieldWidth, 'the field grows with its text').toBeGreaterThan(minimum + 50);
  expect(Math.abs((longer.dotLeft - longer.textEnd) - (start.dotLeft - start.textEnd)), 'and the dot follows it').toBeLessThanOrEqual(1);
  // While the name is typed, the field has focus, and the mark shows beside its ring.
  expect(longer.dotLeft, 'the mark clears the focus ring').toBeGreaterThanOrEqual(longer.ringRight);
  expect(longer.scrolled, 'the whole name shows').toBe(false);

  await name.fill('A');
  expect((await geometry()).fieldWidth, 'a short name keeps the minimum').toBeCloseTo(minimum, 0);

  const long = 'A very long template name '.repeat(8).trim();
  await name.fill(long);
  await header.getByRole('button', { name: 'Undo' }).focus();
  const capped = await geometry();
  const divider = (await header.locator('.mullion-divider').first().boundingBox())!;
  expect(capped.dotLeft + 80, 'the mark stays before the divider').toBeLessThan(divider.x + 1);
  expect(capped.scrolled, 'past the room, the name is cut').toBe(true);
  expect(await name.evaluate((el) => getComputedStyle(el).textOverflow), 'with an ellipsis').toBe('ellipsis');
  expect(capped.title, 'and its full text in the title').toBe(long);
});

// [P81-B] Found in part 3c: Escape on a header menu reached the builder's own listener whenever focus was still on
// the menu's trigger, and with nothing selected that closed the builder. Edit and Options did it every time.
test('Escape closes a header menu and leaves the builder open', async ({ page }) => {
  const canvas = await openBuilder(page);
  for (const name of ['File', 'Edit', 'View', 'Options']) {
    await page.locator('[data-lb-header]').getByRole('button', { name, exact: true }).click();
    await expect(page.getByRole('menu')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu'), name).toHaveCount(0);
    await expect(canvas, `the builder after Escape on ${name}`).toBeVisible();
  }
});

// [P81-B] The designer asked (2026-11-05) whether Escape with nothing selected asks before discarding, as Close does
// and as the campaign and config editors do. It does: both go through one check, which asks only when something changed.
test('Escape asks "Discard changes?" only when something has changed', async ({ page }) => {
  const canvas = await openBuilder(page);
  await page.getByRole('button', { name: 'Add Layer' }).last().click();
  await expect(page.getByRole('img', { name: /^Layer 1:/ })).toBeAttached();
  // Add Layer leaves focus in the slot's Name, whose Escape is its own, so this starts from the Undo button. The new
  // slot is selected, so the first Escape deselects it.
  await page.locator('[data-lb-header]').getByRole('button', { name: 'Undo' }).focus();
  const toolbar = page.getByRole('toolbar', { name: 'Selection actions' });
  await expect(toolbar).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(toolbar).toHaveCount(0);
  await page.keyboard.press('Escape');
  const ask = page.getByRole('dialog', { name: 'Discard changes?' });
  await expect(ask).toBeVisible();
  await ask.getByRole('button', { name: 'Keep editing' }).click();
  await expect(ask).toHaveCount(0);
  await expect(canvas, 'Keep editing keeps the builder and the slot').toBeVisible();
  await expect(page.getByRole('img', { name: /^Layer 1:/ })).toBeAttached();

  // [P81-B] Focus comes back where it was (part 3d); it went to the name field, whose Escape is its own.
  await page.keyboard.press('Escape');
  await expect(ask).toBeVisible();
  await ask.getByRole('button', { name: 'Discard' }).click();
  await expect(canvas).toHaveCount(0);

  // Nothing changed: straight out. The builder opens in its name field, whose Escape is its own, so Tab leaves it.
  await page.getByRole('button', { name: 'New Layout' }).click();
  await expect(canvas).toBeVisible();
  // [P81-D] The name field takes focus a frame after the canvas shows; a Tab pressed first is undone by it.
  await expect(page.getByRole('textbox', { name: 'Template name' })).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Escape');
  await expect(ask).toHaveCount(0);
  await expect(canvas).toHaveCount(0);
});
