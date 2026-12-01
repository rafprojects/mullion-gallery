import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { computeGridSlots } from '@mullion/shared-utils';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { uiRem, Stack, Group, Text, Button, Switch, NumberInput, Modal } from '@/ui';

export interface AutoGridDialogProps {
  opened: boolean;
  onClose: () => void;
  /** Generate the grid. Slots are created as a single undo entry by the caller. */
  onGenerate: (opts: { rows: number; cols: number; gapPct: number; marginPct: number; replace: boolean }) => void;
  /** Whether the canvas already has slots (shows the "Replace existing" toggle). */
  hasExistingSlots?: boolean;
}

function toNum(v: number | null, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

/**
 * P58-F — Auto-grid generator. Lets the user lay down an evenly-spaced N×M grid
 * of slots in one action, with a live preview driven by the same `computeGridSlots`
 * geometry used to generate them.
 */
export function AutoGridDialog({ opened, onClose, onGenerate, hasExistingSlots = false }: AutoGridDialogProps) {
  const { t } = useTranslation('mullion');
  const [rows, setRows] = useState(2);
  const [cols, setCols] = useState(3);
  const [gapPct, setGapPct] = useState(2);
  const [marginPct, setMarginPct] = useState(2);
  const [replace, setReplace] = useState(false);

  const cells = computeGridSlots(rows, cols, gapPct, marginPct);
  const canGenerate = cells.length > 0;

  const handleGenerate = () => {
    if (!canGenerate) return;
    onGenerate({ rows, cols, gapPct, marginPct, replace });
    onClose();
  };

  return (
    <Modal opened={opened} onClose={onClose} title={t('lb_grid_title', 'Generate grid')} size="md" aria-label={t('lb_grid_aria', 'Auto-grid generator')}>
      <Stack gap="md">
        <Group grow>
          <NumberInput label={t('lb_grid_rows', 'Rows')} value={rows} onChange={(v) => setRows(toNum(v, rows))} min={1} max={20} decimalScale={0} />
          <NumberInput label={t('lb_grid_cols', 'Columns')} value={cols} onChange={(v) => setCols(toNum(v, cols))} min={1} max={20} decimalScale={0} />
        </Group>
        <Group grow>
          <NumberInput label={t('lb_grid_gap', 'Gap (%)')} value={gapPct} onChange={(v) => setGapPct(toNum(v, gapPct))} min={0} max={20} step={0.5} />
          <NumberInput label={t('lb_grid_margin', 'Margin (%)')} value={marginPct} onChange={(v) => setMarginPct(toNum(v, marginPct))} min={0} max={20} step={0.5} />
        </Group>

        {hasExistingSlots && (
          <Switch
            label={t('lb_grid_replace', 'Replace existing layers')}
            checked={replace}
            onChange={(checked) => setReplace(checked)}
          />
        )}

        {/* Live preview — same geometry as generation */}
        <div>
          <Text size="xs" tone="muted" style={{ marginBottom: uiRem(0.25) }}>
            {t('lb_grid_preview', 'Preview ({{count}} layer)', { count: cells.length })}
          </Text>
          <div
            style={{
              position: 'relative',
              width: '100%',
              aspectRatio: '16 / 9',
              background: 'var(--mullion-color-surface2)',
              border: '1px solid var(--mullion-color-border)',
              borderRadius: 4,
              overflow: 'hidden',
            }}
          >
            {cells.map((cell, i) => (
              <div
                key={i}
                data-testid="auto-grid-preview-cell"
                // [P81-B] Each cell is drawn as the canvas draws an empty slot (designer, 2026-11-08).
                style={{
                  position: 'absolute',
                  left: `${cell.x}%`,
                  top: `${cell.y}%`,
                  width: `${cell.width}%`,
                  height: `${cell.height}%`,
                  background: 'var(--mullion-color-surface2)',
                  border: '1px dashed var(--mullion-color-border-strong)',
                  boxSizing: 'border-box',
                  borderRadius: 2,
                }}
              />
            ))}
          </div>
          {!canGenerate && (
            <Text size="xs" tone="danger" style={{ marginTop: uiRem(0.25) }}>
              {t('lb_grid_no_room', 'These settings leave no room for cells — reduce the gap or margin.')}
            </Text>
          )}
        </div>

        <Group justify="flex-end" style={{ marginTop: 'var(--mullion-spacing-xs)' }}>
          <Button variant="default" onClick={onClose}>{t('lb_grid_cancel', 'Cancel')}</Button>
          <Button onClick={handleGenerate} disabled={!canGenerate}>{t('lb_grid_generate', 'Generate')}</Button>
        </Group>
      </Stack>
    </Modal>
  );
}

setMullionDebugDisplayName(AutoGridDialog, 'LayoutBuilder:AutoGridDialog');
