import { useRef, type KeyboardEvent } from 'react';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import styles from './FocusGrid.module.scss';

export interface FocusGridCell {
  /** The `object-position` this cell sets. */
  pos: string;
  /** Its name, such as "Top left". */
  name: string;
  /** Where its dot sits in the cell. */
  dotX: string;
  dotY: string;
}

interface FocusGridProps {
  /** The nine cells, row by row. */
  cells: readonly FocusGridCell[];
  /** The current `object-position`; a custom one matches no cell. */
  value: string;
  onChange: (pos: string) => void;
  label: string;
}

/**
 * Which part of an image stays in frame, as a 3 × 3 radio group (P81-B; designer, 2026-11-03, the builder pass §4.5).
 * One tab stop: the arrow keys move by column and by row and choose as they go, as a radio group does, and Home and
 * End take the first and last cell. With a custom position no cell is checked, and the centre takes the tab stop.
 */
export function FocusGrid({ cells, value, onChange, label }: FocusGridProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const checked = cells.findIndex((cell) => cell.pos === value);
  const stop = checked >= 0 ? checked : 4;

  const choose = (index: number) => {
    onChange(cells[index]!.pos);
    refs.current[index]?.focus();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const col = index % 3;
    const row = Math.floor(index / 3);
    const to: Record<string, number | null> = {
      ArrowRight: col < 2 ? index + 1 : null,
      ArrowLeft: col > 0 ? index - 1 : null,
      ArrowDown: row < 2 ? index + 3 : null,
      ArrowUp: row > 0 ? index - 3 : null,
      Home: 0,
      End: cells.length - 1,
    };
    if (!(e.key in to)) return;
    e.preventDefault();
    const next = to[e.key];
    if (next !== null && next !== undefined) choose(next);
  };

  return (
    <div role="radiogroup" aria-label={label} className={styles.grid}>
      {cells.map((cell, index) => (
        <button
          key={cell.pos}
          ref={(el) => { refs.current[index] = el; }}
          type="button"
          role="radio"
          aria-checked={index === checked}
          aria-label={cell.name}
          title={cell.name}
          tabIndex={index === stop ? 0 : -1}
          className={styles.cell}
          data-mullion-focus="inset"
          {...(index === checked ? { 'data-mullion-tone': 'primary' } : {})}
          onClick={() => choose(index)}
          onKeyDown={(e) => onKeyDown(e, index)}
        >
          <span className={styles.dot} style={{ left: cell.dotX, top: cell.dotY }} />
        </button>
      ))}
    </div>
  );
}

setMullionDebugDisplayName(FocusGrid, 'LayoutBuilder:FocusGrid');
