import { createContext, useContext, type Dispatch, type RefObject, type SetStateAction } from 'react';
import type { DockviewApi } from 'dockview';
import type { LayoutGraphicLayer, LayoutSlot, LayoutTextLayer, MediaItem, PersistentGuide } from '@/types';
import type { UseLayoutBuilderReturn } from '@/hooks/useLayoutBuilderState';
import type { SnapMode } from '@mullion/shared-utils';
import type { ApiClient } from '@/services/apiClient';

// ── Shared library type ───────────────────────────────────────

export interface AssetLibraryItem {
  id: string;
  url: string;
  name: string;
  /** P50-I: when true the asset bypasses per-space filtering (visible to all spaces). */
  isUniversal: boolean;
  /** P50-K: free-form tags for filtering the asset library. */
  tags: string[];
  uploadedAt: string;
}

// ── Context shape ─────────────────────────────────────────────

export interface BuilderDockContextValue {
  // Core builder
  builder: UseLayoutBuilderReturn;
  isSaving: boolean;

  // API client (P50-I: enables the Media panel's unified upload controller)
  apiClient: ApiClient;

  // Media
  media: MediaItem[];
  campaigns: Array<{ id: number; title: string }> | undefined;
  selectedCampaignId: string | null;
  setSelectedCampaignId: Dispatch<SetStateAction<string | null>>;

  // Overlay library
  assetLibrary: AssetLibraryItem[] | undefined;
  isUploadingAsset: boolean;
  isUploadingBg: boolean;

  // Selection
  selectedSlot: LayoutSlot | undefined;
  selectedOverlayId: string | null;
  setSelectedOverlayId: Dispatch<SetStateAction<string | null>>;
  selectedOverlay: LayoutGraphicLayer | undefined;
  selectedOverlayIndex: number;
  isBackgroundSelected: boolean;
  setIsBackgroundSelected: Dispatch<SetStateAction<boolean>>;
  /** Slot ID whose mask sublayer is currently selected in the Layers panel. */
  selectedMaskSlotId: string | null;
  setSelectedMaskSlotId: Dispatch<SetStateAction<string | null>>;
  /** Text layer ID currently selected in the builder (P59-B). */
  selectedTextId: string | null;
  setSelectedTextId: Dispatch<SetStateAction<string | null>>;
  /** The selected text layer object, resolved from `selectedTextId`. */
  selectedText: LayoutTextLayer | undefined;
  /**
   * Clears every selection kept beside the slots': graphic, background, mask, text and guide (P81-K). Whatever selects
   * something calls it first, so a plain click never leaves two layers selected.
   */
  clearNonSlotSelection: () => void;

  // Snap & grid (P30-B)
  snapMode: SnapMode;
  setSnapMode: Dispatch<SetStateAction<SnapMode>>;
  snapThreshold: number;
  setSnapThreshold: Dispatch<SetStateAction<number>>;
  showGrid: boolean;
  setShowGrid: Dispatch<SetStateAction<boolean>>;
  /** P81-I, I19: centre a new slot in the view (Options). */
  centerOnNewSlot: boolean;
  gridSizePx: number;
  setGridSizePx: Dispatch<SetStateAction<number>>;

  // Rulers & measurements (P30-B)
  showRulers: boolean;
  setShowRulers: Dispatch<SetStateAction<boolean>>;
  showMeasurements: boolean;
  setShowMeasurements: Dispatch<SetStateAction<boolean>>;
  /** [P81-B] Slot numbers on the canvas, set from View. */
  showSlotIndices: boolean;
  setShowSlotIndices: Dispatch<SetStateAction<boolean>>;

  // Design assets accordion
  designAssetsOpen: boolean;
  setDesignAssetsOpen: (open: boolean) => void;
  bgSectionRef: RefObject<HTMLDivElement | null>;

  // Dockview API reference (set in onReady)
  dockApiRef: { current: DockviewApi | null };

  // [P81-B] Choosing a slot's media from its Media row: the Media panel says for which slot, and focus comes back.
  choosing: { slotId: string; slotNumber: number } | null;
  startChoosing: (slotId: string, trigger: HTMLElement) => void;
  endChoosing: () => void;

  // A11y
  announce: (msg: string) => void;

  // P37-LB: listing-mode flag (true when editing a template used for campaign listing)
  listingMode: boolean;

  // Handlers
  handleSave: () => Promise<boolean | void>;
  handleClose: () => void;
  handleAutoAssign: () => void;
  handleUploadAsset: (file: File | null) => Promise<void>;
  handleDeleteLibraryAsset: (id: string) => Promise<void>;
  /** P50-I: toggle the `is_universal` flag on a library asset. */
  handleSetAssetUniversal: (id: string, universal: boolean) => Promise<void>;
  /** P50-K: replace the tag list on a library asset. */
  handleSetAssetTags: (id: string, tags: string[]) => Promise<void>;
  handleUploadBgImage: (file: File | null) => Promise<void>;
  handleDeleteSelected: () => void;
  handleDuplicateSelected: () => void;
  /** Upload a mask image (PNG/SVG) and return the URL to assign to a slot. */
  handleUploadMask: (file: File) => Promise<string | null>;
  /** Create a group from the currently selected slots. */
  handleCreateGroup: () => void;
  /** Dissolve the group identified by `groupId` (passed explicitly from the toolbar). */
  handleUngroupSelected: (groupId: string) => void;
  /** Toggle lock on a specific group. */
  handleGroupLockToggle: (groupId: string, locked: boolean) => void;
  /** Toggle visibility on a specific group. */
  handleGroupVisibilityToggle: (groupId: string, visible: boolean) => void;
  /** Rename a specific group. */
  handleGroupRename: (groupId: string, name: string) => void;
  /** [P81-B] Deletes a group and everything in it, one undo step. */
  handleDeleteGroup: (groupId: string) => void;
  /** Bring currently selected slots forward one z-index step. */
  handleBringForwardSelected: (ids: string[]) => void;
  /** Send currently selected slots backward one z-index step. */
  handleSendBackwardSelected: (ids: string[]) => void;

  // P57-C: recently-used color swatches, shared across all builder color pickers.
  savedSwatches: string[];
  addSwatch: (color: string) => void;

  // P57-E: persistent guides
  guides: PersistentGuide[];
  addGuide: (axis: 'x' | 'y', position?: number) => void;
  moveGuide: (id: string, position: number) => void;
  removeGuide: (id: string) => void;
  toggleGuideLock: (id: string) => void;
  /** Remove all guides in one history step (P59-F). */
  clearGuides: () => void;
  /** Currently selected guide, or null (P59-F). */
  selectedGuideId: string | null;
  setSelectedGuideId: Dispatch<SetStateAction<string | null>>;
}

// ── Context + hook ────────────────────────────────────────────

export const BuilderDockContext = createContext<BuilderDockContextValue | null>(null);

export function useBuilderDock(): BuilderDockContextValue {
  const ctx = useContext(BuilderDockContext);
  if (!ctx) throw new Error('useBuilderDock must be used inside BuilderDockContext.Provider');
  return ctx;
}
