/**
 * P30-B — MeasurementOverlay
 *
 * SVG overlay that shows the distances from the current selection bounding
 * box to each canvas edge — both in canvas pixels and percentages.
 *
 * Rendered inside the canvas (inside the zoom/pan transform), so coordinates
 * are in canvas-pixel space. Non-interactive; pointerEvents: none.
 */
import { useMemo } from 'react';
import type { PctRect } from '@mullion/shared-utils';
import { computeEdgeDistances, formatMeasurement, useCanvasTransform } from '@mullion/shared-utils';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { CanvasLabel, TwoToneLine } from './CanvasChrome';

// ── Constants ─────────────────────────────────────────────────────────────────

const LINE_DASH = [4, 3];
const ARROW_SIZE = 4;

// ── Props ─────────────────────────────────────────────────────────────────────

export interface MeasurementOverlayProps {
  /** Selection bounding rect in canvas-% space. */
  selectionPct: PctRect;
  /** Canvas pixel width. */
  canvasWidth: number;
  /** Canvas pixel height. */
  canvasHeight: number;
}

// ── Helper: labelled measurement line ─────────────────────────────────────────

interface MeasureLineData {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  labelX: number;
  labelY: number;
  label: string;
  axis: 'h' | 'v';
}

// [P81-B] Over the artboard, so the ring's two tones at screen scale, the label on the primary fill (designer, 2026-11-03).
function MeasureLine({ x1, y1, x2, y2, labelX, labelY, label, k }: MeasureLineData & { k: number }) {
  const end = { r: (ARROW_SIZE / 2) * k, style: { fill: 'var(--mullion-color-primary-stroke)', stroke: 'var(--mullion-color-focus-halo)' }, strokeWidth: k };
  return (
    <g>
      <TwoToneLine x1={x1} y1={y1} x2={x2} y2={y2} dash={LINE_DASH} />
      <circle cx={x1} cy={y1} {...end} />
      <circle cx={x2} cy={y2} {...end} />
      <CanvasLabel x={labelX} y={labelY} text={label} fontSize={9} monospace />
    </g>
  );
}

// ── Component ─────────────────────────────────────────────────────────────────

export function MeasurementOverlay({ selectionPct, canvasWidth, canvasHeight }: MeasurementOverlayProps) {
  // Label offsets are on screen, so they stay beside their line at any zoom.
  const { scale } = useCanvasTransform();
  const k = 1 / scale;
  const lines = useMemo<MeasureLineData[]>(() => {
    const d = computeEdgeDistances(selectionPct);

    // Convert % distances to canvas-px
    const slotLeft   = (selectionPct.x / 100) * canvasWidth;
    const slotRight  = ((selectionPct.x + selectionPct.width) / 100) * canvasWidth;
    const slotTop    = (selectionPct.y / 100) * canvasHeight;
    const slotBottom = ((selectionPct.y + selectionPct.height) / 100) * canvasHeight;
    const midX = (slotLeft + slotRight) / 2;
    const midY = (slotTop + slotBottom) / 2;

    const result: MeasureLineData[] = [];

    // Left measurement (canvas edge → slot left edge)
    if (d.left > 0.5) {
      const lx = slotLeft / 2;
      result.push({
        x1: 0, y1: midY, x2: slotLeft, y2: midY,
        labelX: Math.max(2 * k, lx - 20 * k), labelY: midY - 4 * k,
        label: formatMeasurement(d.left, canvasWidth),
        axis: 'h',
      });
    }

    // Right measurement (slot right edge → canvas edge)
    if (d.right > 0.5) {
      const rx = slotRight + (canvasWidth - slotRight) / 2;
      result.push({
        x1: slotRight, y1: midY, x2: canvasWidth, y2: midY,
        labelX: Math.min(rx - 20 * k, canvasWidth - 80 * k), labelY: midY - 4 * k,
        label: formatMeasurement(d.right, canvasWidth),
        axis: 'h',
      });
    }

    // Top measurement (canvas edge → slot top edge)
    if (d.top > 0.5) {
      const ty = slotTop / 2;
      result.push({
        x1: midX, y1: 0, x2: midX, y2: slotTop,
        labelX: midX + 4 * k, labelY: Math.max(12 * k, ty),
        label: formatMeasurement(d.top, canvasHeight),
        axis: 'v',
      });
    }

    // Bottom measurement (slot bottom edge → canvas edge)
    if (d.bottom > 0.5) {
      const by = slotBottom + (canvasHeight - slotBottom) / 2;
      result.push({
        x1: midX, y1: slotBottom, x2: midX, y2: canvasHeight,
        labelX: midX + 4 * k, labelY: Math.min(by, canvasHeight - 4 * k),
        label: formatMeasurement(d.bottom, canvasHeight),
        axis: 'v',
      });
    }

    return result;
  }, [selectionPct, canvasWidth, canvasHeight, k]);

  if (lines.length === 0) return null;

  return (
    <svg
      width={canvasWidth}
      height={canvasHeight}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        pointerEvents: 'none',
        zIndex: 100,
        overflow: 'visible',
      }}
      aria-hidden="true"
      data-testid="measurement-overlay"
    >
      {lines.map((line, i) => (
        <MeasureLine key={i} {...line} k={k} />
      ))}
    </svg>
  );
}

setMullionDebugDisplayName(MeasurementOverlay, 'LayoutBuilder:MeasurementOverlay');
