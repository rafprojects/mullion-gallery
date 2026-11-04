import { useState } from 'react';
import { parseCss, toCss } from '@mullion/shared-utils';
import { UnitScrubField, type UnitScrubFieldProps } from '@/components/Common/UnitScrubField';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';

export interface CssValueInputProps {
  label: string;
  /** Raw CSS value, e.g. '28px', or undefined for "no override". */
  value: string | undefined;
  onChange: (next: string | undefined) => void;
  allowedUnits: readonly string[];
  /** Unit assumed for unit-less legacy values and for a fresh value typed before a unit is picked. */
  defaultUnit?: string;
  min?: number;
  max?: number;
  step?: number;
  allowNegative?: boolean;
  /** Or one for each unit, for a value shown in the unit the slot shows, which converts when the unit changes. */
  placeholder?: string | ((unit: string) => string);
  /** The field's size, so a dense panel's unit fields match its other fields. */
  size?: UnitScrubFieldProps['size'];
  /** Drag the label to change the value, in a panel whose every number label drags. */
  scrubbable?: boolean;
}

/**
 * Value+unit editor for CSS-string-typed fields (e.g. TypographyOverride's fontSize,
 * letterSpacing, textShadowBlur, ...). A bare number can never reach the stored value —
 * every edit serializes a complete "<number><unit>" string via the shared UnitScrubField.
 */
export function CssValueInput({
  label,
  value,
  onChange,
  allowedUnits,
  defaultUnit = 'px',
  min,
  max,
  step,
  allowNegative,
  placeholder,
  size,
  scrubbable,
}: CssValueInputProps) {
  const parsed = parseCss(value, defaultUnit);
  // Remembers a unit picked before any number has been typed (value is still undefined).
  const [draftUnit, setDraftUnit] = useState(defaultUnit);
  const unit = parsed?.unit ?? draftUnit;

  return (
    <UnitScrubField
      label={label}
      value={parsed?.value ?? ''}
      unit={unit}
      onValueChange={(v) => onChange(v === '' ? undefined : toCss(v, unit))}
      onUnitChange={(u, clampedValue) => {
        setDraftUnit(u);
        // Serialize the already-clamped value with the new unit in one call, so
        // switching to a smaller-range unit persists the clamp (not the stale
        // pre-clamp value) — see UnitScrubField.onUnitChange.
        if (clampedValue !== '') onChange(toCss(clampedValue, u));
      }}
      allowedUnits={allowedUnits}
      min={min}
      max={max}
      step={step}
      allowNegative={allowNegative}
      placeholder={typeof placeholder === 'function' ? placeholder(unit) : placeholder}
      size={size}
      scrubbable={scrubbable}
    />
  );
}

setMullionDebugDisplayName(CssValueInput, 'CssValueInput');
