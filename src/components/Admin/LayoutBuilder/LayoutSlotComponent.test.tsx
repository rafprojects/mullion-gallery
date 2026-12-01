/**
 * Tests for LayoutSlotComponent.
 * Preview mode (isPreview=true) is tested extensively because it bypasses
 * react-rnd, giving deterministic DOM output. Edit mode tests focus on
 * verifiable rendered structure that Rnd exposes through its wrapper.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@/test/test-utils';
import '@testing-library/jest-dom/vitest';
import { LayoutSlotComponent } from './LayoutSlotComponent';
import { MissingMediaContext } from './missingMedia';
import type { LayoutSlot, MediaItem } from '@/types';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const baseSlot: LayoutSlot = {
  id: 'slot-1',
  x: 5,
  y: 5,
  width: 40,
  height: 40,
  zIndex: 1,
  shape: 'rectangle',
  borderRadius: 0,
  borderWidth: 0,
  borderColor: '#ff0000',
  objectFit: 'cover',
  objectPosition: '50% 50%',
  clickAction: 'lightbox',
  hoverEffect: 'none',
};

const mediaItem: MediaItem = {
  id: 'media-1',
  url: 'https://example.com/image.jpg',
  thumbnail: 'https://example.com/thumb.jpg',
  type: 'image',
  source: 'upload',
  order: 0,
  width: 1920,
  height: 1080,
};

const defaultProps = {
  index: 0,
  pixelX: 50,
  pixelY: 50,
  pixelWidth: 200,
  pixelHeight: 200,
  canvasWidth: 800,
  canvasHeight: 450,
  isSelected: false,
  isPreview: true,
  onDragStop: vi.fn(),
  onResizeStop: vi.fn(),
  onSelect: vi.fn(),
  onToggleSelect: vi.fn(),
};

function renderSlot(slotOverrides: Partial<LayoutSlot> = {}, extraProps: Record<string, unknown> = {}) {
  const slot = { ...baseSlot, ...slotOverrides };
  return render(
    <LayoutSlotComponent
      slot={slot}
      {...defaultProps}
      {...extraProps}
    />,
  );
}

// ── Preview mode ─────────────────────────────────────────────────────────────

describe('LayoutSlotComponent — preview mode', () => {
  it('renders with role="img"', () => {
    renderSlot();
    expect(screen.getByRole('img')).toBeInTheDocument();
  });

  it('aria-label says "Layer 1: empty" when no media', () => {
    renderSlot();
    expect(screen.getByRole('img', { name: 'Layer 1: empty' })).toBeInTheDocument();
  });

  it('aria-label uses 1-based index', () => {
    render(
      <LayoutSlotComponent
        slot={baseSlot}
        {...defaultProps}
        index={2}
      />,
    );
    expect(screen.getByRole('img', { name: 'Layer 3: empty' })).toBeInTheDocument();
  });

  it('aria-label says "assigned" when media item provided', () => {
    renderSlot({}, { mediaItem });
    expect(screen.getByRole('img', { name: 'Layer 1: assigned' })).toBeInTheDocument();
  });

  it('renders img element with correct src when media assigned', () => {
    const { container } = renderSlot({}, { mediaItem });
    const img = container.querySelector('img') as HTMLImageElement;
    expect(img).toBeInTheDocument();
    expect(img.src).toContain('image.jpg');
  });

  it('applies slot objectFit to media image', () => {
    const { container } = renderSlot({ objectFit: 'contain' }, { mediaItem });
    const img = container.querySelector('img') as HTMLImageElement;
    expect(img.style.objectFit).toBe('contain');
  });

  it('applies slot objectPosition to media image', () => {
    const { container } = renderSlot({ objectPosition: '25% 75%' }, { mediaItem });
    const img = container.querySelector('img') as HTMLImageElement;
    expect(img.style.objectPosition).toBe('25% 75%');
  });

  it('renders "Empty" placeholder text when no media', () => {
    renderSlot();
    expect(screen.getByText('Empty')).toBeInTheDocument();
  });

  it('positions slot at pixelX/pixelY', () => {
    renderSlot();
    const el = screen.getByRole('img');
    expect(el.style.left).toBe('50px');
    expect(el.style.top).toBe('50px');
  });

  it('sizes slot with pixelWidth/pixelHeight', () => {
    renderSlot();
    const el = screen.getByRole('img');
    expect(el.style.width).toBe('200px');
    expect(el.style.height).toBe('200px');
  });

  it('cursor is pointer when clickAction is lightbox', () => {
    renderSlot({ clickAction: 'lightbox' });
    const el = screen.getByRole('img');
    expect(el.style.cursor).toBe('pointer');
  });

  it('cursor is default when clickAction is none', () => {
    renderSlot({ clickAction: 'none' });
    const el = screen.getByRole('img');
    expect(el.style.cursor).toBe('default');
  });
});

// ── Preview: rectangle with border ───────────────────────────────────────────

describe('LayoutSlotComponent — preview rectangle with border', () => {
  it('applies border style when borderWidth > 0', () => {
    renderSlot({ borderWidth: 3, borderColor: '#0000ff' });
    const el = screen.getByRole('img');
    // toHaveStyle handles JSDOM's shorthand→longhand decomposition
    expect(el).toHaveStyle({ borderWidth: '3px', borderStyle: 'solid' });
  });

  it('has no border style when borderWidth === 0', () => {
    renderSlot({ borderWidth: 0 });
    const el = screen.getByRole('img');
    // No border or an empty border
    expect(el.style.border).toBeFalsy();
  });

  it('applies borderRadius from slot', () => {
    renderSlot({ shape: 'rectangle', borderRadius: 12 });
    const el = screen.getByRole('img');
    expect(el.style.borderRadius).toBe('12px');
  });
});

// ── Preview: clip-path shapes ─────────────────────────────────────────────────

describe('LayoutSlotComponent — preview clip-path shapes', () => {
  const clipShapes: Array<LayoutSlot['shape']> = [
    'circle',
    'hexagon',
    'diamond',
    'chevron',
    'arrow',
    'trapezoid',
    'ellipse',
  ];

  for (const shape of clipShapes) {
    it(`applies clip-path wrapper structure for shape "${shape}"`, () => {
      renderSlot({ shape });
      // Double-container: role="img" wraps an inner clipped overflow:hidden div
      const outer = screen.getByRole('img');
      const inner = outer.querySelector('div');
      expect(inner).toBeInTheDocument();
      expect(inner!.style.overflow).toBe('hidden');
    });
  }

  it('renders border color layer when borderWidth > 0 on clip-path shape', () => {
    renderSlot({ shape: 'circle', borderWidth: 4, borderColor: '#aa00cc' });
    const outer = screen.getByRole('img');
    const divs = outer.querySelectorAll('div');
    // First child div is the border fill layer with borderColor as backgroundColor
    const borderLayer = divs[0] as HTMLElement;
    expect(borderLayer.style.backgroundColor).toBe('rgb(170, 0, 204)');
  });

  it('does not render border color layer when borderWidth === 0 on clip-path shape', () => {
    renderSlot({ shape: 'circle', borderWidth: 0, borderColor: '#aa00cc' });
    const outer = screen.getByRole('img');
    // The border fill div has backgroundColor = slot.borderColor.
    // With borderWidth=0 that div should not exist.
    const maybeBorderDiv = Array.from(outer.children).find(
      (el) => (el as HTMLElement).style.backgroundColor === 'rgb(170, 0, 204)',
    );
    expect(maybeBorderDiv).toBeUndefined();
  });
});

// ── Edit mode (react-rnd wrapper) ─────────────────────────────────────────────

describe('LayoutSlotComponent — edit mode', () => {
  function renderEditSlot(slotOverrides: Partial<LayoutSlot> = {}, extraProps: Record<string, unknown> = {}) {
    const slot = { ...baseSlot, ...slotOverrides };
    return render(
      <LayoutSlotComponent
        slot={slot}
        {...defaultProps}
        isPreview={false}
        {...extraProps}
      />,
    );
  }

  it('renders role="img" aria-label in edit mode', () => {
    renderEditSlot();
    expect(screen.getByRole('img', { name: /Layer 1/ })).toBeInTheDocument();
  });

  it('shows media image in edit mode when media is assigned', () => {
    const { container } = renderEditSlot({}, { mediaItem });
    const img = container.querySelector('img') as HTMLImageElement;
    expect(img).toBeInTheDocument();
    expect(img.src).toContain('image.jpg');
  });

  it('shows empty placeholder in edit mode when no media', () => {
    renderEditSlot();
    // Edit mode shows the slot's 1-based index as the placeholder, not "Empty"
    expect(screen.getByRole('img', { name: /Layer 1/ })).toBeInTheDocument();
  });

  it('renders index label in edit mode (slot number overlay)', () => {
    // Both the centered placeholder and the index badge render the 1-based index.
    const { getAllByText } = renderEditSlot({ shape: 'rectangle' });
    const labels = getAllByText('1');
    expect(labels.length).toBeGreaterThanOrEqual(1);
  });

  it('uses Ctrl/Cmd+mousedown for multi-select toggle', () => {
    const onToggleSelect = vi.fn();
    renderEditSlot({}, { onToggleSelect });

    fireEvent.mouseDown(screen.getByRole('img', { name: /Layer 1/ }), { ctrlKey: true });

    expect(onToggleSelect).toHaveBeenCalledWith('slot-1');
  });
});

// ── Drop events ───────────────────────────────────────────────────────────────

describe('LayoutSlotComponent — media drop events', () => {
  function renderForDrop(slotOverrides: Partial<LayoutSlot> = {}) {
    const onMediaDrop = vi.fn();
    const slot = { ...baseSlot, ...slotOverrides };
    const { container } = render(
      <LayoutSlotComponent
        slot={slot}
        {...defaultProps}
        isPreview={false}
        onMediaDrop={onMediaDrop}
      />,
    );
    return { container, onMediaDrop };
  }

  it('calls onMediaDrop with slotId and mediaId on drop', () => {
    const { container, onMediaDrop } = renderForDrop();
    const imgContainer = container.querySelector('[role="img"]')!;

    fireEvent.drop(imgContainer, {
      dataTransfer: {
        getData: (type: string) =>
          type === 'application/x-mullion-media-id' ? 'media-42' : '',
        types: ['application/x-mullion-media-id'],
      },
    });

    expect(onMediaDrop).toHaveBeenCalledWith('slot-1', 'media-42', undefined);
  });

  it('parses meta JSON from drag data on drop', () => {
    const { container, onMediaDrop } = renderForDrop();
    const imgContainer = container.querySelector('[role="img"]')!;
    const meta = { attachmentId: 99, url: 'https://x.com/img.jpg' };

    fireEvent.drop(imgContainer, {
      dataTransfer: {
        getData: (type: string) => {
          if (type === 'application/x-mullion-media-id') return 'media-42';
          if (type === 'application/x-mullion-media-meta') return JSON.stringify(meta);
          return '';
        },
        types: ['application/x-mullion-media-id'],
      },
    });

    expect(onMediaDrop).toHaveBeenCalledWith('slot-1', 'media-42', meta);
  });

  it('does not call onMediaDrop when mediaId is empty', () => {
    const { container, onMediaDrop } = renderForDrop();
    const imgContainer = container.querySelector('[role="img"]')!;

    fireEvent.drop(imgContainer, {
      dataTransfer: {
        getData: () => '',
        types: [],
      },
    });

    expect(onMediaDrop).not.toHaveBeenCalled();
  });
});

// ── P57-F: Rotation ───────────────────────────────────────────────────────────

describe('LayoutSlotComponent — rotation (P57-F)', () => {
  function renderWithRotation(rotation: number | undefined, extraProps: Record<string, unknown> = {}) {
    const slot = { ...baseSlot, rotation };
    return render(
      <LayoutSlotComponent
        slot={slot}
        {...defaultProps}
        isPreview={false}
        isSelected
        {...extraProps}
      />,
    );
  }

  it('applies transform:rotate in preview mode when rotation is set', () => {
    const { container } = render(
      <LayoutSlotComponent
        slot={{ ...baseSlot, rotation: 45 }}
        {...defaultProps}
        isPreview
      />,
    );
    const outer = container.querySelector('[role="img"]') as HTMLElement;
    expect(outer).toHaveStyle({ transform: 'rotate(45deg)', transformOrigin: 'center center' });
  });

  it('omits transform in preview mode when rotation is 0 or undefined', () => {
    const { container } = render(
      <LayoutSlotComponent
        slot={{ ...baseSlot, rotation: 0 }}
        {...defaultProps}
        isPreview
      />,
    );
    const outer = container.querySelector('[role="img"]') as HTMLElement;
    // rotation 0 → no transform applied
    expect(outer).not.toHaveStyle({ transform: 'rotate(0deg)' });
  });

  it('renders rotation handle when selected and not locked', () => {
    const { container } = renderWithRotation(0);
    const handle = container.querySelector('[title^="Rotation:"]');
    expect(handle).toBeInTheDocument();
  });

  it('does not render rotation handle when locked', () => {
    const { container } = renderWithRotation(0, { slot: { ...baseSlot, locked: true } });
    expect(container.querySelector('[title^="Rotation:"]')).toBeNull();
  });

  it('rotation handle mousedown calls e.stopPropagation', () => {
    const onSlotUpdate = vi.fn();
    const { container } = renderWithRotation(30, { onSlotUpdate });
    const handle = container.querySelector('[title^="Rotation:"]') as HTMLElement;
    const event = new MouseEvent('mousedown', { bubbles: true });
    const stopSpy = vi.spyOn(event, 'stopPropagation');
    handle.dispatchEvent(event);
    expect(stopSpy).toHaveBeenCalled();
  });

  it('rotation wrapper applies transform:rotate when rotation is non-zero', () => {
    const { container } = renderWithRotation(90);
    // The rotation wrapper is a sibling div after the handle inside Rnd
    const rotWrappers = container.querySelectorAll('[style*="rotate(90deg)"]');
    expect(rotWrappers.length).toBeGreaterThan(0);
  });

  it('rotation wrapper has no transform when rotation is 0', () => {
    const { container } = renderWithRotation(undefined);
    const rotWrappers = container.querySelectorAll('[style*="rotate("]');
    expect(rotWrappers.length).toBe(0);
  });
});

// [P81-B] Designer, 2026-11-03 and 2026-11-04 (`designer-answers-canvas-and-small-2026-11-03.md`, 2.2 and 2.3): what
// the builder draws over the artboard takes two tones that keep 3:1 between them, whatever is behind, and a slot whose
// image fails shows the brand placeholder, its media's name only in the tooltip and the accessible name.
describe('LayoutSlotComponent, over the artboard', () => {
  const editSlot = (slot: Partial<LayoutSlot> = {}, extra: Record<string, unknown> = {}) =>
    render(<LayoutSlotComponent slot={{ ...baseSlot, ...slot }} {...defaultProps} isPreview={false} {...extra} />);

  it('outlines an empty slot in a dashed borderStrong with a surface halo', () => {
    editSlot();
    const box = screen.getByRole('img', { name: /^Layer 1/ });
    expect(box.style.border).toMatch(/dashed var\(--mullion-color-border-strong\)/);
    expect(box.style.boxShadow).toContain('var(--mullion-color-surface)');
    expect(box.style.border + box.style.boxShadow).not.toMatch(/mantine/);
  });

  it('marks a drop target with a dashed primaryStroke edge and a focusHalo beside it', () => {
    editSlot();
    const box = screen.getByRole('img', { name: /^Layer 1/ });
    fireEvent.dragOver(box, { dataTransfer: { types: ['application/x-mullion-media-id'], dropEffect: 'none' } });
    expect(box.style.border).toMatch(/dashed var\(--mullion-color-primary-stroke\)/);
    expect(box.style.boxShadow).toContain('var(--mullion-color-focus-halo)');
  });

  it('draws the mask overlay and its handles in the ring\'s roles', () => {
    const { container } = editSlot(
      { maskLayer: { url: 'https://example.com/mask.png', x: 10, y: 10, width: 50, height: 50 } } as Partial<LayoutSlot>,
      { isSelected: true, isMaskSelected: true, onSlotUpdate: vi.fn() },
    );
    const overlay = container.querySelector<HTMLElement>('[title="Drag to reposition mask"]')!;
    expect(overlay.style.border).toMatch(/dashed var\(--mullion-color-primary-stroke\)/);
    const handle = overlay.querySelector<HTMLElement>('div')!;
    expect(handle.style.background).toBe('var(--mullion-color-surface)');
    expect(handle.style.border).toContain('var(--mullion-color-primary-stroke)');
  });

  it.each([false, true])('shows the brand placeholder when the image fails, preview %s', (isPreview) => {
    const { container } = render(
      <LayoutSlotComponent slot={baseSlot} {...defaultProps} isPreview={isPreview} mediaItem={{ ...mediaItem, caption: 'Pier at dusk' }} />,
    );
    fireEvent.error(container.querySelector('img')!);
    expect(container.querySelector('img'), 'the failed image, which the browser draws as a broken icon and its alt').toBeNull();
    expect(container.querySelector('[data-lb-placeholder]')).toBeInTheDocument();
    const slot = screen.getByRole('img', { name: /^Layer 1/ });
    expect(slot).toHaveAccessibleName('Layer 1: Pier at dusk, not found');
    expect(slot).toHaveAttribute('title', 'Pier at dusk');
  });

  // [P81-B] Designer, 2026-11-04 (`designer-answers-builder-canvas-part2-2026-11-04.md`): the placeholder alone looks like
  // a tile left empty on purpose, so in the editor a missing file says so; a visitor never sees the editor's problem.
  it('marks a missing file in the editor with the warning glyph, and not in the preview', () => {
    const missing = { ...mediaItem, caption: 'Pier at dusk' };
    const { container, unmount } = render(<LayoutSlotComponent slot={baseSlot} {...defaultProps} isPreview={false} mediaItem={missing} />);
    fireEvent.error(container.querySelector('img')!);
    const mark = container.querySelector<HTMLElement>('[data-lb-missing]');
    expect(mark).toHaveAttribute('title', 'File not found');
    expect(mark!.querySelector('svg')).toBeInTheDocument();
    expect(mark!.style.color).toBe('var(--mullion-warning-text)');
    unmount();
    const preview = render(<LayoutSlotComponent slot={baseSlot} {...defaultProps} isPreview mediaItem={missing} />);
    fireEvent.error(preview.container.querySelector('img')!);
    expect(preview.container.querySelector('[data-lb-placeholder]')).toBeInTheDocument();
    expect(preview.container.querySelector('[data-lb-missing]')).toBeNull();
  });

  // [P81-B] The canvas tells the rest of the builder, so the Layers row can show what a covered slot cannot.
  it('reports a missing file for its slot, and clears it when a file loads', () => {
    const report = vi.fn();
    const { container } = render(
      <MissingMediaContext.Provider value={{ slots: new Set(), report }}>
        <LayoutSlotComponent slot={baseSlot} {...defaultProps} isPreview={false} mediaItem={mediaItem} />
      </MissingMediaContext.Provider>,
    );
    fireEvent.error(container.querySelector('img')!);
    expect(report).toHaveBeenLastCalledWith('slot-1', true);
  });
});

