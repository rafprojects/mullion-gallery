import { useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Group, Text, UI_HOOKS } from '@/ui';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';

/**
 * A layer's stacking arrows, labelled "Order" at the row's start like the start-labelled fields above it (P81-B;
 * designer, 2026-11-04). The label takes the fields' label column, so the first arrow starts where their boxes do.
 */
export function OrderRow({ children }: { children: ReactNode }) {
  const { t } = useTranslation('mullion');
  const id = useId();
  return (
    <Group role="group" aria-labelledby={id} gap="2xs" align="center" wrap="nowrap">
      <Text
        id={id}
        size="xs"
        weight={500}
        style={{ inlineSize: `var(${UI_HOOKS.fieldLabelInlineSize}, 4.375rem)`, flexShrink: 0 }}
      >
        {t('lb_stack_order', 'Order')}
      </Text>
      <Group gap="4xs" wrap="nowrap">{children}</Group>
    </Group>
  );
}

setMullionDebugDisplayName(OrderRow, 'LayoutBuilder:OrderRow');
