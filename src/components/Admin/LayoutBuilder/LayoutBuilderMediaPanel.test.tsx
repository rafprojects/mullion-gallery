/**
 * The builder's media panel (P81-B; designer, 2026-11-03, the builder pass §4.9). Its asset library is a flat section
 * row, and deleting a library asset asks first: it leaves every campaign at once and Undo cannot bring it back.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@/test/test-utils';
import type { IDockviewPanelProps } from 'dockview';

const dock = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock('./BuilderDockContext', () => ({ useBuilderDock: () => dock.value }));

import { LayoutBuilderMediaPanel } from './LayoutBuilderMediaPanel';

const asset = { id: 'a1', name: 'Circle Mask', url: 'https://example.com/circle.png', isUniversal: false, tags: [], uploadedAt: '2025-01-01' };

function renderPanel(designAssetsOpen = true, choosing: { slotId: string; slotNumber: number } | null = null) {
  const handleDeleteLibraryAsset = vi.fn().mockResolvedValue(undefined);
  const setDesignAssetsOpen = vi.fn();
  const endChoosing = vi.fn();
  dock.value = {
    builder: {
      template: { id: 't', name: 'T', slots: [], overlays: [] },
      selectedSlotIds: new Set<string>(),
      assignMediaToSlot: vi.fn(),
      clearSlotMedia: vi.fn(),
    },
    apiClient: {},
    media: [],
    campaigns: [],
    selectedCampaignId: null,
    setSelectedCampaignId: vi.fn(),
    assetLibrary: [asset],
    designAssetsOpen,
    setDesignAssetsOpen,
    handleDeleteLibraryAsset,
    handleSetAssetUniversal: vi.fn(),
    handleSetAssetTags: vi.fn(),
    handleAutoAssign: vi.fn(),
    choosing,
    endChoosing,
  };
  render(<LayoutBuilderMediaPanel {...({} as IDockviewPanelProps)} />);
  return { handleDeleteLibraryAsset, setDesignAssetsOpen, endChoosing };
}

describe('LayoutBuilderMediaPanel (P81-B)', () => {
  beforeEach(() => { dock.value = {}; });

  it('draws the asset library as a flat section row', () => {
    renderPanel();
    const control = screen.getByRole('button', { name: 'Asset library' });
    expect(control.closest('.mullion-accordion')).toHaveAttribute('data-variant', 'flat');
    expect(control).toHaveAttribute('aria-expanded', 'true');
  });

  it('opens and closes the asset library through the builder', () => {
    const { setDesignAssetsOpen } = renderPanel(false);
    fireEvent.click(screen.getByRole('button', { name: 'Asset library' }));
    expect(setDesignAssetsOpen).toHaveBeenCalledWith(true);
  });

  it('asks before deleting a library asset, and deletes only when confirmed', async () => {
    const { handleDeleteLibraryAsset } = renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'More actions for Circle Mask' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete…' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete asset?' });
    expect(dialog).toHaveTextContent('Delete "Circle Mask"? This cannot be undone.');
    expect(handleDeleteLibraryAsset).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(handleDeleteLibraryAsset).toHaveBeenCalledWith('a1'));
  });

  it('leaves the asset when the question is cancelled', async () => {
    const { handleDeleteLibraryAsset } = renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'More actions for Circle Mask' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete…' }));
    await screen.findByRole('dialog', { name: 'Delete asset?' });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(handleDeleteLibraryAsset).not.toHaveBeenCalled();
  });

  // [P81-B] Choosing for a slot from its Media row (designer, 2026-11-04, §3).
  it('says at its top which slot it is choosing for, and announces it', () => {
    renderPanel(false, { slotId: 's2', slotNumber: 2 });
    const line = screen.getByRole('status');
    expect(line).toHaveTextContent('Choosing for Layer 2');
    expect(line.compareDocumentPosition(screen.getByRole('button', { name: 'Add media' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  // P81-I, I14: the status is mounted with its text, which a live region does not announce, and focus moves into the
  // files a frame later. The files are a group named for the choice, which a reader says as focus enters it.
  it('names the files it offers for the slot it is choosing for', () => {
    renderPanel(false, { slotId: 's2', slotNumber: 2 });
    expect(screen.getByRole('group', { name: 'Choosing for Layer 2' })).toBeInTheDocument();
  });

  it('says nothing of choosing otherwise', () => {
    renderPanel(false);
    expect(screen.queryByText(/Choosing for/)).toBeNull();
    expect(screen.queryByRole('group', { name: /Choosing for/ })).toBeNull();
  });

  it('leaves choosing on Escape, before the builder can take the key', () => {
    const { endChoosing } = renderPanel(false, { slotId: 's2', slotNumber: 2 });
    const outer = vi.fn();
    const panel = screen.getByRole('status').closest('[data-lb-media-panel]')!;
    panel.parentElement!.addEventListener('keydown', outer);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Add media' }), { key: 'Escape' });
    expect(endChoosing).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();
  });

  it('leaves choosing from its own Cancel', () => {
    const { endChoosing } = renderPanel(false, { slotId: 's2', slotNumber: 2 });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(endChoosing).toHaveBeenCalledTimes(1);
  });

  it('lets Escape through when it is not choosing', () => {
    renderPanel(false);
    const outer = vi.fn();
    const panel = document.querySelector('[data-lb-media-panel]')!;
    panel.parentElement!.addEventListener('keydown', outer);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Add media' }), { key: 'Escape' });
    expect(outer).toHaveBeenCalledTimes(1);
  });
});
