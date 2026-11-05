import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import {
  IconDeviceFloppy,
  IconArrowBackUp,
  IconArrowForwardUp,
  IconEye,
  IconEyeOff,
  IconX,
} from '@tabler/icons-react';
import type { LayoutTemplate } from '@/types';
import type { ApiClient } from '@/services/apiClient';
import {
  useLayoutBuilderState,
  createEmptyTemplate,
} from '@/hooks/useLayoutBuilderState';
import { useBuilderShellColors } from '@/hooks/useBuilderShellColors';
import { useTheme } from '@/hooks/useTheme';
import { useGetSettings } from '@/services/settingsQuery';
import { AdminChromeProvider } from '@/components/Admin/AdminChromeProvider';
import { adminChromeAttributes, adminChromeClassNames, adminChromeStyles, resolveChromeThemeId } from '@/themes/chromeTheme';
import { getThemeEntry, Group, Text, Box, Button, ActionIcon, TextInput, MullionProvider, confirm, notify, Tooltip, Modal, Divider, UI_HOOKS } from '@/ui';
import { useLatestRef } from '@mullion/shared-utils';
import { DockviewReact, DockviewDefaultTab, type IDockviewHeaderActionsProps } from 'dockview';
import { debugGroup, debugLog, debugGroupEnd } from '@/utils/debug';
import {
  BuilderDockContext,
  type BuilderDockContextValue,
} from './BuilderDockContext';
import { MissingMediaContext } from './missingMedia';
import { addSidePanel } from './dockPanels';
import { pressedToggle } from './pressedToggle';
import { useFitSlots } from './fitSlots';
import { useArrangeSlots } from './arrangeSlots';
import { useDockTabSemantics } from './dockTabs';
import { LayoutBuilderLayersPanel } from './LayoutBuilderLayersPanel';
import { LayoutBuilderMediaPanel } from './LayoutBuilderMediaPanel';
import { LayoutBuilderCanvasPanel } from './LayoutBuilderCanvasPanel';
import { LayoutBuilderPropertiesPanel } from './LayoutBuilderPropertiesPanel';
import { BuilderKeyboardShortcutsModal } from './BuilderKeyboardShortcutsModal';
import { LayoutBuilderMenuBar } from './LayoutBuilderMenuBar';
import { AutoGridDialog } from './AutoGridDialog';
import { BuilderHistoryPanel } from './BuilderHistoryPanel';
import { BuilderHistoryDropdown } from './BuilderHistoryDropdown';
import { useAssetLibrary } from '@/services/layoutTemplateQuery';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { useRootId } from '@mullion/shared-utils';
import { useBuilderWorkspacePrefs } from '@/hooks/useBuilderWorkspacePrefs';
import { useBuilderCampaignMedia } from '@/hooks/useBuilderCampaignMedia';
import { useBroadcastStaleness } from '@/hooks/useBroadcastStaleness';
import { useBuilderDraftRestore } from '@/hooks/useBuilderDraftRestore';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { useLayoutBuilderFileIO } from '@/hooks/useLayoutBuilderFileIO';
import { useLayoutBuilderAssets } from '@/hooks/useLayoutBuilderAssets';
import { useLayoutBuilderKeyboardHandlers } from '@/hooks/useLayoutBuilderKeyboardHandlers';
import { useBuilderDockLayout } from '@/hooks/useBuilderDockLayout';

// ── Dockview panel components (stable reference outside component) ──────────

const dockComponents = {
  layers: LayoutBuilderLayersPanel,
  media: LayoutBuilderMediaPanel,
  canvas: LayoutBuilderCanvasPanel,
  properties: LayoutBuilderPropertiesPanel,
  history: BuilderHistoryPanel,
};

// [P81-B] A tab's × could close the tab or the panel, so no tab has one; each group closes from its own button at the
// end of its tab row, named for the panel it closes (designer, 2026-11-03, the builder pass §4.9).
// Each tab is also a real tab, in a tablist with the settings tabs' keys (part 3d; `dockTabs.ts`).
function DockTab(props: React.ComponentProps<typeof DockviewDefaultTab>) {
  const inner = useRef<HTMLSpanElement>(null);
  useDockTabSemantics(inner, props.api);
  return (
    <span ref={inner} style={{ display: 'contents' }}>
      <DockviewDefaultTab {...props} hideClose />
    </span>
  );
}

const dockTabComponents = { canvas: DockTab };

function DockGroupClose({ activePanel }: IDockviewHeaderActionsProps) {
  const { t } = useTranslation('mullion');
  const id = activePanel?.id;
  const name = id === 'layers' ? t('lb_dock_close_layers', 'Close layers panel')
    : id === 'media' ? t('lb_dock_close_media', 'Close media panel')
      : id === 'properties' ? t('lb_dock_close_properties', 'Close properties panel')
        : undefined;
  // The canvas has none: the builder does nothing without it.
  if (!activePanel || !name) return null;
  return (
    // Centred on the tab row, at rule 21's 24px (designer, 2026-11-05): dockview's actions box sat it high.
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', paddingInline: 4 }}>
      <Tooltip label={name}>
        <ActionIcon size={24} variant="subtle" tone="default" aria-label={name} onClick={() => activePanel.api.close()}>
          <IconX size={14} />
        </ActionIcon>
      </Tooltip>
    </div>
  );
}


// ── Props ────────────────────────────────────────────────────

export interface LayoutBuilderModalProps {
  opened: boolean;
  onClose: () => void;
  apiClient: ApiClient;
  /** Existing template to edit — undefined = new template. */
  initialTemplate?: LayoutTemplate | undefined;
  onSaved?: ((template: LayoutTemplate) => void) | undefined;
  onNotify?: ((msg: { type: 'error' | 'success'; text: string }) => void) | undefined;
  /** P37-LB: true when editing a template used in campaign listing mode; activates builder guardrails. */
  listingMode?: boolean;
  /** P50-K: active admin space scope ('all' or a space id). Scopes the asset library to that space. */
  spaceId?: string | undefined;
}

// ── Component ────────────────────────────────────────────────

export function LayoutBuilderModal({
  opened,
  onClose,
  apiClient,
  initialTemplate,
  onSaved,
  onNotify,
  listingMode = false,
  spaceId,
}: LayoutBuilderModalProps) {
  const { t: tr } = useTranslation('mullion');
  const builder = useLayoutBuilderState(initialTemplate ?? createEmptyTemplate());
  const rootId = useRootId();
  const { themeId } = useTheme();
  const settingsSpaceId = spaceId && spaceId !== 'all' && /^\d+$/.test(spaceId)
    ? Number(spaceId)
    : undefined;
  const { data: chromeSettings } = useGetSettings(apiClient, settingsSpaceId);
  const applyThemeEverywhere = chromeSettings?.applyThemeEverywhere === true;
  const shellColors = useBuilderShellColors(applyThemeEverywhere);
  const chromeScheme = getThemeEntry(resolveChromeThemeId(applyThemeEverywhere, themeId)).colorScheme;
  const [isSaving, setIsSaving] = useState(false);
  // [P81-B] Slots whose file failed to load, reported by the canvas and shown on their Layers rows.
  const [missingSlots, setMissingSlots] = useState<ReadonlySet<string>>(() => new Set());
  const reportMissing = useCallback((slotId: string, missing: boolean) => {
    setMissingSlots((prev) => {
      if (prev.has(slotId) === missing) return prev;
      const next = new Set(prev);
      if (missing) next.add(slotId);
      else next.delete(slotId);
      return next;
    });
  }, []);
  const missingMedia = useMemo(() => ({ slots: missingSlots, report: reportMissing }), [missingSlots, reportMissing]);

  const builderShellVars = useMemo(
    () => ({
      '--mullion-builder-surface': shellColors.surface,
      '--mullion-builder-surface-2': shellColors.surface2,
      // [P81-B] The builder's panels stand on `surface`, the segmented control's own track, so its options read as
      // loose words; the track takes a step off it here (designer, 2026-11-03, the builder pass §4.7).
      [UI_HOOKS.segmentedTrack]: shellColors.surface2,
      '--mullion-builder-surface-3': shellColors.surface3,
      '--mullion-builder-background': shellColors.background,
      '--mullion-builder-border': shellColors.border,
      '--mullion-builder-border-muted': shellColors.borderMuted,
      '--mullion-builder-text': shellColors.text,
      '--mullion-builder-text-muted': shellColors.textMuted,
      '--mullion-builder-text-muted-2': shellColors.textMuted2,
      '--mullion-builder-accent': shellColors.accent,
      '--mullion-builder-accent-soft': shellColors.accentSoft,
      '--mullion-builder-icon-hover': shellColors.iconHover,
      '--mullion-builder-shadow': shellColors.shadow,
      '--mullion-builder-scrollbar': shellColors.scrollbar,
    }) as CSSProperties,
    [shellColors],
  );

  const dockTheme = useMemo(
    () => ({
      name: `mullion-builder-shell-${chromeScheme}`,
      className: 'dockview-theme-mullion',
    }),
    [chromeScheme],
  );

  // ── Campaign list + media for the media picker ──
  const { campaigns, media, selectedCampaignId, setSelectedCampaignId } = useBuilderCampaignMedia(
    apiClient,
    opened,
    initialTemplate?.id,
  );

  // ── Overlay library (P15-H) ──
  const { data: assetLibrary, refetch: refetchAssetLibrary } = useAssetLibrary(apiClient, opened, spaceId);

  const [builderShortcutsOpen, setBuilderShortcutsOpen] = useState(false);
  const [historyDropdownOpen, setHistoryDropdownOpen] = useState(false);
  const [gridDialogOpen, setGridDialogOpen] = useState(false);

  // ── P30-B workspace preferences ──
  const {
    snapMode, setSnapMode,
    snapThreshold, setSnapThreshold,
    showGrid, setShowGrid,
    gridSizePx, setGridSizePx,
    showRulers, setShowRulers,
    showMeasurements, setShowMeasurements,
    designAssetsOpen, setDesignAssetsOpen,
    layoutScope, setLayoutScope,
    savedSwatches, addSwatch,
  } = useBuilderWorkspacePrefs(rootId);

  const bgSectionRef = useRef<HTMLDivElement>(null);
  // ── Layer panel selection (overlay + background tracked locally; slot uses builder state) ──
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);
  const [isBackgroundSelected, setIsBackgroundSelected] = useState(false);
  const [selectedMaskSlotId, setSelectedMaskSlotId] = useState<string | null>(null);
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);
  const [selectedGuideId, setSelectedGuideId] = useState<string | null>(null);
  const [a11yAnnouncement, setA11yAnnouncement] = useState('');

  // ── P30-D: Cross-tab stale detection ──
  const { postSaved } = useBroadcastStaleness(initialTemplate);

  // ── P36-A: Draft restore/discard prompt ──
  useBuilderDraftRestore({
    opened,
    initialTemplate,
    onRestoreDraft: (t) => {
      builder.setTemplate(t, { preserveSelection: false });
      builder.clearDraft();
    },
    onDiscardDraft: builder.clearDraft,
  });

  // ── P30-G: migrate flat P29-G-C groups to hierarchical format on open ──
  // The ref keeps a stable pointer to the latest `migrateGroupsIfNeeded` so
  // the effect dep array stays minimal (only [opened]).
  const migrateGroupsRef = useLatestRef(builder.migrateGroupsIfNeeded);
  useEffect(() => {
    if (!opened) return;
    migrateGroupsRef.current();

  }, [opened, migrateGroupsRef]);

  // ── A11y announce helper ──
  const announce = useCallback((msg: string) => {
    setA11yAnnouncement(msg);
    // Clear after screen reader has time to read it
    setTimeout(() => setA11yAnnouncement(''), 3000);
  }, []);

  // ── Close with dirty guard ──
  const handleClose = useCallback(() => {
    if (builder.isDirty) {
      void confirm({
        title: tr('lb_mod_discard_title', 'Discard changes?'),
        children: <Text size="sm">{tr('lb_mod_discard_body', 'You have unsaved changes. Discard them?')}</Text>,
        labels: {
          confirm: tr('lb_mod_discard', 'Discard'),
          cancel: tr('lb_mod_keep_editing', 'Keep editing'),
        },
        confirmProps: { color: 'red' },
        onConfirm: () => { builder.clearDraft(); onClose(); },
      });
      return;
    }

    builder.clearDraft();
    onClose();
  }, [builder, onClose, tr]);

  // ── Save ──
  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      // normalizeZIndices returns the normalized template synchronously; using
      // its return value avoids reading stale React state immediately after the
      // dispatch (which would miss the normalization and save old z-indices).
      const t = builder.normalizeZIndices();

      // ── DEBUG: Log what we're about to save ──
      debugGroup('[MULLION] Layout Save — pre-flight');
      debugLog('Slots being sent:', t.slots.map((s, i) => `${i + 1}:${s.id}→mediaId=${s.mediaId ?? '(none)'}`));
      debugGroupEnd();

      let saved: LayoutTemplate;
      if (t.id) {
        saved = await apiClient.updateLayoutTemplate(t.id, t);
      } else {
        saved = await apiClient.createLayoutTemplate(t);
      }

      // ── DEBUG: Log what came back from the server ──
      debugGroup('[MULLION] Layout Save — response');
      debugLog('Slots returned:', saved.slots.map((s, i) => `${i + 1}:${s.id}→mediaId=${s.mediaId ?? '(none)'}`));
      debugGroupEnd();

      builder.setTemplate(saved, { preserveSelection: true });
      builder.markSaved();
      builder.clearDraft();
      onSaved?.(saved);
      onNotify?.({ type: 'success', text: tr('lb_mod_saved', 'Layout "{{name}}" saved', { name: saved.name }) });
      notify.show({ message: tr('lb_mod_saved', 'Layout "{{name}}" saved', { name: saved.name }), color: 'green', autoClose: 3000 });
      // P30-D: Notify other tabs that this template was saved
      postSaved(saved.id);
      return true;
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Failed to save layout';
      onNotify?.({ type: 'error', text: errMsg });
      notify.show({ title: tr('lb_mod_save_failed', 'Save failed'), message: errMsg, color: 'red', autoClose: 5000 });
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [builder, apiClient, onSaved, onNotify, postSaved, tr]);

  // ── Delete selected slots (or the selected guide — P59-F) ──
  const handleDeleteSelected = useCallback(() => {
    if (selectedGuideId) {
      builder.removeGuide(selectedGuideId);
      setSelectedGuideId(null);
      notify.show({ message: tr('lb_mod_guide_deleted', 'Guide deleted'), color: 'gray', autoClose: 2500 });
      return;
    }
    const ids = Array.from(builder.selectedSlotIds);
    if (ids.length === 0) return;
    builder.removeSlots(ids);
    notify.show({
      message: tr('lb_mod_slots_deleted', '{{count}} slot deleted', { count: ids.length }),
      color: 'gray',
      autoClose: 2500,
    });
  }, [builder, selectedGuideId, tr]);

  // ── Duplicate selected slots ──
  const handleDuplicateSelected = useCallback(() => {
    const ids = Array.from(builder.selectedSlotIds);
    if (ids.length === 0) return;
    builder.duplicateSlots(ids);
    notify.show({
      message: tr('lb_mod_slots_duplicated', '{{count}} slot duplicated', { count: ids.length }),
      color: 'blue',
      autoClose: 2500,
    });
  }, [builder, tr]);

  // ── JSON file I/O ──
  const { importFileRef, handleExportJson, handleImportJson } = useLayoutBuilderFileIO({ builder });

  // ── Asset / overlay / background upload handlers ──
  const {
    isUploadingAsset, isUploadingBg,
    handleUploadAsset, handleDeleteLibraryAsset, handleSetAssetUniversal,
    handleSetAssetTags, handleUploadBgImage, handleUploadMask,
  } = useLayoutBuilderAssets({ apiClient, refetchAssetLibrary, builder, announce, onNotify });

  // ── Group actions (used by contextual toolbar) ──
  const handleCreateGroup = useCallback(() => {
    const ids = [...builder.selectedSlotIds];
    if (ids.length < 2) return;
    builder.createGroup(ids);
    announce(tr('lb_mod_group_created', 'Group created ({{count}} slots)', { count: ids.length }));
    notify.show({ message: tr('lb_mod_group_created', 'Group created ({{count}} slots)', { count: ids.length }), color: 'blue', autoClose: 2500 });
  }, [builder, announce, tr]);

  // The toolbar always resolves the target group before calling this and passes
  // the explicit groupId — no need to re-derive from selection here.
  // Keyboard Ctrl+Shift+G has its own inline dissolve logic.
  const handleUngroupSelected = useCallback((groupId: string) => {
    builder.dissolveGroup(groupId);
    announce(tr('lb_mod_ungrouped', 'Ungrouped'));
    notify.show({ message: tr('lb_mod_ungrouped', 'Ungrouped'), color: 'gray', autoClose: 2500 });
  }, [builder, announce, tr]);

  const handleGroupLockToggle = useCallback(
    (groupId: string, locked: boolean) => {
      builder.updateGroup(groupId, { locked });
      announce(locked ? tr('lb_mod_ann_group_locked', 'Group locked') : tr('lb_mod_ann_group_unlocked', 'Group unlocked'));
    },
    [builder, announce, tr],
  );

  const handleGroupVisibilityToggle = useCallback(
    (groupId: string, visible: boolean) => {
      builder.updateGroup(groupId, { visible });
      announce(visible ? tr('lb_mod_ann_group_shown', 'Group shown') : tr('lb_mod_ann_group_hidden', 'Group hidden'));
    },
    [builder, announce, tr],
  );

  // [P81-B] A group row's delete: the group and everything in it, one undo step (designer, 2026-11-05).
  const handleDeleteGroup = useCallback((groupId: string) => {
    builder.removeGroup(groupId);
    announce(tr('lb_mod_group_deleted', 'Group deleted'));
    notify.show({ message: tr('lb_mod_group_deleted', 'Group deleted'), color: 'gray', autoClose: 2500 });
  }, [builder, announce, tr]);

  const handleGroupRename = useCallback(
    (groupId: string, name: string) => {
      builder.updateGroup(groupId, { name });
      announce(tr('lb_mod_ann_group_renamed', 'Group renamed'));
    },
    [builder, announce, tr],
  );

  const handleBringForwardSelected = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      builder.bringForward(ids);
      announce(tr('lb_mod_ann_brought_forward', 'Brought forward'));
    },
    [builder, announce, tr],
  );

  const handleSendBackwardSelected = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      builder.sendBackward(ids);
      announce(tr('lb_mod_ann_sent_backward', 'Sent backward'));
    },
    [builder, announce, tr],
  );

  // ── Auto-assign media ──
  const handleAutoAssign = useCallback(() => {
    const mediaIds = media.map((m) => m.id);
    builder.autoAssignMedia(mediaIds, media);
    const assignedCount = Math.min(mediaIds.length, builder.template.slots.length);
    announce(tr('lb_mod_media_assigned', '{{count}} media item assigned', { count: assignedCount }));
    notify.show({
      message: tr('lb_mod_media_assigned', '{{count}} media item assigned', { count: assignedCount }),
      color: 'blue',
      autoClose: 3000,
    });
  }, [builder, media, announce, tr]);

  // ── Keyboard shortcuts ──
  const [keyboardScope, setKeyboardScope] = useState<HTMLDivElement | null>(null);
  useLayoutBuilderKeyboardHandlers({
    opened,
    scope: keyboardScope,
    builder,
    announce,
    handleClose,
    handleDeleteSelected,
    handleDuplicateSelected,
    handleSave,
    setSelectedOverlayId,
    setIsBackgroundSelected,
    setBuilderShortcutsOpen,
  });

  // ── Dock layout ──
  const { dockApiRef, handleDockReady } = useBuilderDockLayout({
    rootId,
    layoutScope,
    initialTemplateId: initialTemplate?.id ?? '',
  });

  // [P81-B] Fit … to canvas, for Edit's Arrange group (part 3c).
  const fitSlots = useFitSlots(builder, announce);
  const arrange = useArrangeSlots(builder);

  // [P81-B] Slot numbers on the canvas, now a View item rather than a footer switch (part 3c).
  const [showSlotIndices, setShowSlotIndices] = useState(true);

  // ── Choosing a slot's media from its Media row (P81-B; designer, 2026-11-04, §3) ──
  const [choosingSlotId, setChoosingSlotId] = useState<string | null>(null);
  const chooseTriggerRef = useRef<HTMLElement | null>(null);
  const choosingIndex = choosingSlotId ? builder.template.slots.findIndex((s) => s.id === choosingSlotId) : -1;
  const choosing = choosingSlotId && choosingIndex >= 0 ? { slotId: choosingSlotId, slotNumber: choosingIndex + 1 } : null;

  const startChoosing = useCallback((slotId: string, trigger: HTMLElement) => {
    chooseTriggerRef.current = trigger;
    setChoosingSlotId(slotId);
    const api = dockApiRef.current;
    if (!api) return;
    if (!api.getPanel('media')) addSidePanel(api, 'media', tr('lb_menu_panel_media', 'Media & Assets'));
    api.getPanel('media')?.api.setActive();
    // Into the list once the panel has drawn: its first file, or Cancel when it has none.
    const root = trigger.getRootNode() as ParentNode;
    let frames = 0;
    const focusList = () => {
      const target = root.querySelector<HTMLElement>('[data-lb-media-panel] [data-lb-media-item]')
        ?? root.querySelector<HTMLElement>('[data-lb-media-panel] [data-lb-choosing-cancel]');
      if (target) target.focus();
      else if (frames++ < 10) requestAnimationFrame(focusList);
    };
    requestAnimationFrame(focusList);
  }, [dockApiRef, tr]);

  const endChoosing = useCallback(() => {
    setChoosingSlotId(null);
    const trigger = chooseTriggerRef.current;
    chooseTriggerRef.current = null;
    // A rearranged layout can put Properties behind Media in one group, so it comes back to the front.
    dockApiRef.current?.getPanel('properties')?.api.setActive();
    requestAnimationFrame(() => { if (trigger?.isConnected) trigger.focus(); });
  }, [dockApiRef]);

  // Choosing is for one slot: it ends when the selection leaves that slot, which takes the row's button with it.
  useEffect(() => {
    if (!choosingSlotId) return;
    const ids = builder.selectedSlotIds;
    if (ids.size !== 1 || !ids.has(choosingSlotId)) {
      setChoosingSlotId(null);
      chooseTriggerRef.current = null;
    }
  }, [builder.selectedSlotIds, choosingSlotId]);

  // ── Get selected slot for properties panel ──
  const selectedSlot =
    builder.selectedSlotIds.size === 1
      ? builder.template.slots.find(
        (s) => s.id === Array.from(builder.selectedSlotIds)[0],
      )
      : undefined;

  // ── Get selected graphic layer (P17-D) ──
  const selectedOverlayIndex = selectedOverlayId
    ? builder.template.overlays.findIndex((o) => o.id === selectedOverlayId)
    : -1;
  const selectedOverlay =
    selectedOverlayIndex >= 0
      ? builder.template.overlays[selectedOverlayIndex]
      : undefined;

  // ── Get selected text layer (P59-B) ──
  const selectedText = selectedTextId
    ? builder.template.texts?.find((t) => t.id === selectedTextId)
    : undefined;

  // ── Context value for dock panels (P17-E) ──
  const contextValue: BuilderDockContextValue = {
    builder, isSaving, apiClient, media, campaigns, selectedCampaignId, setSelectedCampaignId,
    assetLibrary, isUploadingAsset, isUploadingBg,
    selectedSlot, selectedOverlayId, setSelectedOverlayId, selectedOverlay,
    selectedOverlayIndex, isBackgroundSelected, setIsBackgroundSelected,
    selectedMaskSlotId, setSelectedMaskSlotId,
    selectedTextId, setSelectedTextId, selectedText,
    snapMode, setSnapMode, snapThreshold, setSnapThreshold,
    showGrid, setShowGrid, gridSizePx, setGridSizePx, showSlotIndices, setShowSlotIndices,
    showRulers, setShowRulers, showMeasurements, setShowMeasurements,
    designAssetsOpen, setDesignAssetsOpen, bgSectionRef, dockApiRef,
    choosing, startChoosing, endChoosing,
    savedSwatches, addSwatch,
    guides: builder.template.guides ?? [],
    addGuide: builder.addGuide,
    moveGuide: builder.moveGuide,
    removeGuide: builder.removeGuide,
    toggleGuideLock: builder.toggleGuideLock,
    clearGuides: builder.clearGuides,
    selectedGuideId,
    setSelectedGuideId,
    announce,
    handleSave, handleClose, handleAutoAssign, handleUploadAsset,
    handleDeleteLibraryAsset, handleSetAssetUniversal, handleSetAssetTags, handleUploadBgImage,
    handleDeleteSelected, handleDuplicateSelected, handleUploadMask,
    handleCreateGroup, handleUngroupSelected,
    handleGroupLockToggle, handleGroupVisibilityToggle, handleGroupRename, handleDeleteGroup,
    handleBringForwardSelected, handleSendBackwardSelected,
    listingMode,
  };

  const chromeClass = adminChromeClassNames(applyThemeEverywhere).content;
  const chromeStyle = adminChromeStyles(applyThemeEverywhere, themeId);
  return (
    <AdminChromeProvider applyThemeEverywhere={applyThemeEverywhere}>
      {/* [P81-A] The builder and the framework controls inside read the framework's tokens, so they take the chrome's palette here. */}
      <MullionProvider mode={applyThemeEverywhere ? 'follow' : 'lock'}>
      <Modal
      opened={opened}
      onClose={handleClose}
      fullScreen
      withCloseButton={false}
      closeOnEscape={false}
      // The Mantine parts still inside resolve the chrome's palette from these.
      {...(chromeClass ? { className: chromeClass } : {})}
      {...adminChromeAttributes(applyThemeEverywhere, themeId).content}
      style={{ ...chromeStyle.inner, ...chromeStyle.content }}
      // The builder lays out its own columns and scrolls them itself.
      scrollBody={false}
      aria-label={tr('lb_mod_aria', 'Layout Builder')}
    >
      <ErrorBoundary
        fallback={
          <Box
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 16,
              height: '100vh',
              padding: 32,
            }}
          >
            <Text weight={600} size="lg">{tr('lb_mod_err_title', 'Something went wrong in the Layout Editor')}</Text>
            <Text size="sm" tone="muted" align="center">
              {tr('lb_mod_err_body', 'An unexpected error occurred. Close the editor and try again.')}
            </Text>
            <Button variant="light" tone="danger" onClick={onClose}>
              {tr('lb_mod_close_editor', 'Close Editor')}
            </Button>
          </Box>
        }
      >
      <div
        ref={setKeyboardScope}
        data-testid="builder-keyboard-handler"
        style={{
          ...builderShellVars,
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          background: 'var(--mullion-builder-surface)',
          color: 'var(--mullion-builder-text)',
        }}
      >
        {/* ── Header Bar ── */}
        <Box
          data-lb-header=""
          paddingInline="md"
          paddingBlock="xs"
          style={{
            borderBottom: '1px solid var(--mullion-builder-border)',
            background: 'var(--mullion-builder-surface)',
            flexShrink: 0,
          }}
        >
          <Group justify="space-between" wrap="nowrap">
            {/* Left: name + undo/redo */}
            <Group gap="sm" wrap="nowrap">
              <Group gap="3xs" wrap="nowrap" align="center">
                <TextInput
                  value={builder.template.name}
                  onChange={(e) => builder.setTemplateField('name', e.currentTarget.value)}
                  variant="bare"
                  // Edited in place, so it keeps the title's type style at an ordinary field's height.
                  style={{ fontWeight: 600, '--mullion-field-fz': 'var(--mullion-font-size-lg)' }}
                  aria-label={tr('lb_mod_template_name', 'Template name')}
                />
                {builder.isDirty && (
                  // [P81-B] The `warning` text rung, which clears the surfaces where yellow measured 1.56:1 on light,
                  // and words as well as colour (designer, 2026-11-03, the builder pass §4.8). The words were only in a
                  // tooltip, so the dot is followed by "Unsaved", after the name (designer, 2026-11-05).
                  <Group gap="3xs" wrap="nowrap" align="center">
                    <Box
                      aria-hidden
                      data-lb-unsaved=""
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: 'var(--mullion-warning-text)',
                        flexShrink: 0,
                      }}
                    />
                    <Text size="sm" weight={500} style={{ color: 'var(--mullion-warning-text)', whiteSpace: 'nowrap' }}>
                      {tr('lb_mod_unsaved_short', 'Unsaved')}
                    </Text>
                  </Group>
                )}
              </Group>
              <Divider orientation="vertical" />
              <Tooltip label={tr('lb_mod_undo_tt', 'Undo (Ctrl+Z)')}>
                <ActionIcon aria-keyshortcuts="Control+Z Meta+Z"
                  variant="subtle"
                  tone="default"
                  disabled={!builder.canUndo}
                  onClick={builder.undo}
                  aria-label={tr('lb_mod_undo', 'Undo')}
                >
                  <IconArrowBackUp size={18} />
                </ActionIcon>
              </Tooltip>
              <Tooltip label={tr('lb_mod_redo_tt', 'Redo (Ctrl+Shift+Z)')}>
                <ActionIcon aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z"
                  variant="subtle"
                  tone="default"
                  disabled={!builder.canRedo}
                  onClick={builder.redo}
                  aria-label={tr('lb_mod_redo', 'Redo')}
                >
                  <IconArrowForwardUp size={18} />
                </ActionIcon>
              </Tooltip>
              {/* P30-E: history dropdown replaces the dock tab */}
              <BuilderHistoryDropdown
                historyEntries={builder.historyEntries}
                historyCurrentIndex={builder.historyCurrentIndex}
                isHistoryTrimmed={builder.isHistoryTrimmed}
                onJump={builder.jumpToHistoryIndex}
                opened={historyDropdownOpen}
                onOpenedChange={setHistoryDropdownOpen}
              />
            </Group>

            {/* Centre: menu bar */}
            <LayoutBuilderMenuBar
              canUndo={builder.canUndo}
              canRedo={builder.canRedo}
              hasSelection={builder.selectedSlotIds.size > 0}
              onUndo={builder.undo}
              onRedo={builder.redo}
              onDuplicate={handleDuplicateSelected}
              onDelete={handleDeleteSelected}
              onOpenHistory={() => setHistoryDropdownOpen(true)}
              onOpenGridGenerator={() => setGridDialogOpen(true)}
              onExport={handleExportJson}
              onImport={() => importFileRef.current?.click()}
              onSave={handleSave}
              onClose={handleClose}
              showGrid={showGrid}
              setShowGrid={setShowGrid}
              showRulers={showRulers}
              setShowRulers={setShowRulers}
              showMeasurements={showMeasurements}
              setShowMeasurements={setShowMeasurements}
              showSlotIndices={showSlotIndices}
              setShowSlotIndices={setShowSlotIndices}
              onAddGuide={builder.addGuide}
              fitSlots={fitSlots}
              arrange={arrange}
              dockApiRef={dockApiRef}
              templateId={initialTemplate?.id ?? ''}
              rootId={rootId}
              layoutScope={layoutScope}
              setLayoutScope={setLayoutScope}
              guideCount={(builder.template.guides ?? []).length}
              onClearGuides={builder.clearGuides}
            />

            {/* Right: preview + save + close */}
            <Group gap="sm" wrap="nowrap">
              <Tooltip label={builder.isPreview ? tr('lb_mod_exit_preview', 'Exit preview') : tr('lb_mod_preview_mode', 'Preview mode')}>
                {/* [P81-B] A toggle (designer, 2026-11-04): its name stays "Preview" while `aria-pressed` reports it. */}
                <ActionIcon
                  {...pressedToggle(builder.isPreview)}
                  onClick={builder.togglePreview}
                  aria-label={tr('lb_mod_preview', 'Preview')}
                >
                  {builder.isPreview ? (
                    <IconEyeOff size={18} />
                  ) : (
                    <IconEye size={18} />
                  )}
                </ActionIcon>
              </Tooltip>
              <Button
                leftSection={<IconDeviceFloppy size={16} />}
                onClick={handleSave}
                loading={isSaving}
                disabled={!builder.isDirty}
                size="sm"
              >
                {tr('lb_mod_save', 'Save')}
              </Button>
              <Button variant="default" onClick={handleClose} size="sm">
                {tr('lb_mod_close', 'Close')}
              </Button>
            </Group>
          </Group>
        </Box>

        {/* ── Main workspace: dockview (P17-E) ── */}
        <BuilderDockContext.Provider value={contextValue}>
          <MissingMediaContext.Provider value={missingMedia}>
            <div style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
              <DockviewReact
                components={dockComponents}
                tabComponents={dockTabComponents}
                defaultTabComponent={DockTab}
                rightHeaderActionsComponent={DockGroupClose}
                onReady={handleDockReady}
                theme={dockTheme}
              />
            </div>
          </MissingMediaContext.Provider>
        </BuilderDockContext.Provider>

        {/* ── Builder keyboard shortcuts help modal ── */}
        <BuilderKeyboardShortcutsModal
          opened={builderShortcutsOpen}
          onClose={() => setBuilderShortcutsOpen(false)}
        />

        {/* ── Auto-grid generator (P58-F) ── */}
        <AutoGridDialog
          opened={gridDialogOpen}
          onClose={() => setGridDialogOpen(false)}
          onGenerate={(opts) => {
            const ids = builder.generateGrid(opts);
            if (ids.length > 0) {
              setSelectedOverlayId(null);
              setIsBackgroundSelected(false);
              setSelectedGuideId(null);
              announce(tr('lb_mod_generated', 'Generated {{count}} slot', { count: ids.length }));
            }
          }}
          hasExistingSlots={builder.template.slots.length > 0}
        />

        {/* Hidden file input for JSON import */}
        <input
          ref={importFileRef}
          type="file"
          accept=".json,application/json"
          style={{ display: 'none' }}
          onChange={handleImportJson}
        />

        {/* ARIA live region for screen reader announcements */}
        <div
          aria-live="polite"
          aria-atomic="true"
          style={{
            position: 'absolute',
            width: 1,
            height: 1,
            padding: 0,
            margin: -1,
            overflow: 'hidden',
            clip: 'rect(0,0,0,0)',
            whiteSpace: 'nowrap',
            border: 0,
          }}
        >
          {a11yAnnouncement}
        </div>
      </div>
      </ErrorBoundary>
      </Modal>
      </MullionProvider>
    </AdminChromeProvider>
  );
}

setMullionDebugDisplayName(LayoutBuilderModal, 'LayoutBuilder:LayoutBuilderModal');
