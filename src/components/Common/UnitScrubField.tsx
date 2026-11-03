import { type ReactNode } from 'react';
import { NumberInput } from '@/ui';
import { UNIT_MAX_DEFAULTS } from '@mullion/shared-utils';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';

export interface UnitScrubFieldProps {
  /** Label for the field. Also doubles as the drag-to-scrub handle when present. */
  label?: ReactNode | undefined;
  /** Description text below the label */
  description?: string | undefined;
  /** Current numeric value, or '' for an empty/cleared field */
  value: number | '';
  /** Current unit (e.g. 'px', '%', 'em') */
  unit: string;
  /** Called when the numeric value changes (typing or scrubbing) */
  onValueChange: (value: number | '') => void;
  /**
   * Called when the unit changes. The component auto-clamps the current value to
   * the new unit's max and passes that clamped value alongside the unit, so a
   * consumer that serializes value+unit together (e.g. CssValueInput) can emit a
   * single, consistent update instead of racing two callbacks.
   */
  onUnitChange: (unit: string, clampedValue: number | '') => void;
  /** Allowed unit options. If single-element, the unit is shown as text. */
  allowedUnits: readonly string[];
  /** Explicit minimum (default 0, or -max when allowNegative) */
  min?: number | undefined;
  /** Explicit maximum for the field's base unit. Overridden per-unit via UNIT_MAX_DEFAULTS. */
  max?: number | undefined;
  /** Step increment for typing, arrow keys and scrubbing. */
  step?: number | undefined;
  /** Whether to allow negative values (default false). When true, min defaults to -max instead of 0. */
  allowNegative?: boolean | undefined;
  placeholder?: string | undefined;
  disabled?: boolean | undefined;
  error?: ReactNode | undefined;
  /** The field's size, so a dense panel's unit fields match its other fields. */
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | undefined;
  /** Drag the label to change the value; a labelled field only, and only in a panel whose every number label drags. */
  scrubbable?: boolean | undefined;
}

/**
 * A number with its unit, and a label that drags where its panel asks. [P81-B] The framework's number
 * field, with the unit as a part of it, replaces a Mantine field with a second field posted into its
 * right section and a hand-rolled scrub.
 *
 * Internal building block for DimensionInput (number+unit contract) and CssValueInput
 * (CSS-string contract), not intended to be used directly by feature code.
 */
export function UnitScrubField({
  label,
  description,
  value,
  unit,
  onValueChange,
  onUnitChange,
  allowedUnits,
  min,
  max,
  step = 1,
  allowNegative = false,
  placeholder,
  disabled,
  scrubbable = false,
  error,
  size,
}: UnitScrubFieldProps) {
  const resolvedMax = resolveMax(unit, max);
  const resolvedMin = min ?? (allowNegative ? -resolvedMax : 0);

  const handleUnitChange = (newUnit: string) => {
    const newMax = resolveMax(newUnit, max);
    const newMin = min ?? (allowNegative ? -newMax : 0);
    const clamped =
      typeof value === 'number' ? Math.max(newMin, Math.min(newMax, value)) : value;
    if (typeof value === 'number' && clamped !== value) onValueChange(clamped);
    onUnitChange(newUnit, clamped);
  };

  return (
    <NumberInput
      label={label}
      description={description}
      value={value === '' ? null : value}
      onChange={(next) => onValueChange(next ?? '')}
      min={resolvedMin}
      max={resolvedMax}
      step={step}
      placeholder={placeholder}
      unit={unit}
      units={allowedUnits}
      onUnitChange={handleUnitChange}
      scrubbable={scrubbable && label !== undefined}
      disabled={disabled}
      error={error}
      size={size}
    />
  );
}

/** Resolve the effective max for a given unit, falling back to explicit max for px. */
function resolveMax(unit: string, explicitMax?: number): number {
  if (unit === 'px') return explicitMax ?? UNIT_MAX_DEFAULTS.px ?? 9999;
  return UNIT_MAX_DEFAULTS[unit] ?? UNIT_MAX_DEFAULTS.px ?? 9999;
}

setMullionDebugDisplayName(UnitScrubField, 'UnitScrubField');
