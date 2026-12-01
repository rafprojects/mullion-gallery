import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IconUpload } from '@tabler/icons-react';
import type { IDockviewPanelProps } from 'dockview';
import { useBuilderDock } from './BuilderDockContext';
import { MediaPickerSidebar } from './MediaPickerSidebar';
import { DesignAssetsGrid } from './DesignAssetsGrid';
import { MediaUploadController, GENERAL_LIBRARY_TARGET } from '../MediaUploadController';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { useRootId } from '@mullion/shared-utils';
import { uiRem, Accordion, Group, Text, Box, Button, Select, confirm } from '@/ui';

export function LayoutBuilderMediaPanel(_props: IDockviewPanelProps) {
  const { t } = useTranslation('mullion');
  const {
    builder,
    apiClient,
    media,
    campaigns,
    selectedCampaignId,
    setSelectedCampaignId,
    assetLibrary,
    designAssetsOpen,
    setDesignAssetsOpen,
    handleDeleteLibraryAsset,
    handleSetAssetUniversal,
    handleSetAssetTags,
    handleAutoAssign,
    choosing,
    endChoosing,
  } = useBuilderDock();
  const rootId = useRootId();
  const [uploadOpen, setUploadOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // [P81-B] Escape leaves choosing without changing anything (designer, 2026-11-04, §3). The builder's own key listener
  // sits on its dialog and would deselect the slot, so this one is native, on the panel, which the key reaches first.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !choosing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      e.preventDefault();
      endChoosing();
    };
    root.addEventListener('keydown', onKey);
    return () => root.removeEventListener('keydown', onKey);
  }, [choosing, endChoosing]);

  // [P81-B] A library asset leaves every campaign at once and Undo cannot bring it back, so by rule 22 this asks
  // first, in the words the admin's asset manager uses. It was one click on the tile's ×.
  const handleDeleteAsset = useCallback((id: string) => {
    const item = assetLibrary?.find((a) => a.id === id);
    if (!item) return;
    void confirm({
      title: t('admin_asset_delete_title', 'Delete asset?'),
      children: t('admin_asset_delete_confirm', 'Delete "{{name}}"? This cannot be undone.', { name: item.name }),
      labels: { confirm: t('admin_asset_delete', 'Delete'), cancel: t('admin_asset_cancel', 'Cancel') },
      confirmProps: { tone: 'danger' },
      onConfirm: () => { void handleDeleteLibraryAsset(id); },
    });
  }, [assetLibrary, handleDeleteLibraryAsset, t]);

  return (
    <div
      ref={rootRef}
      data-lb-media-panel=""
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        padding: 'var(--mullion-spacing-sm)',
        background: 'var(--mullion-color-surface)',
        color: 'var(--mullion-color-text)',
        overflow: 'hidden',
      }}
    >
      {choosing && (
        // [P81-B] At the panel's top, what is being chosen for, as a status.
        <Group justify="space-between" wrap="nowrap" gap="xs" style={{ marginBottom: 'var(--mullion-spacing-sm)' }}>
          <Text role="status" size="sm" weight={600}>{t('lb_mp_choosing_for', 'Choosing for Layer {{n}}', { n: choosing.slotNumber })}</Text>
          <Button size="xs" variant="subtle" tone="default" compact data-lb-choosing-cancel="" onClick={endChoosing}>
            {t('lb_mp_choosing_cancel', 'Cancel')}
          </Button>
        </Group>
      )}

      <Select
        size="xs"
        style={{ marginBottom: 'var(--mullion-spacing-sm)' }}
        placeholder={t('lb_mp_choose_campaign', 'Choose a campaign…')}
        value={selectedCampaignId}
        onChange={setSelectedCampaignId}
        data={(campaigns ?? []).map((c) => ({
          value: String(c.id),
          label: c.title,
        }))}
        clearable
        searchable
        aria-label={t('lb_mp_select_campaign_aria', 'Select campaign for media')}
      />

      {/* Always-visible primary entry point — never gated behind the accordion. */}
      <Button
        size="xs"
        variant="filled"
        leftSection={<IconUpload size={14} />}
        onClick={() => setUploadOpen(true)}
        fullWidth
        style={{ marginBottom: 'var(--mullion-spacing-sm)' }}
      >
        {t('lb_mp_add_media', 'Add media')}
      </Button>

      {/* Campaign media list — flexes to fill remaining space, scrolls internally. */}
      <Box style={{ flex: 1, minHeight: 80, overflow: 'hidden' }}>
        <MediaPickerSidebar
          media={media}
          template={builder.template}
          selectedSlotIds={builder.selectedSlotIds}
          onAssignMedia={builder.assignMediaToSlot}
          onClearMedia={builder.clearSlotMedia}
          onAutoAssign={handleAutoAssign}
          onAssignSlots={builder.updateSlots}
          choosingSlotId={choosing?.slotId ?? null}
          {...(choosing ? { choosingLabel: t('lb_mp_choosing_for', 'Choosing for Layer {{n}}', { n: choosing.slotNumber }) } : {})}
          onChosen={endChoosing}
        />
      </Box>

      {/* ── Asset library, pinned below the media list ──
          [P81-B] The flat section row (designer, 2026-11-03, the builder pass), with a rule above it since it follows
          the list. Pulled out by its own padding, so its text starts with the panel's. */}
      <Accordion
        variant="flat"
        chevronPosition="right"
        value={designAssetsOpen ? ['asset-library'] : []}
        onChange={(values) => {
          const next = values.includes('asset-library');
          setDesignAssetsOpen(next);
          try {
            localStorage.setItem(`mullion_builder_${rootId}_design_assets_open`, String(next));
          } catch { /* ignore */ }
        }}
        style={{
          marginTop: 'var(--mullion-spacing-sm)',
          marginInline: 'calc(-1 * var(--mullion-spacing-xs))',
          flexShrink: 0,
          borderBlockStart: '1px solid var(--mullion-color-border)',
        }}
      >
        <Accordion.Item value="asset-library">
          <Accordion.Control>{t('lb_mp_asset_library', 'Asset library')}</Accordion.Control>
          <Accordion.Panel>
            <Group justify="space-between" align="center" style={{ marginBottom: uiRem(0.375) }}>
              <Text size="xs" tone="muted">
                {t('lb_mp_asset_desc', 'Decorative assets, shared across campaigns. Drag onto the canvas to place.')}
              </Text>
            </Group>
            <DesignAssetsGrid
              items={assetLibrary ?? []}
              onDelete={handleDeleteAsset}
              onSetUniversal={handleSetAssetUniversal}
              onSetTags={handleSetAssetTags}
              maxHeight={200}
            />
            <Box style={{ marginTop: uiRem(0.5) }}>
              <Button
                size="xs"
                variant="light"
                leftSection={<IconUpload size={14} />}
                onClick={() => setUploadOpen(true)}
                fullWidth
              >
                {t('lb_mp_upload_library', 'Upload to library')}
              </Button>
            </Box>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>

      <MediaUploadController
        opened={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onReopen={() => setUploadOpen(true)}
        apiClient={apiClient}
        campaigns={campaigns ?? []}
        defaultTarget={GENERAL_LIBRARY_TARGET}
        title={t('lb_mp_add_media', 'Add media')}
      />
    </div>
  );
}

setMullionDebugDisplayName(LayoutBuilderMediaPanel, 'LayoutBuilder:LayoutBuilderMediaPanel');
