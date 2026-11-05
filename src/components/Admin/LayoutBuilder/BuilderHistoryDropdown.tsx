/**
 * P30-E — Builder History Dropdown
 *
 * A lightweight history surface rendered directly in the modal header bar,
 * replacing the dedicated dock tab from P19-B. Accepts history state as
 * explicit props so it can live outside the BuilderDockContext provider.
 */
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IconClockHour4 } from '@tabler/icons-react';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { uiRem, Text, Box, ActionIcon, Popover, Tooltip, ScrollArea } from '@/ui';
import { HistoryList } from './HistoryList';

// ── Types ────────────────────────────────────────────────────────────────────

export interface HistoryEntry {
  id: string;
  label: string;
  timestamp: number;
}

export interface BuilderHistoryDropdownProps {
  historyEntries: HistoryEntry[];
  historyCurrentIndex: number;
  isHistoryTrimmed: boolean;
  onJump: (index: number) => void;
  /** Optional controlled open state — lets the menu bar open the dropdown imperatively. */
  opened?: boolean;
  onOpenedChange?: (open: boolean) => void;
}

// ── Component ────────────────────────────────────────────────────────────────

export function BuilderHistoryDropdown({
  historyEntries,
  historyCurrentIndex,
  isHistoryTrimmed,
  onJump,
  opened: openedProp,
  onOpenedChange,
}: BuilderHistoryDropdownProps) {
  const { t } = useTranslation('mullion');
  const [openedLocal, setOpenedLocal] = useState(false);
  const isControlled = openedProp !== undefined;
  const opened = isControlled ? openedProp : openedLocal;
  const setOpened = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      const resolved = typeof next === 'function' ? next(opened) : next;
      if (isControlled) { onOpenedChange?.(resolved); } else { setOpenedLocal(resolved); }
    },
    [isControlled, onOpenedChange, opened],
  );

  const handleJump = useCallback(
    (index: number) => {
      onJump(index);
      setOpened(false);
    },
    [onJump, setOpened],
  );

  const count = historyEntries.length;

  return (
    <Popover opened={opened} onChange={setOpened} keepMounted>
      {/* The trigger toggles the popover and reports its state itself (P81-A). Its name carries the count, which only
          its tooltip did (P81-B). */}
      <Tooltip label={t('lb_hist_title', 'History ({{count}})', { count })}>
        <Popover.Trigger render={<ActionIcon variant="subtle" tone="default" aria-label={t('lb_hist_title', 'History ({{count}})', { count })} />}>
          <IconClockHour4 size={18} />
        </Popover.Trigger>
      </Tooltip>

      <Popover.Content side="bottom" align="start" width={280} style={{ padding: '0' }}>
        {/* Header */}
        <Box paddingInline="sm" style={{ paddingTop: 'var(--mullion-spacing-xs)', paddingBottom: uiRem(0.25), borderBottom: '1px solid var(--mullion-color-border)' }}>
          <Text size="xs" weight={600} tone="muted" transform="uppercase">
            {t('lb_hist_title', 'History ({{count}})', { count })}
          </Text>
        </Box>

        {count === 0 ? (
          /* Empty state */
          <Box padding="md" style={{ textAlign: 'center' }}>
            <IconClockHour4 size={24} style={{ opacity: 0.4, marginBottom: 6 }} />
            <Text size="sm" tone="muted">
              {t('lb_hist_none', 'No history yet.')}
              <br />
              {t('lb_histd_none_hint', 'Make a change to see history.')}
            </Text>
          </Box>
        ) : (
          <ScrollArea style={{ maxHeight: 300 }} type="auto" offsetScrollbars>
            {/* The bar takes a gutter: over the list it covered the end of each timestamp (P81-A). */}
            <Box paddingBlock={4}>
              <HistoryList
                entries={historyEntries}
                currentIndex={historyCurrentIndex}
                isTrimmed={isHistoryTrimmed}
                onJump={handleJump}
                testIdPrefix="history-dropdown-entry"
              />
            </Box>
          </ScrollArea>
        )}
      </Popover.Content>
    </Popover>
  );
}

setMullionDebugDisplayName(BuilderHistoryDropdown, 'LayoutBuilder:BuilderHistoryDropdown');
