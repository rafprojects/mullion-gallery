import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Rnd } from 'react-rnd';
import { Text, resolveRoleGlyph } from '@/ui';
import { IconLock } from '@tabler/icons-react';
import type { LayoutSlot, MaskLayer, MediaItem } from '@/types';
import { getClipPath } from '@/utils/clipPath';
import { useCanvasTransform } from '@mullion/shared-utils';
import { buildFilterCss, getBlendModeCss, buildOverlayBg } from '@mullion/shared-utils';
import { useFeatheredMask } from '@/hooks/useFeatheredMask';
import { useBuilderOverlayColors } from '@/hooks/useBuilderOverlayColors';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { atScreenScale, screenPx } from './screenScale';
import { HANDLE_STYLES, HOVER_OUTLINE, SELECTION_RING, handleDots, mouseHover, twoToneEdge } from './canvasChromeStyles';
import { BrandPlaceholder, HandleDot } from './CanvasChrome';
import { useMissingMedia } from './missingMedia';
import { mediaAlt } from '@/utils/mediaAlt';

// ── MaskDragOverlay: draggable mask position/size on canvas ──

interface MaskDragOverlayProps {
  maskLayer: MaskLayer;
  maskUrl: string;
  slotWidth: number;
  slotHeight: number;
  onUpdate: (patch: Partial<MaskLayer>) => void;
}

/**
 * Semi-transparent overlay that visualises the mask image within the slot
 * and allows dragging to adjust mask position (maskLayer.x / y).
 */
function MaskDragOverlay({ maskLayer, maskUrl, slotWidth, slotHeight, onUpdate }: MaskDragOverlayProps) {
  const { t } = useTranslation('mullion');
  const ref = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const liveRef = useRef<{ x: number; y: number } | null>(null);
  const [live, setLive] = useState<{ x: number; y: number } | null>(null);

  const onMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      dragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        origX: maskLayer.x,
        origY: maskLayer.y,
      };

      const onMouseMove = (ev: MouseEvent) => {
        if (!dragRef.current) return;
        const dx = ev.clientX - dragRef.current.startX;
        const dy = ev.clientY - dragRef.current.startY;
        const dxPct = slotWidth > 0 ? (dx / slotWidth) * 100 : 0;
        const dyPct = slotHeight > 0 ? (dy / slotHeight) * 100 : 0;
        const pos = {
          x: dragRef.current.origX + dxPct,
          y: dragRef.current.origY + dyPct,
        };
        liveRef.current = pos;
        setLive(pos);
      };

      const onMouseUp = () => {
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', onMouseUp);
        const pos = liveRef.current;
        if (pos) {
          onUpdate({ x: Math.round(pos.x * 10) / 10, y: Math.round(pos.y * 10) / 10 });
        }
        dragRef.current = null;
        liveRef.current = null;
        setLive(null);
      };

      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
    },
    [maskLayer.x, maskLayer.y, slotWidth, slotHeight, onUpdate],
  );

  // ── Resize via corner handles ────────────────────────────
  const resizeRef = useRef<{
    startX: number; startY: number;
    origW: number; origH: number; origMX: number; origMY: number;
    corner: string;
  } | null>(null);
  const liveResizeRef = useRef<{ w: number; h: number; x: number; y: number } | null>(null);
  const [liveResize, setLiveResize] = useState<{ w: number; h: number; x: number; y: number } | null>(null);

  const handleResizeMouseDown = useCallback(
    (e: React.MouseEvent, corner: string) => {
      e.stopPropagation();
      e.preventDefault();
      resizeRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        origW: maskLayer.width,
        origH: maskLayer.height,
        origMX: maskLayer.x,
        origMY: maskLayer.y,
        corner,
      };

      const onMouseMove = (ev: MouseEvent) => {
        const r = resizeRef.current;
        if (!r) return;
        const dxPct = slotWidth > 0 ? ((ev.clientX - r.startX) / slotWidth) * 100 : 0;
        const dyPct = slotHeight > 0 ? ((ev.clientY - r.startY) / slotHeight) * 100 : 0;

        let newW = r.origW;
        let newH = r.origH;
        let newX = r.origMX;
        let newY = r.origMY;

        if (r.corner.includes('right')) newW = Math.max(5, r.origW + dxPct);
        if (r.corner.includes('left')) { newW = Math.max(5, r.origW - dxPct); newX = r.origMX + dxPct; }
        if (r.corner.includes('bottom')) newH = Math.max(5, r.origH + dyPct);
        if (r.corner.includes('top')) { newH = Math.max(5, r.origH - dyPct); newY = r.origMY + dyPct; }

        const pos = { w: newW, h: newH, x: newX, y: newY };
        liveResizeRef.current = pos;
        setLiveResize(pos);
      };

      const onMouseUp = () => {
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', onMouseUp);
        const pos = liveResizeRef.current;
        if (pos) {
          onUpdate({
            width: Math.round(pos.w * 10) / 10,
            height: Math.round(pos.h * 10) / 10,
            x: Math.round(pos.x * 10) / 10,
            y: Math.round(pos.y * 10) / 10,
          });
        }
        resizeRef.current = null;
        liveResizeRef.current = null;
        setLiveResize(null);
      };

      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
    },
    [maskLayer.width, maskLayer.height, maskLayer.x, maskLayer.y, slotWidth, slotHeight, onUpdate],
  );

  useEffect(() => {
    return () => {
      dragRef.current = null;
      resizeRef.current = null;
    };
  }, []);

  const posX = liveResize?.x ?? live?.x ?? maskLayer.x;
  const posY = liveResize?.y ?? live?.y ?? maskLayer.y;
  const dispW = liveResize?.w ?? maskLayer.width;
  const dispH = liveResize?.h ?? maskLayer.height;

  const handleStyle: React.CSSProperties = {
    position: 'absolute',
    width: screenPx(8),
    height: screenPx(8),
    background: 'var(--mullion-color-surface)',
    border: `${screenPx(1.5)} solid var(--mullion-color-primary-stroke)`,
    borderRadius: '50%',
    zIndex: 6,
    pointerEvents: 'auto',
  };

  return (
    <div
      ref={ref}
      onMouseDown={onMouseDown}
      style={{
        position: 'absolute',
        left: `${posX}%`,
        top: `${posY}%`,
        width: `${dispW}%`,
        height: `${dispH}%`,
        backgroundImage: `url(${maskUrl})`,
        backgroundSize: '100% 100%',
        opacity: 0.6,
        border: `${screenPx(1.5)} dashed var(--mullion-color-primary-stroke)`,
        cursor: 'grab',
        zIndex: 5,
        pointerEvents: 'auto',
        boxSizing: 'border-box',
      }}
      title={t('lb_slotc_drag_mask', 'Drag to reposition mask')}
    >
      {/* Corner resize handles */}
      <div onMouseDown={(e) => handleResizeMouseDown(e, 'top-left')} style={{ ...handleStyle, top: screenPx(-4), left: screenPx(-4), cursor: 'nwse-resize' }} />
      <div onMouseDown={(e) => handleResizeMouseDown(e, 'top-right')} style={{ ...handleStyle, top: screenPx(-4), right: screenPx(-4), cursor: 'nesw-resize' }} />
      <div onMouseDown={(e) => handleResizeMouseDown(e, 'bottom-left')} style={{ ...handleStyle, bottom: screenPx(-4), left: screenPx(-4), cursor: 'nesw-resize' }} />
      <div onMouseDown={(e) => handleResizeMouseDown(e, 'bottom-right')} style={{ ...handleStyle, bottom: screenPx(-4), right: screenPx(-4), cursor: 'nwse-resize' }} />
    </div>
  );
}

setMullionDebugDisplayName(MaskDragOverlay, 'LayoutBuilder:MaskDragOverlay');

// ── SlotIndexBadge ────────────────────────────────────────────

// [P81-B] At screen scale, and the selected slot's in `primaryFill` with `primaryOnFill` figures (designer, 2026-11-03).
function SlotIndexBadge({ index, isSelected, badgeBg }: { index: number; isSelected: boolean; badgeBg: string }) {
  return (
    <div
      data-lb-index=""
      style={{
        ...atScreenScale('top left'),
        position: 'absolute',
        top: screenPx(4),
        left: screenPx(4),
        background: isSelected ? 'var(--mullion-color-primary)' : badgeBg,
        color: isSelected ? 'var(--mullion-color-primary-on)' : '#fff',
        fontSize: 10,
        fontWeight: 600,
        width: 18,
        height: 18,
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
        userSelect: 'none',
        zIndex: 3,
      }}
    >
      {index + 1}
    </div>
  );
}

// ── SlotMissingMark ───────────────────────────────────────────

// [P81-B] In the editor a missing file says so: the warning glyph in the corner opposite the index badge, at screen
// scale, named in its tooltip (designer, 2026-11-04). The slot's own name already tells a screen reader.
function SlotMissingMark() {
  const { t } = useTranslation('mullion');
  return (
    <span
      data-lb-missing=""
      title={t('lb_slot_file_missing', 'File not found')}
      aria-hidden="true"
      style={{
        ...atScreenScale('bottom right'),
        position: 'absolute',
        bottom: screenPx(4),
        right: screenPx(4),
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 20,
        height: 20,
        borderRadius: '50%',
        background: 'var(--mullion-color-surface)',
        color: 'var(--mullion-warning-text)',
        zIndex: 3,
      }}
    >
      {resolveRoleGlyph('warning', undefined)}
    </span>
  );
}

// ── SlotLockBadge ────────────────────────────────────────────

function SlotLockBadge({ lockBg }: { lockBg: string }) {
  return (
    <div
      style={{
        ...atScreenScale('top right'),
        position: 'absolute',
        top: screenPx(4),
        right: screenPx(4),
        background: lockBg,
        color: '#fff',
        width: 16,
        height: 16,
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 3,
      }}
    >
      <IconLock size={10} />
    </div>
  );
}

// ── SlotOverlayLayer ──────────────────────────────────────────

function SlotOverlayLayer({ overlayBg, clipPath, maskCssProps, borderRadius }: {
  overlayBg: string;
  clipPath?: string | undefined;
  maskCssProps?: React.CSSProperties | undefined;
  borderRadius?: number | undefined;
}) {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        clipPath,
        ...maskCssProps,
        borderRadius,
        background: overlayBg,
        pointerEvents: 'none',
        zIndex: 2,
      }}
    />
  );
}

// ── SlotLiveInfoOverlay ───────────────────────────────────────

interface SlotLiveInfo {
  kind: 'drag' | 'resize';
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The class on react-rnd's handle wrappers, so a touch on one is told from a touch on the slot (P81-I, I9). */
const RESIZE_HANDLE_CLASS = 'lb-resize-handle';
const RESIZE_HANDLE_CLASSES = {
  top: RESIZE_HANDLE_CLASS, right: RESIZE_HANDLE_CLASS, bottom: RESIZE_HANDLE_CLASS, left: RESIZE_HANDLE_CLASS,
  topRight: RESIZE_HANDLE_CLASS, bottomRight: RESIZE_HANDLE_CLASS, bottomLeft: RESIZE_HANDLE_CLASS, topLeft: RESIZE_HANDLE_CLASS,
};

function SlotLiveInfoOverlay({ liveInfo, bg }: { liveInfo: SlotLiveInfo; bg: string }) {
  return (
    <div
      data-lb-live-info=""
      style={{
        position: 'absolute',
        // Its top edge hangs just below the slot, then it is scaled to screen size about that edge: placed by its
        // bottom, its unscaled height pushed it into the slot at any zoom under about 150% (P81-I, I8).
        top: '100%',
        marginTop: screenPx(6),
        left: '50%',
        transform: 'translateX(-50%) scale(var(--lb-inv, 1))',
        transformOrigin: 'top center',
        background: bg,
        color: '#fff',
        fontSize: 10,
        fontWeight: 600,
        padding: '2px 6px',
        borderRadius: 3,
        whiteSpace: 'nowrap',
        pointerEvents: 'none',
        userSelect: 'none',
        zIndex: 9999,
        letterSpacing: 0.3,
      }}
    >
      {liveInfo.kind === 'resize'
        ? `${liveInfo.w.toFixed(1)}% × ${liveInfo.h.toFixed(1)}%`
        : `X ${liveInfo.x.toFixed(1)}%  Y ${liveInfo.y.toFixed(1)}%`}
    </div>
  );
}

// ── Props ────────────────────────────────────────────────────

export interface LayoutSlotComponentProps {
  slot: LayoutSlot;
  index: number;
  pixelX: number;
  pixelY: number;
  pixelWidth: number;
  pixelHeight: number;
  canvasWidth: number;
  canvasHeight: number;
  isSelected: boolean;
  isPreview: boolean;
  mediaItem?: MediaItem | undefined;
  onDragStop: (id: string, x: number, y: number) => void;
  onResizeStop: (id: string, x: number, y: number, w: number, h: number) => void;
  onSelect: (id: string) => void;
  onToggleSelect: (id: string) => void;
  /** Called on every drag frame (for smart guides). */
  onDragFrame?: ((id: string, pxX: number, pxY: number) => void) | undefined;
  /** Called when a media item is dropped onto this slot. */
  onMediaDrop?: ((slotId: string, mediaId: string, meta?: { attachmentId?: number | undefined; url?: string | undefined }) => void) | undefined;
  /** Generic slot property update (e.g. mask layer drag). */
  onSlotUpdate?: ((slotId: string, updates: Partial<LayoutSlot>) => void) | undefined;
  /** Whether this slot's mask sublayer is selected in the Layers panel. */
  isMaskSelected?: boolean | undefined;
  /** Whether to render the slot index badge (default: true). */
  showSlotIndices?: boolean | undefined;
  /** True when this slot is part of a multi-selection (2+ slots selected). Prevents mousedown from collapsing the selection before a drag. */
  isInMultiSelect?: boolean | undefined;
}

// ── Minimum slot size (px) ───────────────────────────────────

const MIN_SLOT_PX = 30;
const DRAG_COMMIT_THRESHOLD_PX = 5;

// ── Component ────────────────────────────────────────────────

export function LayoutSlotComponent({
  slot,
  index,
  pixelX,
  pixelY,
  pixelWidth,
  pixelHeight,
  canvasWidth,
  canvasHeight,
  isSelected,
  isPreview,
  mediaItem,
  onDragStop,
  onResizeStop,
  onSelect,
  onToggleSelect,
  onDragFrame,
  onMediaDrop,
  onSlotUpdate,
  isMaskSelected,
  showSlotIndices = true,
  isInMultiSelect = false,
}: LayoutSlotComponentProps) {
  const { t } = useTranslation('mullion');
  const rndRef = useRef<Rnd>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  // Tracks whether this slot was part of a multi-select at mousedown, so dragStop
  // can collapse the selection on a tiny-movement "click".
  const wasInMultiSelectRef = useRef(false);
  const clipPath = getClipPath(slot);
  const { scale, isHandTool } = useCanvasTransform();
  const overlayColors = useBuilderOverlayColors();

  // ── Live info overlay during drag / resize ──
  const [liveInfo, setLiveInfo] = useState<SlotLiveInfo | null>(null);
  // An unselected slot under a mouse shows its outline and its handles. Touch has no hover, so a press there selects
  // first; a corner resizes only where its dot shows (designer, 2026-11-04).
  const [hovered, setHovered] = useState(false);

  // ── Rotation drag (P57-F) ──
  const [liveRotation, setLiveRotation] = useState<number | null>(null);

  const handleMouseDown = useCallback(
    (e: MouseEvent) => {
      // react-draggable calls this from its own native touchstart, before React's root sees the event; stopping it
      // there kept a corner handle's touch start from ever running, and the drag moved the slot (P81-I, I9).
      const onHandle = e.type === 'touchstart' && (e.target as Element | null)?.closest?.(`.${RESIZE_HANDLE_CLASS}`);
      if (!onHandle) e.stopPropagation();
      wasInMultiSelectRef.current = isInMultiSelect;
      if (e.metaKey || e.ctrlKey) {
        onToggleSelect(slot.id);
      } else if (!isInMultiSelect) {
        // Only collapse selection when NOT already in a multi-selection;
        // if multi-selected, preserve it so the coming drag moves all slots.
        onSelect(slot.id);
      }
    },
    [slot.id, onSelect, onToggleSelect, isInMultiSelect],
  );

  // ── Drag frame handler (for smart guides) ──
  const handleDrag = useCallback(
    (_e: unknown, data: { x: number; y: number }) => {
      onDragFrame?.(slot.id, data.x, data.y);
    },
    [slot.id, onDragFrame],
  );

  // ── Rotation drag handler (P57-F) ──
  const handleRotationStart = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const selfEl = rndRef.current?.getSelfElement();
      if (!selfEl) return;
      const rect = selfEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const startAngle = Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);
      const baseRotation = slot.rotation ?? 0;

      function onMove(ev: MouseEvent) {
        const ang = Math.atan2(ev.clientY - cy, ev.clientX - cx) * (180 / Math.PI);
        setLiveRotation(Math.round(((baseRotation + (ang - startAngle)) % 360 + 360) % 360));
      }
      function onUp(ev: MouseEvent) {
        const ang = Math.atan2(ev.clientY - cy, ev.clientX - cx) * (180 / Math.PI);
        const next = Math.round(((baseRotation + (ang - startAngle)) % 360 + 360) % 360);
        onSlotUpdate?.(slot.id, { rotation: next });
        setLiveRotation(null);
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
      }
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    },
    [slot.id, slot.rotation, onSlotUpdate],
  );

  // ── HTML5 Drop handlers (media assignment) ──
  const [isDragOver, setIsDragOver] = useState(false);
  // [P81-B] A file gone from the library shows the brand placeholder, its name only in the tooltip and the slot's name,
  // never the browser's broken image and alt (designer, 2026-11-03). Keyed on the URL, so a new file clears it.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const broken = !!mediaItem?.url && failedUrl === mediaItem.url;
  const mediaName = mediaItem ? mediaItem.caption || mediaItem.title || mediaItem.url.split('/').pop() || '' : '';
  // [P81-B] One translated string each; "Slot 1:" and the state were English template text around it.
  const slotName = broken
    ? t('lb_slot_name_missing', 'Layer {{n}}: {{name}}, not found', { n: index + 1, name: mediaName })
    : mediaItem?.url
      ? t('lb_slot_name_assigned', 'Layer {{n}}: assigned', { n: index + 1 })
      : t('lb_slot_name_empty', 'Layer {{n}}: empty', { n: index + 1 });
  const markFailed = () => { if (mediaItem?.url) setFailedUrl(mediaItem.url); };
  // Told to the rest of the builder, so the Layers row shows what a covered slot cannot (designer, 2026-11-04).
  const { report } = useMissingMedia();
  useEffect(() => {
    report(slot.id, broken);
    return () => report(slot.id, false);
  }, [report, slot.id, broken]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    if (
      e.dataTransfer.types.includes('application/x-mullion-media-id') ||
      e.dataTransfer.types.includes('application/x-mullion-asset-url')
    ) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      setIsDragOver(true);
    }
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);

      // Design Asset drop → apply as mask image if slot has a mask layer
      const assetUrl = e.dataTransfer.getData('application/x-mullion-asset-url');
      if (assetUrl && slot.maskLayer && onSlotUpdate) {
        onSlotUpdate(slot.id, {
          maskLayer: { ...slot.maskLayer, url: assetUrl },
          maskUrl: assetUrl,
        });
        return;
      }

      // Media drop → assign media to slot
      if (!e.dataTransfer.types.includes('application/x-mullion-media-id')) return;
      const mediaId = e.dataTransfer.getData('application/x-mullion-media-id');
      if (mediaId && onMediaDrop) {
        let meta: { attachmentId?: number; url?: string } | undefined;
        try {
          const raw = e.dataTransfer.getData('application/x-mullion-media-meta');
          if (raw) meta = JSON.parse(raw);
        } catch { /* ignore parse errors */ }
        onMediaDrop(slot.id, mediaId, meta);
      }
    },
    [slot.id, slot.maskLayer, onMediaDrop, onSlotUpdate],
  );

  const hasClipOrMask = Boolean(clipPath || slot.maskUrl || slot.maskLayer);

  // CSS props for mask-image.  When a maskLayer exists, use its position/size/mode.
  const ml = slot.maskLayer;
  const maskVisible = ml?.visible !== false;
  const rawMaskUrl = maskVisible ? ((ml?.url || undefined) ?? slot.maskUrl) : undefined;
  const featherPx = maskVisible ? (ml?.feather ?? 0) : 0;
  const maskUrl = useFeatheredMask(rawMaskUrl, featherPx);
  const resolvedMaskMode = ml?.mode ?? slot.maskMode ?? 'luminance';

  // ── Mask drag handler ─────────────────────────────────────────
  const handleMaskDrag = useCallback(
    (patch: Partial<MaskLayer>) => {
      if (!onSlotUpdate || !ml) return;
      onSlotUpdate(slot.id, {
        maskLayer: { ...ml, ...patch },
        // Keep legacy fields in sync
        maskUrl: patch.url ?? ml.url,
        maskMode: patch.mode ?? ml.mode,
      });
    },
    [slot.id, ml, onSlotUpdate],
  );
  const showMaskOverlay = isSelected && !!ml?.url && !!onSlotUpdate && !isPreview && !!isMaskSelected;

  // Compute mask-position as pixel offsets so moving the mask at 100% size works correctly.
  // CSS %-based mask-position has special alignment semantics that make it useless at size=100%.
  const maskPosX = ml ? `${(ml.x / 100) * pixelWidth}px` : 'center';
  const maskPosY = ml ? `${(ml.y / 100) * pixelHeight}px` : 'center';
  const maskPosValue = ml ? `${maskPosX} ${maskPosY}` : 'center';

  const maskCssProps: React.CSSProperties = maskUrl
    ? ({
      WebkitMaskImage: `url(${maskUrl})`,
      maskImage: `url(${maskUrl})`,
      WebkitMaskSize: ml ? `${ml.width}% ${ml.height}%` : ('cover' as const),
      maskSize: ml ? `${ml.width}% ${ml.height}%` : ('cover' as const),
      WebkitMaskPosition: maskPosValue,
      maskPosition: maskPosValue,
      WebkitMaskRepeat: 'no-repeat' as const,
      maskRepeat: 'no-repeat' as const,
      WebkitMaskMode: resolvedMaskMode,
      maskMode: resolvedMaskMode,
    } as React.CSSProperties)
    : {};

  // ── Slot effects (filters, shadow, blend, overlay) ──────────────────
  const filterCss = buildFilterCss(slot.filterEffects, slot.shadow);
  const blendCss = getBlendModeCss(slot.blendMode);
  const overlayBg = buildOverlayBg(slot.overlayEffect);

  // ── Rectangle: standard CSS border ─────────────────────────────────────
  const rectBorder =
    slot.borderWidth > 0
      ? `${slot.borderWidth}px solid ${slot.borderColor}`
      : `${screenPx(1)} dashed var(--mullion-color-border-strong)`;
  // [P81-B] An empty slot's bounds take the neutral pair, `borderStrong` in `surface`, so they hold on any ground.
  const emptyHalo = slot.borderWidth > 0 ? undefined : `inset 0 0 0 ${screenPx(2)} var(--mullion-color-surface)`;

  const handleDot = <HandleDot />;

  // ── Preview mode: no chrome ──
  if (isPreview) {
    const cursor = slot.clickAction === 'lightbox' ? 'pointer' : 'default';
    const ariaLabel = slotName;
    const imageEl = mediaItem ? (broken ? <BrandPlaceholder /> : (
      <img
        src={mediaItem.url}
        alt={mediaAlt(mediaItem)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: slot.objectFit,
          objectPosition: slot.objectPosition,
          display: 'block',
        }}
        draggable={false}
        onError={markFailed}
      />)
    ) : (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: 'rgba(128,128,128,0.15)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text size="xs" tone="muted">
          {t('lb_slotc_empty', 'Empty')}
        </Text>
      </div>
    );

    if (hasClipOrMask) {
      // ── Double-container border for clip-path / mask shapes ──────────
      return (
        <div
          style={{
            position: 'absolute',
            left: pixelX,
            top: pixelY,
            width: pixelWidth,
            height: pixelHeight,
            zIndex: slot.zIndex,
            opacity: slot.opacity ?? 1,
            cursor,
            filter: filterCss || undefined,
            mixBlendMode: (blendCss as React.CSSProperties['mixBlendMode']) || undefined,
            transform: slot.rotation ? `rotate(${slot.rotation}deg)` : undefined,
            transformOrigin: slot.rotation ? 'center center' : undefined,
          }}
          role="img"
          aria-label={ariaLabel}
          {...(broken ? { title: mediaName } : {})}
        >
          {slot.borderWidth > 0 && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                clipPath,
                ...maskCssProps,
                backgroundColor: slot.borderColor,
              }}
            />
          )}
          <div
            style={{
              position: 'absolute',
              inset: slot.borderWidth > 0 ? `${slot.borderWidth}px` : 0,
              clipPath,
              ...maskCssProps,
              overflow: 'hidden',
            }}
          >
            {imageEl}
          </div>
          {overlayBg && <SlotOverlayLayer overlayBg={overlayBg} clipPath={clipPath} maskCssProps={maskCssProps} />}
        </div>
      );
    }

    // ── Rectangle preview slot ────────────────────────────────────────
    return (
      <div
        style={{
          position: 'absolute',
          left: pixelX,
          top: pixelY,
          width: pixelWidth,
          height: pixelHeight,
          zIndex: slot.zIndex,
          opacity: slot.opacity ?? 1,
          borderRadius: slot.borderRadius,
          overflow: 'hidden',
          border: slot.borderWidth > 0
            ? `${slot.borderWidth}px solid ${slot.borderColor}`
            : undefined,
          cursor,
          filter: filterCss || undefined,
          mixBlendMode: (blendCss as React.CSSProperties['mixBlendMode']) || undefined,
          transform: slot.rotation ? `rotate(${slot.rotation}deg)` : undefined,
          transformOrigin: slot.rotation ? 'center center' : undefined,
        }}
        role="img"
        aria-label={ariaLabel}
          {...(broken ? { title: mediaName } : {})}
      >
        {imageEl}
        {overlayBg && <SlotOverlayLayer overlayBg={overlayBg} />}
      </div>
    );
  }

  // ── Edit mode: draggable + resizable via react-rnd ──
  return (
    <Rnd
      ref={rndRef}
      // Read by the canvas panel to bring a selected slot into view (P81-A).
      data-slot-id={slot.id}
      position={{ x: pixelX, y: pixelY }}
      size={{ width: pixelWidth, height: pixelHeight }}
      bounds="parent"
      minWidth={MIN_SLOT_PX}
      minHeight={MIN_SLOT_PX}
      maxWidth={canvasWidth}
      maxHeight={canvasHeight}
      onDragStart={(_e, data) => {
        dragStartRef.current = { x: data.x, y: data.y };
      }}
      onDrag={(_e, data) => {
        handleDrag(_e, data);
        // Show live position as % of canvas during drag.
        const pctX = canvasWidth > 0 ? (data.x / canvasWidth) * 100 : 0;
        const pctY = canvasHeight > 0 ? (data.y / canvasHeight) * 100 : 0;
        const pctW = canvasWidth > 0 ? (pixelWidth / canvasWidth) * 100 : 0;
        const pctH = canvasHeight > 0 ? (pixelHeight / canvasHeight) * 100 : 0;
        setLiveInfo({ kind: 'drag', x: pctX, y: pctY, w: pctW, h: pctH });
      }}
      onDragStop={(_e, data) => {
        setLiveInfo(null);
        const start = dragStartRef.current;
        dragStartRef.current = null;
        if (start) {
          const dx = data.x - start.x;
          const dy = data.y - start.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance < DRAG_COMMIT_THRESHOLD_PX) {
            // Tiny movement = click, not a real drag.
            if (wasInMultiSelectRef.current) {
              // User clicked a selected slot without dragging — collapse to single selection.
              onSelect(slot.id);
            }
            return;
          }
        }
        onDragStop(slot.id, data.x, data.y);
      }}
      onResize={(_e, _dir, ref, _delta, position) => {
        const pctX = canvasWidth > 0 ? (position.x / canvasWidth) * 100 : 0;
        const pctY = canvasHeight > 0 ? (position.y / canvasHeight) * 100 : 0;
        const pctW = canvasWidth > 0 ? (ref.offsetWidth / canvasWidth) * 100 : 0;
        const pctH = canvasHeight > 0 ? (ref.offsetHeight / canvasHeight) * 100 : 0;
        setLiveInfo({ kind: 'resize', x: pctX, y: pctY, w: pctW, h: pctH });
      }}
      onResizeStop={(_e, _dir, ref, _delta, position) => {
        setLiveInfo(null);
        onResizeStop(
          slot.id,
          position.x,
          position.y,
          ref.offsetWidth,
          ref.offsetHeight,
        );
      }}
      onMouseDown={handleMouseDown}
      {...mouseHover(setHovered)}
      scale={scale}
      lockAspectRatio={slot.lockAspectRatio ?? false}
      enableResizing={!isPreview && !(slot.locked ?? false) && !isHandTool && (isSelected || hovered)}
      disableDragging={isPreview || (slot.locked ?? false) || isHandTool}
      style={{
        zIndex: slot.zIndex,
        // Ghost effect when layer is hidden in builder; 10 % opacity so designer
        // can still see its position while editing other layers.
        opacity: !isPreview && !(slot.visible ?? true) ? 0.1 : undefined,
        pointerEvents: (!isPreview && !(slot.visible ?? true)) || isHandTool ? 'none' : undefined,
        // On the axis-aligned Rnd box, so it stays axis-aligned when the slot is rotated. [P81-B] Drawn as the
        // focus ring is, a 2px `primaryStroke` core in the `focusHalo`; an unselected slot under the pointer, 1px.
        boxShadow: isSelected ? SELECTION_RING : hovered ? HOVER_OUTLINE : undefined,
      }}
      resizeHandleStyles={HANDLE_STYLES}
      resizeHandleClasses={RESIZE_HANDLE_CLASSES}
      // A press that starts on a handle resizes; it never starts a drag of the slot (P81-I, I9).
      cancel={`.${RESIZE_HANDLE_CLASS}`}
      resizeHandleComponent={handleDots(handleDot)}
    >
      {/* Rotation handle (P57-F): inside slot top-center to avoid overflow:hidden clipping */}
      {isSelected && !(slot.locked ?? false) && !isHandTool && (
        // [P81-B] A handle like the others, at screen scale, its glyph in `text`, in a 24px target (rule 21).
        <div
          onMouseDown={handleRotationStart}
          style={{
            position: 'absolute',
            top: screenPx(6),
            left: '50%',
            transform: 'translateX(-50%) scale(var(--lb-inv, 1))',
            transformOrigin: 'top center',
            width: 24,
            height: 24,
            cursor: 'grab',
            zIndex: 10001,
            userSelect: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              width: 22,
              height: 22,
              boxSizing: 'border-box',
              borderRadius: '50%',
              background: 'var(--mullion-color-surface)',
              border: '1.5px solid var(--mullion-color-primary-stroke)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 1px 4px rgba(0,0,0,0.25)',
            }}
            title={`Rotation: ${Math.round(liveRotation ?? slot.rotation ?? 0)}°`}
          >
            <svg viewBox="0 0 12 12" width="12" height="12" fill="none" style={{ stroke: 'var(--mullion-color-text)' }} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9.5 2.5A5 5 0 1 0 11 6" />
              <polyline points="9,0 9.5,2.5 12,2" />
            </svg>
          </div>
        </div>
      )}
      {/* Rotation wrapper: rotates visual content while Rnd bounding box stays axis-aligned.
          Slot opacity (P58-A) applies here so the selection ring (on the Rnd box) and the
          rotation handle (a sibling) stay crisp while the media preview fades. */}
      <div
        style={{
          width: '100%',
          height: '100%',
          position: 'relative',
          opacity: slot.opacity ?? 1,
          ...((liveRotation ?? slot.rotation ?? 0) !== 0
            ? { transform: `rotate(${liveRotation ?? slot.rotation ?? 0}deg)`, transformOrigin: 'center center' }
            : {}),
        }}
      >
      {hasClipOrMask ? (
        /* ── Clip-path / mask: double-container border technique ──────────────
         * Outer: full bounding box, clipped to shape, background = borderColor
         * Inner: inset by borderWidth, same clip-path, overflow:hidden, image
         * This is the only reliable CSS approach for borders on arbitrary shapes.
         * Selection ring is on the Rnd style (axis-aligned) — see above. */
        <div
          style={{
            width: '100%',
            height: '100%',
            position: 'relative',
            cursor: 'move',
            filter: filterCss || undefined,
            mixBlendMode: (blendCss as React.CSSProperties['mixBlendMode']) || undefined,
          }}
        >
          {/* 1. Border fill: full size, clipped, shows borderColor as background */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              clipPath,
              ...maskCssProps,
              backgroundColor: slot.borderWidth > 0 && !isDragOver ? slot.borderColor : 'transparent',
            }}
          />

          {/* 2. Image layer: inset by borderWidth, same clip, contains media */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            style={{
              position: 'absolute',
              inset: slot.borderWidth > 0 ? `${slot.borderWidth}px` : 0,
              clipPath,
              ...maskCssProps,
              overflow: 'hidden',
              ...(isDragOver ? twoToneEdge(2) : {}),
            }}
            role="img"
            aria-label={slotName}
            {...(broken ? { title: mediaName } : {})}
            tabIndex={0}
          >
            {mediaItem ? (broken ? <BrandPlaceholder /> : (
              <img
                src={mediaItem.url}
                alt={mediaAlt(mediaItem)}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: slot.objectFit,
                  objectPosition: slot.objectPosition,
                  display: 'block',
                  pointerEvents: 'none',
                }}
                draggable={false}
                onError={markFailed}
              />)
            ) : (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  background:
                    'repeating-linear-gradient(45deg, transparent, transparent 8px, rgba(128,128,128,0.08) 8px, rgba(128,128,128,0.08) 16px)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text size="xs" tone="muted" style={{ pointerEvents: 'none' }}>
                  {index + 1}
                </Text>
              </div>
            )}
          </div>

          {/* 3. Overlay layer */}
          {overlayBg && <SlotOverlayLayer overlayBg={overlayBg} clipPath={clipPath} maskCssProps={maskCssProps} />}

          {/* 3b. Mask drag overlay (canvas-draggable mask positioning) */}
          {showMaskOverlay && rawMaskUrl && (
            <MaskDragOverlay
              maskLayer={ml!}
              maskUrl={rawMaskUrl}
              slotWidth={pixelWidth}
              slotHeight={pixelHeight}
              onUpdate={handleMaskDrag}
            />
          )}

          {/* 4. Index badge – at bounding-box level so always visible */}
          {showSlotIndices && (
            <SlotIndexBadge index={index} isSelected={isSelected} badgeBg={overlayColors.slotBadgeBg} />
          )}

          {/* Lock badge */}
          {(slot.locked ?? false) && <SlotLockBadge lockBg={overlayColors.slotLockBg} />}
          {broken && <SlotMissingMark />}
        </div>
      ) : (
        /* ── Rectangle: CSS border + overflow ────────────────────────────── */
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          style={{
            width: '100%',
            height: '100%',
            borderRadius: slot.borderRadius,
            overflow: 'hidden',
            border: rectBorder,
            ...(emptyHalo ? { boxShadow: emptyHalo } : {}),
            // [P81-B] A drop target is drawn as the ring is, in its two tones (designer, 2026-11-03).
            ...(isDragOver ? twoToneEdge(2) : {}),
            boxSizing: 'border-box',
            position: 'relative',
            cursor: 'move',
            filter: filterCss || undefined,
            mixBlendMode: (blendCss as React.CSSProperties['mixBlendMode']) || undefined,
          }}
          role="img"
          aria-label={slotName}
            {...(broken ? { title: mediaName } : {})}
          tabIndex={0}
        >
          {mediaItem ? (broken ? <BrandPlaceholder /> : (
            <img
              src={mediaItem.url}
              alt={mediaAlt(mediaItem)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: slot.objectFit,
                objectPosition: slot.objectPosition,
                display: 'block',
                pointerEvents: 'none',
              }}
              draggable={false}
              onError={markFailed}
            />)
          ) : (
            <div
              style={{
                width: '100%',
                height: '100%',
                background:
                  'repeating-linear-gradient(45deg, transparent, transparent 8px, rgba(128,128,128,0.08) 8px, rgba(128,128,128,0.08) 16px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text size="xs" tone="muted" style={{ pointerEvents: 'none' }}>
                {index + 1}
              </Text>
            </div>
          )}

          {/* Overlay layer */}
          {overlayBg && <SlotOverlayLayer overlayBg={overlayBg} borderRadius={slot.borderRadius} />}

          {/* Mask drag overlay (canvas-draggable mask positioning) */}
          {showMaskOverlay && rawMaskUrl && (
            <MaskDragOverlay
              maskLayer={ml!}
              maskUrl={rawMaskUrl}
              slotWidth={pixelWidth}
              slotHeight={pixelHeight}
              onUpdate={handleMaskDrag}
            />
          )}

          {/* Index badge */}
          {showSlotIndices && (
            <SlotIndexBadge index={index} isSelected={isSelected} badgeBg={overlayColors.slotBadgeBg} />
          )}

          {/* Lock badge */}
          {(slot.locked ?? false) && <SlotLockBadge lockBg={overlayColors.slotLockBg} />}
          {broken && <SlotMissingMark />}

        </div>
      )}
      </div>{/* end rotation wrapper */}
      {/* Live dimensions during a drag or resize. Outside the slot's clipped box and its rotation, so it shows whole and
          upright at every zoom (P81-I, I8). */}
      {liveInfo && <SlotLiveInfoOverlay liveInfo={liveInfo} bg={overlayColors.slotLiveInfoBg} />}
    </Rnd>
  );
}

setMullionDebugDisplayName(LayoutSlotComponent, 'LayoutBuilder:LayoutSlotComponent');