import { useTranslation } from 'react-i18next';
import { Stack, Text } from '@/ui';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import type { HistoryEntry } from './BuilderHistoryDropdown';
import styles from './HistoryList.module.scss';

interface HistoryListProps {
  entries: HistoryEntry[];
  currentIndex: number;
  isTrimmed: boolean;
  onJump: (index: number) => void;
  /** Rows are `<prefix>-<index>`, and the initial state `<prefix>-initial`. */
  testIdPrefix: string;
}

const time = (timestamp: number) =>
  new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

/**
 * The builder's history rows, newest first, for the header's dropdown and the history panel (P81-B). The current
 * row is the current step, drawn with the select list's rail and `primary-text`; an undone entry's label is muted
 * rather than faded. The initial state is a row like the others, with no bin, since jumping to it clears nothing.
 */
export function HistoryList({ entries, currentIndex, isTrimmed, onJump, testIdPrefix }: HistoryListProps) {
  const { t } = useTranslation('mullion');
  const current = (index: number) => (index === currentIndex ? { 'aria-current': 'step' as const } : {});

  return (
    <Stack gap={0}>
      {[...entries].reverse().map((entry, reversedIdx) => {
        const index = entries.length - 1 - reversedIdx;
        return (
          <button
            key={entry.id}
            type="button"
            className={styles.row}
            data-testid={`${testIdPrefix}-${index}`}
            onClick={() => onJump(index)}
            aria-label={t('lb_hist_jump_to', 'Jump to: {{label}}', { label: entry.label })}
            {...current(index)}
            data-mullion-focus="inset"
          >
            <Text
              size="xs"
              weight={index === currentIndex ? 600 : 400}
              {...(index > currentIndex ? { tone: 'muted' as const } : {})}
              truncate
              style={{ flex: 1 }}
            >
              {entry.label}
            </Text>
            <Text size="xs" tone="muted" style={{ flexShrink: 0 }}>{time(entry.timestamp)}</Text>
          </button>
        );
      })}
      <button
        type="button"
        className={styles.row}
        data-testid={`${testIdPrefix}-initial`}
        onClick={() => onJump(-1)}
        aria-label={t('lb_hist_jump_initial', 'Jump to initial state')}
        {...current(-1)}
        data-mullion-focus="inset"
      >
        <Text size="xs" {...(currentIndex === -1 ? {} : { tone: 'muted' as const })} italic style={{ flex: 1 }}>
          {isTrimmed ? t('lb_hist_oldest', 'Oldest state') : t('lb_hist_initial', 'Initial state')}
        </Text>
      </button>
    </Stack>
  );
}

setMullionDebugDisplayName(HistoryList, 'LayoutBuilder:HistoryList');
