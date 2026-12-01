import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { fitRectsIntoBand } from '@mullion/shared-utils';
import type { ResponsiveBreakpoint } from '@/types';
import type { UseLayoutBuilderReturn } from '@/hooks/useLayoutBuilderState';

type Translate = (key: string, fallback: string, values?: Record<string, unknown>) => string;

/** Device width (px) of the breakpoint being edited; desktop has none, so its band is the whole canvas (P58-B). */
export const BREAKPOINT_EDIT_WIDTHS: Record<ResponsiveBreakpoint, number | null> = {
  desktop: null,
  tablet: 768,
  mobile: 390,
};

/**
 * The fit's name, for what it moves and where (P81-B, part 3c; designer, 2026-11-03): "Fit selection to canvas"
 * with slots selected, "Fit all slots to canvas" with none, and the breakpoint's name on tablet and mobile.
 */
export function fitSlotsLabel(t: Translate, breakpoint: ResponsiveBreakpoint, hasSelection: boolean): string {
  if (breakpoint === 'desktop') {
    return hasSelection ? t('lb_fit_sel_canvas', 'Fit selection to canvas') : t('lb_fit_all_canvas', 'Fit all layers to canvas');
  }
  const bp = t(`admin_bp_${breakpoint}`, breakpoint.charAt(0).toUpperCase() + breakpoint.slice(1));
  return hasSelection
    ? t('lb_fit_sel_bp', 'Fit selection to {{bp}}', { bp })
    : t('lb_fit_all_bp', 'Fit all layers to {{bp}}', { bp });
}

/** The band slots are fitted into, as canvas percentages: the whole canvas, or the device's width centred in it. */
export function fitSlotsBand(breakpoint: ResponsiveBreakpoint, canvasMaxWidth: number | undefined) {
  const px = BREAKPOINT_EDIT_WIDTHS[breakpoint];
  if (!px) return { leftPct: 0, widthPct: 100 };
  const canvasW = Math.max(400, Math.min(1200, canvasMaxWidth || 1200));
  const widthPct = Math.min(100, (px / canvasW) * 100);
  return { leftPct: (100 - widthPct) / 2, widthPct };
}

/**
 * Fit … to canvas, for Edit's Arrange group and the selection toolbar: scales and centres the selection, or every
 * slot, into the band, as one undo step named like the action. On a breakpoint it writes that breakpoint's overrides.
 */
export function useFitSlots(builder: UseLayoutBuilderReturn, announce: (message: string) => void) {
  const { t } = useTranslation('mullion');
  // The builder starts on desktop; a builder without a breakpoint is one.
  const breakpoint = builder.activeBreakpoint ?? 'desktop';
  const label = fitSlotsLabel(
    (key, fallback, values) => (values ? t(key, fallback, values) : t(key, fallback)),
    breakpoint,
    builder.selectedSlotIds.size > 0,
  );
  const run = useCallback(() => {
    const selected = builder.template.slots.filter((s) => builder.selectedSlotIds.has(s.id));
    const target = selected.length > 0 ? selected : builder.template.slots;
    if (target.length === 0) return;
    const { leftPct, widthPct } = fitSlotsBand(breakpoint, builder.template.canvasMaxWidth);
    const updates = fitRectsIntoBand(target, leftPct, widthPct);
    const where = breakpoint === 'desktop'
      ? t('lb_canvas_where_canvas', 'canvas')
      : t('lb_canvas_where_vp', '{{bp}} viewport', { bp: t(`admin_bp_${breakpoint}`, breakpoint) });
    if (Object.keys(updates).length > 0) {
      builder.updateSlots(updates, label);
      announce(t('lb_canvas_ann_fit', 'Fit {{count}} layer into the {{where}}', { count: target.length, where }));
    } else {
      announce(t('lb_canvas_ann_already_fit', 'Layers already fit the {{where}}', { where }));
    }
  }, [builder, breakpoint, label, announce, t]);
  return { label, run, disabled: builder.template.slots.length === 0 };
}
