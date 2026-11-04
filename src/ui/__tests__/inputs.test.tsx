/**
 * P80-A, the input family.
 *
 * Two things here are not ordinary component tests and are the reason the
 * batch exists:
 *
 *  - the border lives on the control row rather than the input, which is what
 *    lets a unit, a stepper or a section share the field's border instead of
 *    being lined up against it by hand. `UnitScrubField` needs four `styles`
 *    overrides and a computed width to fake that today;
 *  - `TextInput` hands its `onChange` an event and `NumberInput` hands it the
 *    value, because that is how their call sites read them. Normalising one
 *    onto the other would make 136 migrated sites wrong in a way that still
 *    compiles.
 */

import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MullionProvider } from '@/ui';
import { expectNoA11yViolations } from '@/test/axe';
import { uiStylesText } from '../styles/uiStyles';
import { NumberInput, PasswordInput, Textarea, TextInput, FOCUS_ATTR } from '../components';

const mount = (ui: React.ReactNode) => render(<MullionProvider>{ui}</MullionProvider>);

describe('the field shell', () => {
  it('names the control by its label', () => {
    mount(<TextInput label="Campaign title" />);
    expect(screen.getByRole('textbox', { name: /campaign title/i })).toBeTruthy();
  });

  // [P81-A] Mantine let an explicit aria-label name the input over its visible
  // label; Base UI's field links the label with aria-labelledby, which outranks it.
  it('lets an explicit aria-label name the control over the visible label', () => {
    render(<TextInput label="External URL" aria-label="External media URL" />);
    expect(screen.getByRole('textbox', { name: 'External media URL' })).toBeTruthy();
  });

  it('describes the control by its description', () => {
    mount(<TextInput label="Slug" description="Lowercase, no spaces" />);
    expect(screen.getByRole('textbox', { name: /slug/i })).toHaveAccessibleDescription(
      /lowercase, no spaces/i,
    );
  });

  it('marks the field invalid and shows the message', () => {
    mount(<TextInput label="Slug" error="Already taken" />);
    expect(screen.getByText('Already taken')).toBeTruthy();
  });

  // [P81-B] Call sites hold "no error" as null or an empty string, as Mantine read it; the field
  // drew the sign-in form and the Add Media URL field invalid from their first render.
  it.each([null, '', false, undefined])('reads an error of %o as no error', (error) => {
    const { container } = mount(<TextInput label="Slug" error={error} />);
    expect(screen.getByRole('textbox').getAttribute('aria-invalid')).toBeNull();
    expect(container.ownerDocument.querySelector('.mullion-field-error')).toBeNull();
    expect(container.ownerDocument.querySelector('.mullion-field[data-invalid]')).toBeNull();
  });

  it.each([null, ''])('reads an error of %o on a number field as no error', (error) => {
    const { container } = mount(<NumberInput label="Width" error={error} />);
    expect(screen.getByRole('textbox').getAttribute('aria-invalid')).toBeNull();
    expect(container.ownerDocument.querySelector('.mullion-field-error')).toBeNull();
  });

  it('carries the focus attribute, so the ring rule reaches the control', () => {
    mount(<TextInput label="Slug" />);
    expect(screen.getByRole('textbox').getAttribute(FOCUS_ATTR)).toBe('');
  });
});

describe('TextInput', () => {
  it('hands onChange the event, as its call sites read it', async () => {
    const user = userEvent.setup();
    const seen: string[] = [];
    mount(<TextInput label="Title" onChange={(e) => seen.push(e.currentTarget.value)} />);
    await user.type(screen.getByRole('textbox'), 'ab');
    expect(seen).toEqual(['a', 'ab']);
  });

  it('renders both sections inside the field', () => {
    mount(
      <TextInput
        label="Price"
        leftSection={<span data-testid="left" />}
        rightSection={<span data-testid="right" />}
      />,
    );
    const row = screen.getByRole('textbox').closest('.mullion-field-control')!;
    expect(row.querySelector('[data-testid="left"]')).not.toBeNull();
    expect(row.querySelector('[data-testid="right"]')).not.toBeNull();
  });
});

describe('PasswordInput', () => {
  it('marks its reveal toggle for the muted rule', () => {
    mount(<PasswordInput label="Password" revealLabel="Show password" />);
    expect(screen.getByRole('button', { name: 'Show password' }).classList.contains('mullion-field-reveal')).toBe(true);
  });

  it('reports required to assistive technology while its mark is hidden from it', () => {
    mount(<PasswordInput label="Password" revealLabel="Show password" required />);
    expect(screen.getByLabelText(/^Password/, { selector: 'input' })).toBeRequired();
    expect(document.querySelector('.mullion-field-required')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('reveals and hides through a control a keyboard can reach', async () => {
    const user = userEvent.setup();
    mount(<PasswordInput label="Password" revealLabel="Show password" />);
    const toggle = screen.getByRole('button', { name: 'Show password' });

    // A reveal only a mouse can operate is the usual defect here.
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    await user.click(toggle);
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
  });

  it('masks the value until it is revealed', async () => {
    // This test once checked only the toggle, and the field shipped unmasked (P80-D).
    const user = userEvent.setup();
    mount(<PasswordInput label="Password" revealLabel="Show password" />);
    const field = screen.getByLabelText('Password') as HTMLInputElement;
    expect(field.type).toBe('password');
    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(field.type).toBe('text');
    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(field.type).toBe('password');
  });
});

describe('Textarea', () => {
  it('accepts input and reports it', async () => {
    const user = userEvent.setup();
    function Harness() {
      const [v, setV] = useState('');
      return <Textarea label="Notes" value={v} onChange={(e) => setV(e.currentTarget.value)} />;
    }
    mount(<Harness />);
    const box = screen.getByRole('textbox', { name: /notes/i });
    await user.type(box, 'hello');
    expect((box as HTMLTextAreaElement).value).toBe('hello');
  });

  it('renders a textarea rather than an input', () => {
    mount(<Textarea label="Notes" minRows={3} />);
    const box = screen.getByRole('textbox', { name: /notes/i });
    expect(box.tagName).toBe('TEXTAREA');
    expect(box.getAttribute('rows')).toBe('3');
  });
});

describe('NumberInput', () => {
  // [P81-B] The unit is a part of the number field, not a second field posted into its right section:
  // that was `UnitScrubField`'s seam, its computed width and its extra height.
  describe('with several units', () => {
    it('puts a picker named "Unit" in the unit slot, showing the current unit', () => {
      mount(<NumberInput label="Width" defaultValue={10} unit="px" units={['px', '%', 'em']} onUnitChange={() => {}} />);
      const picker = screen.getByRole('combobox', { name: 'Unit' });
      expect(picker.closest('.mullion-field-unit')).not.toBeNull();
      expect(picker.closest('.mullion-field-control')).not.toBeNull();
      expect(picker).toHaveTextContent('px');
      expect(picker.getAttribute(FOCUS_ATTR)).toBe('inset');
    });

    it('lists the units and reports the one chosen', async () => {
      const user = userEvent.setup();
      const onUnitChange = vi.fn();
      mount(<NumberInput label="Width" defaultValue={10} unit="px" units={['px', '%', 'em']} onUnitChange={onUnitChange} />);
      await user.click(screen.getByRole('combobox', { name: 'Unit' }));
      // The list can open a tick after the click, which a loaded run shows.
      expect((await screen.findAllByRole('option')).map((o) => o.textContent)).toEqual(['px', '%', 'em']);
      await user.click(screen.getByRole('option', { name: '%' }));
      expect(onUnitChange).toHaveBeenCalledWith('%');
    });

    it('keeps a single unit as static text', () => {
      const { container } = mount(<NumberInput label="Width" defaultValue={10} unit="px" units={['px']} onUnitChange={() => {}} />);
      expect(screen.queryByRole('combobox')).toBeNull();
      expect(container.ownerDocument.querySelector('.mullion-field-unit')).toHaveTextContent('px');
    });

    it('takes its name from the labels, or from unitLabel', () => {
      mount(<NumberInput label="Width" unit="px" units={['px', 'em']} onUnitChange={() => {}} unitLabel="Einheit" />);
      expect(screen.getByRole('combobox', { name: 'Einheit' })).toBeTruthy();
    });
  });

  // [P81-A] Mantine showed digits ungrouped unless asked; Base UI groups by
  // locale, which put "1,200" in a pixel-width field.
  it('shows a number without digit grouping', () => {
    render(<NumberInput label="Width" defaultValue={1200} />);
    expect((screen.getByRole('textbox', { name: 'Width' }) as HTMLInputElement).value).toBe('1200');
  });

  it('hands onChange the value, not an event', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    mount(<NumberInput label="Columns" defaultValue={2} onChange={onChange} />);
    const box = screen.getByRole('textbox', { name: /columns/i });
    await user.clear(box);
    await user.type(box, '5');
    await user.tab();
    expect(onChange).toHaveBeenCalled();
    const last = onChange.mock.calls.at(-1)![0];
    expect(typeof last === 'number' || last === null, `got ${JSON.stringify(last)}`).toBe(true);
  });

  it('puts the unit inside the field, sharing its border', () => {
    mount(<NumberInput label="Size" unit="px" />);
    const row = screen.getByRole('textbox', { name: /size/i }).closest('.mullion-field-control')!;
    const unit = row.querySelector('.mullion-field-unit');
    expect(unit, 'the unit is not inside the control row').not.toBeNull();
    expect(unit!.textContent).toBe('px');
  });

  it('takes a control in the unit slot, which is the point of the slot', () => {
    // The Typography panel needs a unit *picker* here. It is a node, not a
    // string, and it must land in the same slot rather than in a right
    // section that then has to be sized to match.
    mount(
      <NumberInput
        label="Font size"
        unit={<button type="button" data-testid="unit-picker">rem</button>}
      />,
    );
    const row = screen.getByRole('textbox', { name: /font size/i }).closest('.mullion-field-control')!;
    expect(row.querySelector('.mullion-field-unit [data-testid="unit-picker"]')).not.toBeNull();
  });

  it('steps the value with named buttons when controls are shown', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    mount(
      <NumberInput
        label="Gap"
        defaultValue={4}
        step={2}
        controls="flank"
        incrementLabel="Increase gap"
        decrementLabel="Decrease gap"
        onChange={onChange}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Increase gap' }));
    expect(onChange).toHaveBeenCalledWith(6);
  });
});

// [P81-B] Designer, 2026-11-03: a click on a label sets nothing off. Base UI's scrub area locked the pointer on
// every press, which in Chrome showed "Press Esc to show your cursor"; the drag starts only past 3px, with capture.
describe('dragging a number field\'s label', () => {
  const drag = (label: HTMLElement, moves: number[]) => {
    fireEvent.pointerDown(label, { pointerId: 1, button: 0, clientX: 100, pointerType: 'mouse' });
    for (const x of moves) fireEvent.pointerMove(label, { pointerId: 1, buttons: 1, clientX: 100 + x, pointerType: 'mouse' });
    fireEvent.pointerUp(label, { pointerId: 1, button: 0, clientX: 100 + (moves.at(-1) ?? 0), pointerType: 'mouse' });
  };

  it('does nothing on a press: no pointer lock, no change', () => {
    const requestPointerLock = vi.fn();
    Object.defineProperty(HTMLElement.prototype, 'requestPointerLock', { value: requestPointerLock, configurable: true });
    const onChange = vi.fn();
    mount(<NumberInput label="Gap" value={4} onChange={onChange} scrubbable />);
    drag(screen.getByText('Gap'), []);
    expect(requestPointerLock).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
    delete (HTMLElement.prototype as { requestPointerLock?: unknown }).requestPointerLock;
  });

  it('ignores a wobble under 3px, then steps the value one step every 2px', () => {
    const onChange = vi.fn();
    mount(<NumberInput label="Gap" value={4} onChange={onChange} step={1} scrubbable />);
    drag(screen.getByText('Gap'), [2]);
    expect(onChange, 'a 2px wobble is a click').not.toHaveBeenCalled();
    drag(screen.getByText('Gap'), [4, 10, 20]);
    expect(onChange).toHaveBeenLastCalledWith(14);
  });

  it('stays within min and max, on the step', () => {
    const onChange = vi.fn();
    mount(<NumberInput label="Height" value={1.4} onChange={onChange} min={0.5} max={1.6} step={0.1} scrubbable />);
    drag(screen.getByText('Height'), [10, 200]);
    expect(onChange).toHaveBeenLastCalledWith(1.6);
    drag(screen.getByText('Height'), [-6]);
    expect(onChange).toHaveBeenLastCalledWith(1.1);
  });

  it('moves an uncontrolled field too', () => {
    mount(<NumberInput label="Gap" defaultValue={4} scrubbable />);
    drag(screen.getByText('Gap'), [10]);
    expect(screen.getByRole('textbox', { name: 'Gap' })).toHaveValue('9');
  });

  // [P81-B] Designer, 2026-11-03 (the builder pass §4.4): a pair's field carries its letter inside, `X 0 %`, and in
  // a panel whose number labels drag, that letter is the label, so it drags.
  it('drags on the letter inside a field that has no label outside it', () => {
    const onChange = vi.fn();
    mount(<NumberInput aria-label="X position" leftSection="X" value={4} onChange={onChange} step={1} scrubbable />);
    const letter = screen.getByText('X');
    expect(letter.closest('.mullion-field-section-scrub'), 'the letter is the drag handle').not.toBeNull();
    drag(letter, [4, 10]);
    expect(onChange).toHaveBeenLastCalledWith(9);
  });

  // A dense panel sets its labels at the start of each row (the builder's properties); the label stays the field's
  // own, so it still names the field and drags it.
  it('puts its label at the start of the row, still naming and dragging the field', () => {
    const onChange = vi.fn();
    const { container } = mount(<NumberInput label="Radius" labelPosition="start" value={4} onChange={onChange} step={1} scrubbable />);
    expect(container.querySelector('.mullion-field')?.getAttribute('data-label-position')).toBe('start');
    expect(screen.getByRole('textbox', { name: 'Radius' })).toBeInTheDocument();
    drag(screen.getByText('Radius'), [4, 10]);
    expect(onChange).toHaveBeenLastCalledWith(9);
  });

  it('leaves a labelled field\'s section alone, the label being its handle', () => {
    mount(<NumberInput label="Gap" leftSection="G" defaultValue={4} scrubbable />);
    expect(screen.getByText('G').closest('.mullion-field-section-scrub')).toBeNull();
  });
});

// [P81-B] A scrubbing label drops nothing a plain one shows: the required mark lived only in the plain branch.
describe('the number field\'s label', () => {
  // Base UI sets `touch-action: none` on the scrub area, so on a phone a vertical swipe that started on a
  // scrubbing label did not scroll the panel.
  it('lets a vertical swipe that starts on a scrubbing label scroll the panel', () => {
    const rule = uiStylesText().replace(/\/\*[\s\S]*?\*\//g, '').split('}')
      .find((block) => block.split('{')[0]!.split(',').some((part) => part.trim() === '.mullion-field-label-scrub'));
    expect(rule).toMatch(/touch-action:\s*pan-y/);
  });

  it('keeps the required mark when it scrubs', () => {
    mount(<NumberInput label="Columns" defaultValue={2} required scrubbable />);
    const label = screen.getByText('Columns').closest('.mullion-field-label-scrub');
    expect(label, 'the label scrubs').not.toBeNull();
    expect(label!.querySelector('.mullion-field-required')).not.toBeNull();
  });
});

describe('the structural axe gate', () => {
  it('every field in the family passes with a label, a description and an error', async () => {
    const { container } = mount(
      <>
        <TextInput label="Title" description="Shown in the listing" />
        <TextInput label="Slug" error="Already taken" />
        <PasswordInput label="Password" revealLabel="Show password" />
        <Textarea label="Notes" minRows={2} />
        <NumberInput label="Columns" defaultValue={2} controls="flank" unit="px" />
        <NumberInput label="Gap" defaultValue={4} scrubbable description="Drag the label" />
      </>,
    );
    await expectNoA11yViolations(container);
  });
});

describe('the sheet', () => {
  const sheet = () => uiStylesText();

  it('puts the border on the control row, not on the input', () => {
    /*
     * This is the property the unit slot depends on. With the border on the
     * row, anything inside the row shares it and shares its height; with the
     * border on the input, a unit has to be positioned against the input and
     * forced to match its height, which is what `UnitScrubField` does with
     * four `styles` overrides and a computed width.
     */
    const blocks = sheet().split('}');
    const row = blocks.find((b) => /\.mullion-field-control\s*\{/.test(b));
    const input = blocks.find((b) => /\.mullion-field-input\s*\{/.test(b));
    expect(row, 'the control row rule is missing').toBeDefined();
    expect(row).toMatch(/border:\s*1px solid var\(--mullion-input-bd\)/);
    expect(input, 'the input rule is missing').toBeDefined();
    expect(input, 'the input must not draw its own border').toMatch(/border:\s*0/);
  });

  it('reads the border and focus border from the audited tokens', () => {
    // P76-D/H collapsed these into their ground. Both pairs are in the
    // engine's 1.4.11 audit as `input-bd on input-bg` and
    // `input-bd-focus on input-bg`, so a theme cannot reintroduce it.
    const css = sheet();
    expect(css).toContain('var(--mullion-input-bd)');
    expect(css).toContain('var(--mullion-input-bd-focus)');
    expect(css).toContain('var(--mullion-input-bg)');
    expect(css).toContain('var(--mullion-input-placeholder-color)');
  });

  /** The declarations of the first rule whose selector list contains `selector` exactly. */
  const ruleFor = (selector: string) =>
    sheet()
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .split('}')
      .find((block) => block.split('{')[0]!.split(',').some((part) => part.trim() === selector));

  // [P81-B] Designer, 2026-11-03: a red mark before anything has gone wrong is the defect of a
  // field drawn red too early, in a smaller mark. Red belongs to the error.
  it('draws the required mark in textMuted, not in the error colour', () => {
    const mark = ruleFor('.mullion-field-required');
    expect(mark, 'the required mark rule is missing').toBeDefined();
    expect(mark).toMatch(/color:\s*var\(--mullion-color-text-muted\)/);
  });

  // [P81-B] Designer, 2026-11-03: in the primary tone the eye read as switched on while the password
  // was hidden. Its state is the icon and `aria-pressed`, so it takes the cross's colours.
  it('draws the reveal eye in textMuted at rest and text on hover', () => {
    const rest = ruleFor(".mullion-field-reveal[data-variant='subtle']");
    const hover = ruleFor(".mullion-field-reveal[data-variant='subtle']:hover:not(:disabled)");
    expect(rest, 'the reveal rule is missing').toBeDefined();
    expect(rest).toMatch(/color:\s*var\(--mullion-color-text-muted\)/);
    expect(hover, 'the reveal hover rule is missing').toBeDefined();
    expect(hover).toMatch(/color:\s*var\(--mullion-color-text\)/);
  });

  it('the unit slot is separated by a border rather than by a second control', () => {
    const unit = sheet()
      .split('}')
      .find((b) => /\.mullion-field-unit\s*\{/.test(b));
    expect(unit, 'the unit slot rule is missing').toBeDefined();
    expect(unit).toMatch(/border-inline-start:\s*1px solid var\(--mullion-input-bd\)/);
    // Nothing computes a width for it. A hand-computed width is what makes
    // the current field taller than its neighbours.
    expect(unit, 'the unit slot must not pin a width').not.toMatch(/inline-size:\s*\d/);
  });
});
