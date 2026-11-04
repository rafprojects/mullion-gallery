/**
 * P80-B: tabs, the segmented control and the accordion.
 *
 * These three are where P77-C found rules that had never painted, and all
 * three losses had one cause: the adapter set the colour as an INLINE style on
 * the part, so a sheet rule on the same property could not win. What is worth
 * guarding is therefore not "the colour is right" but "the state the sheet
 * keys on is a state the primitive sets, and nothing sets it inline".
 *
 * The keyboard contracts are the ARIA Authoring Practices ones: a tab list is
 * one tab stop with arrow keys inside it, a segmented control is a radio group
 * with the same, and an accordion's headers take arrow keys too.
 */

import { useEffect, useState } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MullionProvider } from '@/ui';
import { expectNoA11yViolations } from '@/test/axe';
import { uiStylesText } from '../styles/uiStyles';
import { Accordion, SegmentedControl, Tabs } from '../components';

const mount = (ui: React.ReactNode) => render(<MullionProvider>{ui}</MullionProvider>);

function TabFixture({ onChange }: { onChange?: (v: string | null) => void } = {}) {
  return (
    <Tabs defaultValue="one" {...(onChange ? { onChange } : {})}>
      <Tabs.List aria-label="Sections">
        <Tabs.Tab value="one">First</Tabs.Tab>
        <Tabs.Tab value="two">Second</Tabs.Tab>
        <Tabs.Tab value="three" disabled>
          Third
        </Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="one">first panel</Tabs.Panel>
      <Tabs.Panel value="two">second panel</Tabs.Panel>
      <Tabs.Panel value="three">third panel</Tabs.Panel>
    </Tabs>
  );
}

describe('Tabs', () => {
  it('wires the tab list, the tabs and their panels', () => {
    mount(<TabFixture />);
    const list = screen.getByRole('tablist', { name: 'Sections' });
    expect(within(list).getAllByRole('tab')).toHaveLength(3);
    expect(screen.getByRole('tabpanel').textContent).toBe('first panel');
  });

  it('is one tab stop, with the arrow keys inside it and Enter to select', async () => {
    /*
     * Manual activation, which is a deliberate change from the product's
     * current behaviour: arrowing moves focus and Enter selects. The Authoring
     * Practices ask for this when a panel is expensive, and the Admin Panel's
     * seven tabs each load their own data.
     */
    const user = userEvent.setup();
    const onChange = vi.fn();
    mount(<TabFixture onChange={onChange} />);
    const tabs = screen.getAllByRole('tab');

    tabs[0]!.focus();
    await user.keyboard('{ArrowRight}');
    await waitFor(() => expect(document.activeElement).toBe(tabs[1]));
    expect(onChange, 'moving focus must not select').not.toHaveBeenCalled();

    await user.keyboard('{Enter}');
    await waitFor(() => expect(onChange).toHaveBeenCalledWith('two'));
  });

  it('selects as it moves when the caller asks for it', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    mount(
      <Tabs defaultValue="one" onChange={onChange}>
        <Tabs.List aria-label="S" activateOnFocus>
          <Tabs.Tab value="one">First</Tabs.Tab>
          <Tabs.Tab value="two">Second</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="one">first</Tabs.Panel>
        <Tabs.Panel value="two">second</Tabs.Panel>
      </Tabs>,
    );
    screen.getByRole('tab', { name: 'First' }).focus();
    await user.keyboard('{ArrowRight}');
    await waitFor(() => expect(onChange).toHaveBeenCalledWith('two'));
  });

  it('lets a disabled tab be reached but not selected', async () => {
    /*
     * Base UI keeps a disabled tab focusable and marks it `aria-disabled`,
     * rather than removing it from the sequence. That is the accessible
     * choice: a keyboard user discovers that the tab exists and is
     * unavailable, instead of it silently not being there.
     */
    const user = userEvent.setup();
    const onChange = vi.fn();
    mount(<TabFixture onChange={onChange} />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs[2]!.getAttribute('aria-disabled')).toBe('true');

    tabs[1]!.focus();
    await user.keyboard('{ArrowRight}');
    await waitFor(() => expect(document.activeElement).toBe(tabs[2]));
    await user.keyboard('{Enter}');
    expect(onChange, 'a disabled tab was selected').not.toHaveBeenCalledWith('three');
  });

  it('shows the panel of the tab that is selected', async () => {
    const user = userEvent.setup();
    mount(<TabFixture />);
    await user.click(screen.getByRole('tab', { name: 'Second' }));
    await waitFor(() => expect(screen.getByRole('tabpanel').textContent).toBe('second panel'));
  });

  it('keeps a panel mounted when asked, so its state survives a switch', async () => {
    const user = userEvent.setup();
    mount(
      <Tabs defaultValue="one">
        <Tabs.List aria-label="S">
          <Tabs.Tab value="one">First</Tabs.Tab>
          <Tabs.Tab value="two">Second</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="one" keepMounted>
          <span data-testid="kept" />
        </Tabs.Panel>
        <Tabs.Panel value="two">second</Tabs.Panel>
      </Tabs>,
    );
    await user.click(screen.getByRole('tab', { name: 'Second' }));
    expect(screen.queryByTestId('kept'), 'the kept panel unmounted').not.toBeNull();
  });

  it('pauses a kept panel while hidden: its state survives, its effects wait, as Mantine 9 did', async () => {
    // [P81-A] Mantine kept hidden panels in React's Activity, so a hidden admin tab held its filters
    // but did not fetch until shown. A plain kept panel would run every hidden tab's effects at open.
    const effects: string[] = [];
    function Probe({ name }: { name: string }) {
      const [count, setCount] = useState(0);
      useEffect(() => {
        effects.push(`mount ${name}`);
        return () => {
          effects.push(`unmount ${name}`);
        };
      }, [name]);
      return (
        <button type="button" onClick={() => setCount((c) => c + 1)}>
          {name} {count}
        </button>
      );
    }
    const user = userEvent.setup();
    mount(
      <Tabs defaultValue="one">
        <Tabs.List aria-label="K">
          <Tabs.Tab value="one">First</Tabs.Tab>
          <Tabs.Tab value="two">Second</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="one" keepMounted>
          <Probe name="one" />
        </Tabs.Panel>
        <Tabs.Panel value="two" keepMounted>
          <Probe name="two" />
        </Tabs.Panel>
      </Tabs>,
    );
    await waitFor(() => expect(effects).toContain('mount one'));
    expect(effects, 'the hidden panel ran its effects at open').not.toContain('mount two');
    await user.click(screen.getByRole('button', { name: 'one 0' }));
    await user.click(screen.getByRole('tab', { name: 'Second' }));
    await waitFor(() => expect(effects).toContain('mount two'));
    await waitFor(() => expect(effects).toContain('unmount one'));
    await user.click(screen.getByRole('tab', { name: 'First' }));
    expect(await screen.findByRole('button', { name: 'one 1' }), 'the kept panel lost its state').toBeTruthy();
  });

  it('shares the bar between its tabs when asked to grow, as the breakpoint editor asks', () => {
    // [P81-A] Mantine's `grow`, at its one call site: three breakpoint tabs across a dialog.
    mount(
      <Tabs defaultValue="one">
        <Tabs.List aria-label="G" grow>
          <Tabs.Tab value="one">First</Tabs.Tab>
          <Tabs.Tab value="two">Second</Tabs.Tab>
        </Tabs.List>
      </Tabs>,
    );
    expect(screen.getByRole('tablist').hasAttribute('data-grow')).toBe(true);
    const rule = uiStylesText()
      .split('}')
      .find((b) => /\.mullion-tabs-list\[data-grow\] \.mullion-tabs-tab\s*\{/.test(b));
    expect(rule).toMatch(/flex:\s*1 1 0/);
  });
});

describe('SegmentedControl', () => {
  const DATA = ['grid', 'list', 'map'];

  it('is a radio group, which is the pattern for picking one value', () => {
    mount(<SegmentedControl data={DATA} defaultValue="grid" aria-label="View" />);
    expect(screen.getByRole('radiogroup', { name: 'View' })).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(screen.getByRole('radio', { name: 'grid' }).getAttribute('aria-checked')).toBe('true');
  });

  it('accepts bare strings and labelled objects, as its call sites pass both', () => {
    mount(
      <SegmentedControl
        aria-label="Mode"
        data={['auto', { value: 'manual', label: 'By hand' }]}
        defaultValue="auto"
      />,
    );
    expect(screen.getByRole('radio', { name: 'auto' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'By hand' })).toBeTruthy();
  });

  it('hands onChange the value and moves with the arrow keys', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    mount(<SegmentedControl data={DATA} defaultValue="grid" onChange={onChange} aria-label="View" />);
    screen.getByRole('radio', { name: 'grid' }).focus();
    await user.keyboard('{ArrowRight}');
    await waitFor(() => expect(onChange).toHaveBeenCalledWith('list'));
    expect(onChange.mock.calls.every(([v]) => typeof v === 'string')).toBe(true);
  });

  it('does not animate the tab indicator into place on mount either', () => {
    const { container } = mount(<TabFixture />);
    const list = container.querySelector('.mullion-tabs-list') as HTMLElement;
    expect(list.hasAttribute('data-ready'), 'the transition is live on the first render').toBe(false);
  });

  it('does not animate the indicator into place on mount', () => {
    /*
     * Found in Chromium: the indicator slid in from zero width at the left
     * edge on every mount, because its first resolved style has no
     * measurement in it and the transition then ran from that. The transition
     * is gated on `data-ready`, which arrives a frame later, and this pins the
     * mechanism rather than the appearance.
     */
    const { container } = mount(<SegmentedControl data={DATA} defaultValue="grid" aria-label="View" />);
    const group = container.querySelector('.mullion-segmented') as HTMLElement;
    expect(group.hasAttribute('data-ready'), 'the transition is live on the first render').toBe(false);
  });

  it('turns the transition on once it has measured', async () => {
    const { container } = mount(<SegmentedControl data={DATA} defaultValue="grid" aria-label="View" />);
    const group = container.querySelector('.mullion-segmented') as HTMLElement;
    await waitFor(() => expect(group.hasAttribute('data-ready')).toBe(true));
  });

  it('publishes the checked segment’s box, which is what moves the indicator', async () => {
    const user = userEvent.setup();
    const { container } = mount(<SegmentedControl data={DATA} defaultValue="grid" aria-label="View" />);
    const group = container.querySelector('.mullion-segmented') as HTMLElement;
    // jsdom reports every box as zero, so what is assertable here is that the
    // properties are written at all and that they follow the checked segment.
    // The painted position is measured in `e2e/ui-selects.spec.ts`.
    expect(group.style.getPropertyValue('--mullion-segment-width')).not.toBe('');
    await user.click(screen.getByRole('radio', { name: 'map' }));
    await waitFor(() =>
      expect(screen.getByRole('radio', { name: 'map' }).hasAttribute('data-checked')).toBe(true),
    );
  });
});

// [P81-B] The builder brief's flat sections (designer, 2026-11-03), first used by the Typography panel's
// effects: 14px/600 rows on the panel's ground, a rule above every section but the first, the inset ring.
describe('the flat accordion', () => {
  const ruleFor = (selector: string) =>
    uiStylesText()
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .split('}')
      .find((block) => block.split('{')[0]!.split(',').some((part) => part.trim() === selector));

  it('draws its sections as rows with a rule between them, and the inset ring', () => {
    mount(
      <Accordion variant="flat">
        <Accordion.Item value="a"><Accordion.Control>Stroke</Accordion.Control><Accordion.Panel>a</Accordion.Panel></Accordion.Item>
        <Accordion.Item value="b"><Accordion.Control>Shadow</Accordion.Control><Accordion.Panel>b</Accordion.Panel></Accordion.Item>
      </Accordion>,
    );
    expect(screen.getByRole('button', { name: 'Stroke' }).getAttribute('data-mullion-focus')).toBe('inset');
    expect(ruleFor(".mullion-accordion[data-variant='flat'] > .mullion-accordion-item + .mullion-accordion-item"))
      .toMatch(/border-block-start:\s*1px solid var\(--mullion-color-border\)/);
    const control = ruleFor(".mullion-accordion[data-variant='flat'] .mullion-accordion-control");
    expect(control).toMatch(/font-size:\s*var\(--mullion-font-size-sm\)/);
    expect(control).toMatch(/font-weight:\s*600/);
  });

  // [P81-B] Designer, 2026-11-03: a child section never outweighs its parent. Nested in another section (the
  // Typography editor's effects inside an element), a flat section is 14px/500; at the top level it keeps 600.
  it('draws a flat section nested in another section at 500, never heavier than its parent', () => {
    expect(ruleFor(".mullion-accordion-item .mullion-accordion[data-variant='flat'] .mullion-accordion-control"))
      .toMatch(/font-weight:\s*500/);
  });

  // A control in the header row (Typography's per-element Reset) must not sit inside the header's button,
  // which may not hold another, or inside its heading, whose name it would join.
  it('puts a section\'s actions beside its heading, outside the button and the heading', () => {
    mount(
      <Accordion>
        <Accordion.Item value="a">
          <Accordion.Control actions={<button type="button">Reset</button>}>Viewer Title</Accordion.Control>
          <Accordion.Panel>a</Accordion.Panel>
        </Accordion.Item>
      </Accordion>,
    );
    const header = screen.getByRole('button', { name: 'Viewer Title' });
    const reset = screen.getByRole('button', { name: 'Reset' });
    expect(header.contains(reset)).toBe(false);
    expect(screen.getByRole('heading', { name: 'Viewer Title' }).contains(reset)).toBe(false);
  });
});

describe('Accordion', () => {
  function AccordionFixture(props: { multiple?: boolean }) {
    return (
      <Accordion defaultValue="a" {...props}>
        <Accordion.Item value="a">
          <Accordion.Control>Appearance</Accordion.Control>
          <Accordion.Panel>appearance body</Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="b">
          <Accordion.Control>Behaviour</Accordion.Control>
          <Accordion.Panel>behaviour body</Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    );
  }

  it('gives every section a header button that reports its state', () => {
    mount(<AccordionFixture />);
    expect(screen.getByRole('button', { name: 'Appearance' }).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('button', { name: 'Behaviour' }).getAttribute('aria-expanded')).toBe('false');
  });

  it('closes the open section when another opens, unless multiple is set', async () => {
    const user = userEvent.setup();
    const { rerender } = mount(<AccordionFixture />);
    await user.click(screen.getByRole('button', { name: 'Behaviour' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Appearance' }).getAttribute('aria-expanded')).toBe('false'),
    );

    rerender(
      <MullionProvider>
        <AccordionFixture multiple />
      </MullionProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Appearance' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Appearance' }).getAttribute('aria-expanded')).toBe('true'),
    );
  });

  it('hands onChange an array of open values in both modes', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    mount(
      <Accordion multiple defaultValue={['a']} onChange={onChange}>
        <Accordion.Item value="a">
          <Accordion.Control>A</Accordion.Control>
          <Accordion.Panel>a</Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="b">
          <Accordion.Control>B</Accordion.Control>
          <Accordion.Panel>b</Accordion.Panel>
        </Accordion.Item>
      </Accordion>,
    );
    await user.click(screen.getByRole('button', { name: 'B' }));
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(Array.isArray(onChange.mock.calls.at(-1)![0])).toBe(true);
    expect(onChange.mock.calls.at(-1)![0]).toContain('b');
  });

  it('takes a single string value, which is how seven call sites hold it', () => {
    mount(
      <Accordion value="b">
        <Accordion.Item value="a">
          <Accordion.Control>A</Accordion.Control>
          <Accordion.Panel>a</Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="b">
          <Accordion.Control>B</Accordion.Control>
          <Accordion.Panel>b</Accordion.Panel>
        </Accordion.Item>
      </Accordion>,
    );
    expect(screen.getByRole('button', { name: 'B' }).getAttribute('aria-expanded')).toBe('true');
  });

  it('gives every header its own tab stop, which is the current APG pattern', async () => {
    /*
     * Roving focus was removed from the accordion pattern in
     * w3c/aria-practices#3434 and Base UI followed, so `orientation` and
     * `loopFocus` are deprecated no-ops there. Headers are reached with Tab,
     * not with the arrow keys, and this is the assertion that says so rather
     * than a comment claiming it.
     */
    const user = userEvent.setup();
    mount(<AccordionFixture />);
    const first = screen.getByRole('button', { name: 'Appearance' });
    const second = screen.getByRole('button', { name: 'Behaviour' });
    first.focus();
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement, 'an arrow key must not move between headers').toBe(first);
    await user.tab();
    await waitFor(() => expect(document.activeElement).toBe(second));
  });
});

describe('the structural axe gate', () => {
  it('all three pass with labels, a disabled item and a closed section', async () => {
    function Harness() {
      const [tab, setTab] = useState<string | null>('one');
      return (
        <>
          <Tabs value={tab} onChange={setTab}>
            <Tabs.List aria-label="Sections">
              <Tabs.Tab value="one">First</Tabs.Tab>
              <Tabs.Tab value="two" disabled>
                Second
              </Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="one">first</Tabs.Panel>
            <Tabs.Panel value="two">second</Tabs.Panel>
          </Tabs>
          <SegmentedControl aria-label="View" data={['grid', 'list']} defaultValue="grid" />
          <Accordion defaultValue="a">
            <Accordion.Item value="a">
              <Accordion.Control>Open one</Accordion.Control>
              <Accordion.Panel>body</Accordion.Panel>
            </Accordion.Item>
            <Accordion.Item value="b">
              <Accordion.Control>Closed one</Accordion.Control>
              <Accordion.Panel>body</Accordion.Panel>
            </Accordion.Item>
          </Accordion>
        </>
      );
    }
    const { container } = mount(<Harness />);
    await expectNoA11yViolations(container);
  });
});

describe('the sheet', () => {
  const blocks = () => uiStylesText().split('}');

  it('carries the active tab’s weight as a property, not as a declaration', () => {
    /*
     * The P77-C defect, and it was reintroduced in `chrome-portable.scss` as
     * recently as P80-A: `styles.tab.fontWeight` is an inline style that
     * outranks any sheet rule, so a rule setting `font-weight` on the active
     * tab would never paint. A custom property has nothing to outrank.
     */
    const active = blocks().find((b) => /\.mullion-tabs-tab\[data-[a-z-]+\]\s*\{[^}]*--mullion-tabs-tab-weight/.test(`${b}}`));
    expect(active, 'the active-tab rule is missing').toBeDefined();
    expect(active, 'the active tab must not declare a weight directly').not.toMatch(
      /\n\s*font-weight:/,
    );
  });

  it.each([
    ['a tab', '.mullion-tabs-tab', '--mullion-tabs-tab-weight', () => screen.getAllByRole('tab')[0]!],
    ['a segment', '.mullion-segmented-item', '--mullion-segment-weight', () => screen.getAllByRole('radio')[0]!],
    ['an accordion control', '.mullion-accordion-control', 'rotate\\(180deg\\)', () => screen.getAllByRole('button')[0]!],
  ])('keys %s’s active rule on an attribute the primitive writes', (_name, selector, marker, pick) => {
    /*
     * P77-C generalised, and it caught a real one in this batch: the tab's
     * active rule was written against `data-selected` and Base UI writes
     * `data-active`, so it never painted. Grepping the sheet for a colour is
     * not enough; the attribute name has to be read back out of the rule and
     * compared against the DOM.
     */
    const escaped = selector.replace('.', '\\.');
    // The attribute may head a descendant selector (the accordion's chevron
    // turns under `[data-panel-open]`), so the match stops at the brace rather
    // than requiring one immediately.
    const rule = blocks().find((b) =>
      new RegExp(`${escaped}\\[(data-[a-z-]+)\\][^{]*\\{[^}]*${marker}`).test(`${b}}`),
    );
    expect(rule, `no active-state rule found for ${selector}`).toBeDefined();
    const attr = new RegExp(`${escaped}\\[(data-[a-z-]+)\\]`).exec(rule!)?.[1];
    expect(attr).toBeTruthy();

    mount(
      <>
        <Tabs defaultValue="one">
          <Tabs.List aria-label="S">
            <Tabs.Tab value="one">First</Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="one">first</Tabs.Panel>
        </Tabs>
        <SegmentedControl aria-label="V" data={['grid']} defaultValue="grid" />
        <Accordion defaultValue="a">
          <Accordion.Item value="a">
            <Accordion.Control>A</Accordion.Control>
            <Accordion.Panel>a</Accordion.Panel>
          </Accordion.Item>
        </Accordion>
      </>,
    );
    expect(
      pick().hasAttribute(attr!),
      `the sheet styles ${selector}[${attr}] and the active element does not carry it`,
    ).toBe(true);
  });

  it('reads every tab colour from the audited tier', () => {
    const css = uiStylesText();
    expect(css).toContain('var(--mullion-tab-color)');
    expect(css).toContain('var(--mullion-tab-active-color)');
    expect(css).toContain('var(--mullion-tab-indicator-color)');
  });

  it('moves the tab indicator from Base UI’s own measurement', () => {
    const rule = blocks().find((b) => /\.mullion-tabs-indicator\s*\{/.test(b));
    expect(rule).toMatch(/var\(--active-tab-width\)/);
    expect(rule).toMatch(/var\(--active-tab-left\)/);
  });

  it('puts the segmented control on the elevation ladder, with the rule-13 hairline', () => {
    // P80-G: track on `surface`, indicator on `surfaceRaised`, and a border that is
    // `border-strong` on a light theme and transparent on a dark one (`raised-bd`).
    const indicator = blocks().find((b) => /\.mullion-segmented-indicator\s*\{/.test(b));
    expect(indicator, 'the segmented indicator rule is missing').toBeDefined();
    expect(indicator).toMatch(/border:\s*1px solid var\(--mullion-raised-bd\)/);
    expect(indicator).toMatch(/background-color:\s*var\(--mullion-color-surface-raised\)/);
    const track = blocks().find((b) => /\.mullion-segmented\s*\{/.test(b));
    // [P81-B] On `surface` unless the surface sets the hook, as the builder's panels do: their own ground is `surface`.
    expect(track).toMatch(/background-color:\s*var\(--mullion-segmented-track, var\(--mullion-color-surface\)\)/);
  });

  it('sets the settings accordion to Mantine\'s metrics, with a 16px/500 label (designer, 2026-10-26)', () => {
    // [P81-A] A section label is a heading over 14px/500 field labels, so it is one step above them.
    const rule = (selector: RegExp) => blocks().find((b) => selector.test(b)) ?? '';
    expect(rule(/\.mullion-accordion\[data-variant='separated'\]\s*\{/)).toMatch(/gap:\s*var\(--mullion-spacing-md\)/);
    const control = rule(/\.mullion-accordion-control\s*\{/);
    expect(control).toMatch(/padding-block:\s*var\(--mullion-spacing-sm\)/);
    expect(control).toMatch(/padding-inline:\s*var\(--mullion-spacing-md\)/);
    expect(control).toMatch(/font-size:\s*var\(--mullion-font-size-md\)/);
    expect(control).toMatch(/font-weight:\s*500/);
    expect(rule(/\.mullion-accordion-control:hover[^{]*\{/)).toMatch(/background-color:\s*var\(--mullion-color-surface2\)/);
    const content = rule(/\.mullion-accordion-content\s*\{/);
    expect(content).toMatch(/padding:\s*calc\(var\(--mullion-spacing-xs\) \/ 2\) var\(--mullion-spacing-md\) var\(--mullion-spacing-md\)/);
  });

  it('gives tabs Mantine\'s 16px padding with no gap, so their targets touch (designer, 2026-10-26)', () => {
    const rule = (selector: RegExp) => blocks().find((b) => selector.test(b)) ?? '';
    expect(rule(/\.mullion-tabs-list\s*\{/)).toMatch(/gap:\s*0/);
    expect(rule(/\.mullion-tabs-tab\s*\{/)).toMatch(/padding-inline:\s*var\(--mullion-spacing-md\)/);
    // Mantine's line height of 1 too, so the bar keeps the height it had.
    expect(rule(/\.mullion-tabs-tab\s*\{/)).toMatch(/line-height:\s*1;/);
  });

  it('stills every transition under prefers-reduced-motion', () => {
    const css = uiStylesText();
    for (const selector of ['.mullion-tabs-indicator', '.mullion-segmented-indicator', '.mullion-accordion-panel']) {
      const escaped = selector.replace('.', '\\.');
      const reduced = new RegExp(
        `prefers-reduced-motion[^@]*${escaped}[^@]*?\\{[^}]*transition:\\s*none`,
        's',
      );
      expect(reduced.test(css), `${selector} keeps animating under reduced motion`).toBe(true);
    }
  });

  it('gates both indicators’ transitions on data-ready', () => {
    /*
     * A transitioned property animates once from its initial value when the
     * component sheet is adopted, so an ungated indicator slides in from the
     * left edge on every page load. Both are gated the same way and the
     * attribute arrives a frame after mount.
     */
    const css = uiStylesText();
    for (const rule of [
      '.mullion-tabs-list[data-ready] .mullion-tabs-indicator',
      '.mullion-segmented[data-ready] .mullion-segmented-indicator',
    ]) {
      expect(css.includes(rule), `${rule} is not what carries the transition`).toBe(true);
    }
    for (const bare of ['.mullion-tabs-indicator', '.mullion-segmented-indicator']) {
      const escaped = bare.replace('.', '\\.');
      const block = css
        .split('}')
        .find((b) => new RegExp(`(^|\\s)${escaped}\\s*\\{`).test(b));
      expect(block, `${bare} has no base rule`).toBeDefined();
      expect(block, `${bare} declares a transition outside the gate`).not.toMatch(/transition:/);
    }
  });

  it('animates the accordion panel on Base UI’s measured height', () => {
    const rule = blocks().find((b) => /\.mullion-accordion-panel\s*\{/.test(b));
    expect(rule).toMatch(/block-size:\s*var\(--accordion-panel-height\)/);
  });
});
