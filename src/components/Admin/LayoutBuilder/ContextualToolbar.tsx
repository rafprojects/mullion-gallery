import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Group, ActionIcon, Button, TextInput, Modal, Tooltip, Menu } from '@/ui';
import {
  IconArrowsMinimize,
  IconChevronDown,
  IconLayoutAlignLeft,
  IconArrowDown,
  IconArrowUp,
  IconCopy,
  IconEye,
  IconEyeOff,
  IconLayersLinked,
  IconLayersOff,
  IconLock,
  IconLockOpen,
  IconPencil,
  IconTrash,
} from '@tabler/icons-react';
import type { LayoutGroup } from '@/types';
import { buildGroupMap, collectDescendantSlotIds, useCanvasTransform } from '@mullion/shared-utils';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { atScreenScale } from './screenScale';
import type { ArrangeSlots } from './arrangeSlots';
import { AlignItems, DistributeItems } from './ArrangeMenuItems';

// ── Types ────────────────────────────────────────────────────

export interface SelectionRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ContextualToolbarCallbacks {
  onDuplicate: () => void;
  onDelete: () => void;
  onCreateGroup: () => void;
  onUngroup: (groupId: string) => void;
  onGroupLockToggle: (groupId: string, locked: boolean) => void;
  onGroupVisibilityToggle: (groupId: string, visible: boolean) => void;
  onGroupRename: (groupId: string, name: string) => void;
  onBringForward: (ids: string[]) => void;
  onSendBackward: (ids: string[]) => void;
  announce: (msg: string) => void;
  /** [P81-B] Fit … to canvas, named for what it moves (part 3c); shown with a multi-slot selection. */
  fitSelection?: { label: string; run: () => void } | undefined;
  /** [P81-B] Align and distribute, one menu beside Fit (designer, 2026-11-05). */
  arrange?: ArrangeSlots | undefined;
}

export interface ContextualToolbarProps {
  selectionRect: SelectionRect | null;
  selectedSlotIds: ReadonlySet<string>;
  groups: LayoutGroup[];
  canvasWidth: number;
  canvasHeight: number;
  callbacks: ContextualToolbarCallbacks;
}

// ── Placement constants ──────────────────────────────────────

const TOOLBAR_HEIGHT = 36;
const TOOLBAR_GAP = 8;
// Minimum toolbar width estimate used for initial X-clamp before DOM measurement.
const TOOLBAR_MIN_WIDTH = 180;

// ── Helpers ──────────────────────────────────────────────────

/**
 * Returns the group whose full descendant slot set exactly matches
 * `selectedSlotIds`. Works correctly with the P30-G nested group model where
 * `selectGroup()` expands selection to ALL descendant slots, not just direct
 * `memberIds` — so a plain memberIds equality check would always miss
 * parent groups.
 */
function getSelectedGroup(
  selectedSlotIds: ReadonlySet<string>,
  groups: LayoutGroup[],
): LayoutGroup | undefined {
  if (selectedSlotIds.size === 0 || groups.length === 0) return undefined;
  const groupMap = buildGroupMap(groups);
  return groups.find((g) => {
    const descIds = collectDescendantSlotIds(g.id, groupMap);
    return (
      descIds.length > 0 &&
      descIds.length === selectedSlotIds.size &&
      descIds.every((id) => selectedSlotIds.has(id))
    );
  });
}

// ── Toolbar divider ──────────────────────────────────────────

function ToolbarDivider() {
  return (
    <div
      aria-hidden
      style={{
        width: 1,
        height: 18,
        background: 'var(--mullion-color-border)',
        margin: '0 2px',
        flexShrink: 0,
      }}
    />
  );
}

// ── Component ────────────────────────────────────────────────

export function ContextualToolbar({
  selectionRect,
  selectedSlotIds,
  groups,
  canvasWidth,
  canvasHeight,
  callbacks,
}: ContextualToolbarProps) {
  const { t } = useTranslation('mullion');
  const [renaming, setRenaming] = useState<{ gid: string; defaultName: string } | null>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const { scale } = useCanvasTransform();

  if (!selectionRect || selectedSlotIds.size === 0) return null;

  const selectedGroup = getSelectedGroup(selectedSlotIds, groups);
  const selectionKind =
    selectedGroup !== undefined ? 'group' :
    selectedSlotIds.size === 1 ? 'single' : 'multi';

  // ── Placement ────────────────────────────────────────────────

  // [P81-B] Drawn at screen scale (designer, 2026-11-03), so its sizes on the canvas are its screen sizes over the zoom.
  const toCanvas = 1 / scale;
  const height = TOOLBAR_HEIGHT * toCanvas;
  const gap = TOOLBAR_GAP * toCanvas;
  const minWidth = TOOLBAR_MIN_WIDTH * toCanvas;
  const midX = selectionRect.x + selectionRect.width / 2;
  const placeAbove = selectionRect.y >= height + gap;
  const rawTop = placeAbove
    ? selectionRect.y - height - gap
    : selectionRect.y + selectionRect.height + gap;
  const clampedTop = Math.max(0, Math.min(canvasHeight - height, rawTop));
  const rawLeft = midX - minWidth / 2;
  const clampedLeft = Math.max(0, Math.min(canvasWidth - minWidth, rawLeft));

  const ids = [...selectedSlotIds];
  const isGroupLocked = selectedGroup?.locked ?? false;
  const isGroupHidden = selectedGroup?.visible === false;

  // ── Group rename (a dialog with local state, P81-A: `confirm` does not cover a form) ──

  const handleRenameGroupClick = () => {
    if (!selectedGroup) return;
    setRenaming({ gid: selectedGroup.id, defaultName: selectedGroup.name ?? '' });
  };

  // ── Render ────────────────────────────────────────────────────

  return (
    <>
    <div
      ref={toolbarRef}
      data-testid="contextual-toolbar"
      role="toolbar"
      aria-label={t('lb_ctb_selection_actions', 'Selection actions')}
      style={{
        ...atScreenScale('0 0'),
        position: 'absolute',
        left: clampedLeft,
        top: clampedTop,
        height: TOOLBAR_HEIGHT,
        zIndex: 9999,
        // [P81-B] A floating surface without a backdrop: rule 20's ground and edge.
        background: 'var(--mullion-color-surface-raised)',
        border: '1px solid var(--mullion-floating-bd)',
        borderRadius: 6,
        boxShadow: '0 2px 8px rgba(0,0,0,0.4)',
        display: 'flex',
        alignItems: 'center',
        padding: '0 6px',
        gap: 2,
        pointerEvents: 'auto',
        userSelect: 'none',
        whiteSpace: 'nowrap',
      }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {selectionKind === 'group' && selectedGroup && (
        <>
          <Tooltip label={t('lb_ctb_rename_group', 'Rename group')} openDelay={400}>
            <ActionIcon
              size="sm"
              variant="subtle"
              tone="default"
              onClick={handleRenameGroupClick}
              aria-label={t('lb_ctb_rename_group', 'Rename group')}
            >
              <IconPencil size={14} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label={t('lb_ctb_ungroup_tt', 'Ungroup (Ctrl+Shift+G)')} openDelay={400}>
            <ActionIcon aria-keyshortcuts="Control+Shift+G Meta+Shift+G"
              size="sm"
              variant="subtle"
              tone="default"
              onClick={() => callbacks.onUngroup(selectedGroup.id)}
              aria-label={t('lb_ctb_ungroup', 'Ungroup')}
            >
              <IconLayersOff size={14} />
            </ActionIcon>
          </Tooltip>
          <ToolbarDivider />
          <Tooltip label={isGroupLocked ? t('lb_ctb_unlock_group', 'Unlock group') : t('lb_ctb_lock_group', 'Lock group')} openDelay={400}>
            <ActionIcon
              size="sm"
              variant="subtle"
              tone="default"
              onClick={() => callbacks.onGroupLockToggle(selectedGroup.id, !isGroupLocked)}
              aria-label={isGroupLocked ? t('lb_ctb_unlock_group', 'Unlock group') : t('lb_ctb_lock_group', 'Lock group')}
            >
              {isGroupLocked ? <IconLockOpen size={14} /> : <IconLock size={14} />}
            </ActionIcon>
          </Tooltip>
          <Tooltip label={isGroupHidden ? t('lb_ctb_show_group', 'Show group') : t('lb_ctb_hide_group', 'Hide group')} openDelay={400}>
            <ActionIcon
              size="sm"
              variant="subtle"
              tone="default"
              onClick={() => callbacks.onGroupVisibilityToggle(selectedGroup.id, isGroupHidden)}
              aria-label={isGroupHidden ? t('lb_ctb_show_group', 'Show group') : t('lb_ctb_hide_group', 'Hide group')}
            >
              {isGroupHidden ? <IconEye size={14} /> : <IconEyeOff size={14} />}
            </ActionIcon>
          </Tooltip>
          <ToolbarDivider />
          <Tooltip label={t('lb_ctb_bring_fwd_tt', 'Bring forward (])')} openDelay={400}>
            <ActionIcon aria-keyshortcuts="]"
              size="sm"
              variant="subtle"
              tone="default"
              onClick={() => callbacks.onBringForward(ids)}
              aria-label={t('lb_ctb_bring_fwd', 'Bring forward')}
            >
              <IconArrowUp size={14} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label={t('lb_ctb_send_bwd_tt', 'Send backward ([)')} openDelay={400}>
            <ActionIcon aria-keyshortcuts="["
              size="sm"
              variant="subtle"
              tone="default"
              onClick={() => callbacks.onSendBackward(ids)}
              aria-label={t('lb_ctb_send_bwd', 'Send backward')}
            >
              <IconArrowDown size={14} />
            </ActionIcon>
          </Tooltip>
        </>
      )}

      {selectionKind === 'multi' && (
        <>
          <Tooltip label={t('lb_ctb_group_tt', 'Group (Ctrl+G)')} openDelay={400}>
            <ActionIcon aria-keyshortcuts="Control+G Meta+G"
              size="sm"
              variant="subtle"
              tone="default"
              onClick={callbacks.onCreateGroup}
              aria-label={t('lb_ctb_group_aria', 'Group selected slots')}
            >
              <IconLayersLinked size={14} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label={t('lb_ctb_dup_tt', 'Duplicate (Ctrl+D)')} openDelay={400}>
            <ActionIcon aria-keyshortcuts="Control+D Meta+D"
              size="sm"
              variant="subtle"
              tone="default"
              onClick={callbacks.onDuplicate}
              aria-label={t('lb_ctb_dup_selected', 'Duplicate selected')}
            >
              <IconCopy size={14} />
            </ActionIcon>
          </Tooltip>
          {/* [P81-B] One menu for the eight: eight icons would double a toolbar drawn at screen scale on the canvas
              (designer, 2026-11-05). It is named for both, since a screen reader cannot see the distributes inside. */}
          {callbacks.arrange && (
            <Menu>
              <Tooltip label={t('lb_ctb_arrange', 'Align and distribute')} openDelay={400}>
                <Menu.Trigger
                  render={
                    <Button
                      size="xs"
                      compact
                      variant="subtle"
                      tone="default"
                      rightSection={<IconChevronDown size={10} />}
                      aria-label={t('lb_ctb_arrange', 'Align and distribute')}
                    />
                  }
                >
                  <IconLayoutAlignLeft size={14} />
                </Menu.Trigger>
              </Tooltip>
              <Menu.Content side="bottom" align="start" width={260}>
                <Menu.Group label={t('lb_menu_align', 'Align')}>
                  <AlignItems arrange={callbacks.arrange} />
                </Menu.Group>
                <Menu.Divider />
                <Menu.Group label={t('lb_menu_distribute', 'Distribute')}>
                  <DistributeItems arrange={callbacks.arrange} />
                </Menu.Group>
              </Menu.Content>
            </Menu>
          )}
          {callbacks.fitSelection && (
            <Tooltip label={callbacks.fitSelection.label} openDelay={400}>
              <ActionIcon
                size="sm"
                variant="subtle"
                tone="default"
                onClick={callbacks.fitSelection.run}
                aria-label={callbacks.fitSelection.label}
              >
                <IconArrowsMinimize size={14} />
              </ActionIcon>
            </Tooltip>
          )}
          <ToolbarDivider />
          {/* [P81-B] Neutral by rule 22: Undo restores a deleted slot with everything it had (designer, 2026-11-04). */}
          <Tooltip label={t('lb_ctb_del_tt', 'Delete (Del)')} openDelay={400}>
            <ActionIcon aria-keyshortcuts="Delete"
              size="sm"
              variant="subtle"
              tone="default"
              onClick={callbacks.onDelete}
              aria-label={t('lb_ctb_del_selected', 'Delete selected')}
            >
              <IconTrash size={14} />
            </ActionIcon>
          </Tooltip>
        </>
      )}

      {selectionKind === 'single' && (
        <>
          <Tooltip label={t('lb_ctb_dup_tt', 'Duplicate (Ctrl+D)')} openDelay={400}>
            <ActionIcon aria-keyshortcuts="Control+D Meta+D"
              size="sm"
              variant="subtle"
              tone="default"
              onClick={callbacks.onDuplicate}
              aria-label={t('lb_ctb_dup_slot', 'Duplicate slot')}
            >
              <IconCopy size={14} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label={t('lb_ctb_bring_fwd_tt', 'Bring forward (])')} openDelay={400}>
            <ActionIcon aria-keyshortcuts="]"
              size="sm"
              variant="subtle"
              tone="default"
              onClick={() => callbacks.onBringForward(ids)}
              aria-label={t('lb_ctb_bring_fwd', 'Bring forward')}
            >
              <IconArrowUp size={14} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label={t('lb_ctb_send_bwd_tt', 'Send backward ([)')} openDelay={400}>
            <ActionIcon aria-keyshortcuts="["
              size="sm"
              variant="subtle"
              tone="default"
              onClick={() => callbacks.onSendBackward(ids)}
              aria-label={t('lb_ctb_send_bwd', 'Send backward')}
            >
              <IconArrowDown size={14} />
            </ActionIcon>
          </Tooltip>
          <ToolbarDivider />
          {/* [P81-B] Neutral by rule 22: Undo restores a deleted slot with everything it had (designer, 2026-11-04). */}
          <Tooltip label={t('lb_ctb_del_tt', 'Delete (Del)')} openDelay={400}>
            <ActionIcon aria-keyshortcuts="Delete"
              size="sm"
              variant="subtle"
              tone="default"
              onClick={callbacks.onDelete}
              aria-label={t('lb_ctb_del_slot', 'Delete slot')}
            >
              <IconTrash size={14} />
            </ActionIcon>
          </Tooltip>
        </>
      )}
    </div>
    <Modal opened={renaming !== null} onClose={() => setRenaming(null)} title={t('lb_ctb_rename_group', 'Rename group')} size="xs">
      {renaming && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const input = e.currentTarget.elements.namedItem('groupName') as HTMLInputElement;
            callbacks.onGroupRename(renaming.gid, input.value.trim() || renaming.defaultName);
            setRenaming(null);
          }}
        >
          <TextInput
            name="groupName"
            defaultValue={renaming.defaultName}
            placeholder={t('lb_ctb_group_name_ph', 'Group name')}
            data-autofocus
            style={{ marginBottom: 'var(--mullion-spacing-sm, var(--mantine-spacing-sm))' }}
          />
          <Group justify="flex-end" gap="xs">
            <Button variant="subtle" size="xs" onClick={() => setRenaming(null)}>
              {t('lb_ctb_cancel', 'Cancel')}
            </Button>
            <Button size="xs" type="submit">
              {t('lb_ctb_rename', 'Rename')}
            </Button>
          </Group>
        </form>
      )}
    </Modal>
    </>
  );
}

setMullionDebugDisplayName(ContextualToolbar, 'LayoutBuilder:ContextualToolbar');
