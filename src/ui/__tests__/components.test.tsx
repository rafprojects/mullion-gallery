/**
 * P79-C: the presentational set, one block per thing the components promise.
 *
 * jsdom computes no custom properties and resolves no cascade, so nothing here
 * asserts a painted colour. What it can prove is the contract between the TSX
 * and the sheets: which class an element carries, which data attribute a
 * variant becomes, and which inline custom property a prop value lands in.
 * The painted result is `e2e/ui-showcase.spec.ts` and the ring walk in
 * `e2e/theme-qa.spec.ts`.
 */

import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '@/test/axe';
import { listUiStyles, uiStylesText } from '../styles/uiStyles';
import {
  ActionIcon,
  Alert,
  Anchor,
  Badge,
  Box,
  Button,
  Card,
  Center,
  Chip,
  CloseButton,
  Collapse,
  ColorSwatch,
  Container,
  CopyButton,
  Divider,
  FileButton,
  Grid,
  Group,
  Image,
  Kbd,
  Loader,
  Paper,
  Progress,
  ScrollArea,
  SimpleGrid,
  Skeleton,
  Stack,
  Table,
  Text,
  Title,
  UnstyledButton,
  VisuallyHidden,
  FOCUS_ATTR,
} from '../components';

/** The inline custom properties an element carries, as the sheets read them. */
function vars(el: Element): Record<string, string> {
  const out: Record<string, string> = {};
  const style = (el as HTMLElement).style;
  for (let i = 0; i < style.length; i++) {
    const name = style.item(i);
    if (name.startsWith('--')) out[name] = style.getPropertyValue(name).trim();
  }
  return out;
}

describe('layout primitives', () => {
  it('render a scale step as a token and a number as sixteenths of a design rem (P81-F)', () => {
    const { container } = render(
      <>
        <Stack gap="md" data-testid="scale" />
        <Stack gap={4} data-testid="pixels" />
        <Stack gap="0.5em" data-testid="raw" />
      </>,
    );
    const [scale, pixels, raw] = Array.from(container.querySelectorAll('.mullion-stack'));
    expect(vars(scale!)['--mullion-gap']).toBe('var(--mullion-spacing-md)');
    expect(vars(pixels!)['--mullion-gap']).toBe('calc(0.25rem * var(--mullion-scale, 1))');
    expect(vars(raw!)['--mullion-gap']).toBe('0.5em');
  });

  it('resolve the spacing rungs below xs as spacing tokens, and only for spacing (P81-A)', () => {
    const { container } = render(<Stack gap="2xs" padding="4xs" data-testid="tight" />);
    const v = vars(container.querySelector('.mullion-stack')!);
    expect(v['--mullion-gap']).toBe('var(--mullion-spacing-2xs)');
    expect(v['--mullion-pad']).toBe('var(--mullion-spacing-4xs)');
  });

  it('put alignment on the element rather than in a rule per combination', () => {
    const { container } = render(<Group align="center" justify="space-between" wrap="nowrap" grow />);
    const group = container.querySelector('.mullion-group')!;
    expect(vars(group)).toMatchObject({
      '--mullion-align': 'center',
      '--mullion-justify': 'space-between',
      '--mullion-wrap': 'nowrap',
    });
    expect(group.hasAttribute('data-grow')).toBe(true);
  });

  it('resolve all three padding props into the one idiom the sheets read', () => {
    const { container } = render(<Center padding="sm" paddingBlock={12} paddingInline="1rem" />);
    expect(vars(container.querySelector('.mullion-center')!)).toEqual({
      '--mullion-pad': 'var(--mullion-spacing-sm)',
      '--mullion-pad-block': 'calc(0.75rem * var(--mullion-scale, 1))',
      '--mullion-pad-inline': 'calc(1rem * var(--mullion-scale, 1))',
    });
  });

  it('leave the style attribute off entirely when no prop sets a value', () => {
    const { container } = render(<Stack />);
    expect(container.querySelector('.mullion-stack')!.hasAttribute('style')).toBe(false);
  });

  it('give Box no class, and so write its padding as declarations rather than properties no rule reads (P81-A)', () => {
    const { container } = render(<Box padding="md" paddingInline={4}>content</Box>);
    const box = container.firstElementChild as HTMLElement;
    expect(box.className).toBe('');
    expect(box.style.paddingBlock).toBe('var(--mullion-spacing-md)');
    expect(box.style.paddingInline).toBe('calc(0.25rem * var(--mullion-scale, 1))');
    expect(vars(box)['--mullion-pad']).toBeUndefined();
  });

  it('map Container sizes through their own scale, not the spacing one', () => {
    const { container } = render(
      <>
        <Container size="sm" />
        <Container size={800} />
        <Container fluid />
      </>,
    );
    const [step, px, fluid] = Array.from(container.querySelectorAll('.mullion-container'));
    expect(vars(step!)['--mullion-container-size']).toBe('calc(48rem * var(--mullion-scale, 1))');
    expect(vars(px!)['--mullion-container-size']).toBe('calc(50rem * var(--mullion-scale, 1))');
    expect(fluid!.hasAttribute('data-fluid')).toBe(true);
  });

  it('carry a Grid column span and a SimpleGrid column count per breakpoint', () => {
    const { container } = render(
      <>
        <Grid gap="sm">
          <Grid.Col span={4} />
        </Grid>
        <SimpleGrid cols={{ base: 1, md: 3 }} spacing="xs" />
      </>,
    );
    expect(vars(container.querySelector('.mullion-grid-col')!)['--mullion-grid-span']).toBe('4');
    const simple = vars(container.querySelector('.mullion-simple-grid')!);
    expect(simple['--mullion-cols']).toBe('1');
    expect(simple['--mullion-cols-md']).toBe('3');
    expect(simple['--mullion-cols-sm']).toBeUndefined();
  });
});

describe('typography', () => {
  it('leads a status said in words with its role glyph when asked, and only then', () => {
    // [P81-A] Designer, 2026-11-03: a failed upload shows the danger glyph and the reason (rule 5).
    const { container } = render(
      <>
        <Text tone="danger" glyph data-testid="failed">Upload failed</Text>
        <Text tone="danger" data-testid="plain">Required</Text>
        <Text tone="muted" glyph data-testid="neutral">no role</Text>
      </>,
    );
    const failed = screen.getByTestId('failed');
    const glyph = failed.querySelector('svg.mullion-role-glyph')!;
    expect(glyph.getAttribute('aria-hidden')).toBe('true');
    expect(failed.textContent).toBe('Upload failed');
    expect(screen.getByTestId('plain').querySelector('svg')).toBeNull();
    // A tone with no status meaning has no glyph to give.
    expect(screen.getByTestId('neutral').querySelector('svg')).toBeNull();
    expect(container.querySelectorAll('.mullion-text-glyph')).toHaveLength(1);
  });

  it('turns the colour role into an attribute and never into a value', () => {
    const { container } = render(<Text tone="muted">quiet</Text>);
    const text = container.querySelector('.mullion-text')!;
    expect(text.getAttribute('data-mullion-tone')).toBe('muted');
    expect(text.getAttribute('style')).toBeNull();
  });

  it('reads the theme type scale for a scale step and passes anything else through', () => {
    const { container } = render(
      <>
        <Text size="sm" />
        <Text size="10px" />
      </>,
    );
    const [step, raw] = Array.from(container.querySelectorAll('.mullion-text'));
    expect(vars(step!)['--mullion-font-size']).toBe('var(--mullion-font-size-sm)');
    expect(vars(raw!)['--mullion-font-size']).toBe('10px');
  });

  it('renders a span when asked, and flags truncation and clamping for the sheet', () => {
    const { container } = render(
      <>
        <Text span truncate>
          one line
        </Text>
        <Text lineClamp={2}>two lines</Text>
      </>,
    );
    const [truncated, clamped] = Array.from(container.querySelectorAll('.mullion-text'));
    expect(truncated!.tagName).toBe('SPAN');
    expect(truncated!.hasAttribute('data-truncate')).toBe(true);
    expect(clamped!.tagName).toBe('P');
    expect(vars(clamped!)['--mullion-line-clamp']).toBe('2');
  });

  it('lets a Title sit at one outline level and paint another', () => {
    render(
      <Title order={3} size={5}>
        Section
      </Title>,
    );
    const heading = screen.getByRole('heading', { level: 3 });
    expect(heading.tagName).toBe('H3');
    expect(heading.getAttribute('data-level')).toBe('5');
  });

  it('makes an Anchor focusable to the framework and underlines on hover by default', () => {
    render(<Anchor href="https://example.com">link</Anchor>);
    const anchor = screen.getByRole('link');
    expect(anchor.getAttribute(FOCUS_ATTR)).toBe('');
    expect(anchor.getAttribute('data-underline')).toBe('hover');
  });

  it('renders Kbd as the element that means it', () => {
    const { container } = render(<Kbd>Esc</Kbd>);
    expect(container.querySelector('kbd')!.className).toBe('mullion-kbd');
  });
});

describe('surfaces', () => {
  it('says raised rather than naming a grey', () => {
    const { container } = render(<Paper raised withBorder radius="lg" shadow="sm" padding="md" />);
    const paper = container.querySelector('.mullion-paper')!;
    expect(paper.hasAttribute('data-raised')).toBe(true);
    expect(paper.hasAttribute('data-with-border')).toBe(true);
    expect(vars(paper)).toMatchObject({
      '--mullion-radius': 'var(--mullion-radius-lg)',
      '--mullion-shadow': 'var(--mullion-shadow-sm)',
    });
  });

  it('renders a card section as a part of the card', () => {
    const { container } = render(
      <Card padding="md">
        <Card.Section withBorder>header</Card.Section>
      </Card>,
    );
    const section = container.querySelector('.mullion-card-section')!;
    expect(section.hasAttribute('data-with-border')).toBe(true);
    expect(section.parentElement!.className).toBe('mullion-card');
  });

  it('gives a divider a separator role and drops the label when vertical', () => {
    render(
      <>
        <Divider label="Position" labelPosition="left" />
        <Divider orientation="vertical" label="ignored" />
      </>,
    );
    const [horizontal, vertical] = screen.getAllByRole('separator');
    expect(horizontal!.getAttribute('data-label-position')).toBe('left');
    expect(horizontal!.textContent).toBe('Position');
    expect(vertical!.getAttribute('aria-orientation')).toBe('vertical');
    expect(vertical!.hasAttribute('data-label-position')).toBe(false);
    expect(vertical!.textContent).toBe('');
  });
});

describe('controls', () => {
  it('hands a FileButton resetRef a function that clears the picker, as Mantine did (P81-A)', () => {
    const resetRef = createRef<() => void>() as { current: (() => void) | null };
    const { container } = render(
      <FileButton onChange={() => {}} resetRef={resetRef}>
        {(props) => <button {...props}>pick</button>}
      </FileButton>,
    );
    expect(typeof resetRef.current).toBe('function');
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    Object.defineProperty(input, 'value', { value: 'C:\\fakepath\\a.png', writable: true });
    resetRef.current!();
    expect(input.value).toBe('');
  });

  it('default to type="button" and stamp the focus attribute', () => {
    render(<Button>Save</Button>);
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button.getAttribute('type')).toBe('button');
    expect(button.getAttribute(FOCUS_ATTR)).toBe('');
  });

  it('keep an explicit type, because a submit button in a form means it', () => {
    render(<Button type="submit">Send</Button>);
    expect(screen.getByRole('button').getAttribute('type')).toBe('submit');
  });

  it('turn variant, size and tone into attributes the sheet reads', () => {
    render(
      <Button variant="light" size="xs" tone="danger" compact fullWidth>
        Delete
      </Button>,
    );
    const button = screen.getByRole('button');
    expect(button.getAttribute('data-variant')).toBe('light');
    expect(button.getAttribute('data-size')).toBe('xs');
    expect(button.getAttribute('data-mullion-tone')).toBe('danger');
    expect(button.hasAttribute('data-compact')).toBe(true);
    expect(button.hasAttribute('data-full-width')).toBe(true);
  });

  it('swap the left section for a spinner while loading, and stop taking clicks', () => {
    const onClick = vi.fn();
    render(
      <Button loading leftSection={<span>icon</span>} onClick={onClick}>
        Save
      </Button>,
    );
    const button = screen.getByRole('button');
    expect(button.hasAttribute('data-loading')).toBe(true);
    expect((button as HTMLButtonElement).disabled).toBe(true);
    expect(button.querySelector('.mullion-loader')).not.toBeNull();
    expect(screen.queryByText('icon')).toBeNull();
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('take a numeric ActionIcon size as a length rather than a scale step', () => {
    render(
      <>
        <ActionIcon aria-label="step" size="lg" />
        <ActionIcon aria-label="pixels" size={18} />
      </>,
    );
    expect(screen.getByLabelText('step').getAttribute('data-size')).toBe('lg');
    const pixels = screen.getByLabelText('pixels');
    expect(pixels.hasAttribute('data-size')).toBe(false);
    expect(vars(pixels)['--mullion-control-size']).toBe('calc(1.125rem * var(--mullion-scale, 1))');
  });

  it('disable a control with no ground at rest by its ink alone (rule 16, designer, 2026-11-03)', () => {
    // A boxed disabled icon beside a plain live one read as toggled on: the builder's undo and redo.
    const rule = uiStylesText()
      .split('}')
      .find((b) => /\.mullion-action-icon:is\(\[data-variant='subtle'\], \[data-variant='transparent'\]\):disabled:not\(\[data-loading\]\)/.test(b));
    expect(rule, 'no rule for a disabled control without a ground').toBeDefined();
    expect(rule).toMatch(/\.mullion-button:is\(\[data-variant='subtle'\], \[data-variant='transparent'\]\):disabled:not\(\[data-loading\]\)/);
    expect(rule).toMatch(/background-color:\s*transparent/);
    expect(rule).toMatch(/border-color:\s*transparent/);
    expect(rule).not.toMatch(/(?<!-)color:\s*(?!transparent)/);
  });

  it('name the close button even when nobody passes a label', () => {
    render(<CloseButton />);
    expect(screen.getByRole('button', { name: 'Close' }).className).toContain('mullion-close-button');
  });

  it('draw the close cross from the icon set, quiet until hovered', () => {
    // [P81-A] Designer, 2026-10-27 and 2026-11-03: the icon set's cross in a 22px box at 28px, so its
    // mark is Mantine's 11px; `textMuted` at rest and `text` on hover, scaling with the button's size.
    render(<CloseButton />);
    const button = screen.getByRole('button', { name: 'Close' });
    expect(button.getAttribute('data-mullion-tone')).toBe('default');
    expect(button.getAttribute('data-variant')).toBe('subtle');
    const paths = [...button.querySelectorAll('svg.mullion-close-icon path')].map((p) => p.getAttribute('d'));
    expect(paths).toEqual(['M18 6l-12 12', 'M6 6l12 12']);
    const rules = uiStylesText().split('}');
    const rest = rules.find((b) => /\.mullion-close-button\[data-variant='subtle'\]\s*\{/.test(b));
    expect(rest).toMatch(/color:\s*var\(--mullion-color-text-muted\)/);
    const hover = rules.find((b) => /\.mullion-close-button\[data-variant='subtle'\]:hover[^{]*\{/.test(b));
    expect(hover).toMatch(/color:\s*var\(--mullion-color-text\)/);
    const icon = rules.find((b) => /\.mullion-close-icon\s*\{/.test(b));
    expect(icon).toMatch(/inline-size:\s*calc\(var\(--mullion-control-size\b.*\) \* 11 \/ 14\)/);
  });

  it('keep the chip input real, in the tab order, and drawing its inset ring on the label', () => {
    const onChange = vi.fn();
    render(<Chip onChange={onChange}>Draft</Chip>);
    const input = screen.getByRole('checkbox');
    expect(input.getAttribute(FOCUS_ATTR)).toBe('sibling-inset');
    expect(input.nextElementSibling!.className).toBe('mullion-chip-label');
    fireEvent.click(input);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('open the file picker from the render prop and reset it so the same file fires again', () => {
    const onChange = vi.fn();
    const { container } = render(
      <FileButton onChange={onChange} accept="image/*">
        {(props) => <Button {...props}>Upload</Button>}
      </FileButton>,
    );
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const click = vi.spyOn(input, 'click');
    fireEvent.click(screen.getByRole('button', { name: 'Upload' }));
    expect(click).toHaveBeenCalledTimes(1);
    // Mantine's shape (P81-A): one file or null unless `multiple`.
    fireEvent.change(input, { target: { files: [] } });
    expect(onChange).toHaveBeenCalledWith(null);
    expect(input.value).toBe('');
  });

  it('expose one control to assistive technology, the visible one', async () => {
    // The hidden input once carried no name (axe `label`, critical); it is the button's mechanism, not a control.
    const { container } = render(
      <FileButton onChange={() => undefined}>
        {(props) => <Button {...props}>Upload</Button>}
      </FileButton>,
    );
    await expectNoA11yViolations(container);
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Upload']);
  });

  it('report a copy that worked and one that did not', async () => {
    const writeText = vi.fn<(value: string) => Promise<void>>().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(
      <CopyButton value="token" timeout={5}>
        {({ copied, copy }) => (
          <Button onClick={copy}>{copied ? 'Copied' : 'Copy'}</Button>
        )}
      </CopyButton>,
    );
    fireEvent.click(screen.getByRole('button'));
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeTruthy();
    expect(writeText).toHaveBeenCalledWith('token');

    writeText.mockRejectedValueOnce(new Error('denied'));
    fireEvent.click(screen.getByRole('button'));
    expect(await screen.findByRole('button', { name: 'Copy' })).toBeTruthy();
  });

  it('leave UnstyledButton with nothing but the reset', () => {
    render(<UnstyledButton>bare</UnstyledButton>);
    expect(screen.getByRole('button').className).toBe('mullion-unstyled-button');
  });
});

describe('surfaces (P81-A)', () => {
  it('keep ground and edge apart: raised sets the rung, elevated the rule-13 edge, withBorder a divider', () => {
    const { container } = render(
      <>
        <Paper elevated data-testid="panel" />
        <Card raised elevated data-testid="raised" />
        <Card raised withBorder data-testid="ceiling" />
      </>,
    );
    const attrs = (id: string) => {
      const el = container.querySelector(`[data-testid="${id}"]`)!;
      return ['data-raised', 'data-elevated', 'data-with-border'].filter((a) => el.hasAttribute(a));
    };
    expect(attrs('panel')).toEqual(['data-elevated']);
    expect(attrs('raised')).toEqual(['data-raised', 'data-elevated']);
    expect(attrs('ceiling')).toEqual(['data-raised', 'data-with-border']);
    expect(container.querySelector('[elevated]')).toBeNull();
  });
});

describe('feedback and display', () => {
  // [P81-A] Mantine parity the first flip needed.
  it('lets an alert be polite: a role the caller gives wins over the default', () => {
    render(
      <>
        <Alert tone="info" role="status">saved</Alert>
        <Alert tone="danger">failed</Alert>
      </>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('saved');
    expect(screen.getByRole('alert')).toHaveTextContent('failed');
  });

  it('gives an alert a close button only when it can be closed, named by the caller', () => {
    const onClose = vi.fn();
    const { rerender } = render(<Alert tone="danger">failed</Alert>);
    expect(screen.queryByRole('button')).toBeNull();
    rerender(
      <Alert tone="danger" onClose={onClose} closeLabel="Dismiss error">
        failed
      </Alert>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss error' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('give an alert its role, its tone and its parts', () => {
    render(
      <Alert tone="danger" title="Failed" icon={<span>!</span>}>
        body
      </Alert>,
    );
    const alert = screen.getByRole('alert');
    expect(alert.getAttribute('data-mullion-tone')).toBe('danger');
    expect(alert.getAttribute('data-variant')).toBe('light');
    expect(alert.querySelector('.mullion-alert-title')!.textContent).toBe('Failed');
    expect(alert.querySelector('.mullion-alert-icon')!.textContent).toBe('!');
  });

  it('default a badge to the primary tone in the light variant', () => {
    const { container } = render(<Badge>New</Badge>);
    const badge = container.querySelector('.mullion-badge')!;
    expect(badge.getAttribute('data-mullion-tone')).toBe('primary');
    expect(badge.getAttribute('data-variant')).toBe('light');
    expect(badge.getAttribute('data-size')).toBe('sm');
  });

  it('name a loader for a screen reader when it is the only thing on screen', () => {
    render(<Loader label="Loading campaigns" size={32} />);
    const loader = screen.getByRole('status');
    expect(loader.getAttribute('aria-label')).toBe('Loading campaigns');
    expect(vars(loader)['--mullion-loader-size']).toBe('32px');
  });

  it('hide a skeleton from the accessibility tree and show children once it is not visible', () => {
    const { container, rerender } = render(
      <Skeleton width={80} circle>
        <span>ready</span>
      </Skeleton>,
    );
    const skeleton = container.querySelector('.mullion-skeleton')!;
    expect(skeleton.getAttribute('aria-hidden')).toBe('true');
    expect(skeleton.hasAttribute('data-circle')).toBe(true);
    rerender(
      <Skeleton visible={false}>
        <span>ready</span>
      </Skeleton>,
    );
    expect(container.querySelector('.mullion-skeleton')).toBeNull();
    expect(screen.getByText('ready')).toBeTruthy();
  });

  it('fall back when an image fails, and only when a fallback was given', () => {
    const { container, rerender } = render(
      <Image src="/broken.png" fallbackSrc="/placeholder.png" alt="a campaign" />,
    );
    const image = container.querySelector('img')!;
    fireEvent.error(image);
    expect(image.getAttribute('src')).toBe('/placeholder.png');

    rerender(<Image src="/also-broken.png" alt="a campaign" />);
    fireEvent.error(container.querySelector('img')!);
    expect(container.querySelector('img')!.getAttribute('src')).toBe('/also-broken.png');

    // [P79-0] The component's own error handler was replacing the caller's.
    const onError = vi.fn();
    rerender(<Image src="/x.png" fallbackSrc="/y.png" alt="a campaign" onError={onError} />);
    fireEvent.error(container.querySelector('img')!);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(container.querySelector('img')!.getAttribute('src')).toBe('/y.png');
  });

  it('edges every swatch in border-strong, whatever its fill', () => {
    // [P81-A] Designer, 2026-10-27: Material Light's #fafafa measured 1.04:1 against a light list.
    // The fill is data and stays exact, so the edge is the part the framework draws.
    const rule = uiStylesText()
      .split('}')
      .find((b) => /\.mullion-color-swatch\s*\{/.test(b));
    expect(rule).toMatch(/border:\s*1px solid var\(--mullion-color-border-strong\)/);
  });

  it('carries a swatch colour inline, the one colour the framework takes as a prop', () => {
    const { container } = render(<ColorSwatch color="#ff0055" size={16} />);
    expect(vars(container.querySelector('.mullion-color-swatch')!)).toMatchObject({
      '--mullion-swatch-color': '#ff0055',
      '--mullion-swatch-size': '16px',
    });
  });

  it('let a link take its own element\'s attributes, a click handler among them', () => {
    // [P81-A] The media usage list's links are handled in place rather than followed.
    const onClick = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    render(
      <Anchor href="?campaign=1" onClick={onClick} data-testid="link">
        Harbour
      </Anchor>,
    );
    fireEvent.click(screen.getByRole('link', { name: 'Harbour' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('let a table, its rows and an image take their own element\'s attributes', () => {
    // [P81-A] Their consumers name tables, make rows selectable and make one image a button.
    const onRow = vi.fn();
    const onImage = vi.fn();
    render(
      <>
        <Table aria-label="campaigns">
          <Table.Tbody>
            <Table.Tr data-testid="row" data-selected="true" onClick={onRow}>
              <Table.Td>one</Table.Td>
            </Table.Tr>
          </Table.Tbody>
        </Table>
        <Image src="/x.png" alt="a cover" role="button" tabIndex={0} aria-label="open the cover" onClick={onImage} />
      </>,
    );
    expect(screen.getByRole('table', { name: 'campaigns' })).toBeTruthy();
    fireEvent.click(screen.getByTestId('row'));
    expect(onRow).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'open the cover' }));
    expect(onImage).toHaveBeenCalledOnce();
  });

  it('sizes a loader as Mantine did: 18, 22, 36, 44 and 58px', () => {
    // [P81-A] The framework's had been 16 to 40px, so the default md loader shrank from 36 to 24.
    const css = uiStylesText();
    const size = (step: string) =>
      css.match(new RegExp(`\\.mullion-loader\\[data-size='${step}'\\]\\s*\\{\\s*--mullion-loader-size:\\s*([^;]+);`))?.[1];
    expect(size('xs')).toMatch(/1\.125rem/);
    expect(size('sm')).toMatch(/1\.375rem/);
    expect(size('md')).toMatch(/2\.25rem/);
    expect(size('lg')).toMatch(/2\.75rem/);
    expect(size('xl')).toMatch(/3\.625rem/);
  });

  it('reports a progress bar\'s value and takes a name, a tone and Mantine\'s stripes', () => {
    const { container } = render(
      <>
        <span id="file-name">harbour.jpg</span>
        <Progress value={40} aria-labelledby="file-name" size="xs" striped animated />
        <Progress value={100} tone="danger" label="Upload failed" />
      </>,
    );
    const [upload, failed] = screen.getAllByRole('progressbar');
    expect(upload!.getAttribute('aria-valuenow')).toBe('40');
    expect(upload!.getAttribute('aria-labelledby')).toBe('file-name');
    expect(upload!.getAttribute('data-size')).toBe('xs');
    expect(upload!.hasAttribute('data-striped')).toBe(true);
    expect(upload!.hasAttribute('data-animated')).toBe(true);
    expect(failed!.getAttribute('aria-label')).toBe('Upload failed');
    expect(failed!.getAttribute('data-mullion-tone')).toBe('danger');
    expect((container.querySelectorAll('.mullion-progress-indicator')[0] as HTMLElement).style.width).toBe('40%');
  });

  it('shows a progress bar\'s percentage beside it, as the text it reports', () => {
    // [P81-A] Designer, 2026-11-03: on default-dark the fill's end is 2.69:1 against its track, so the number carries the value.
    const { container } = render(<Progress value={40} label="harbour.jpg" />);
    const value = container.querySelector('.mullion-progress-value')!;
    expect(value.textContent).toBe('40%');
    // The bar already reports it; the text is its picture, not a second announcement.
    expect(value.getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByRole('progressbar').getAttribute('aria-valuetext')).toBe('40%');
    const rule = uiStylesText().split('}').find((b) => /(^|\n)\s*\.mullion-progress-value\s*\{/.test(b)) ?? '';
    expect(rule).toContain('font-size: var(--mullion-font-size-xs);');
    expect(rule).toContain('font-variant-numeric: tabular-nums;');
    expect(rule).toContain('color: var(--mullion-color-text);');
  });

  it('sizes a progress bar as Mantine did, 3 to 16px, and draws it as the slider\'s track', () => {
    const css = uiStylesText();
    const size = (step: string) =>
      css.match(new RegExp(`\\.mullion-progress\\[data-size='${step}'\\]\\s*\\{\\s*--mullion-progress-size:\\s*([^;]+);`))?.[1];
    expect(size('xs')).toMatch(/0\.1875rem/);
    expect(size('sm')).toMatch(/0\.3125rem/);
    expect(size('md')).toMatch(/0\.5rem/);
    expect(size('lg')).toMatch(/0\.75rem/);
    expect(size('xl')).toMatch(/1rem/);
    const blocks = css.split('}');
    const block = (selector: RegExp) => blocks.find((b) => selector.test(b)) ?? '';
    // Rule 18: a value drawn in the primary colour is `primaryStroke`; the unfilled part is `border`.
    expect(block(/(^|\n)\s*\.mullion-progress-indicator\s*\{/)).toContain('background-color: var(--mullion-color-primary-stroke);');
    expect(block(/\.mullion-progress[^{]*\.mullion-progress-track\s*\{|(^|\n)\s*\.mullion-progress-track\s*\{/)).toContain('background-color: var(--mullion-color-border);');
    expect(block(/\.mullion-progress\[data-mullion-tone\] \.mullion-progress-indicator\s*\{/)).toContain('background-color: var(--mullion-tone);');
  });

  it('draws a loader as the designer set it: a primaryStroke arc on a border track, a tenth of its size wide', () => {
    // [P81-A] Designer, 2026-11-03: a 2px ring at every size looked spindly from 36px up.
    const blocks = uiStylesText().split('}');
    const base = blocks.find((b) => /(^|\n)\s*\.mullion-loader\s*\{/.test(b)) ?? '';
    expect(base).toMatch(/border-width:\s*max\(2px,\s*calc\(var\(--mullion-loader-size.*\)\s*\/\s*10\)\)/);
    expect(base).toMatch(/border-color:\s*var\(--mullion-color-border\);/);
    expect(base).toMatch(/border-block-start-color:\s*currentColor;/);
    expect(base).toContain('color: var(--mullion-color-primary-stroke);');
    // A partial-opacity track is a composite nobody has audited.
    expect(base).not.toContain('color-mix');
  });

  it('draws a loading control\'s spinner without a track, as Mantine\'s was', () => {
    // On a filled control `border` is not audited either; the arc alone takes the control's ink.
    const rule = uiStylesText().split('}').find((b) => /\.mullion-button \.mullion-loader,\s*\.mullion-action-icon \.mullion-loader\s*\{/.test(b)) ?? '';
    expect(rule).toContain('color: inherit;');
    expect(rule).toMatch(/border-color:\s*transparent;/);
    expect(rule).toMatch(/border-block-start-color:\s*currentColor;/);
  });

  it('turns a loader more slowly under reduced motion, rather than stopping it', () => {
    // A still loader reads as frozen. The token sheet zeroes the duration token there, so this rule is a literal.
    const text = uiStylesText();
    const media = [...text.matchAll(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n {2}\}\n/g)].map((m) => m[1]);
    const rule = media.map((m) => m.match(/\.mullion-loader\s*\{([^}]*)\}/)?.[1]).find(Boolean) ?? '';
    const seconds = Number(rule.match(/animation-duration:\s*([\d.]+)s;/)?.[1] ?? 0);
    // Slower than the 0.9s it turns at with motion on.
    expect(seconds).toBeGreaterThan(0.9);
  });

  it('sizes a loading button\'s loader from the button\'s height, as Mantine did', () => {
    // A loader at its own md step would be 36px inside a 36px button.
    // Qualified by the section class, so it outranks the loader's own size step whatever the order.
    const rule = uiStylesText().split('}').find((b) => /\.mullion-button \.mullion-loader\.mullion-button-section\s*\{/.test(b)) ?? '';
    expect(rule).toMatch(/--mullion-loader-size:\s*calc\(var\(--mullion-control-height.*\)\s*\/\s*1\.8\)/);
  });

  it('sets a left or right divider label flush to its edge, as Mantine did', () => {
    // [P81-A] 32 labelled dividers in the settings; the framework had drawn a short stub before them.
    const rule = (re: RegExp) => uiStylesText().split('}').find((b) => re.test(b)) ?? '';
    expect(rule(/\.mullion-divider\[data-label-position='left'\]::before\s*\{/)).toMatch(/display:\s*none/);
    expect(rule(/\.mullion-divider\[data-label-position='right'\]::after\s*\{/)).toMatch(/display:\s*none/);
  });

  it('draws a table as the product\'s tables were, which the designer has not changed', () => {
    // [P81-A] The Mantine adapter gave every table this look; the framework sheet had drifted from it.
    const rule = (re: RegExp) => uiStylesText().split('}').find((b) => re.test(b)) ?? '';
    const th = rule(/\.mullion-table-th\s*\{/);
    expect(th).toMatch(/text-transform:\s*uppercase/);
    expect(th).toMatch(/font-size:\s*var\(--mullion-font-size-xs\)/);
    expect(th).toMatch(/letter-spacing:\s*0\.03em/);
    expect(rule(/\.mullion-table-th,\s*\.mullion-table-td\s*\{/)).toMatch(/vertical-align:\s*middle/);
    expect(rule(/\.mullion-table-thead \.mullion-table-tr\s*\{/)).toMatch(/border-block-end:\s*2px solid/);
    const { container } = render(
      <Table>
        <Table.Tbody>
          <Table.Tr>
            <Table.Td>row</Table.Td>
          </Table.Tr>
        </Table.Tbody>
      </Table>,
    );
    expect(container.querySelector('table')!.hasAttribute('data-hover'), 'rows highlight on hover by default').toBe(true);
  });

  it('keeps the compound table spelling the codebase already uses', () => {
    const { container } = render(
      <Table.ScrollContainer minWidth={640} data-testid="scroller">
        <Table striped highlightOnHover withTableBorder verticalSpacing="xs">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Name</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            <Table.Tr>
              <Table.Td>Row</Table.Td>
            </Table.Tr>
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>,
    );
    const table = container.querySelector('table')!;
    expect(table.getAttribute('data-spacing')).toBe('xs');
    expect(table.hasAttribute('data-striped')).toBe(true);
    expect(table.hasAttribute('data-hover')).toBe(true);
    expect(container.querySelector('th')!.className).toBe('mullion-table-th');
    expect(container.querySelector('td')!.className).toBe('mullion-table-td');
    expect(vars(container.querySelector('.mullion-table-scroll')!)['--mullion-table-min-width']).toBe(
      '640px',
    );
    expect(container.querySelector('.mullion-table-scroll')!.getAttribute('data-testid')).toBe('scroller');
  });
});

describe('structural utilities', () => {
  it('clips visually hidden content instead of removing it', () => {
    render(<VisuallyHidden>skip to content</VisuallyHidden>);
    expect(screen.getByText('skip to content').className).toBe('mullion-visually-hidden');
    // [P81-A] Its consumers pass a span's own attributes: an id to describe by, aria-live to announce.
    render(
      <VisuallyHidden id="fit-help" aria-live="polite">
        fits the frame
      </VisuallyHidden>,
    );
    const help = screen.getByText('fits the frame');
    expect(help.id).toBe('fit-help');
    expect(help.getAttribute('aria-live')).toBe('polite');
  });

  it('flags a collapse open or closed and hides the closed one from assistive tech', () => {
    const { container, rerender } = render(
      <Collapse in={false} data-testid="filters">
        <button type="button">inside</button>
      </Collapse>,
    );
    const collapse = container.querySelector('.mullion-collapse')!;
    expect(collapse.hasAttribute('data-open')).toBe(false);
    expect(collapse.getAttribute('aria-hidden')).toBe('true');
    // [P79-0] Closed content is clipped rather than removed, so it has to be
    // inert or its button stays a tab stop behind a zero-height box.
    expect(collapse.hasAttribute('inert')).toBe(true);
    expect(collapse.getAttribute('data-testid')).toBe('filters');
    rerender(<Collapse in duration={120}>shown</Collapse>);
    const open = container.querySelector('.mullion-collapse')!;
    expect(open.hasAttribute('data-open')).toBe(true);
    expect(open.hasAttribute('aria-hidden')).toBe(false);
    expect(open.hasAttribute('inert')).toBe(false);
    expect(vars(open)['--mullion-collapse-duration']).toBe('120ms');
  });

  it('puts a scroll area\'s own attributes on its root and its content in a viewport', () => {
    // [P81-A] The layer list is one tab stop with its own key handler, set on the area's root.
    const onKeyDown = vi.fn();
    const { container } = render(
      <ScrollArea tabIndex={0} onKeyDown={onKeyDown} className="mullion-scrollarea" data-testid="layers" style={{ maxHeight: 460 }}>
        <p>row</p>
      </ScrollArea>,
    );
    const root = screen.getByTestId('layers');
    expect(root.classList).toContain('mullion-scroll-area');
    expect(root.classList).toContain('mullion-scrollarea');
    expect(root.style.maxHeight).toBe('460px');
    fireEvent.keyDown(root, { key: 'ArrowDown' });
    expect(onKeyDown).toHaveBeenCalledOnce();
    const viewport = container.querySelector('.mullion-scroll-area-viewport')!;
    expect(viewport.parentElement).toBe(root);
    expect(viewport.querySelector('p')!.textContent).toBe('row');
  });

  it('shows a scroll area\'s bars whenever it overflows by default, and takes Mantine\'s other modes', () => {
    // [P81-A] Designer, 2026-11-03: a bar shown only under the pointer hid that the history list had more.
    const { container } = render(
      <>
        <ScrollArea>a</ScrollArea>
        <ScrollArea type="hover">b</ScrollArea>
        <ScrollArea type="always" scrollbars="y" offsetScrollbars>c</ScrollArea>
        <ScrollArea scrollbarSize={4}>d</ScrollArea>
      </>,
    );
    const [plain, auto, always, thin] = Array.from(container.querySelectorAll('.mullion-scroll-area'));
    expect(plain!.getAttribute('data-type')).toBe('auto');
    expect(auto!.getAttribute('data-type')).toBe('hover');
    expect(always!.getAttribute('data-type')).toBe('always');
    // A vertical-only area clips sideways instead of scrolling, as Mantine's did.
    expect(always!.getAttribute('data-scrollbars')).toBe('y');
    expect((always!.querySelector('.mullion-scroll-area-viewport') as HTMLElement).style.overflowX).toBe('hidden');
    expect(always!.getAttribute('data-offset-scrollbars')).toBe('xy');
    // `always` keeps the bar mounted before anything has measured an overflow.
    expect(always!.querySelector('.mullion-scroll-area-scrollbar[data-orientation="vertical"]')).not.toBeNull();
    expect(always!.querySelector('.mullion-scroll-area-scrollbar[data-orientation="horizontal"]')).toBeNull();
    expect(vars(plain!)['--mullion-scrollbar-size']).toBeUndefined();
    expect(vars(thin!)['--mullion-scrollbar-size']).toBe('calc(0.25rem * var(--mullion-scale, 1))');
  });

  it('hides a scroll area\'s bar across an axis with nothing to scroll, whatever its type', () => {
    // Found in the captures: an `always` area drew a stub of a thumb on its horizontal bar.
    const css = uiStylesText();
    expect(css).toMatch(
      /\.mullion-scroll-area:not\(\[data-has-overflow-y\]\) > \.mullion-scroll-area-scrollbar\[data-orientation='vertical'\],\s*\.mullion-scroll-area:not\(\[data-has-overflow-x\]\) > \.mullion-scroll-area-scrollbar\[data-orientation='horizontal'\]\s*\{\s*visibility: hidden;/,
    );
  });

  it('keeps Autosize as the same scroll area, since a maximum height works on both', () => {
    expect(ScrollArea.Autosize).toBe(ScrollArea);
  });
});

describe('props the framework does not own', () => {
  // Found by building the e2e showcase: every component that reads padding
  // props took them out of the prop bag by reading `...rest` and then never
  // forwarded what was left, so a `data-testid` or an `aria-label` on a
  // layout primitive vanished. Worse, the ones that did forward `rest` put
  // `padding="md"` on the element as an attribute.
  it('forwards what it was given and keeps its own props off the element', () => {
    const { container } = render(
      <Stack padding="md" gap="sm" align="center" data-testid="passed" aria-label="a stack" id="s1" />,
    );
    const stack = container.querySelector('.mullion-stack')!;
    expect(stack.getAttribute('data-testid')).toBe('passed');
    expect(stack.getAttribute('aria-label')).toBe('a stack');
    expect(stack.getAttribute('id')).toBe('s1');
    for (const own of ['padding', 'gap', 'align', 'justify', 'paddingblock', 'paddinginline']) {
      expect(stack.hasAttribute(own), `${own} leaked onto the element as an attribute`).toBe(false);
    }
  });

  it('does the same for every component that takes padding', () => {
    const { container } = render(
      <>
        <Box padding="sm" data-testid="box" />
        <Group padding="sm" data-testid="group" />
        <Center padding="sm" data-testid="center" />
        <Container padding="sm" data-testid="container" />
        <Grid padding="sm" data-testid="grid" />
        <SimpleGrid padding="sm" data-testid="simple-grid" />
        <Paper padding="sm" data-testid="paper" />
        <Card padding="sm" data-testid="card" />
        <Alert padding="sm" data-testid="alert" />
      </>,
    );
    for (const id of [
      'box',
      'group',
      'center',
      'container',
      'grid',
      'simple-grid',
      'paper',
      'card',
      'alert',
    ]) {
      const el = container.querySelector(`[data-testid="${id}"]`);
      expect(el, `${id} dropped the caller's data-testid`).not.toBeNull();
      expect(el!.hasAttribute('padding'), `${id} leaked padding as an attribute`).toBe(false);
      // Box has no class to read a property with, so it writes the declaration (P81-A).
      const style = (el as HTMLElement).style;
      expect(
        id === 'box' ? style.paddingBlock : style.getPropertyValue('--mullion-pad'),
        `${id} did not read the padding prop`,
      ).toBe('var(--mullion-spacing-sm)');
    }
  });

  it('keeps a card section bleeding and forwarding at once', () => {
    const { container } = render(
      <Card padding="md">
        <Card.Section paddingBlock="xs" data-testid="section" aria-label="header" />
      </Card>,
    );
    const section = container.querySelector('[data-testid="section"]') as HTMLElement;
    expect(section.getAttribute('aria-label')).toBe('header');
    expect(section.hasAttribute('paddingblock')).toBe(false);
    expect(section.style.getPropertyValue('--mullion-pad-block')).toBe('var(--mullion-spacing-xs)');
  });
});

describe('the render escape hatch', () => {
  it('renders the supplied element with the component class merged in', () => {
    render(<Text render={<label className="mine" htmlFor="field" />}>Label</Text>);
    const label = screen.getByText('Label');
    expect(label.tagName).toBe('LABEL');
    expect(label.className).toBe('mullion-text mine');
    expect(label.getAttribute('for')).toBe('field');
  });

  it('lets the supplied element win every prop but the class and the custom properties', () => {
    render(
      <Button render={<a href="/go" aria-label="go elsewhere" />} tone="danger">
        Go
      </Button>,
    );
    const link = screen.getByRole('link', { name: 'go elsewhere' });
    expect(link.getAttribute('href')).toBe('/go');
    expect(link.getAttribute('data-mullion-tone')).toBe('danger');
    expect(link.getAttribute(FOCUS_ATTR)).toBe('');
  });

  it('merges the two style objects rather than letting one replace the other', () => {
    const { container } = render(
      <Stack gap="md" render={<section style={{ color: 'red' }} />} />,
    );
    const section = container.querySelector('section')!;
    expect(vars(section)['--mullion-gap']).toBe('var(--mullion-spacing-md)');
    expect(section.style.color).toBe('red');
  });

  it('hands the props to a render function', () => {
    const seen: Array<Record<string, unknown>> = [];
    render(
      <Group
        gap="sm"
        render={(props) => {
          seen.push(props);
          return <nav {...props} />;
        }}
      />,
    );
    expect(seen[0]!.className).toBe('mullion-group');
    expect(screen.getByRole('navigation')).toBeTruthy();
  });

  it('carries a ref through, because React 19 passes it as a prop', () => {
    const ref = createRef<HTMLElement>();
    render(<Text render={<span ref={ref} />}>held</Text>);
    expect(ref.current!.tagName).toBe('SPAN');
  });
});

describe('the component sheets on the framework list', () => {
  it('registers every family, after the base sheet and with the focus rule last', () => {
    const ids = listUiStyles().map((entry) => entry.id);
    expect(ids[0]).toBe('ui/base');
    for (const family of [
      'ui/layout',
      'ui/surface',
      'ui/typography',
      'ui/control',
      'ui/feedback',
      'ui/display',
      'ui/utility',
    ]) {
      expect(ids, `${family} is not registered`).toContain(family);
      expect(ids.indexOf(family)).toBeGreaterThan(ids.indexOf('ui/base'));
      expect(
        ids.indexOf('ui/tones'),
        'the tone ladder is the vocabulary every component sheet reads, so it registers first',
      ).toBeLessThan(ids.indexOf(family));
      expect(
        ids.indexOf('ui/focus'),
        'the ring must come after every component sheet, or a focusable Card loses its halo to its own elevation',
      ).toBeGreaterThan(ids.indexOf(family));
    }
  });

  it('writes every component rule into the components layer', () => {
    const text = uiStylesText();
    // The one selector that is not scoped by a `.mullion-*` class carries the
    // namespace instead, because under a light mount this sheet is adopted
    // into the document alongside the host page's own markup.
    expect(text).toContain('@layer mullion.components {');
    expect(text).toContain("[data-mullion-tone='muted']");
    expect(text).not.toMatch(/(?<!mullion-)\[data-tone=/);
  });

  // [P79-0] Custom properties inherit, so the ladder's outputs reach every
  // descendant of the element that declared the tone. A component must read
  // `--mullion-tone` only under its own attribute: the first draft read it
  // bare, so an un-toned Text inside a danger Alert painted red, an Anchor
  // inside a muted Text went muted, and a Loader inside a filled Button drew
  // the text rung on the fill.
  it('reads a tone only on the element that declared it', () => {
    const text = uiStylesText();
    const block = (selector: string) => {
      const match = text.match(new RegExp(`\\n  ${selector.replace(/[.[\]]/g, '\\$&')} \\{([^}]*)\\}`));
      expect(match, `${selector} has no rule`).not.toBeNull();
      return match![1]!;
    };
    for (const component of ['.mullion-text', '.mullion-title', '.mullion-anchor', '.mullion-loader']) {
      expect(block(component), `${component} reads the tone without declaring one`).not.toContain('--mullion-tone');
    }
    expect(text).toContain('.mullion-text[data-mullion-tone],');
    expect(text).toContain('.mullion-anchor[data-mullion-tone] {\n    color: var(--mullion-tone);');
    expect(block('.mullion-loader[data-mullion-tone]')).toContain('var(--mullion-tone)');
    // Link text is text: the default is the 4.5:1 rung, not the 3:1 stroke.
    expect(block('.mullion-anchor')).toContain('color: var(--mullion-primary-text);');
    // A spinner inside a control is part of it and takes its ink.
    expect(text).toContain('.mullion-button .mullion-loader,\n  .mullion-action-icon .mullion-loader {\n    color: inherit;');
  });

  it('keeps the ring on one attribute rather than a list of component selectors', () => {
    const text = uiStylesText();
    expect(text).toContain("[data-mullion-focus='']:focus-visible");
    expect(text).toContain("[data-mullion-focus='sibling']:focus-visible + *");
    expect(text).toContain("[data-mullion-focus='sibling-inset']:focus-visible + *");
    expect(text).toContain('outline: var(--mullion-focus-ring-width) solid var(--mullion-color-primary-stroke);');
    expect(text).toContain('outline-offset: var(--mullion-focus-ring-offset);');
    expect(text).toContain('box-shadow: 0 0 0 var(--mullion-focus-halo-width) var(--mullion-color-focus-halo);');
  });
});

describe('the role glyph (P80-A)', () => {
  /*
   * A `light` control carries its role in a 14% tint, and dichromatic vision
   * collapses it: on the shipped light palette the success and warning washes
   * are deltaE00 0.00 apart under protanopia. The glyph is the non-colour
   * signal, and a differing silhouette is the requirement rather than a
   * detail.
   */
  const glyphOf = (el: HTMLElement) => el.querySelector('.mullion-role-glyph');

  it.each(['success', 'warning', 'danger', 'info'] as const)(
    'a %s Badge supplies its role glyph by default',
    (tone) => {
      const { container } = render(<Badge tone={tone}>Tier 2</Badge>);
      const badge = container.querySelector('.mullion-badge') as HTMLElement;
      expect(glyphOf(badge), `a ${tone} badge has no non-colour signal`).not.toBeNull();
      expect(glyphOf(badge)!.getAttribute('aria-hidden')).toBe('true');
    },
  );

  it.each(['default', 'muted', 'primary'] as const)(
    'a %s Badge supplies none, because it carries no status meaning',
    (tone) => {
      const { container } = render(<Badge tone={tone}>Tier 2</Badge>);
      expect(glyphOf(container.querySelector('.mullion-badge') as HTMLElement)).toBeNull();
    },
  );

  it('the four silhouettes differ from each other', () => {
    // Four variations on a disc would measure identically and signal nothing.
    const paths = (['success', 'warning', 'danger', 'info'] as const).map((tone) => {
      const { container } = render(<Badge tone={tone}>x</Badge>);
      return container.querySelector('.mullion-role-glyph path')!.getAttribute('d');
    });
    expect(new Set(paths).size, 'two roles share a glyph outline').toBe(4);
  });

  it('an explicit icon wins, and `false` declines the default', () => {
    const { container: given } = render(
      <Badge tone="success" icon={<span data-testid="mine" />}>
        Tier 2
      </Badge>,
    );
    expect(given.querySelector('[data-testid="mine"]')).not.toBeNull();
    expect(given.querySelector('.mullion-role-glyph')).toBeNull();

    const { container: declined } = render(
      <Badge tone="success" icon={false}>
        Tier 2
      </Badge>,
    );
    expect(declined.querySelector('.mullion-role-glyph')).toBeNull();
  });

  it('Alert and Button take the same default', () => {
    const { container: alert } = render(<Alert tone="danger">Something failed</Alert>);
    expect(alert.querySelector('.mullion-role-glyph')).not.toBeNull();

    const { container: button } = render(<Button tone="warning">Continue</Button>);
    expect(button.querySelector('.mullion-role-glyph')).not.toBeNull();

    const { container: declined } = render(
      <Button tone="warning" leftSection={false}>
        Continue
      </Button>,
    );
    expect(declined.querySelector('.mullion-role-glyph')).toBeNull();
  });

  /*
   * P80-G, the designer's answer to question 4: yes on `filled`, status tones
   * only. It turned out to have been the behaviour since P80-A, because the
   * default never looked at the variant; this pins it so it cannot narrow.
   */
  it.each(['success', 'warning', 'danger', 'info'] as const)(
    'a filled %s Alert, Badge and Button carry the glyph by default and can decline it',
    (tone) => {
      const filled = render(
        <>
          <Alert tone={tone} variant="filled">a</Alert>
          <Badge tone={tone} variant="filled">b</Badge>
          <Button tone={tone} variant="filled">c</Button>
        </>,
      );
      expect(filled.container.querySelectorAll('.mullion-role-glyph')).toHaveLength(3);
      filled.unmount();

      const declined = render(
        <>
          <Alert tone={tone} variant="filled" icon={false}>a</Alert>
          <Badge tone={tone} variant="filled" icon={false}>b</Badge>
          <Button tone={tone} variant="filled" leftSection={false}>c</Button>
        </>,
      );
      expect(declined.container.querySelectorAll('.mullion-role-glyph')).toHaveLength(0);
    },
  );

  it('a filled primary or neutral control takes no glyph: emphasis is not a status', () => {
    const { container } = render(
      <>
        <Button variant="filled">Save</Button>
        <Badge tone="primary" variant="filled">New</Badge>
      </>,
    );
    expect(container.querySelector('.mullion-role-glyph')).toBeNull();
  });

  it('the glyph is never the accessible name', () => {
    // It is a redundant signal beside the label. A screen-reader user has the
    // text, and an aria-hidden glyph keeps it that way.
    render(<Alert tone="danger" title="Upload failed">body</Alert>);
    expect(screen.getByRole('alert')).toHaveTextContent('Upload failed');
    for (const g of document.querySelectorAll('.mullion-role-glyph')) {
      expect(g.getAttribute('aria-hidden')).toBe('true');
    }
  });
});
