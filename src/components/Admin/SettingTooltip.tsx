import type { ReactNode } from 'react';
import { IconInfoCircle } from '@tabler/icons-react';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { uiRem, Group, ActionIcon, Tooltip } from '@/ui';

interface SettingTooltipProps {
  label: ReactNode;
  tooltip: string;
  enabled: boolean;
}

export function SettingTooltip({ label, tooltip, enabled }: SettingTooltipProps) {
  // [P81-B] With no text there is nothing to tell, and an info button with no name is a stop that says nothing.
  if (!enabled || !tooltip) return <>{label}</>;
  return (
    <Group gap="3xs" render={<span />} wrap="nowrap" style={{ display: 'inline-flex' }}>
      {label}
      <Tooltip label={tooltip} style={{ width: uiRem(17.5) }} side="top">
        <ActionIcon variant="transparent" size="xs" aria-label={tooltip} tabIndex={0}>
          <IconInfoCircle size={14} />
        </ActionIcon>
      </Tooltip>
    </Group>
  );
}

setMullionDebugDisplayName(SettingTooltip, 'SettingTooltip');
