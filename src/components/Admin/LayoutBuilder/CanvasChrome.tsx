/** The pieces the builder draws over the artboard as components; their roles and sizes are in `canvasChromeStyles.ts`. */

import { useCanvasTransform } from '@mullion/shared-utils';
import { HALO, STROKE } from './canvasChromeStyles';
import { screenPx } from './screenScale';

/** A corner handle's drawn dot: 8px of `surface` with a 1.5px `primaryStroke` edge. */
export function HandleDot() {
  return (
    <span
      data-lb-handle-dot=""
      style={{
        display: 'block',
        boxSizing: 'border-box',
        width: screenPx(8),
        height: screenPx(8),
        borderRadius: '50%',
        background: 'var(--mullion-color-surface)',
        border: `${screenPx(1.5)} solid ${STROKE}`,
        pointerEvents: 'none',
      }}
    />
  );
}

interface LineProps {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** The core's width on screen; the halo adds 1px either side. */
  width?: number | undefined;
  /** Dash and gap lengths on screen. */
  dash?: readonly number[] | undefined;
}

/** An SVG line over the artboard in the two tones, at screen scale. */
export function TwoToneLine({ x1, y1, x2, y2, width = 1, dash }: LineProps) {
  const { scale } = useCanvasTransform();
  const k = 1 / scale;
  const dashArray = dash?.map((n) => n * k).join(' ');
  const line = { x1, y1, x2, y2, ...(dashArray ? { strokeDasharray: dashArray } : {}) };
  return (
    <>
      <line {...line} style={{ stroke: HALO }} strokeWidth={(width + 2) * k} />
      <line {...line} style={{ stroke: STROKE }} strokeWidth={width * k} />
    </>
  );
}

interface LabelProps {
  /** Where the label's text starts and its baseline sits, in canvas units. */
  x: number;
  y: number;
  text: string;
  /** On screen. */
  fontSize?: number | undefined;
  monospace?: boolean | undefined;
}

/** An SVG label over the artboard: `primaryOnFill` figures on a `primaryFill` pill, at screen scale. */
export function CanvasLabel({ x, y, text, fontSize = 10, monospace = false }: LabelProps) {
  const { scale } = useCanvasTransform();
  const k = 1 / scale;
  const pad = 3 * k;
  const width = text.length * fontSize * 0.6 * k + pad * 2;
  const height = (fontSize + 4) * k;
  return (
    <g>
      <rect x={x - pad} y={y - fontSize * k - 1 * k} width={width} height={height} rx={2 * k} style={{ fill: 'var(--mullion-color-primary)' }} />
      <text x={x} y={y} fontSize={fontSize * k} fontWeight={600} fontFamily={monospace ? 'monospace' : 'sans-serif'} style={{ fill: 'var(--mullion-color-primary-on)' }}>
        {text}
      </text>
    </g>
  );
}

/**
 * The brand's "no image" placeholder (`mullion-brand-assets/placeholder`, 2026-10-02): the three panes, at the
 * theme's `border` on `surface` (designer, 2026-11-03). Decoration, so hidden; the slot names what is missing.
 * A `thumb` crops to the panes, which would be a few pixels across at a slot's proportions, and takes a `border`
 * edge, since a thumbnail stands on a `surface` panel.
 */
export function BrandPlaceholder({ size = 'slot' }: { size?: 'slot' | 'thumb' }) {
  const thumb = size === 'thumb';
  return (
    <div
      data-lb-placeholder=""
      style={{
        width: '100%',
        height: '100%',
        boxSizing: 'border-box',
        background: 'var(--mullion-color-surface)',
        color: 'var(--mullion-color-border)',
        ...(thumb ? { border: '1px solid var(--mullion-color-border)', borderRadius: 'inherit' } : {}),
      }}
    >
      <svg viewBox={thumb ? '-22 -25 300 300' : '0 0 400 300'} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
        <g transform={thumb ? undefined : 'translate(152,102) scale(0.375)'} fill="currentColor">
          <rect x="46" y="52" width="70" height="152" rx="12" />
          <rect x="130" y="140" width="80" height="64" rx="12" />
          <rect x="130" y="52" width="80" height="64" rx="12" transform="rotate(-10 170 84)" />
        </g>
      </svg>
    </div>
  );
}
