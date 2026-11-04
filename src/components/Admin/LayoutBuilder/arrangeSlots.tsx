import { useMemo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  IconAlignBoxLeftMiddle, IconAlignBoxCenterMiddle, IconAlignBoxRightMiddle,
  IconAlignBoxTopCenter, IconAlignBoxCenterTop, IconAlignBoxBottomCenter,
  IconLayoutDistributeHorizontal, IconLayoutDistributeVertical,
  IconLayoutDistributeHorizontalFilled, IconLayoutDistributeVerticalFilled,
} from '@tabler/icons-react';
import {
  alignSlotsLeft, alignSlotsRight, alignSlotsTop, alignSlotsBottom,
  centerSlotsHorizontally, centerSlotsVertically,
  distributeSlotsHorizontally, distributeSlotsVertically,
  distributeSlotsHorizontallyByGap, distributeSlotsVerticallyByGap,
} from '@mullion/shared-utils';
import type { LayoutGroup, LayoutSlot } from '@/types';
import type { UseLayoutBuilderReturn } from '@/hooks/useLayoutBuilderState';

type SlotUpdates = Record<string, Partial<LayoutSlot>>;
type ArrangeFn = (slots: LayoutSlot[]) => SlotUpdates;

/** Groups whose every direct member is selected; each moves as one unit (P30-G). */
function wholeGroups(groups: LayoutGroup[], selected: ReadonlySet<string>) {
  return groups.filter((g) => g.memberIds.length > 0 && g.memberIds.every((id) => selected.has(id)));
}

/** How many things an arrange action moves: the selected slots outside whole groups, and each whole group. */
export function arrangeUnitCount(slots: LayoutSlot[], groups: LayoutGroup[], selected: ReadonlySet<string>): number {
  const whole = wholeGroups(groups, selected);
  const inWhole = new Set(whole.flatMap((g) => g.memberIds));
  return slots.filter((s) => selected.has(s.id) && !inWhole.has(s.id)).length + whole.length;
}

/**
 * Runs an align or distribute over the selection. A whole group stands in as its bounding box, and its members move
 * by the box's offset, so they keep their places within it.
 */
export function arrangeUpdates(
  slots: LayoutSlot[],
  groups: LayoutGroup[],
  selected: ReadonlySet<string>,
  fn: ArrangeFn,
): SlotUpdates {
  const selectedSlots = slots.filter((s) => selected.has(s.id));
  const whole = wholeGroups(groups, selected);
  if (whole.length === 0) return fn(selectedSlots);

  const inWhole = new Set(whole.flatMap((g) => g.memberIds));
  const freeSlots = selectedSlots.filter((s) => !inWhole.has(s.id));
  const boxes = whole.map((g) => {
    const members = slots.filter((s) => g.memberIds.includes(s.id));
    const minX = Math.min(...members.map((s) => s.x));
    const minY = Math.min(...members.map((s) => s.y));
    const maxRight = Math.max(...members.map((s) => s.x + s.width));
    const maxBottom = Math.max(...members.map((s) => s.y + s.height));
    return { group: g, box: { ...members[0]!, id: `__group__${g.id}`, x: minX, y: minY, width: maxRight - minX, height: maxBottom - minY } };
  });

  const raw = fn([...freeSlots, ...boxes.map((b) => b.box)]);
  const updates: SlotUpdates = {};
  for (const s of freeSlots) {
    if (raw[s.id]) updates[s.id] = raw[s.id]!;
  }
  for (const { group, box } of boxes) {
    const update = raw[box.id];
    if (!update) continue;
    const dx = (update.x ?? box.x) - box.x;
    const dy = (update.y ?? box.y) - box.y;
    for (const id of group.memberIds) {
      const member = slots.find((s) => s.id === id);
      if (member) updates[id] = { ...(dx !== 0 ? { x: member.x + dx } : {}), ...(dy !== 0 ? { y: member.y + dy } : {}) };
    }
  }
  return updates;
}

export interface ArrangeAction {
  key: string;
  label: string;
  icon: ReactNode;
  run: () => void;
}

export interface ArrangeSlots {
  align: ArrangeAction[];
  distribute: ArrangeAction[];
  /** Two or more units: one slot has nothing to align with. */
  canAlign: boolean;
  /** Three or more units: two have nothing to distribute between (designer, 2026-11-05). */
  canDistribute: boolean;
}

/**
 * Align and distribute for Edit's Arrange group and the selection toolbar's menu (P81-B; designer, 2026-11-05), which
 * had been a row of icons in the Layers panel. Each is one undo step named like the action, as Fit's is.
 */
export function useArrangeSlots(builder: UseLayoutBuilderReturn): ArrangeSlots {
  const { t } = useTranslation('mullion');
  const { template, selectedSlotIds: selected, updateSlots } = builder;

  return useMemo(() => {
    const { slots, groups = [] } = template;
    const units = arrangeUnitCount(slots, groups, selected);
    const action = (key: string, label: string, icon: ReactNode, fn: ArrangeFn): ArrangeAction => ({
      key,
      label,
      icon,
      run: () => {
        const updates = arrangeUpdates(slots, groups, selected, fn);
        if (Object.keys(updates).length > 0) updateSlots(updates, label);
      },
    });

    return {
      align: [
        action('left', t('lb_layers_align_left', 'Align left edges'), <IconAlignBoxLeftMiddle size={14} />, alignSlotsLeft),
        action('center-h', t('lb_layers_center_h', 'Center horizontally'), <IconAlignBoxCenterMiddle size={14} />, centerSlotsHorizontally),
        action('right', t('lb_layers_align_right', 'Align right edges'), <IconAlignBoxRightMiddle size={14} />, alignSlotsRight),
        action('top', t('lb_layers_align_top', 'Align top edges'), <IconAlignBoxTopCenter size={14} />, alignSlotsTop),
        action('center-v', t('lb_layers_center_v', 'Center vertically'), <IconAlignBoxCenterTop size={14} />, centerSlotsVertically),
        action('bottom', t('lb_layers_align_bottom', 'Align bottom edges'), <IconAlignBoxBottomCenter size={14} />, alignSlotsBottom),
      ],
      distribute: [
        action('h-center', t('lb_layers_dist_hc_aria', 'Distribute horizontally by center'), <IconLayoutDistributeHorizontal size={14} />, distributeSlotsHorizontally),
        action('h-gap', t('lb_layers_dist_hg_aria', 'Distribute horizontally by gap'), <IconLayoutDistributeHorizontalFilled size={14} />, distributeSlotsHorizontallyByGap),
        action('v-center', t('lb_layers_dist_vc_aria', 'Distribute vertically by center'), <IconLayoutDistributeVertical size={14} />, distributeSlotsVertically),
        action('v-gap', t('lb_layers_dist_vg_aria', 'Distribute vertically by gap'), <IconLayoutDistributeVerticalFilled size={14} />, distributeSlotsVerticallyByGap),
      ],
      canAlign: units >= 2,
      canDistribute: units >= 3,
    };
  }, [template, selected, updateSlots, t]);
}
