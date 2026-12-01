import { useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import type { PersistentGuide } from '@/types';
import { useCanvasTransform } from '@mullion/shared-utils';
import { TwoToneLine } from './CanvasChrome';

export interface PersistentGuidesOverlayProps {
  guides: PersistentGuide[];
  canvasWidth: number;
  canvasHeight: number;
  canvasRef: RefObject<HTMLDivElement | null>;
  selectedGuideId: string | null;
  onMoveGuide: (id: string, position: number) => void;
  onRemoveGuide: (id: string) => void;
  onToggleGuideLock: (id: string) => void;
  onSelectGuide: (id: string) => void;
}

// [P81-B] Over the artboard, so the ring's two tones at screen scale (designer, 2026-11-03). Removing a guide is undone
// with the layout, so its delete is neutral by rule 22; its controls are drawn as the rotate handle is.
const CONTROL_STYLE = { fill: 'var(--mullion-color-surface)', stroke: 'var(--mullion-color-primary-stroke)' };
const GLYPH = 'var(--mullion-color-text)';
const GUIDE_HIT_WIDTH = 12;
// A control's 16px pill sits in a 24px target (rule 21), and the two targets meet without overlapping.
const CONTROL_PITCH = 24;
// Pointer must move past this before a mousedown is treated as a drag rather
// than a click-to-select (mirrors the marquee click threshold in LayoutCanvas).
const GUIDE_DRAG_THRESHOLD_PX = 3;
// The focus ring's geometry (the framework tier): a 2px core 2px off the edge, inside a 6px halo.
const RING_CORE = 2;
const RING_OFFSET = 2;
const RING_HALO = 6;

/** Vertical guides, then horizontal, each set in position order: the tab order the designer gave (2026-11-05). */
function inTabOrder(guides: PersistentGuide[]) {
  return [...guides].sort((a, b) => (a.axis === b.axis ? a.position - b.position : a.axis === 'x' ? -1 : 1));
}

export function PersistentGuidesOverlay({
  guides,
  canvasWidth,
  canvasHeight,
  canvasRef,
  selectedGuideId,
  onMoveGuide,
  onRemoveGuide,
  onToggleGuideLock,
  onSelectGuide,
}: PersistentGuidesOverlayProps) {
  const { t } = useTranslation('mullion');
  const { scale } = useCanvasTransform();
  const k = 1 / scale;
  // The guide with keyboard focus: it shows the ring and its controls, and stays unselected (rule 4).
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const pointerDown = useRef(false);

  /**
   * A guide's keys, as a slider's (designer, 2026-11-05): the arrows along its axis nudge it as they nudge a slot, unless
   * it is locked; L locks and unlocks it; Delete removes it and hands focus to the next guide, or the canvas.
   */
  function handleGuideKeyDown(e: KeyboardEvent<SVGGElement>, guide: PersistentGuide) {
    const back = guide.axis === 'x' ? 'ArrowLeft' : 'ArrowUp';
    const forward = guide.axis === 'x' ? 'ArrowRight' : 'ArrowDown';
    if (e.key === back || e.key === forward) {
      e.preventDefault();
      if (guide.locked) return;
      const step = (e.altKey ? 0.1 : e.shiftKey ? 10 : 1) * (e.key === forward ? 1 : -1);
      onMoveGuide(guide.id, Math.round((guide.position + step) * 100) / 100);
    } else if (e.key === 'l' || e.key === 'L') {
      e.preventDefault();
      onToggleGuideLock(guide.id);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      const here = e.currentTarget;
      const others = [...(here.ownerSVGElement?.querySelectorAll<SVGGElement>('[data-lb-guide]') ?? [])].filter((g) => g !== here);
      const at = [...(here.ownerSVGElement?.querySelectorAll('[data-lb-guide]') ?? [])].indexOf(here);
      const next = others[at] ?? others[at - 1] ?? here.closest<HTMLElement>('[role="application"]');
      // Focus moves first: a focused element that disappears leaves focus on the builder's dialog.
      next?.focus();
      onRemoveGuide(guide.id);
    }
  }

  function startGuideDrag(e: React.MouseEvent, guide: PersistentGuide) {
    e.stopPropagation();
    pointerDown.current = true;
    setTimeout(() => { pointerDown.current = false; }, 0);

    // Locked guides can't be dragged, but they can still be selected (e.g. for
    // keyboard delete) — deletion has no lock check, so selection shouldn't either.
    if (guide.locked) {
      onSelectGuide(guide.id);
      return;
    }
    e.preventDefault();

    const startX = e.clientX;
    const startY = e.clientY;
    let hasMoved = false;

    function onMove(ev: MouseEvent) {
      if (!hasMoved) {
        if (
          Math.abs(ev.clientX - startX) < GUIDE_DRAG_THRESHOLD_PX &&
          Math.abs(ev.clientY - startY) < GUIDE_DRAG_THRESHOLD_PX
        ) {
          return;
        }
        hasMoved = true;
      }
      if (!canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      const pct =
        guide.axis === 'x'
          ? ((ev.clientX - rect.left) / rect.width) * 100
          : ((ev.clientY - rect.top) / rect.height) * 100;
      onMoveGuide(guide.id, Math.max(0, Math.min(100, pct)));
    }

    function onUp() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      // Mouse never crossed the drag threshold — treat it as a click-to-select.
      if (!hasMoved) {
        onSelectGuide(guide.id);
      }
    }

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  return (
    <svg
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 200,
        overflow: 'visible',
      }}
    >
      {inTabOrder(guides).map((guide) => {
        const isVertical = guide.axis === 'x';
        const px = isVertical
          ? (guide.position / 100) * canvasWidth
          : (guide.position / 100) * canvasHeight;

        const x1 = isVertical ? px : 0;
        const y1 = isVertical ? 0 : px;
        const x2 = isVertical ? px : canvasWidth;
        const y2 = isVertical ? canvasHeight : px;

        // Hit rect: centered on the guide line
        const hitX = isVertical ? px - (GUIDE_HIT_WIDTH * k) / 2 : 0;
        const hitY = isVertical ? 0 : px - (GUIDE_HIT_WIDTH * k) / 2;
        const hitW = isVertical ? GUIDE_HIT_WIDTH * k : canvasWidth;
        const hitH = isVertical ? canvasHeight : GUIDE_HIT_WIDTH * k;

        // Lock icon position: midpoint of the guide
        const iconX = isVertical ? px + 8 * k : canvasWidth / 2 + 8 * k;
        const iconY = isVertical ? canvasHeight / 2 - 8 * k : px + 8 * k;
        // Delete icon stacks along the guide's own axis, right next to the lock
        // icon — vertical guides stack the two icons vertically (hugging the
        // line), horizontal guides stack them horizontally — rather than always
        // offsetting sideways, which made vertical guides' icon pair stick out
        // perpendicular to the line and look cluttered.
        const deleteIconX = isVertical ? iconX : iconX + CONTROL_PITCH * k;
        const deleteIconY = isVertical ? iconY + CONTROL_PITCH * k : iconY;

        const isSelected = guide.id === selectedGuideId;
        const isFocused = guide.id === focusedId;
        const value = Number(guide.position.toFixed(1));
        const name = isVertical
          ? (guide.locked ? t('lb_guide_v_locked', 'Vertical guide, locked') : t('lb_guide_v', 'Vertical guide'))
          : (guide.locked ? t('lb_guide_h_locked', 'Horizontal guide, locked') : t('lb_guide_h', 'Horizontal guide'));
        // The ring along the line: the halo band to its reach on each side, the core 2px off the line's edges.
        const lineHalf = (isSelected ? 2 : 1) / 2;
        const coreAt = (lineHalf + RING_OFFSET + RING_CORE / 2) * k;
        const haloHalf = (lineHalf + RING_HALO) * k;

        return (
          <g key={guide.id}>
            {/* [P81-B] The guide itself is a slider by keyboard (designer, 2026-11-05); its controls stay beside it. */}
            <g
              data-lb-guide=""
              role="slider"
              tabIndex={0}
              aria-label={name}
              aria-orientation={isVertical ? 'horizontal' : 'vertical'}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={value}
              aria-valuetext={`${value}%`}
              // [P81-I] I18: aria-keyshortcuts="L Delete" was read as it stands, "L delete"; this says it in words.
              aria-description={t('lb_guide_keys', 'Press L to lock, Delete to remove.')}
              style={{ outline: 'none' }}
              onFocus={() => { if (!pointerDown.current) setFocusedId(guide.id); }}
              onBlur={() => setFocusedId((id) => (id === guide.id ? null : id))}
              onKeyDown={(e) => handleGuideKeyDown(e, guide)}
            >
              {isFocused && (
                <g data-lb-guide-ring="" aria-hidden>
                  <rect
                    x={isVertical ? px - haloHalf : 0}
                    y={isVertical ? 0 : px - haloHalf}
                    width={isVertical ? haloHalf * 2 : canvasWidth}
                    height={isVertical ? canvasHeight : haloHalf * 2}
                    style={{ fill: 'var(--mullion-color-focus-halo)' }}
                  />
                  {[-1, 1].map((side) => (
                    <line
                      key={side}
                      x1={isVertical ? px + side * coreAt : 0}
                      y1={isVertical ? 0 : px + side * coreAt}
                      x2={isVertical ? px + side * coreAt : canvasWidth}
                      y2={isVertical ? canvasHeight : px + side * coreAt}
                      style={{ stroke: 'var(--mullion-color-primary-stroke)' }}
                      strokeWidth={RING_CORE * k}
                    />
                  ))}
                </g>
              )}
              {/* Guide line */}
              <TwoToneLine x1={x1} y1={y1} x2={x2} y2={y2} width={isSelected ? 2 : 1} dash={guide.locked ? [6, 4] : undefined} />

              {/* Transparent hit area for drag / click-to-select. Double-click-to-delete
                  was removed (P59-F): now that a plain click selects the guide, a double
                  click is a routine byproduct of clicking to select twice in a row, and
                  deleting on it risked silent, confirm-less data loss. */}
              <rect
                x={hitX}
                y={hitY}
                width={hitW}
                height={hitH}
                fill="transparent"
                style={{
                  pointerEvents: 'all',
                  cursor: guide.locked ? 'default' : (isVertical ? 'ew-resize' : 'ns-resize'),
                }}
                onMouseDown={(e) => startGuideDrag(e, guide)}
              />
            </g>

            {/* Lock/unlock + delete icons — shown once the guide is selected (a click on the line selects it first) or
                has keyboard focus (P81-B), so an idle canvas with several guides isn't cluttered with icon pairs. */}
            {(isSelected || isFocused) && (
              <>
                {/* Lock / unlock icon — click to toggle */}
                <g
                  role="button"
                  aria-label={t('lb_guides_toggle_lock', 'Toggle guide lock')}
                  transform={`translate(${iconX}, ${iconY}) scale(${k})`}
                  style={{ pointerEvents: 'all', cursor: 'pointer' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleGuideLock(guide.id);
                  }}
                >
                  <rect x={-6} y={-6} width={24} height={24} fill="transparent" />
                  <rect x={-2} y={-2} width={16} height={16} rx={3} strokeWidth={1.5} style={CONTROL_STYLE} />
                  {guide.locked ? (
                    // Closed lock icon
                    <>
                      <rect x={2} y={6} width={8} height={6} rx={1} style={{ fill: GLYPH }} />
                      <path
                        d="M4 6 V4 a2 2 0 0 1 4 0 V6"
                        fill="none"
                        style={{ stroke: GLYPH }}
                        strokeWidth={1.5}
                      />
                    </>
                  ) : (
                    // Open lock icon
                    <>
                      <rect x={2} y={6} width={8} height={6} rx={1} style={{ fill: 'var(--mullion-color-text-muted)' }} />
                      <path
                        d="M4 6 V4 a2 2 0 0 1 4 0"
                        fill="none"
                        style={{ stroke: 'var(--mullion-color-text-muted)' }}
                        strokeWidth={1.5}
                      />
                    </>
                  )}
                </g>

                {/* Delete icon — the discoverable way to remove a guide, once selected. */}
                <g
                  role="button"
                  aria-label={t('lb_guides_delete', 'Delete guide')}
                  transform={`translate(${deleteIconX}, ${deleteIconY}) scale(${k})`}
                  style={{ pointerEvents: 'all', cursor: 'pointer' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveGuide(guide.id);
                  }}
                >
                  <title>{t('lb_guides_delete', 'Delete guide')}</title>
                  <rect x={-6} y={-6} width={24} height={24} fill="transparent" />
                  <rect x={-2} y={-2} width={16} height={16} rx={3} strokeWidth={1.5} style={CONTROL_STYLE} />
                  {/* Trash-can glyph. The lid is a <path> (not <line>) so it doesn't
                      collide with the guide-line count in querySelectorAll('line'). */}
                  <path d="M2 4 H10" style={{ stroke: GLYPH }} strokeWidth={1.4} strokeLinecap="round" />
                  <path
                    d="M3 4 L3.6 11.5 a1 1 0 0 0 1 0.9 h2.8 a1 1 0 0 0 1 -0.9 L9 4"
                    fill="none"
                    style={{ stroke: GLYPH }}
                    strokeWidth={1.3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M5 4 V2.6 a1 1 0 0 1 1 -1 a1 1 0 0 1 1 1 V4"
                    fill="none"
                    style={{ stroke: GLYPH }}
                    strokeWidth={1.3}
                  />
                </g>
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}
