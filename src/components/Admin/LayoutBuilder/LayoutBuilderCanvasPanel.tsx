import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ResponsiveBreakpoint } from '@/types';
import { IconHandGrab, IconArrowsMaximize } from '@tabler/icons-react';
import { TransformWrapper, TransformComponent, type ReactZoomPanPinchRef } from 'react-zoom-pan-pinch';
import type { IDockviewPanelProps } from 'dockview';
import { useBuilderDock } from './BuilderDockContext';
import { pressedToggle } from './pressedToggle';
import { BREAKPOINT_EDIT_WIDTHS, useFitSlots } from './fitSlots';
import { useArrangeSlots } from './arrangeSlots';
import { LayoutCanvas } from './LayoutCanvas';
import type { ContextualToolbarCallbacks } from './ContextualToolbar';
import { CanvasTransformContext, useRootId } from '@mullion/shared-utils';
import { SNAP_MODE_LABELS, type SnapMode } from '@mullion/shared-utils';
import { safeLocalStorage } from '@mullion/shared-utils';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { useMullionLicense } from '@/hooks/useMullionLicense';
import { showProUpsell } from '@/utils/mullionUpsell';
import { uiRem, Group, Text, Box, Alert, Button, ActionIcon, Switch, Slider, SegmentedControl, NumberInput, Tooltip, Divider, getHotkeyHandler, useElementSize, useMergedRef } from '@/ui';

// ── P30-C: Device preview presets ────────────────────────────────────────────

export type PreviewPreset = 'none' | 'desktop' | 'laptop' | 'tablet' | 'mobile' | 'custom';

interface PresetDef {
  label: string;
  width: number | null; // null = unconstrained
}

const PRESET_DEFS: Record<PreviewPreset, PresetDef> = {
  none: { label: 'Full', width: null },
  desktop: { label: 'Desktop', width: 1280 },
  laptop: { label: 'Laptop', width: 1024 },
  tablet: { label: 'Tablet', width: 768 },
  mobile: { label: 'Mobile', width: 390 },
  custom: { label: 'Custom', width: null }, // width set by customPreviewWidth
};

const PRESET_SEGMENTED_DATA = (Object.entries(PRESET_DEFS) as [PreviewPreset, PresetDef][]).map(
  ([value, { label }]) => ({ value, label }),
);

// ── P58-B: Breakpoint edit mode ──────────────────────────────────────────────


const BREAKPOINT_EDIT_DATA: { value: ResponsiveBreakpoint; label: string }[] = [
  { value: 'desktop', label: 'Desktop' },
  { value: 'tablet', label: 'Tablet' },
  { value: 'mobile', label: 'Mobile' },
];

/** Map a device preview preset to the breakpoint whose overrides should render (P58-B fix-up). */
function presetToBreakpoint(preset: PreviewPreset, customWidth: number): ResponsiveBreakpoint {
  switch (preset) {
    case 'tablet': return 'tablet';
    case 'mobile': return 'mobile';
    case 'custom': return customWidth < 768 ? 'mobile' : customWidth < 1200 ? 'tablet' : 'desktop';
    default: return 'desktop'; // 'none' | 'desktop' | 'laptop'
  }
}

// ── P30-B: Snap mode ─────────────────────────────────────────────────────────

const SNAP_MODE_DATA = (Object.entries(SNAP_MODE_LABELS) as [SnapMode, string][]).map(
  ([value, label]) => ({ value, label }),
);

// ── Component ─────────────────────────────────────────────────────────────────

export function LayoutBuilderCanvasPanel(_props: IDockviewPanelProps) {
  const {
    builder,
    media,
    snapMode,
    setSnapMode,
    snapThreshold,
    setSnapThreshold,
    showGrid,
    centerOnNewSlot,
    gridSizePx,
    showSlotIndices,
    showRulers,
    showMeasurements,
    setSelectedOverlayId,
    setIsBackgroundSelected,
    setSelectedTextId,
    selectedTextId,
    selectedMaskSlotId,
    setSelectedGuideId,
    selectedGuideId,
    announce,
    handleDeleteSelected,
    handleDuplicateSelected,
    handleCreateGroup,
    handleUngroupSelected,
    handleGroupLockToggle,
    handleGroupVisibilityToggle,
    handleGroupRename,
    handleBringForwardSelected,
    handleSendBackwardSelected,
    guides,
    moveGuide,
    removeGuide,
    toggleGuideLock,
  } = useBuilderDock();

  const { t: tr } = useTranslation('mullion');
  const { isPro, upgradeUrl } = useMullionLicense();
  const presetSegmentedData = PRESET_SEGMENTED_DATA.map(({ value, label }) => ({ value, label: tr(`lb_canvas_preset_${value}`, label) }));
  const breakpointEditData = BREAKPOINT_EDIT_DATA.map(({ value, label }) => ({ value, label: tr(`admin_bp_${value}`, label) }));

  const rootId = useRootId();

  const fitSlots = useFitSlots(builder, announce);
  const arrange = useArrangeSlots(builder);
  const contextualToolbarCallbacks = useMemo<ContextualToolbarCallbacks>(
    () => ({
      onDuplicate: handleDuplicateSelected,
      onDelete: handleDeleteSelected,
      onCreateGroup: handleCreateGroup,
      onUngroup: handleUngroupSelected,
      onGroupLockToggle: handleGroupLockToggle,
      onGroupVisibilityToggle: handleGroupVisibilityToggle,
      onGroupRename: handleGroupRename,
      onBringForward: handleBringForwardSelected,
      onSendBackward: handleSendBackwardSelected,
      announce,
      fitSelection: { label: fitSlots.label, run: fitSlots.run },
      arrange,
    }),
    [
      handleDuplicateSelected, handleDeleteSelected,
      handleCreateGroup, handleUngroupSelected,
      handleGroupLockToggle, handleGroupVisibilityToggle, handleGroupRename,
      handleBringForwardSelected, handleSendBackwardSelected, announce, fitSlots.label, fitSlots.run, arrange,
    ],
  );

  const handleCanvasBgDoubleClick = useCallback(
    (pctX: number, pctY: number) => {
      if (builder.isPreview) return;
      const id = builder.addSlot();
      builder.updateSlot(id, { x: Math.max(0, pctX - 10), y: Math.max(0, pctY - 10) });
      builder.selectSlot(id);
      setSelectedOverlayId(null);
      setIsBackgroundSelected(false);
      setSelectedTextId(null);
      setSelectedGuideId(null);
      announce(tr('lb_canvas_ann_slot_added', 'New layer added at cursor position'));
    },
    [builder, setSelectedOverlayId, setIsBackgroundSelected, setSelectedTextId, setSelectedGuideId, announce, tr],
  );

  // ── Canvas drop handlers ──────────────────────────────────────────────────
  const handleAssetCanvasDrop = useCallback(
    (assetUrl: string, x: number, y: number) => {
      const id = builder.addOverlay(assetUrl);
      builder.moveOverlay(id, x, y);
      setSelectedOverlayId(id);
      setIsBackgroundSelected(false);
      setSelectedTextId(null);
      setSelectedGuideId(null);
      builder.clearSelection();
      announce(tr('lb_canvas_ann_graphic_added', 'Graphic layer added to canvas'));
    },
    [builder, setSelectedOverlayId, setIsBackgroundSelected, setSelectedTextId, setSelectedGuideId, announce, tr],
  );

  const handleMediaCanvasDrop = useCallback(
    (mediaId: string, meta: { attachmentId?: number | undefined; url?: string | undefined }, x: number, y: number) => {
      const slotId = builder.addSlot();
      builder.updateSlot(slotId, { x, y });
      builder.assignMediaToSlot(slotId, mediaId, meta);
      setIsBackgroundSelected(false);
      setSelectedTextId(null);
      setSelectedGuideId(null);
      announce(tr('lb_canvas_ann_media_slot', 'New layer created with assigned media'));
    },
    [builder, setIsBackgroundSelected, setSelectedTextId, setSelectedGuideId, announce, tr],
  );

  // ── Zoom / pan state ──────────────────────────────────────────────────────
  const [scale, setScale] = useState(1);
  const [isHandTool, setIsHandTool] = useState(false);
  const transformRef = useRef<ReactZoomPanPinchRef>(null);
  const canvasAreaRef = useRef<HTMLDivElement>(null);
  // react-hooks/refs: the device-preview frame's width used to be computed by
  // reading canvasAreaRef.current?.clientWidth directly during render, which
  // never updated on a window/container resize (refs don't trigger re-renders)
  // — a real staleness bug, not just a lint nit. useElementSize tracks the
  // width reactively via ResizeObserver; useMergedRef attaches it to the same
  // element as canvasAreaRef (still needed for the imperative
  // getBoundingClientRect() read in handleFitCanvas below).
  // Known trade-off: canvasAreaWidth starts at 0 until the ResizeObserver's
  // first async callback fires, so the width calc below can briefly fall
  // back to the unclamped activePresetWidth for one paint (e.g. opening the
  // builder already in preview mode with a persisted device preset). A
  // synchronous canvasAreaRef.current?.clientWidth fallback would close that
  // gap but means reading a ref during render — reintroducing the exact
  // react-hooks/refs violation this fix exists to eliminate. Left as-is:
  // self-corrects within one frame, judged not worth trading one anti-pattern
  // for another.
  const { ref: canvasAreaSizeRef, width: canvasAreaWidth, height: canvasAreaHeight } = useElementSize<HTMLDivElement>();
  const mergedCanvasAreaRef = useMergedRef(canvasAreaRef, canvasAreaSizeRef);

  // Set once the user works in the canvas or picks a zoom; until then the artboard keeps fitting.
  const userZoomedRef = useRef(false);
  const handleResetZoom = useCallback(() => {
    userZoomedRef.current = true;
    transformRef.current?.resetTransform();
  }, []);

  // [P81-A] Fits the artboard itself, measured, rather than the transform's content: the content
  // carries padding and the size chip as well, so centring it left the artboard about 150px off
  // centre and cut off at 1440 wide. Works in every height mode, since it reads what is drawn.
  const handleFitCanvas = useCallback(() => {
    const ref = transformRef.current;
    const wrapper = ref?.instance.wrapperComponent;
    const content = ref?.instance.contentComponent;
    const artboard = content?.querySelector<HTMLElement>('[role="application"]');
    if (!ref || !wrapper || !content || !artboard) return;
    const { scale } = ref.instance.transformState;
    const view = wrapper.getBoundingClientRect();
    const box = content.getBoundingClientRect();
    const art = artboard.getBoundingClientRect();
    if (view.width <= 0 || art.width <= 0) return;
    // The artboard's place and size within the content, at a scale of 1.
    const ox = (art.left - box.left) / scale;
    const oy = (art.top - box.top) / scale;
    const aw = art.width / scale;
    const ah = art.height / scale;
    const padding = 48;
    // [P81-B] The size chip hangs above the artboard at screen size, so a fit by height leaves it room there.
    const chip = content.querySelector('[data-lb-chip]');
    const chipRoom = chip ? chip.getBoundingClientRect().height + 6 : 0;
    const fit = Math.max(0.1, Math.min((view.width - padding) / aw, (view.height - padding - chipRoom) / ah, 2));
    const centred = view.height / 2 - (oy + ah / 2) * fit;
    ref.setTransform(view.width / 2 - (ox + aw / 2) * fit, Math.max(centred, padding / 2 + chipRoom - oy * fit), fit, 0);
  }, []);

  // [P81-A] The artboard opens fitted to the canvas; working at 100% is a choice the user makes
  // (designer, 2026-11-03). It refits as the canvas settles (the side panels take their width, the
  // footer wraps) until the user first works in the canvas or picks a zoom.
  const markUserZoomed = useCallback(() => {
    userZoomedRef.current = true;
  }, []);
  useEffect(() => {
    if (userZoomedRef.current || canvasAreaWidth <= 0 || canvasAreaHeight <= 0) return;
    handleFitCanvas();
  }, [canvasAreaWidth, canvasAreaHeight, handleFitCanvas]);

  // [P81-A] A slot selected from anywhere, the Layers panel included, is brought into view if it
  // lies outside what the canvas shows. Keyed on the selection itself, which every select call
  // replaces, so choosing the already-selected slot again also reveals it.
  // [P81-I] I19: with Options' "Center on new slot", a slot just added is centred even when it is already in view.
  const { selectedSlotIds } = builder;
  const knownSlotIdsRef = useRef<Set<string> | null>(null);
  useEffect(() => {
    const singleSelectedId = selectedSlotIds.size === 1 ? [...selectedSlotIds][0] : undefined;
    if (!singleSelectedId) return;
    const area = canvasAreaRef.current;
    const slot = area?.querySelector<HTMLElement>(`[data-slot-id="${CSS.escape(singleSelectedId)}"]`);
    if (!area || !slot) return;
    const isNew = knownSlotIdsRef.current !== null && !knownSlotIdsRef.current.has(singleSelectedId);
    const view = area.getBoundingClientRect();
    const box = slot.getBoundingClientRect();
    const shown = box.left >= view.left && box.top >= view.top && box.right <= view.right && box.bottom <= view.bottom;
    if (!shown || (isNew && centerOnNewSlot)) transformRef.current?.zoomToElement(slot, transformRef.current.instance.transformState.scale, 200);
  }, [selectedSlotIds, centerOnNewSlot]);
  // After the reveal above, so a slot added in this render still reads as new there.
  const slotIds = builder.template.slots;
  useEffect(() => {
    knownSlotIdsRef.current = new Set(slotIds.map((s) => s.id));
  }, [slotIds]);

  // react-hooks/refs: getHotkeyHandler only stores these callbacks for a later
  // keydown and never calls them during render, so the transformRef reads inside
  // never happen in render. The rule cannot see that through the call.
  /* eslint-disable react-hooks/refs */
  // ARIA's shortcut syntax (P81-A). `Plus` fires now; Mantine's parser read a bare `+` as its separator.
  const handleCanvasHotkeys = getHotkeyHandler([
    ['H', () => setIsHandTool((v) => !v)],
    ['V', () => setIsHandTool(false)],
    ['0', () => transformRef.current?.resetTransform()],
    ['F', handleFitCanvas],
    ['=', () => transformRef.current?.zoomIn()],
    ['Plus', () => transformRef.current?.zoomIn()],
    ['-', () => transformRef.current?.zoomOut()],
  ]);
  /* eslint-enable react-hooks/refs */

  // ── P30-C: Device preview presets (root-scoped per P37-KS1) ─────────────
  const [previewPreset, setPreviewPreset] = useState<PreviewPreset>(() =>
    (safeLocalStorage.getItem(`mullion_builder_${rootId}_preview_preset`) as PreviewPreset | null) ?? 'none',
  );
  const [customPreviewWidth, setCustomPreviewWidth] = useState<number>(() =>
    Number(safeLocalStorage.getItem(`mullion_builder_${rootId}_custom_preview_width`)) || 800,
  );
  const [showPreviewFrame, setShowPreviewFrame] = useState<boolean>(
    () => safeLocalStorage.getItem(`mullion_builder_${rootId}_show_preview_frame`) === 'true',
  );

  useEffect(() => { safeLocalStorage.setItem(`mullion_builder_${rootId}_preview_preset`, previewPreset); }, [rootId, previewPreset]);
  useEffect(() => { safeLocalStorage.setItem(`mullion_builder_${rootId}_custom_preview_width`, String(customPreviewWidth)); }, [rootId, customPreviewWidth]);
  useEffect(() => { safeLocalStorage.setItem(`mullion_builder_${rootId}_show_preview_frame`, String(showPreviewFrame)); }, [rootId, showPreviewFrame]);

  // P37-KS1: one-time migration of legacy global preview keys to root-scoped keys.
  useEffect(() => {
    const migrations: [string, string][] = [
      ['mullion_builder_preview_preset', `mullion_builder_${rootId}_preview_preset`],
      ['mullion_builder_custom_preview_width', `mullion_builder_${rootId}_custom_preview_width`],
      ['mullion_builder_show_preview_frame', `mullion_builder_${rootId}_show_preview_frame`],
    ];
    for (const [oldKey, newKey] of migrations) {
      try {
        const v = localStorage.getItem(oldKey);
        if (v !== null) {
          safeLocalStorage.setItem(newKey, v);
          localStorage.removeItem(oldKey);
        }
      } catch { /* ignore */ }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * Width that physically constrains/clips the canvas frame — PREVIEW mode only.
   * In edit mode we no longer clip to the breakpoint (P58-B fix-up): the full canvas
   * stays visible so inherited slots beyond the device width remain accessible, and
   * the breakpoint width is shown as a non-clipping in-canvas guide instead.
   */
  const activePresetWidth = useMemo<number | null>(() => {
    if (!builder.isPreview) return null;
    if (previewPreset === 'custom') return Math.max(200, Math.min(3840, customPreviewWidth));
    return PRESET_DEFS[previewPreset].width;
  }, [builder.isPreview, previewPreset, customPreviewWidth]);

  /**
   * Device width (px) of the breakpoint being edited, drawn as a centered guide band
   * on the canvas in edit mode for non-desktop breakpoints so the editor can see the
   * breakpoint's visible area and place slots within it. null = no guide (desktop/preview).
   */
  const breakpointViewportPx = useMemo<number | null>(() => {
    if (builder.isPreview) return null;
    return BREAKPOINT_EDIT_WIDTHS[builder.activeBreakpoint];
  }, [builder.isPreview, builder.activeBreakpoint]);


  /**
   * Breakpoint whose slot overrides the canvas should render. In edit mode this
   * is the breakpoint being edited; in preview mode it follows the device preset
   * so previewing a device shows that device's layout (P58-B fix-up).
   */
  const canvasBreakpoint = builder.isPreview
    ? presetToBreakpoint(previewPreset, customPreviewWidth)
    : builder.activeBreakpoint;

  return (
    <CanvasTransformContext.Provider value={{ scale, isHandTool }}>
      <Box
        tabIndex={-1}
        onKeyDown={handleCanvasHotkeys}
        style={{ display: 'flex', flexDirection: 'column', height: '100%', outline: 'none' }}
      >
        {/* P58-B: Breakpoint edit mode banner */}
        {!builder.isPreview && builder.activeBreakpoint !== 'desktop' && (
          <Alert
            tone="info"
            variant="light"
            padding="xs"
            style={{ flexShrink: 0, borderRadius: 0, borderBottom: '1px solid var(--mullion-color-border)' }}
          >
            <Text size="xs" align="center">
              {tr('lb_canvas_editing_pre', 'Editing ')}
              <strong>
                {tr(`admin_bp_${builder.activeBreakpoint}`, builder.activeBreakpoint.charAt(0).toUpperCase() + builder.activeBreakpoint.slice(1))}
              </strong>
              {tr('lb_canvas_editing_post', ' layout — moves and resizes apply to this breakpoint only')}
            </Text>
          </Alert>
        )}

        {/* Canvas area */}
        <Box
          ref={mergedCanvasAreaRef}
          onPointerDownCapture={markUserZoomed}
          onWheelCapture={markUserZoomed}
          style={{
            flex: 1,
            overflow: 'hidden',
            // [P81-B] The builder's own ground round the artboard, as its panels stand on theirs.
            background: 'var(--mullion-color-background)',
            // Centre the preview frame when a preset constrains width
            display: 'flex',
            flexDirection: 'column',
            alignItems: activePresetWidth ? 'center' : undefined,
          }}
        >
          {/* P30-C: Device frame wrapper — only rendered when a preset is active in preview mode */}
          <Box
            style={{
              flex: 1,
              width: activePresetWidth ? Math.min(activePresetWidth, canvasAreaWidth || activePresetWidth) : '100%',
              maxWidth: activePresetWidth ?? undefined,
              overflow: 'hidden',
              // Device chrome frame
              ...(activePresetWidth && showPreviewFrame ? {
                border: '8px solid var(--mullion-color-border)',
                borderRadius: 12,
                boxShadow: '0 0 0 2px var(--mullion-color-border), 0 8px 32px rgba(0,0,0,0.5)',
                margin: '12px 0',
              } : {}),
            }}
          >
            <TransformWrapper
              ref={transformRef}
              minScale={0.25}
              maxScale={4}
              // [P81-A] The content box is the canvas's width while the artboard can be wider, so the
              // library's bounds and its re-centring of a zoomed-out box placed that box, not the
              // artboard, and every fit landed off centre.
              limitToBounds={false}
              centerZoomedOut={false}
              wheel={{ step: 0.1 }}
              // A double-click on the canvas adds a slot; the library's own double-click zoom ran on the same event,
              // so each slot added zoomed further in (P81-I, I19).
              doubleClick={{ disabled: true }}
              panning={{ disabled: !isHandTool }}
              onTransformed={(_ref, state) => setScale(state.scale)}
            >
              <TransformComponent
                wrapperStyle={{ width: '100%', height: '100%' }}
                contentStyle={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '24px',
                  // [P81-A] The library injects its sheet into the document head, which the builder's
                  // shadow root never sees, so its content scaled about its centre and every fit
                  // landed off centre. Its origin, stated here, is what the library assumes.
                  transformOrigin: '0 0',
                }}
              >
                <LayoutCanvas
                  template={builder.template}
                  selectedSlotIds={builder.selectedSlotIds}
                  isPreview={builder.isPreview}
                  activeBreakpoint={canvasBreakpoint}
                  breakpointViewportPx={breakpointViewportPx}
                  media={media}
                  showSlotIndices={showSlotIndices}
                  snapMode={snapMode}
                  snapThresholdPx={snapThreshold}
                  showGrid={showGrid}
                  gridSizePx={gridSizePx}
                  showRulers={showRulers}
                  showMeasurements={showMeasurements}
                  onSlotMove={builder.moveSlot}
                  onSlotResize={builder.resizeSlot}
                  onSlotSelect={(id) => {
                    setSelectedOverlayId(null);
                    setIsBackgroundSelected(false);
                    setSelectedTextId(null);
                    setSelectedGuideId(null);
                    builder.selectSlot(id);
                  }}
                  onSlotToggleSelect={builder.toggleSlotSelection}
                  onCanvasClick={() => {
                    setSelectedOverlayId(null);
                    setIsBackgroundSelected(false);
                    setSelectedTextId(null);
                    setSelectedGuideId(null);
                    builder.clearSelection();
                  }}
                  onMarqueeSelect={(ids, additive) => {
                    setSelectedOverlayId(null);
                    setIsBackgroundSelected(false);
                    setSelectedTextId(null);
                    setSelectedGuideId(null);
                    if (additive) builder.addSlotsToSelection(ids);
                    else builder.selectSlotsInRange(ids);
                  }}
                  onMediaDrop={builder.assignMediaToSlot}
                  onAnnounce={announce}
                  onOverlayMove={builder.moveOverlay}
                  onOverlayResize={builder.resizeOverlay}
                  selectedTextId={selectedTextId}
                  onTextMove={builder.moveText}
                  onTextResize={builder.resizeText}
                  onTextSelect={(id) => {
                    setSelectedOverlayId(null);
                    setIsBackgroundSelected(false);
                    setSelectedGuideId(null);
                    builder.clearSelection();
                    setSelectedTextId(id);
                  }}
                  onTextUpdate={builder.updateText}
                  onCanvasBgDoubleClick={handleCanvasBgDoubleClick}
                  onSlotUpdate={(id, updates) => builder.updateSlot(id, updates)}
                  selectedMaskSlotId={selectedMaskSlotId}
                  onAssetCanvasDrop={handleAssetCanvasDrop}
                  onMediaCanvasDrop={handleMediaCanvasDrop}
                  contextualToolbarCallbacks={contextualToolbarCallbacks}
                  guides={guides}
                  selectedGuideId={selectedGuideId}
                  onMoveGuide={moveGuide}
                  onRemoveGuide={removeGuide}
                  onToggleGuideLock={toggleGuideLock}
                  onSelectGuide={(id) => {
                    setSelectedOverlayId(null);
                    setIsBackgroundSelected(false);
                    setSelectedTextId(null);
                    builder.clearSelection();
                    setSelectedGuideId(id);
                  }}
                />
              </TransformComponent>
            </TransformWrapper>
          </Box>
        </Box>

        {/* ── Edit-mode footer ─────────────────────────────────── */}
        {!builder.isPreview && (
          <Box
            data-lb-footer=""
            paddingInline="md"
            paddingBlock={6}
            style={{
              borderTop: '1px solid var(--mullion-color-border)',
              background: 'var(--mullion-color-surface)',
              flexShrink: 0,
            }}
          >
            {/* [P81-B] One row (designer, 2026-11-03, the builder pass): the breakpoint at the left, the hand tool, Fit
                and zoom at the right. The view switches are in View and the width and grid size in the Canvas section;
                snap stays until the designer answers how its sensitivity works (part 3c). */}
            <Group gap="md" justify="space-between" wrap="wrap">
              <Group gap="sm" wrap="nowrap">
                {/* ── P58-B: Breakpoint edit mode ─────────────────── */}
                {/* P62-G: per-breakpoint editing is Pro — the whole switcher (and its
                    trailing divider) is absent from the free WP.org build, so free users
                    edit desktop only. Saved tablet/mobile overrides still render in
                    preview/published via the renderer. In premium the runtime isPro check
                    still upsells expired/unlicensed installs. */}
                {__MULLION_PREMIUM__ && (
                  <>
                    <Group gap="2xs" wrap="nowrap" align="center">
                      <Text size="xs" tone="muted" style={{ whiteSpace: 'nowrap' }}>{tr('lb_canvas_breakpoint', 'Breakpoint:')}</Text>
                      <SegmentedControl
                        data={breakpointEditData}
                        value={builder.activeBreakpoint}
                        onChange={(v) => {
                          // P62-A: per-breakpoint overrides are a Pro feature. Gate
                          // the edit-mode switch itself (every override mutation
                          // happens while activeBreakpoint !== 'desktop'). `desktop`
                          // stays free; rendering saved tablet/mobile overrides in
                          // preview is never gated.
                          if (!isPro && v !== 'desktop') {
                            showProUpsell(
                              'upsell_breakpoints',
                              'Per-breakpoint responsive editing is a Pro feature. Upgrade to fine-tune tablet and mobile layouts.',
                              upgradeUrl,
                            );
                            return;
                          }
                          builder.setActiveBreakpoint(v as ResponsiveBreakpoint);
                        }}
                        size="xs"
                        aria-label={tr('lb_canvas_bp_edit_aria', 'Breakpoint edit mode')}
                        data-testid="breakpoint-edit-selector"
                      />
                    </Group>
                    <Divider orientation="vertical" />
                  </>
                )}

                {/* ── Snap mode selector ──────────────────────────── */}
                <Group gap="2xs" wrap="nowrap" align="center">
                  <Text size="xs" tone="muted" style={{ whiteSpace: 'nowrap' }}>{tr('lb_canvas_snap', 'Snap:')}</Text>
                  <SegmentedControl
                    data={SNAP_MODE_DATA}
                    value={snapMode}
                    onChange={(v) => setSnapMode(v as SnapMode)}
                    size="xs"
                    aria-label={tr('lb_canvas_snap_mode', 'Snap mode')}
                  />
                  {/* [P81-B] Beside its mode, ending in its value, and disabled while snap is off (designer,
                      2026-11-05): a sensitivity for nothing should not look adjustable. The label takes rule 16's ink. */}
                  <Text size="xs" tone="muted" style={{
                    whiteSpace: 'nowrap',
                    ...(snapMode === 'off' ? { color: 'var(--mullion-color-border-strong)' } : {}),
                  }}>
                    {tr('lb_canvas_sensitivity', 'Sensitivity:')}
                  </Text>
                  <Slider
                    readout
                    value={snapThreshold}
                    onChange={setSnapThreshold}
                    min={2}
                    max={30}
                    step={1}
                    size="xs"
                    disabled={snapMode === 'off'}
                    style={{ width: uiRem(7) }}
                    label={(v) => `${v}px`}
                    aria-label={tr('lb_canvas_snap_sens', 'Snap sensitivity')}
                  />
                </Group>
              </Group>

              {/* ── Zoom controls ────────────────────────────────── */}
              <Group gap="3xs" wrap="nowrap">
                <Tooltip label={isHandTool ? tr('lb_canvas_select_tool', 'Switch to select tool') : tr('lb_canvas_hand_tool_tt', 'Hand tool — pan canvas (H)')}>
                  {/* A toggle keeps its name and reports its state (designer, 2026-11-04). */}
                  <ActionIcon aria-keyshortcuts="H"
                    {...pressedToggle(isHandTool)}
                    size="sm"
                    onClick={() => setIsHandTool((v) => !v)}
                    aria-label={tr('lb_canvas_hand_tool', 'Hand tool')}
                  >
                    <IconHandGrab size={14} />
                  </ActionIcon>
                </Tooltip>
                {/* The one view fit: Fit (F) changes the view, Fit … to canvas moves slots (designer, 2026-11-03). */}
                <Tooltip label={tr('lb_canvas_fit_tt', 'Fit (F)')}>
                  <ActionIcon aria-keyshortcuts="F"
                    variant="subtle"
                    tone="default"
                    size="sm"
                    onClick={handleFitCanvas}
                    aria-label={tr('lb_canvas_fit', 'Fit')}
                  >
                    <IconArrowsMaximize size={14} />
                  </ActionIcon>
                </Tooltip>
                <Tooltip label={tr('lb_canvas_reset_zoom', 'Reset zoom to 100%')}>
                  <Button
                    size="xs"
                    variant="subtle"
                    tone="default"
                    onClick={handleResetZoom}
                    style={{ minWidth: 52, fontVariantNumeric: 'tabular-nums' }}
                    aria-label={tr('lb_canvas_zoom_aria', '{{pct}}%, reset zoom to 100%', { pct: Math.round(scale * 100) })}
                  >
                    {Math.round(scale * 100)}%
                  </Button>
                </Tooltip>
              </Group>
            </Group>
          </Box>
        )}

        {/* ── P30-C: Preview-mode device preset controls ───────── */}
        {builder.isPreview && (
          <Box
            paddingInline="md"
            paddingBlock={6}
            data-testid="preview-preset-bar"
            style={{
              borderTop: '1px solid var(--mullion-color-border)',
              background: 'var(--mullion-color-surface)',
              flexShrink: 0,
            }}
          >
            <Group gap="md" justify="center" wrap="nowrap">
              <Text size="xs" tone="muted" style={{ whiteSpace: 'nowrap' }}>{tr('lb_canvas_preview', 'Preview:')}</Text>
              <SegmentedControl
                data={presetSegmentedData}
                value={previewPreset}
                onChange={(v) => setPreviewPreset(v as PreviewPreset)}
                size="xs"
                aria-label={tr('lb_canvas_preview_preset_aria', 'Device preview preset')}
                data-testid="preview-preset-selector"
              />
              {previewPreset === 'custom' && (
                <NumberInput
                  value={customPreviewWidth}
                  onChange={(val) => setCustomPreviewWidth(Math.max(200, Math.min(3840, Number(val) || 800)))}
                  min={200}
                  max={3840}
                  step={10}
                  size="xs"
                  style={{ width: uiRem(5.625) }}
                  unit="px"
                  aria-label={tr('lb_canvas_custom_width_aria', 'Custom preview width')}
                  data-testid="custom-preview-width-input"
                />
              )}
              {previewPreset !== 'none' && (
                <>
                  <Divider orientation="vertical" />
                  <Switch
                    label={tr('lb_canvas_device_frame', 'Device frame')}
                    size="xs"
                    checked={showPreviewFrame}
                    onChange={(checked) => setShowPreviewFrame(checked)}
                    aria-label={tr('lb_canvas_device_frame_aria', 'Toggle device frame chrome')}
                    data-testid="preview-frame-toggle"
                  />
                </>
              )}
              <Divider orientation="vertical" />
              {/* Zoom controls visible in preview mode too */}
              <Group gap="3xs" wrap="nowrap">
                {/* [P81-B] The edit footer's own fit and zoom: neutral, since teal is for Save and selection (designer,
                    2026-11-05), and the one view fit's name. */}
                <Tooltip label={tr('lb_canvas_fit_tt', 'Fit (F)')}>
                  <ActionIcon aria-keyshortcuts="F"
                    variant="subtle"
                    tone="default"
                    size="sm"
                    onClick={handleFitCanvas}
                    aria-label={tr('lb_canvas_fit', 'Fit')}
                  >
                    <IconArrowsMaximize size={14} />
                  </ActionIcon>
                </Tooltip>
                <Tooltip label={tr('lb_canvas_reset_zoom', 'Reset zoom to 100%')}>
                  <Button
                    size="xs"
                    variant="subtle"
                    tone="default"
                    onClick={handleResetZoom}
                    style={{ minWidth: 52, fontVariantNumeric: 'tabular-nums' }}
                    aria-label={tr('lb_canvas_zoom_aria', '{{pct}}%, reset zoom to 100%', { pct: Math.round(scale * 100) })}
                  >
                    {Math.round(scale * 100)}%
                  </Button>
                </Tooltip>
              </Group>
            </Group>
          </Box>
        )}
      </Box>
    </CanvasTransformContext.Provider>
  );
}

setMullionDebugDisplayName(LayoutBuilderCanvasPanel, 'LayoutBuilder:LayoutBuilderCanvasPanel');
