/**
 * Tests for MediaPickerSidebar — the media list panel used in the layout builder
 * for assigning campaign images to slots via click or drag.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@/test/test-utils';
import '@testing-library/jest-dom/vitest';
import { MediaPickerSidebar } from './MediaPickerSidebar';
import type { MediaItem, LayoutTemplate, LayoutSlot } from '@/types';

// ── Fixtures ──────────────────────────────────────────────────────────────────

function makeMedia(overrides: Partial<MediaItem> = {}): MediaItem {
  return {
    id: 'media-1',
    type: 'image',
    source: 'upload',
    url: 'https://example.com/photo.jpg',
    thumbnail: 'https://example.com/thumb.jpg',
    title: 'Test Photo',
    order: 0,
    ...overrides,
  };
}

const baseSlot: LayoutSlot = {
  id: 's1',
  x: 0,
  y: 0,
  width: 50,
  height: 50,
  zIndex: 1,
  shape: 'rectangle',
  borderRadius: 0,
  borderWidth: 0,
  borderColor: '#fff',
  objectFit: 'cover',
  objectPosition: '50% 50%',
  clickAction: 'lightbox',
  hoverEffect: 'none',
};

function makeTemplate(slots: LayoutSlot[] = [baseSlot]): LayoutTemplate {
  return {
    id: 'tpl-1',
    name: 'Test',
    schemaVersion: 1,
    canvasAspectRatio: 16 / 9,
    canvasMinWidth: 400,
    canvasMaxWidth: 800,
    backgroundColor: '#000',
    slots,
    overlays: [],
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z',
    tags: [],
  };
}

function renderSidebar({
  media = [makeMedia()],
  template = makeTemplate(),
  selectedSlotIds = new Set<string>(),
  onAssignMedia = vi.fn(),
  onClearMedia = vi.fn(),
  onAutoAssign = vi.fn(),
  onAssignSlots = vi.fn(),
} = {}) {
  render(
    <MediaPickerSidebar
      media={media}
      template={template}
      selectedSlotIds={selectedSlotIds}
      onAssignMedia={onAssignMedia}
      onClearMedia={onClearMedia}
      onAutoAssign={onAutoAssign}
      onAssignSlots={onAssignSlots}
    />,
  );
  return { onAssignMedia, onClearMedia, onAutoAssign, onAssignSlots };
}

// ── Rendering ─────────────────────────────────────────────────────────────────

describe('MediaPickerSidebar — rendering', () => {
  it('renders the media count in the header', () => {
    renderSidebar({ media: [makeMedia(), makeMedia({ id: 'media-2' })] });
    expect(screen.getByText('Media (2)')).toBeInTheDocument();
  });

  it('renders "No media items available" when media is empty', () => {
    renderSidebar({ media: [] });
    expect(screen.getByText('No media items available.')).toBeInTheDocument();
  });

  it('renders a media item title', () => {
    renderSidebar({ media: [makeMedia({ title: 'My Image' })] });
    expect(screen.getByText('My Image')).toBeInTheDocument();
  });

  it('renders fallback title with order when media has no title', () => {
    renderSidebar({ media: [makeMedia({ title: undefined, order: 3 })] });
    expect(screen.getByText('Media #4')).toBeInTheDocument();
  });

  it('renders image type label', () => {
    renderSidebar({ media: [makeMedia({ type: 'image', width: 1920, height: 1080 })] });
    expect(screen.getByText(/1920×1080/)).toBeInTheDocument();
  });

  it('renders multiple media items', () => {
    renderSidebar({
      media: [
        makeMedia({ id: '1', title: 'First' }),
        makeMedia({ id: '2', title: 'Second' }),
        makeMedia({ id: '3', title: 'Third' }),
      ],
    });
    expect(screen.getByText('First')).toBeInTheDocument();
    expect(screen.getByText('Second')).toBeInTheDocument();
    expect(screen.getByText('Third')).toBeInTheDocument();
  });
});

// ── Slot selection prompts ─────────────────────────────────────────────────────

describe('MediaPickerSidebar — slot selection prompts', () => {
  it('shows "Select a layer first" when no slot is selected', () => {
    renderSidebar({ selectedSlotIds: new Set() });
    expect(screen.getByText(/Select a layer first/)).toBeInTheDocument();
  });

  it('shows drag/assign prompt when one slot is selected', () => {
    renderSidebar({ selectedSlotIds: new Set(['s1']) });
    expect(screen.getByText(/Click or drag a media item/)).toBeInTheDocument();
  });

  it('shows "Select a layer first" when multiple slots selected', () => {
    renderSidebar({ selectedSlotIds: new Set(['s1', 's2']) });
    expect(screen.getByText(/Select a layer first/)).toBeInTheDocument();
  });
});

// ── Auto-assign button ────────────────────────────────────────────────────────

describe('MediaPickerSidebar — auto-assign button', () => {
  it('renders the Auto button', () => {
    renderSidebar();
    expect(screen.getByRole('button', { name: /Auto/i })).toBeInTheDocument();
  });

  it('Auto button is enabled when media and slots exist', () => {
    renderSidebar();
    expect(screen.getByRole('button', { name: /Auto/i })).not.toBeDisabled();
  });

  it('Auto button is disabled when no media', () => {
    renderSidebar({ media: [] });
    expect(screen.getByRole('button', { name: /Auto/i })).toBeDisabled();
  });

  it('Auto button is disabled when template has no slots', () => {
    renderSidebar({ template: makeTemplate([]) });
    expect(screen.getByRole('button', { name: /Auto/i })).toBeDisabled();
  });

  it('calls onAutoAssign when Auto-fill (forward) menu item is clicked', async () => {
    const { onAutoAssign } = renderSidebar();
    fireEvent.click(screen.getByRole('button', { name: /Auto/i }));
    const menuItem = await screen.findByRole('menuitem', { name: /Auto-fill \(forward\)/i });
    fireEvent.click(menuItem);
    expect(onAutoAssign).toHaveBeenCalledOnce();
  });
});

// ── Click-to-assign ────────────────────────────────────────────────────────────

describe('MediaPickerSidebar — click-to-assign', () => {
  it('calls onAssignMedia with slotId and mediaId when media clicked with slot selected', () => {
    const { onAssignMedia } = renderSidebar({
      media: [makeMedia({ id: 'media-1', url: 'https://example.com/photo.jpg' })],
      selectedSlotIds: new Set(['s1']),
    });

    const mediaBtn = screen.getByLabelText(/Test Photo.*unassigned/i);
    // Mantine's Image loads the `src` prop; the button wraps it
    fireEvent.click(mediaBtn);

    expect(onAssignMedia).toHaveBeenCalledWith('s1', 'media-1', expect.objectContaining({ url: 'https://example.com/photo.jpg' }));
  });

  it('does NOT call onAssignMedia when clicked with no slot selected', () => {
    const { onAssignMedia } = renderSidebar({
      media: [makeMedia({ id: 'media-1' })],
      selectedSlotIds: new Set(),
    });

    fireEvent.click(screen.getByLabelText(/Test Photo.*unassigned/i));
    expect(onAssignMedia).not.toHaveBeenCalled();
  });
});

// ── Assignments panel ─────────────────────────────────────────────────────────

describe('MediaPickerSidebar — assignments panel', () => {
  it('does not show Assignments section when no slots have media', () => {
    renderSidebar({ template: makeTemplate([baseSlot]) });
    expect(screen.queryByText('Assignments')).toBeNull();
  });

  it('shows Assignments section when a slot has media assigned', () => {
    const slotWithMedia: LayoutSlot = { ...baseSlot, mediaId: 'media-1' };
    renderSidebar({
      media: [makeMedia({ id: 'media-1', title: 'Photo A' })],
      template: makeTemplate([slotWithMedia]),
    });
    expect(screen.getByText('Assignments')).toBeInTheDocument();
  });

  it('shows slot label in assignments', () => {
    const slotWithMedia: LayoutSlot = { ...baseSlot, mediaId: 'media-1' };
    renderSidebar({
      media: [makeMedia({ id: 'media-1' })],
      template: makeTemplate([slotWithMedia]),
    });
    expect(screen.getByText('Layer 1')).toBeInTheDocument();
  });

  it('shows unassign button for assigned slot', () => {
    const slotWithMedia: LayoutSlot = { ...baseSlot, mediaId: 'media-1' };
    renderSidebar({
      media: [makeMedia({ id: 'media-1' })],
      template: makeTemplate([slotWithMedia]),
    });
    expect(screen.getByLabelText('Unassign media from layer 1')).toBeInTheDocument();
  });

  it('calls onClearMedia when unassign button clicked', () => {
    const slotWithMedia: LayoutSlot = { ...baseSlot, mediaId: 'media-1' };
    const { onClearMedia } = renderSidebar({
      media: [makeMedia({ id: 'media-1' })],
      template: makeTemplate([slotWithMedia]),
    });
    fireEvent.click(screen.getByLabelText('Unassign media from layer 1'));
    expect(onClearMedia).toHaveBeenCalledWith('s1');
  });

  it('shows assigned slot badge on media item', () => {
    const slotWithMedia: LayoutSlot = { ...baseSlot, id: 's1', mediaId: 'media-1' };
    renderSidebar({
      media: [makeMedia({ id: 'media-1', title: 'My Image' })],
      template: makeTemplate([slotWithMedia]),
    });
    // The badge shows the 1-based slot number
    // The media item aria-label should say "assigned to slot 1"
    expect(screen.getByLabelText(/assigned to layer 1/i)).toBeInTheDocument();
  });
});

// ── Drag to slot ──────────────────────────────────────────────────────────────

describe('MediaPickerSidebar — drag behavior', () => {
  it('sets media data on drag start', () => {
    renderSidebar({
      media: [makeMedia({ id: 'media-1' })],
    });

    const mediaBtn = screen.getByLabelText(/Test Photo/i);
    const dataMap: Record<string, string> = {};

    fireEvent.dragStart(mediaBtn, {
      dataTransfer: {
        setData: (type: string, value: string) => {
          dataMap[type] = value;
        },
        effectAllowed: undefined,
      },
    });

    expect(dataMap['application/x-mullion-media-id']).toBe('media-1');
    expect(dataMap['application/x-mullion-media-meta']).toBeTruthy();

    const meta = JSON.parse(dataMap['application/x-mullion-media-meta']);
    expect(meta.url).toBe('https://example.com/photo.jpg');
  });
});

// ── P81-B: the media panel (designer, 2026-11-03, the builder pass §4.9) ─────────

describe('MediaPickerSidebar — P81-B', () => {
  it('switches list and grid with a two-segment control that reports its state', () => {
    renderSidebar();
    const view = screen.getByRole('radiogroup', { name: 'View' });
    const list = within(view).getByRole('radio', { name: 'List view' });
    const grid = within(view).getByRole('radio', { name: 'Grid view' });
    expect(list).toHaveAttribute('aria-checked', 'true');
    expect(grid).toHaveAttribute('aria-checked', 'false');
    expect(screen.queryByRole('button', { name: 'List view' })).toBeNull();
  });

  it('names each item in one translated sentence', () => {
    const slots: LayoutSlot[] = [{ ...baseSlot, id: 's1', mediaId: 'media-1' }, { ...baseSlot, id: 's2', mediaId: 'media-1' }];
    renderSidebar({
      media: [makeMedia({ id: 'media-1', title: 'Pier at dusk' }), makeMedia({ id: 'media-2', title: '', order: 4 })],
      template: makeTemplate(slots),
    });
    expect(screen.getByRole('button', { name: 'Pier at dusk, assigned to Layer 1, Layer 2' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Media #5, unassigned' })).toBeInTheDocument();
  });

  it('does not fade its items while no slot is selected', () => {
    renderSidebar();
    expect(screen.getByRole('button', { name: /Test Photo/ }).style.opacity).toBe('');
  });

  it('shows the brand placeholder for a thumbnail that fails to load', () => {
    renderSidebar();
    const item = screen.getByRole('button', { name: /Test Photo/ });
    const img = item.querySelector('img')!;
    fireEvent.error(img);
    expect(item.querySelector('img')).toBeNull();
    expect(item.querySelector('[data-lb-placeholder]')).not.toBeNull();
  });

  it('draws Clear all assigns neutral, since Undo restores the slots', async () => {
    renderSidebar({ template: makeTemplate([{ ...baseSlot, mediaId: 'media-1' }]) });
    fireEvent.click(screen.getByRole('button', { name: /Auto/ }));
    const item = (await screen.findByText('Clear all assigns')).closest('[role="menuitem"]');
    expect(item).not.toHaveAttribute('data-mullion-tone', 'danger');
  });

  it('uses no Mantine colour', () => {
    const { container } = render(
      <MediaPickerSidebar media={[makeMedia()]} template={makeTemplate([{ ...baseSlot, mediaId: 'media-1' }])}
        selectedSlotIds={new Set()} onAssignMedia={vi.fn()} onClearMedia={vi.fn()} onAutoAssign={vi.fn()} onAssignSlots={vi.fn()} />,
    );
    fireEvent.click(within(container).getByRole('radio', { name: 'Grid view' }));
    // The elements' own styles: the test wrapper's Mantine provider writes a <style> of its own.
    const styles = [...container.querySelectorAll('[style]')].map((el) => el.getAttribute('style')).join(';');
    expect(styles).toContain('--mullion-color-primary-stroke');
    expect(styles).not.toContain('--mantine');
  });
});

// ── P81-B: choosing for a slot from its Media row (designer, 2026-11-04) ─────────

describe('MediaPickerSidebar — choosing for a slot (P81-B)', () => {
  it('assigns the chosen file to the slot being chosen for, and reports the choice', () => {
    const onAssignMedia = vi.fn();
    const onChosen = vi.fn();
    render(
      <MediaPickerSidebar
        media={[makeMedia({ id: 'media-1', title: 'Pier at dusk' }), makeMedia({ id: 'media-2', title: 'Gull', url: 'https://example.com/gull.jpg' })]}
        template={makeTemplate([{ ...baseSlot, id: 's1' }, { ...baseSlot, id: 's2' }])}
        selectedSlotIds={new Set(['s2'])}
        onAssignMedia={onAssignMedia}
        onClearMedia={vi.fn()}
        onAutoAssign={vi.fn()}
        onAssignSlots={vi.fn()}
        choosingSlotId="s2"
        onChosen={onChosen}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /^Gull/ }));
    expect(onAssignMedia).toHaveBeenCalledWith('s2', 'media-2', expect.objectContaining({ url: 'https://example.com/gull.jpg' }));
    expect(onChosen).toHaveBeenCalledTimes(1);
  });

  it('reports no choice when it is not choosing', () => {
    const onChosen = vi.fn();
    const { onAssignMedia } = renderSidebar({ selectedSlotIds: new Set(['s1']) });
    fireEvent.click(screen.getByRole('button', { name: /^Test Photo/ }));
    expect(onAssignMedia).toHaveBeenCalledWith('s1', 'media-1', expect.anything());
    expect(onChosen).not.toHaveBeenCalled();
  });
});

// ── P81-B: a missing file in the list (designer, 2026-11-05, `designer-answers-builder-media-2026-11-05.md` §3) ──

describe('MediaPickerSidebar — a missing file (P81-B)', () => {
  // With no thumbnail of its own, the thumbnail is the file, so its failure is the file's.
  const pier = makeMedia({ id: 'media-1', title: 'Pier at dusk', thumbnail: undefined, url: 'https://example.com/pier.jpg' });

  it('marks it with the warning glyph and "not found", as the Media row does', () => {
    renderSidebar({ media: [pier] });
    const item = screen.getByRole('button', { name: /^Pier at dusk/ });
    fireEvent.error(item.querySelector('img')!);
    expect(within(item).getByRole('img', { name: 'File not found' })).toBeInTheDocument();
    expect(item).toHaveTextContent('Pier at dusk: not found');
    expect(item).toHaveAccessibleName('Pier at dusk: not found, unassigned');
  });

  it('keeps it choosable', () => {
    const { onAssignMedia } = renderSidebar({ media: [pier], selectedSlotIds: new Set(['s1']) });
    const item = screen.getByRole('button', { name: /^Pier at dusk/ });
    fireEvent.error(item.querySelector('img')!);
    fireEvent.click(screen.getByRole('button', { name: 'Pier at dusk: not found, unassigned' }));
    expect(onAssignMedia).toHaveBeenCalledWith('s1', 'media-1', expect.anything());
  });

  it('does not call a file missing when only its own thumbnail fails', () => {
    renderSidebar({ media: [makeMedia({ id: 'media-1', title: 'Pier at dusk' })] });
    const item = screen.getByRole('button', { name: /^Pier at dusk/ });
    fireEvent.error(item.querySelector('img')!);
    expect(within(item).queryByRole('img', { name: 'File not found' })).toBeNull();
    expect(item).toHaveAccessibleName('Pier at dusk, unassigned');
  });

  it('marks it in the grid too', () => {
    renderSidebar({ media: [pier] });
    fireEvent.click(screen.getByRole('radio', { name: 'Grid view' }));
    const tile = screen.getByRole('button', { name: /^Pier at dusk/ });
    fireEvent.error(tile.querySelector('img')!);
    expect(within(tile).getByRole('img', { name: 'File not found' })).toBeInTheDocument();
    expect(tile).toHaveTextContent('Pier at dusk: not found');
  });
});

// [P81-B] The carried row "Clearing every assignment": Clear all assigns, Auto-fill (reverse) and Shuffle & fill set
// each slot through its own call, so Undo walked them back one slot a step. Each is one history entry now, named for it.
describe('MediaPickerSidebar — the Auto menu, one undo step each (P81-B)', () => {
  const slots = [{ ...baseSlot, id: 's1', mediaId: 'media-1' }, { ...baseSlot, id: 's2' }, { ...baseSlot, id: 's3', mediaId: 'media-2' }];
  const media = [makeMedia({ id: 'media-1', url: 'https://example.com/1.jpg' }), makeMedia({ id: 'media-2', url: 'https://example.com/2.jpg', attachmentId: 7 })];

  async function choose(name: string) {
    fireEvent.click(screen.getByRole('button', { name: /Auto/ }));
    fireEvent.click(await screen.findByRole('menuitem', { name }));
  }

  it('clears every assignment in one step', async () => {
    const calls = renderSidebar({ media, template: makeTemplate(slots) });
    await choose('Clear all assigns');
    const cleared = { mediaId: undefined, mediaAttachmentId: undefined, mediaUrl: undefined };
    expect(calls.onAssignSlots).toHaveBeenCalledTimes(1);
    expect(calls.onAssignSlots).toHaveBeenCalledWith({ s1: cleared, s3: cleared }, 'Clear all assigns');
    expect(calls.onClearMedia).not.toHaveBeenCalled();
  });

  it('fills in reverse in one step', async () => {
    const calls = renderSidebar({ media, template: makeTemplate(slots) });
    await choose('Auto-fill (reverse)');
    expect(calls.onAssignSlots).toHaveBeenCalledTimes(1);
    expect(calls.onAssignSlots).toHaveBeenCalledWith({
      s3: { mediaId: 'media-1', mediaAttachmentId: undefined, mediaUrl: 'https://example.com/1.jpg' },
      s2: { mediaId: 'media-2', mediaAttachmentId: 7, mediaUrl: 'https://example.com/2.jpg' },
    }, 'Auto-fill (reverse)');
    expect(calls.onAssignMedia).not.toHaveBeenCalled();
  });

  it('shuffles and fills in one step', async () => {
    const calls = renderSidebar({ media, template: makeTemplate(slots) });
    await choose('Shuffle & fill');
    expect(calls.onAssignSlots).toHaveBeenCalledTimes(1);
    const [updates, label] = calls.onAssignSlots.mock.calls[0]!;
    expect(label).toBe('Shuffle & fill');
    expect(Object.keys(updates).sort()).toEqual(['s1', 's2']);
    expect(new Set(Object.values(updates as Record<string, { mediaId: string }>).map((u) => u.mediaId))).toEqual(new Set(['media-1', 'media-2']));
    expect(calls.onAssignMedia).not.toHaveBeenCalled();
  });
});
