import { lazy, Suspense, useEffect, useMemo } from 'react';
import { IconPlus } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import type { IDockviewPanelProps } from 'dockview';
import { useBuilderDock } from './BuilderDockContext';
import { SlotPropertiesPanel } from './SlotPropertiesPanel';
import { GraphicLayerPropertiesPanel } from './GraphicLayerPropertiesPanel';
import { MaskPropertiesPanel } from './MaskPropertiesPanel';
import { BackgroundPropertiesPanel } from './BackgroundPropertiesPanel';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { useMullionLicense } from '@/hooks/useMullionLicense';
import { uiRem, Stack, Group, Text, Box, Button, SegmentedControl, NumberInput, Divider } from '@/ui';
import { PropertiesGroupLabel } from './PropertiesGroupLabel';
import { MediaRow, type MediaRowState } from './MediaRow';
import { useMissingMedia } from './missingMedia';
import { assignMediaToSlots } from '@/utils/layoutSlotAssignment';

// P62-G: gate the Pro text editor behind the build flag so the free WP.org build
// dead-code-eliminates TextPropertiesPanel (and its heavyweight TypographyEditor).
const TextPropertiesPanel = __MULLION_PREMIUM__
  ? lazy(() => import('./TextPropertiesPanel').then((m) => ({ default: m.TextPropertiesPanel })))
  : null;

const ASPECT_PRESETS = [
  { label: '16:9', value: String(16 / 9) },
  { label: '4:3', value: String(4 / 3) },
  { label: '1:1', value: '1' },
  { label: '3:2', value: String(3 / 2) },
  { label: '21:9', value: String(21 / 9) },
] as const;

export function LayoutBuilderPropertiesPanel(props: IDockviewPanelProps) {
  const { t } = useTranslation('mullion');
  const { isPro } = useMullionLicense();
  const {
    builder,
    selectedSlot,
    selectedOverlay,
    selectedOverlayIndex,
    setSelectedOverlayId,
    selectedText,
    setSelectedTextId,
    selectedMaskSlotId,
    handleUploadMask,
    assetLibrary,
    isBackgroundSelected,
    listingMode,
    media,
    startChoosing,
    gridSizePx,
    setGridSizePx,
  } = useBuilderDock();
  const missingMedia = useMissingMedia();

  // [P81-B] What the selected slot holds, as the canvas resolves it: its own file (or that file, missing), the next
  // in automatic order, or nothing left to fill it (designer, 2026-11-04, §3).
  const assignment = useMemo(
    () => (selectedSlot ? assignMediaToSlots(builder.template, media) : null),
    [selectedSlot, builder.template, media],
  );
  const mediaRowState = (slotId: string): MediaRowState => {
    if (!assignment) return { kind: 'none' };
    const index = builder.template.slots.findIndex((s) => s.id === slotId);
    const item = assignment.assignments.get(slotId);
    if (!item) return { kind: 'none' };
    if (!assignment.summary.kept.some((k) => k.slotIndex === index + 1)) return { kind: 'auto' };
    const name = item.caption || item.title || item.url.split('/').pop() || '';
    return missingMedia.slots.has(slotId) ? { kind: 'missing', name } : { kind: 'file', name, thumbnail: item.thumbnail || item.url };
  };

  // [P81-B] The selection is named in the panel's header, "Properties · Slot", in place of a heading inside it
  // (designer, 2026-11-03, the builder pass §4.2).
  const selection = builder.isPreview
    ? null
    : isBackgroundSelected ? t('lb_props_sel_background', 'Background')
    : selectedMaskSlotId && selectedSlot ? t('lb_props_sel_mask', 'Mask')
    : selectedSlot ? t('lb_props_sel_slot', 'Slot')
    : selectedOverlay ? t('lb_props_sel_graphic', 'Graphic layer')
    : selectedText ? t('lb_props_sel_text', 'Text layer')
    : t('lb_props_sel_canvas', 'Canvas');
  const panelApi = props.api;
  useEffect(() => {
    panelApi?.setTitle(selection
      ? t('lb_props_title', 'Properties · {{selection}}', { selection })
      : t('lb_menu_panel_properties', 'Properties'));
  }, [panelApi, selection, t]);

  const panelStyle = {
    overflowY: 'auto' as const,
    height: '100%',
    background: 'var(--mullion-builder-surface)',
    color: 'var(--mullion-builder-text)',
  };

  if (builder.isPreview) {
    return (
      <Box padding="sm" style={{ ...panelStyle }}>
        <Text size="sm" tone="muted">{t('lb_props_preview_unavailable', 'Properties are unavailable in preview mode.')}</Text>
      </Box>
    );
  }

  // Background selected — show dedicated background properties
  if (isBackgroundSelected) {
    return (
      <Box padding="sm" style={panelStyle}>
        <BackgroundPropertiesPanel />
      </Box>
    );
  }

  // Mask sublayer selected — show dedicated mask properties panel
  if (selectedMaskSlotId && selectedSlot) {
    return (
      <Box padding="sm" style={panelStyle}>
        <MaskPropertiesPanel
          slot={selectedSlot}
          onUpdate={(updates) => builder.updateSlot(selectedSlot.id, updates)}
          onUploadMask={handleUploadMask}
          assetLibrary={assetLibrary}
        />
      </Box>
    );
  }

  if (selectedSlot) {
    return (
      <Box padding="sm" style={panelStyle}>
        <SlotPropertiesPanel
          slot={selectedSlot}
          onUpdate={(updates) => builder.updateSlot(selectedSlot.id, updates)}
          onBringToFront={() => builder.bringToFront([selectedSlot.id])}
          onSendToBack={() => builder.sendToBack([selectedSlot.id])}
          onBringForward={() => builder.bringForward([selectedSlot.id])}
          onSendBackward={() => builder.sendBackward([selectedSlot.id])}
          listingMode={listingMode}
          mediaRow={<MediaRow state={mediaRowState(selectedSlot.id)} onChoose={(trigger) => startChoosing(selectedSlot.id, trigger)} />}
        />
      </Box>
    );
  }

  if (selectedOverlay) {
    return (
      <Box style={panelStyle}>
        <GraphicLayerPropertiesPanel
          key={selectedOverlay.id}
          overlay={selectedOverlay}
          overlayIndex={selectedOverlayIndex + 1}
          onUpdate={builder.updateOverlay}
          onRename={builder.renameOverlay}
          onRemove={(id) => {
            builder.removeOverlay(id);
            setSelectedOverlayId(null);
          }}
          onBringToFront={(id) => builder.bringToFront([id])}
          onSendToBack={(id) => builder.sendToBack([id])}
          onBringForward={(id) => builder.bringForward([id])}
          onSendBackward={(id) => builder.sendBackward([id])}
        />
      </Box>
    );
  }

  if (selectedText) {
    const textIndex = (builder.template.texts ?? []).findIndex((txt) => txt.id === selectedText.id);
    return (
      <Box style={panelStyle}>
        {__MULLION_PREMIUM__ && TextPropertiesPanel && isPro ? (
          <Suspense fallback={null}>
            <TextPropertiesPanel
              key={selectedText.id}
              text={selectedText}
              textIndex={textIndex + 1}
              onUpdate={builder.updateText}
              onRename={builder.renameText}
              onRemove={(id) => {
                builder.removeText(id);
                setSelectedTextId(null);
              }}
              onBringToFront={(id) => builder.bringToFront([id])}
              onSendToBack={(id) => builder.sendToBack([id])}
              onBringForward={(id) => builder.bringForward([id])}
              onSendBackward={(id) => builder.sendBackward([id])}
            />
          </Suspense>
        ) : (
          // Text-layer editing is a Pro feature. Two paths reach here:
          //  • free WP.org build (__MULLION_PREMIUM__ false) — TextPropertiesPanel is
          //    dead-code-eliminated entirely; existing text still renders on canvas.
          //  • premium build, unlicensed runtime (!isPro) — we must NOT show a live
          //    editor: the server freezes `texts` on save (enforce_license_gates),
          //    so an editable panel would silently discard the user's edits (P62-A).
          <Text size="sm" tone="muted" style={{ padding: 'var(--mullion-spacing-sm, var(--mantine-spacing-sm))' }}>
            {t('upsell_text_layers', 'Text layers are a Pro feature. Upgrade to add and edit text in your layouts.')}
          </Text>
        )}
      </Box>
    );
  }

  // No selection — show canvas overview / quick actions
  const slotCount = builder.template.slots.length;
  const overlayCount = builder.template.overlays.length;
  const recentActions = builder.historyEntries.slice(-5).reverse();

  return (
    <Box padding="sm" style={panelStyle}>
      <Stack gap="xs">
        <Box>
          <Text size="xs" weight={500}>{t('lb_props_slots', 'Slots')}</Text>
          <Text size="sm" weight={500}>{slotCount}</Text>
        </Box>
        <Box>
          <Text size="xs" weight={500}>{t('lb_props_graphic_layers', 'Graphic layers')}</Text>
          <Text size="sm" weight={500}>{overlayCount}</Text>
        </Box>
        <Divider />
        <Box>
          <Text size="xs" weight={500} style={{ marginBottom: uiRem(0.25) }}>{t('lb_props_aspect_ratio', 'Aspect ratio')}</Text>
          <SegmentedControl
            size="xs"
            value={String(builder.template.canvasAspectRatio)}
            onChange={(val) => builder.setTemplateField('canvasAspectRatio', Number(val))}
            data={ASPECT_PRESETS.map((p) => ({ label: p.label, value: p.value }))}
            fullWidth
          />
        </Box>
        <Box>
          <Text size="xs" weight={500} style={{ marginBottom: uiRem(0.25) }}>{t('lb_props_height_mode', 'Height mode')}</Text>
          <Group gap="2xs" wrap="nowrap">
            <SegmentedControl
              size="xs"
              value={builder.template.canvasHeightMode || 'aspect-ratio'}
              onChange={(val) => builder.setTemplateField('canvasHeightMode', val as 'aspect-ratio' | 'fixed-vh')}
              data={[
                { label: t('lb_props_ratio', 'Ratio'), value: 'aspect-ratio' },
                { label: t('lb_props_vh', 'vh'), value: 'fixed-vh' },
              ]}
              aria-label={t('lb_props_height_mode_aria', 'Canvas height mode')}
            />
            {(builder.template.canvasHeightMode || 'aspect-ratio') === 'fixed-vh' && (
              <NumberInput
                value={builder.template.canvasHeightVh || 50}
                onChange={(val) => builder.setCanvasHeightVh(Number(val) || 50)}
                min={1}
                max={100}
                step={5}
                size="xs"
                style={{ width: uiRem(4.5) }}
                unit="vh"
                aria-label={t('lb_props_height_vh_aria', 'Canvas height in viewport units')}
              />
            )}
          </Group>
        </Box>
        {/* [P81-B] The canvas's width and the grid's cell size, from the footer (designer, 2026-11-03; part 3c).
            "Use container width" clears the maximum, which a 0 means. */}
        <PropertiesGroupLabel>{t('lb_props_width', 'Width')}</PropertiesGroupLabel>
        <NumberInput
          labelPosition="start"
          scrubbable
          size="xs"
          label={t('lb_props_max_width', 'Max width')}
          unit="px"
          value={builder.template.canvasMaxWidth || 0}
          onChange={(val) => builder.setTemplateField('canvasMaxWidth', Number(val) || 0)}
          min={0}
          max={3840}
          step={10}
        />
        <Button
          size="xs"
          variant="subtle"
          tone="default"
          disabled={!builder.template.canvasMaxWidth}
          onClick={() => builder.setTemplateField('canvasMaxWidth', 0)}
          style={{ alignSelf: 'flex-start' }}
        >
          {t('lb_props_use_container', 'Use container width')}
        </Button>
        <PropertiesGroupLabel>{t('lb_props_grid', 'Grid')}</PropertiesGroupLabel>
        <NumberInput
          labelPosition="start"
          scrubbable
          size="xs"
          label={t('lb_props_grid_size', 'Grid size')}
          unit="px"
          value={gridSizePx}
          onChange={(val) => setGridSizePx(Number(val) || 20)}
          min={4}
          max={200}
          step={4}
        />
        <Divider />
        <Button
          size="xs"
          variant="light"
          leftSection={<IconPlus size={12} />}
          onClick={(e) => {
            // The panel turns to the new slot, taking this button with it, and focus goes to the slot's Name (P81-B;
            // designer, 2026-11-05). It holds the panel meanwhile: a focused control that vanishes sends it to the dialog.
            const panel = e.currentTarget.closest<HTMLElement>('[role="tabpanel"]');
            panel?.focus();
            const id = builder.addSlot();
            builder.selectSlot(id);
            requestAnimationFrame(() => panel?.querySelector<HTMLElement>('[data-slot-name]')?.focus());
          }}
          fullWidth
        >
          {t('lb_props_add_slot', 'Add Slot')}
        </Button>
        {recentActions.length > 0 && (
          <>
            <Divider />
            <PropertiesGroupLabel>{t('lb_props_recent_actions', 'Recent actions')}</PropertiesGroupLabel>
            {recentActions.map((entry) => (
              <Text key={entry.id} size="xs" tone="muted" truncate>{entry.label}</Text>
            ))}
          </>
        )}
      </Stack>
    </Box>
  );
}

setMullionDebugDisplayName(LayoutBuilderPropertiesPanel, 'LayoutBuilder:LayoutBuilderPropertiesPanel');