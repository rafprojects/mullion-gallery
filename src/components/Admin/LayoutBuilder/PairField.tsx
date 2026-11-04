import type { ComponentProps } from 'react';
import { NumberInput } from '@/ui';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';

type PairFieldProps = Omit<ComponentProps<typeof NumberInput>, 'leftSection' | 'aria-label' | 'label' | 'unit'> & {
  /** The letter inside the field, such as "X" or "W". */
  letter: string;
  /** The field's accessible name, such as "X position". */
  name: string;
  unit?: string | undefined;
};

/**
 * One field of a number pair in the builder's properties (P81-B; designer, 2026-11-03, the builder pass §4.4): its
 * letter inside in `textMuted`, then value, unit and steppers, `X 0 %`. The letter is the field's label, so it drags.
 */
export function PairField({ letter, name, unit = '%', ...field }: PairFieldProps) {
  return <NumberInput {...field} aria-label={name} leftSection={letter} unit={unit} size="xs" scrubbable />;
}

setMullionDebugDisplayName(PairField, 'LayoutBuilder:PairField');
