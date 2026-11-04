import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Group, ActionIcon, TextInput, Tooltip } from '@/ui';
import { IconSearch, IconX } from '@tabler/icons-react';
import {
  IconPlus, IconTrash, IconCopy, IconMask, IconLetterT,
} from '@tabler/icons-react';
import type { IDockviewPanelProps } from 'dockview';
import { useBuilderDock } from './BuilderDockContext';
import { LayerPanel } from './LayerPanel';
import { DEFAULT_MASK_LAYER } from '@/types';
import { buildLayerList } from '@/utils/layerList';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { useRootId } from '@mullion/shared-utils';
import { useMullionLicense } from '@/hooks/useMullionLicense';
import { showProUpsell } from '@/utils/mullionUpsell';

export function LayoutBuilderLayersPanel(_props: IDockviewPanelProps) {
  const { t: tr } = useTranslation('mullion');
  const { isPro, upgradeUrl } = useMullionLicense();
  const [filterQuery, setFilterQuery] = useState('');

  const {
    builder,
    selectedOverlayId,
    setSelectedOverlayId,
    isBackgroundSelected,
    setIsBackgroundSelected,
    selectedMaskSlotId,
    setSelectedMaskSlotId,
    selectedTextId,
    setSelectedTextId,
    setSelectedGuideId,
    designAssetsOpen: _designAssetsOpen,
    setDesignAssetsOpen,
    bgSectionRef,
    dockApiRef,
    handleDeleteSelected,
    handleDuplicateSelected,
    handleGroupVisibilityToggle,
    handleGroupLockToggle,
    handleGroupRename,
    handleDeleteGroup,
  } = useBuilderDock();
  const rootId = useRootId();

  /** Delete a single layer by ID (slot, overlay, or mask). */
  const handleDeleteLayer = useCallback(
    (id: string, kind: 'slot' | 'graphic' | 'text' | 'mask') => {
      if (kind === 'graphic') {
        builder.removeOverlay(id);
      } else if (kind === 'text') {
        builder.removeText(id);
        if (selectedTextId === id) setSelectedTextId(null);
      } else if (kind === 'mask') {
        // id is the parent slot id for mask deletions
        builder.updateSlot(id, { maskLayer: undefined, maskUrl: undefined, maskMode: undefined });
        if (selectedMaskSlotId === id) setSelectedMaskSlotId(null);
      } else {
        builder.removeSlots([id]);
      }
    },
    [builder, selectedMaskSlotId, setSelectedMaskSlotId, selectedTextId, setSelectedTextId],
  );

  /** Toggle mask visibility for a given slot. */
  const handleToggleMaskVisible = useCallback(
    (parentSlotId: string) => {
      const slot = builder.template.slots.find((s) => s.id === parentSlotId);
      if (!slot?.maskLayer) return;
      const current = slot.maskLayer.visible !== false;
      builder.updateSlot(parentSlotId, {
        maskLayer: { ...slot.maskLayer, visible: !current },
      });
    },
    [builder],
  );

  // Derive the currently-selected single slot (if any)
  const singleSelectedSlotId =
    builder.selectedSlotIds.size === 1 ? [...builder.selectedSlotIds][0] : null;
  const singleSelectedSlot = singleSelectedSlotId
    ? builder.template.slots.find((s) => s.id === singleSelectedSlotId)
    : null;
  const canAddMask =
    !!singleSelectedSlot && !singleSelectedSlot.maskLayer && !singleSelectedSlot.maskUrl;

  /** Add an empty mask sublayer to the selected slot (no file picker). */
  const handleAddMask = useCallback(() => {
    if (!singleSelectedSlot) return;
    builder.updateSlot(singleSelectedSlot.id, {
      maskLayer: { ...DEFAULT_MASK_LAYER, url: '' },
    });
    // Auto-select the new mask sublayer so properties panel opens
    setSelectedMaskSlotId(singleSelectedSlot.id);
  }, [singleSelectedSlot, builder, setSelectedMaskSlotId]);

  /** Add an empty mask sublayer to an arbitrary slot by ID — used from the layer row context menu. */
  const handleAddMaskForSlot = useCallback(
    (slotId: string) => {
      const slot = builder.template.slots.find((s) => s.id === slotId);
      if (!slot || slot.maskLayer || slot.maskUrl) return;
      builder.updateSlot(slotId, {
        maskLayer: { ...DEFAULT_MASK_LAYER, url: '' },
      });
      setSelectedMaskSlotId(slotId);
    },
    [builder, setSelectedMaskSlotId],
  );

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
        background: 'var(--mullion-builder-surface)',
        color: 'var(--mullion-builder-text)',
      }}
    >
      {/* Slot toolbar. [P81-B] Neutral, as the header's controls are; Delete too, by rule 22, since Undo restores it. */}
      {!builder.isPreview && (
        <Group
          gap="3xs"
          paddingInline={6}
          paddingBlock={4}
          style={{
            borderBottom: '1px solid var(--mullion-builder-border)',
            flexShrink: 0,
          }}
        >
          <Tooltip label={tr('lb_layers_add_slot', 'Add slot')}>
            <ActionIcon
              size="sm"
              variant="subtle"
              tone="default"
              onClick={() => builder.addSlot()}
              aria-label={tr('lb_layers_add_slot', 'Add slot')}
            >
              <IconPlus size={14} />
            </ActionIcon>
          </Tooltip>
          {/* P62-G: text layers are Pro — the add-text control is absent from the free
              WP.org build. In the premium build the runtime isPro check below still
              upsells expired/unlicensed installs. */}
          {__MULLION_PREMIUM__ && (
            <Tooltip label={tr('lb_layers_add_text', 'Add text')}>
              <ActionIcon
                size="sm"
                variant="subtle"
                tone="default"
                onClick={() => {
                  // P62-A: text layers are a Pro feature. Gate the entry point;
                  // the underlying data model/hook is untouched (existing text
                  // layers still render for everyone — see server-side freeze).
                  if (!isPro) {
                    showProUpsell(
                      'upsell_text_layers',
                      'Text layers are a Pro feature. Upgrade to add and edit text in your layouts.',
                      upgradeUrl,
                    );
                    return;
                  }
                  const id = builder.addText();
                  setSelectedOverlayId(null);
                  setIsBackgroundSelected(false);
                  setSelectedMaskSlotId(null);
                  setSelectedGuideId(null);
                  builder.clearSelection();
                  setSelectedTextId(id);
                }}
                aria-label={tr('lb_layers_add_text', 'Add text')}
              >
                <IconLetterT size={14} />
              </ActionIcon>
            </Tooltip>
          )}
          <Tooltip label={tr('lb_layers_add_mask', 'Add mask to selected slot')}>
            <ActionIcon
              size="sm"
              variant="subtle"
              tone="default"
              onClick={handleAddMask}
              disabled={!canAddMask}
              aria-label={tr('lb_layers_add_mask', 'Add mask to selected slot')}
            >
              <IconMask size={14} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label={tr('lb_layers_delete_sel', 'Delete selected')}>
            <ActionIcon
              size="sm"
              variant="subtle"
              tone="default"
              onClick={handleDeleteSelected}
              disabled={builder.selectedSlotIds.size === 0}
              aria-label={tr('lb_layers_delete_sel_aria', 'Delete selected slots')}
            >
              <IconTrash size={14} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label={tr('lb_layers_dup_sel', 'Duplicate selected')}>
            <ActionIcon
              size="sm"
              variant="subtle"
              tone="default"
              onClick={handleDuplicateSelected}
              disabled={builder.selectedSlotIds.size === 0}
              aria-label={tr('lb_layers_dup_sel_aria', 'Duplicate selected slots')}
            >
              <IconCopy size={14} />
            </ActionIcon>
          </Tooltip>
        </Group>
      )}

      {/* Layer search filter */}
      <div style={{ padding: '4px 6px', borderBottom: '1px solid var(--mullion-builder-border)', flexShrink: 0 }}>
        <TextInput
          size="xs"
          placeholder={tr('lb_layers_filter_ph', 'Filter layers…')}
          value={filterQuery}
          onChange={(e) => setFilterQuery(e.currentTarget.value)}
          leftSection={<IconSearch size={12} />}
          rightSection={
            filterQuery
              ? (
                <ActionIcon size="xs" variant="transparent" tone="default" onClick={() => setFilterQuery('')} aria-label={tr('lb_layers_clear_filter', 'Clear filter')}>
                  <IconX size={12} />
                </ActionIcon>
              )
              : null
          }
        />
      </div>

      {/* Unified layer list */}
      <div style={{ flex: 1, overflow: 'auto' }}>
        <LayerPanel
          template={builder.template}
          filterText={filterQuery}
          selectedSlotIds={builder.selectedSlotIds}
          selectedOverlayId={selectedOverlayId}
          selectedTextId={selectedTextId}
          isBackgroundSelected={isBackgroundSelected}
          selectedMaskSlotId={selectedMaskSlotId}
          onSelectSlot={(id) => {
            setSelectedOverlayId(null);
            setIsBackgroundSelected(false);
            setSelectedMaskSlotId(null);
            setSelectedGuideId(null);
            builder.selectSlot(id);
          }}
          onToggleSelectSlot={(id) => {
            setSelectedOverlayId(null);
            setIsBackgroundSelected(false);
            setSelectedMaskSlotId(null);
            setSelectedGuideId(null);
            builder.toggleSlotSelection(id);
          }}
          onRangeSelectSlot={(id) => {
            setSelectedOverlayId(null);
            setIsBackgroundSelected(false);
            setSelectedMaskSlotId(null);
            setSelectedGuideId(null);
            const slotLayers = buildLayerList(builder.template).filter((l) => l.kind === 'slot');
            const clickedIdx = slotLayers.findIndex((l) => l.id === id);
            const selectedArr = [...builder.selectedSlotIds];
            const anchorId = selectedArr.length > 0 ? selectedArr[selectedArr.length - 1] : undefined;
            const anchorIdx = anchorId ? slotLayers.findIndex((l) => l.id === anchorId) : -1;
            if (anchorIdx >= 0 && clickedIdx >= 0) {
              const [from, to] = [Math.min(anchorIdx, clickedIdx), Math.max(anchorIdx, clickedIdx)];
              builder.selectSlotsInRange(slotLayers.slice(from, to + 1).map((l) => l.id));
            } else {
              builder.selectSlot(id);
            }
          }}
          onSelectOverlay={(id) => {
            setSelectedOverlayId(id);
            setIsBackgroundSelected(false);
            setSelectedMaskSlotId(null);
            setSelectedTextId(null);
            setSelectedGuideId(null);
            builder.clearSelection();
          }}
          onSelectText={(id) => {
            setSelectedOverlayId(null);
            setIsBackgroundSelected(false);
            setSelectedMaskSlotId(null);
            setSelectedGuideId(null);
            builder.clearSelection();
            setSelectedTextId(id);
          }}
          onSelectBackground={() => {
            setSelectedOverlayId(null);
            setIsBackgroundSelected(true);
            setSelectedMaskSlotId(null);
            setSelectedGuideId(null);
            builder.clearSelection();
            // Focus media panel in dockview and expand Design Assets accordion
            dockApiRef.current?.getPanel('media')?.api.setActive();
            setDesignAssetsOpen(true);
            try {
              localStorage.setItem(`mullion_builder_${rootId}_design_assets_open`, 'true');
            } catch { /* ignore */ }
            requestAnimationFrame(() =>
              bgSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
            );
          }}
          onSelectMask={(parentSlotId) => {
            setSelectedOverlayId(null);
            setIsBackgroundSelected(false);
            setSelectedMaskSlotId(parentSlotId);
            setSelectedGuideId(null);
            // Also select the parent slot so properties panel shows slot props
            builder.selectSlot(parentSlotId);
          }}
          onToggleMaskVisible={handleToggleMaskVisible}
          onRenameSlot={builder.renameSlot}
          onRenameOverlay={builder.renameOverlay}
          onRenameText={builder.renameText}
          onToggleSlotVisible={builder.toggleSlotVisible}
          onToggleOverlayVisible={builder.toggleOverlayVisible}
          onToggleTextVisible={builder.toggleTextVisible}
          onToggleSlotLocked={builder.toggleSlotLocked}
          onToggleOverlayLocked={builder.toggleOverlayLocked}
          onToggleTextLocked={builder.toggleTextLocked}
          onReorderLayers={builder.reorderLayers}
          onBringToFront={(id) => {
            if (
              builder.template.slots.some((s) => s.id === id) ||
              builder.template.overlays.some((o) => o.id === id) ||
              (builder.template.texts ?? []).some((t) => t.id === id)
            )
              builder.bringToFront([id]);
          }}
          onSendToBack={(id) => {
            if (
              builder.template.slots.some((s) => s.id === id) ||
              builder.template.overlays.some((o) => o.id === id) ||
              (builder.template.texts ?? []).some((t) => t.id === id)
            )
              builder.sendToBack([id]);
          }}
          onBringForward={(id) => {
            if (
              builder.template.slots.some((s) => s.id === id) ||
              builder.template.overlays.some((o) => o.id === id) ||
              (builder.template.texts ?? []).some((t) => t.id === id)
            )
              builder.bringForward([id]);
          }}
          onSendBackward={(id) => {
            if (
              builder.template.slots.some((s) => s.id === id) ||
              builder.template.overlays.some((o) => o.id === id) ||
              (builder.template.texts ?? []).some((t) => t.id === id)
            )
              builder.sendBackward([id]);
          }}
          onDeleteLayer={handleDeleteLayer}
          onAddMask={handleAddMaskForSlot}
          onSelectGroup={(groupId) => {
            builder.selectGroup(groupId);
            setSelectedOverlayId(null);
            setIsBackgroundSelected(false);
            setSelectedMaskSlotId(null);
            setSelectedGuideId(null);
          }}
          onDissolveGroup={builder.dissolveGroup}
          onToggleGroupVisible={handleGroupVisibilityToggle}
          onToggleGroupLocked={handleGroupLockToggle}
          onRenameGroup={handleGroupRename}
          onDeleteGroup={handleDeleteGroup}
          onToggleGroupCollapsed={(groupId, collapsed) =>
            builder.updateGroup(groupId, { collapsed })
          }
          onReparentGroup={(groupId, newParentId) =>
            builder.reparentGroup(groupId, newParentId)
          }
        />
      </div>
    </div>
  );
}

setMullionDebugDisplayName(LayoutBuilderLayersPanel, 'LayoutBuilder:LayoutBuilderLayersPanel');
