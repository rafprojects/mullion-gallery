/**
 * SmartGuides — SVG overlay that renders alignment and spacing guide lines
 * on top of the layout builder canvas during drag operations.
 */

import type { GuideLine } from '@mullion/shared-utils';
import { useCanvasTransform } from '@mullion/shared-utils';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { CanvasLabel, TwoToneLine } from './CanvasChrome';

// ── Props ────────────────────────────────────────────────────

export interface SmartGuidesProps {
  /** Guide lines to render (from computeGuides). */
  guides: GuideLine[];
  /** Canvas pixel width. */
  canvasWidth: number;
  /** Canvas pixel height. */
  canvasHeight: number;
}

// ── Helpers ──────────────────────────────────────────────────

// [P81-B] Every kind takes the ring's two tones (designer, 2026-11-03); a kind keeps its own dash, on screen.
function guideDash(type: GuideLine['type']): number[] | undefined {
  switch (type) {
    case 'edge':
      return undefined;
    case 'center':
      return [6, 3];
    case 'spacing':
      return [4, 2];
  }
}

// ── Component ────────────────────────────────────────────────

export function SmartGuides({
  guides,
  canvasWidth,
  canvasHeight,
}: SmartGuidesProps) {
  const { scale } = useCanvasTransform();
  const k = 1 / scale;

  if (guides.length === 0) return null;

  return (
    <svg
      data-lb-smart-guides=""
      width={canvasWidth}
      height={canvasHeight}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        pointerEvents: 'none',
        zIndex: 9999,
        overflow: 'visible',
      }}
      aria-hidden="true"
    >
      {guides.map((guide, i) => {
        const dash = guideDash(guide.type);

        if (guide.axis === 'x') {
          // Vertical line at x = guide.position%
          const px = (guide.position / 100) * canvasWidth;
          return (
            <g key={`g-${i}`}>
              <TwoToneLine x1={px} y1={0} x2={px} y2={canvasHeight} dash={dash} />
              {guide.label && <CanvasLabel x={px + 6 * k} y={16 * k} text={guide.label} />}
            </g>
          );
        }

        // Horizontal line at y = guide.position%
        const py = (guide.position / 100) * canvasHeight;
        return (
          <g key={`g-${i}`}>
            <TwoToneLine x1={0} y1={py} x2={canvasWidth} y2={py} dash={dash} />
            {guide.label && <CanvasLabel x={6 * k} y={py - 6 * k} text={guide.label} />}
          </g>
        );
      })}
    </svg>
  );
}

setMullionDebugDisplayName(SmartGuides, 'LayoutBuilder:SmartGuides');