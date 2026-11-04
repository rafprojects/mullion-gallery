import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { uiRem, Text } from '@/ui';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';

interface PropertiesGroupLabelProps extends HTMLAttributes<HTMLParagraphElement> {
  children: ReactNode;
}

// What the label's stack already puts between its children, so the margins below make the whole space.
const GAP = 'var(--mullion-gap, var(--mullion-spacing-md))';

/**
 * A group's label in the builder's properties panel (P81-B; designer, 2026-11-03, the builder pass §4.2): 12px/600
 * small capitals in `textMuted`, with no rule, 16px above it and 6px below whatever gap its stack keeps. The flat
 * section row is the level above, and a field label in `text` the level below.
 */
export function PropertiesGroupLabel({ children, style, ...rest }: PropertiesGroupLabelProps) {
  const spacing: CSSProperties = {
    letterSpacing: uiRem(0.05),
    marginTop: `calc(var(--mullion-spacing-md) - ${GAP})`,
    marginBottom: `calc(var(--mullion-spacing-2xs) - ${GAP})`,
  };
  return (
    <Text size="xs" weight={600} transform="uppercase" tone="muted" {...rest} style={{ ...spacing, ...style }}>
      {children}
    </Text>
  );
}

setMullionDebugDisplayName(PropertiesGroupLabel, 'LayoutBuilder:PropertiesGroupLabel');
