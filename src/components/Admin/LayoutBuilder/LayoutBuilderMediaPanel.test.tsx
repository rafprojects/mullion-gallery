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

function renderPanel(designAssetsOpen = true) {
  const handleDeleteLibraryAsset = vi.fn().mockResolvedValue(undefined);
  const setDesignAssetsOpen = vi.fn();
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
  };
  render(<LayoutBuilderMediaPanel {...({} as IDockviewPanelProps)} />);
  return { handleDeleteLibraryAsset, setDesignAssetsOpen };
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
    fireEvent.click(screen.getByRole('button', { name: 'Delete Circle Mask' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete asset?' });
    expect(dialog).toHaveTextContent('Delete "Circle Mask"? This cannot be undone.');
    expect(handleDeleteLibraryAsset).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(handleDeleteLibraryAsset).toHaveBeenCalledWith('a1'));
  });

  it('leaves the asset when the question is cancelled', async () => {
    const { handleDeleteLibraryAsset } = renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Delete Circle Mask' }));
    await screen.findByRole('dialog', { name: 'Delete asset?' });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(handleDeleteLibraryAsset).not.toHaveBeenCalled();
  });
});
