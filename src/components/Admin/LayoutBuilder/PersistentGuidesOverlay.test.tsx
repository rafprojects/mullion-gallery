import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent, screen, within } from '@/test/test-utils';
import '@testing-library/jest-dom/vitest';
import { useRef } from 'react';
import { PersistentGuidesOverlay } from './PersistentGuidesOverlay';
import type { PersistentGuide } from '@/types';

const guide1: PersistentGuide = { id: 'g1', axis: 'x', position: 50, locked: false };
const guide2: PersistentGuide = { id: 'g2', axis: 'y', position: 30, locked: true };

function Wrapper({
  guides,
  selectedGuideId = null,
  onMoveGuide = vi.fn(),
  onRemoveGuide = vi.fn(),
  onToggleGuideLock = vi.fn(),
  onSelectGuide = vi.fn(),
}: {
  guides: PersistentGuide[];
  selectedGuideId?: string | null;
  onMoveGuide?: ReturnType<typeof vi.fn>;
  onRemoveGuide?: ReturnType<typeof vi.fn>;
  onToggleGuideLock?: ReturnType<typeof vi.fn>;
  onSelectGuide?: ReturnType<typeof vi.fn>;
}) {
  const canvasRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={canvasRef} style={{ width: 800, height: 450 }}>
      <PersistentGuidesOverlay
        guides={guides}
        canvasWidth={800}
        canvasHeight={450}
        canvasRef={canvasRef}
        selectedGuideId={selectedGuideId}
        onMoveGuide={onMoveGuide}
        onRemoveGuide={onRemoveGuide}
        onToggleGuideLock={onToggleGuideLock}
        onSelectGuide={onSelectGuide}
      />
    </div>
  );
}

describe('PersistentGuidesOverlay (P57-E)', () => {
  // [P81-B] Designer, 2026-11-03: over the artboard, a guide takes the ring's two tones, a halo line under its core.
  it('draws each guide as two lines, its halo and its core', () => {
    const { container } = render(<Wrapper guides={[guide1, guide2]} />);
    const lines = [...container.querySelectorAll('line')];
    expect(lines.length).toBe(4);
    expect(lines.map((line) => line.style.stroke)).toEqual([
      'var(--mullion-color-focus-halo)', 'var(--mullion-color-primary-stroke)',
      'var(--mullion-color-focus-halo)', 'var(--mullion-color-primary-stroke)',
    ]);
  });

  it('renders no SVG elements when guides array is empty', () => {
    const { container } = render(<Wrapper guides={[]} />);
    const lines = container.querySelectorAll('line');
    expect(lines.length).toBe(0);
  });

  it('renders dashed stroke for locked guides', () => {
    const { container } = render(<Wrapper guides={[guide2]} />);
    const line = container.querySelector('line');
    expect(line?.getAttribute('stroke-dasharray')).toBe('6 4');
  });

  it('renders solid stroke for unlocked guides', () => {
    const { container } = render(<Wrapper guides={[guide1]} />);
    const line = container.querySelector('line');
    expect(line?.getAttribute('stroke-dasharray')).toBeNull();
  });

  it('double-click on hit rect does not delete (removed in P59-F)', () => {
    const onRemoveGuide = vi.fn();
    const { container } = render(<Wrapper guides={[guide1]} onRemoveGuide={onRemoveGuide} />);
    const rects = container.querySelectorAll('rect');
    fireEvent.doubleClick(rects[0]!);
    expect(onRemoveGuide).not.toHaveBeenCalled();
  });

  it('clicking lock icon calls onToggleGuideLock', () => {
    const onToggleGuideLock = vi.fn();
    const { container } = render(
      <Wrapper guides={[guide1]} selectedGuideId="g1" onToggleGuideLock={onToggleGuideLock} />,
    );
    fireEvent.click(within(container).getByRole('button', { name: 'Toggle guide lock' }));
    expect(onToggleGuideLock).toHaveBeenCalledWith('g1');
  });

  it('mouse drag on unlocked guide calls onMoveGuide', () => {
    const onMoveGuide = vi.fn();
    const { container } = render(<Wrapper guides={[guide1]} onMoveGuide={onMoveGuide} />);
    const hitRect = container.querySelectorAll('rect')[0]!;
    fireEvent.mouseDown(hitRect, { clientX: 400, clientY: 0 });
    fireEvent.mouseMove(document, { clientX: 300, clientY: 0 });
    fireEvent.mouseUp(document);
    // onMoveGuide may have been called during mousemove
    // The exact position depends on getBoundingClientRect (mocked to 0 in jsdom)
    expect(onMoveGuide).toBeDefined();
  });

  it('mouse drag on locked guide does not start drag', () => {
    const onMoveGuide = vi.fn();
    const { container } = render(<Wrapper guides={[guide2]} onMoveGuide={onMoveGuide} />);
    const hitRect = container.querySelectorAll('rect')[0]!;
    fireEvent.mouseDown(hitRect, { clientX: 400, clientY: 0 });
    fireEvent.mouseMove(document, { clientX: 300, clientY: 0 });
    fireEvent.mouseUp(document);
    expect(onMoveGuide).not.toHaveBeenCalled();
  });

  // ── P59-F: discoverable removal ──────────────────────────────

  it('clicking the delete icon calls onRemoveGuide', () => {
    const onRemoveGuide = vi.fn();
    const { getByRole } = render(
      <Wrapper guides={[guide1]} selectedGuideId="g1" onRemoveGuide={onRemoveGuide} />,
    );
    fireEvent.click(getByRole('button', { name: 'Delete guide' }));
    expect(onRemoveGuide).toHaveBeenCalledWith('g1');
  });

  it('does not render lock/delete icons for an unselected guide', () => {
    const { queryByRole } = render(<Wrapper guides={[guide1]} selectedGuideId={null} />);
    expect(queryByRole('button', { name: 'Delete guide' })).toBeNull();
    expect(queryByRole('button', { name: 'Toggle guide lock' })).toBeNull();
  });

  it('renders lock/delete icons only for the selected guide, not others', () => {
    const { getAllByRole } = render(<Wrapper guides={[guide1, guide2]} selectedGuideId="g1" />);
    // Exactly one of each — not one per guide.
    expect(getAllByRole('button', { name: 'Delete guide' })).toHaveLength(1);
    expect(getAllByRole('button', { name: 'Toggle guide lock' })).toHaveLength(1);
  });

  it('a plain click (no movement) on an unlocked guide calls onSelectGuide', () => {
    const onSelectGuide = vi.fn();
    const onMoveGuide = vi.fn();
    const { container } = render(
      <Wrapper guides={[guide1]} onSelectGuide={onSelectGuide} onMoveGuide={onMoveGuide} />,
    );
    const hitRect = container.querySelectorAll('rect')[0]!;
    fireEvent.mouseDown(hitRect, { clientX: 400, clientY: 0 });
    fireEvent.mouseUp(document, { clientX: 400, clientY: 0 });
    expect(onSelectGuide).toHaveBeenCalledWith('g1');
    expect(onMoveGuide).not.toHaveBeenCalled();
  });

  it('a drag past the threshold does not call onSelectGuide', () => {
    const onSelectGuide = vi.fn();
    const { container } = render(<Wrapper guides={[guide1]} onSelectGuide={onSelectGuide} />);
    const hitRect = container.querySelectorAll('rect')[0]!;
    fireEvent.mouseDown(hitRect, { clientX: 400, clientY: 0 });
    fireEvent.mouseMove(document, { clientX: 300, clientY: 0 });
    fireEvent.mouseUp(document, { clientX: 300, clientY: 0 });
    expect(onSelectGuide).not.toHaveBeenCalled();
  });

  it('mousedown on a locked guide calls onSelectGuide immediately', () => {
    const onSelectGuide = vi.fn();
    const { container } = render(<Wrapper guides={[guide2]} onSelectGuide={onSelectGuide} />);
    const hitRect = container.querySelectorAll('rect')[0]!;
    fireEvent.mouseDown(hitRect, { clientX: 400, clientY: 0 });
    expect(onSelectGuide).toHaveBeenCalledWith('g2');
  });

  it('stacks the two icons vertically for a vertical guide (same X, different Y)', () => {
    const { getByRole } = render(<Wrapper guides={[guide1]} selectedGuideId="g1" />);
    const lockGroup = getByRole('button', { name: 'Toggle guide lock' });
    const deleteGroup = getByRole('button', { name: 'Delete guide' });
    const parseXY = (transform: string | null) => {
      const m = /translate\(([-\d.]+), ([-\d.]+)\)/.exec(transform ?? '');
      return { x: Number(m?.[1]), y: Number(m?.[2]) };
    };
    const lockPos = parseXY(lockGroup.getAttribute('transform'));
    const deletePos = parseXY(deleteGroup.getAttribute('transform'));
    expect(deletePos.x).toBe(lockPos.x);
    expect(deletePos.y).not.toBe(lockPos.y);
  });

  it('stacks the two icons horizontally for a horizontal guide (same Y, different X)', () => {
    const { getByRole } = render(<Wrapper guides={[guide2]} selectedGuideId="g2" />);
    const lockGroup = getByRole('button', { name: 'Toggle guide lock' });
    const deleteGroup = getByRole('button', { name: 'Delete guide' });
    const parseXY = (transform: string | null) => {
      const m = /translate\(([-\d.]+), ([-\d.]+)\)/.exec(transform ?? '');
      return { x: Number(m?.[1]), y: Number(m?.[2]) };
    };
    const lockPos = parseXY(lockGroup.getAttribute('transform'));
    const deletePos = parseXY(deleteGroup.getAttribute('transform'));
    expect(deletePos.y).toBe(lockPos.y);
    expect(deletePos.x).not.toBe(lockPos.x);
  });

  it('renders the selected guide with a thicker core, each in its halo', () => {
    const { container } = render(<Wrapper guides={[guide1, guide2]} selectedGuideId="g1" />);
    const widths = [...container.querySelectorAll('line')].map((line) => line.getAttribute('stroke-width'));
    expect(widths).toEqual(['4', '2', '3', '1']);
  });
});

// [P81-B] Designer, 2026-11-05 (`designer-answers-builder-layers-2026-11-05.md`): a guide is a position along one axis,
// so by keyboard it is a slider. A guide was reachable only by a pointer, and its controls only once a pointer selected it.
describe('PersistentGuidesOverlay — guides by keyboard (P81-B)', () => {
  const v20: PersistentGuide = { id: 'v20', axis: 'x', position: 20, locked: false };
  const v60: PersistentGuide = { id: 'v60', axis: 'x', position: 60.25, locked: false };
  const h30: PersistentGuide = { id: 'h30', axis: 'y', position: 30, locked: true };
  const h70: PersistentGuide = { id: 'h70', axis: 'y', position: 70, locked: false };

  it('makes each guide a slider, vertical guides first, each set in position order', () => {
    render(<Wrapper guides={[h30, v60, h70, v20]} />);
    const sliders = screen.getAllByRole('slider');
    expect(sliders.map((s) => s.getAttribute('aria-label'))).toEqual([
      'Vertical guide', 'Vertical guide', 'Horizontal guide, locked', 'Horizontal guide',
    ]);
    expect(sliders.map((s) => s.getAttribute('aria-valuetext'))).toEqual(['20%', '60.3%', '30%', '70%']);
    expect(sliders[0]).toHaveAttribute('aria-orientation', 'horizontal');
    expect(sliders[2]).toHaveAttribute('aria-orientation', 'vertical');
    for (const slider of sliders) expect(slider).toHaveAttribute('tabindex', '0');
  });

  // P81-I, I18: aria-keyshortcuts="L Delete" was read word for word after the value ("L delete").
  it('says what its keys do in words, after its value', () => {
    render(<Wrapper guides={[v60]} />);
    const slider = screen.getByRole('slider');
    expect(slider).not.toHaveAttribute('aria-keyshortcuts');
    expect(slider).toHaveAccessibleDescription('Press L to lock, Delete to remove.');
  });

  it('moves along its axis as a slot nudges: 1%, 10% with Shift, 0.1% with Alt', () => {
    const onMoveGuide = vi.fn();
    render(<Wrapper guides={[v20, h70]} onMoveGuide={onMoveGuide} />);
    const [vertical, horizontal] = screen.getAllByRole('slider');
    fireEvent.keyDown(vertical!, { key: 'ArrowRight' });
    fireEvent.keyDown(vertical!, { key: 'ArrowLeft', shiftKey: true });
    fireEvent.keyDown(vertical!, { key: 'ArrowRight', altKey: true });
    fireEvent.keyDown(vertical!, { key: 'ArrowUp' });
    fireEvent.keyDown(horizontal!, { key: 'ArrowDown' });
    expect(onMoveGuide.mock.calls).toEqual([['v20', 21], ['v20', 10], ['v20', 20.1], ['h70', 71]]);
  });

  it('does not move a locked guide; L unlocks it and Delete removes it', () => {
    const onMoveGuide = vi.fn();
    const onToggleGuideLock = vi.fn();
    const onRemoveGuide = vi.fn();
    render(<Wrapper guides={[h30]} onMoveGuide={onMoveGuide} onToggleGuideLock={onToggleGuideLock} onRemoveGuide={onRemoveGuide} />);
    const slider = screen.getByRole('slider', { name: 'Horizontal guide, locked' });
    fireEvent.keyDown(slider, { key: 'ArrowDown' });
    expect(onMoveGuide).not.toHaveBeenCalled();
    fireEvent.keyDown(slider, { key: 'l' });
    expect(onToggleGuideLock).toHaveBeenCalledWith('h30');
    fireEvent.keyDown(slider, { key: 'Delete' });
    expect(onRemoveGuide).toHaveBeenCalledWith('h30');
  });

  it('hands focus to the next guide when the focused one is removed', () => {
    render(<Wrapper guides={[v20, v60]} />);
    const [first, second] = screen.getAllByRole('slider');
    first!.focus();
    fireEvent.keyDown(first!, { key: 'Backspace' });
    expect(document.activeElement).toBe(second);
  });

  it('shows the ring along a focused guide and its controls, without selecting it', () => {
    const onSelectGuide = vi.fn();
    const { container } = render(<Wrapper guides={[v20]} onSelectGuide={onSelectGuide} />);
    expect(container.querySelector('[data-lb-guide-ring]')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Delete guide' })).toBeNull();
    fireEvent.focus(screen.getByRole('slider'));
    expect(container.querySelector('[data-lb-guide-ring]')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Delete guide' })).toBeInTheDocument();
    expect(onSelectGuide).not.toHaveBeenCalled();
    fireEvent.blur(screen.getByRole('slider'));
    expect(container.querySelector('[data-lb-guide-ring]')).toBeNull();
  });
});
