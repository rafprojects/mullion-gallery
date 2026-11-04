import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Group, Text, Box, ActionIcon, Tooltip, ScrollArea } from '@/ui';
import { IconClockHour4 } from '@tabler/icons-react';
import type { IDockviewPanelProps } from 'dockview';
import { useBuilderDock } from './BuilderDockContext';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { HistoryList } from './HistoryList';

// ── Component ────────────────────────────────────────────────

export function BuilderHistoryPanel(_props: IDockviewPanelProps) {
  const { t } = useTranslation('mullion');
  const { builder } = useBuilderDock();
  const { historyEntries, historyCurrentIndex, undo, redo, canUndo, canRedo, jumpToHistoryIndex, isHistoryTrimmed } =
    builder;

  /** Jump to a specific history index in one state transition (no stale-closure loop). */
  const handleJump = useCallback(
    (targetIndex: number) => {
      if (targetIndex !== historyCurrentIndex) jumpToHistoryIndex(targetIndex);
    },
    [historyCurrentIndex, jumpToHistoryIndex],
  );

  if (historyEntries.length === 0) {
    return (
      <Box
        padding="md"
        style={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <IconClockHour4
          size={32}
          style={{ opacity: 0.5, marginBottom: 8 }}
        />
        <Text size="sm" tone="muted" align="center">
          {t('lb_hist_none', 'No history yet.')}
          <br />
          {t('lb_hist_none_hint', 'Make a change to see the history.')}
        </Text>
      </Box>
    );
  }

  return (
    <Box style={{ height: '100%', display: 'flex', flexDirection: 'column' }} padding="xs">
      {/* Header */}
      <Group justify="space-between" style={{ marginBottom: 'var(--mullion-spacing-xs)' }} paddingInline={4}>
        <Text size="xs" weight={600} tone="muted" transform="uppercase">
          {t('lb_hist_title', 'History ({{count}})', { count: historyEntries.length })}
        </Text>
        <Group gap="3xs">
          <Tooltip label={t('lb_hist_undo_tt', 'Undo (Ctrl+Z)')}>
            <ActionIcon aria-keyshortcuts="Control+Z Meta+Z"
              size="sm"
              variant="subtle"
              tone="default"
              disabled={!canUndo}
              onClick={undo}
              aria-label={t('lb_hist_undo', 'Undo')}
            >
              {'↶'}
            </ActionIcon>
          </Tooltip>
          <Tooltip label={t('lb_hist_redo_tt', 'Redo (Ctrl+Shift+Z)')}>
            <ActionIcon aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z"
              size="sm"
              variant="subtle"
              tone="default"
              disabled={!canRedo}
              onClick={redo}
              aria-label={t('lb_hist_redo', 'Redo')}
            >
              {'↷'}
            </ActionIcon>
          </Tooltip>
        </Group>
      </Group>

      {/* Entry list */}
      <ScrollArea style={{ flex: 1 }} type="auto">
        <HistoryList
          entries={historyEntries}
          currentIndex={historyCurrentIndex}
          isTrimmed={isHistoryTrimmed}
          onJump={handleJump}
          testIdPrefix="history-entry"
        />
      </ScrollArea>
    </Box>
  );
}

setMullionDebugDisplayName(BuilderHistoryPanel, 'LayoutBuilder:BuilderHistoryPanel');