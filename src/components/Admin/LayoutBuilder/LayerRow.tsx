import { useRef, useState, type CSSProperties, type KeyboardEvent, type DragEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActionIcon,
  TextInput,
  uiRem,
  Menu,
  Tooltip,
  resolveRoleGlyph,
} from '@/ui';
import { useMissingMedia } from './missingMedia';
import {
  IconPhoto,
  IconStack2,
  IconLetterT,
  IconBackground as IconBg,
  IconMask,
  IconEye,
  IconEyeOff,
  IconLock,
  IconLockOpen,
  IconGripVertical,
  IconDots,
  IconLayoutAlignTop,
  IconLayoutAlignBottom,
  IconArrowUp,
  IconArrowDown,
  IconTrash,
  IconChevronDown,
  IconChevronRight,
  IconLayersLinked,
  IconLayersOff,
  IconPencil,
} from '@tabler/icons-react';
import type { LayerItem } from '@/utils/layerList';
import { getLayerName } from '@/utils/layerList';
import type { LayoutTemplate } from '@/types';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import styles from './LayerRow.module.scss';

// ── Props ────────────────────────────────────────────────────

export interface LayerRowProps {
  item: LayerItem;
  template: LayoutTemplate;
  isSelected: boolean;
  onSelect: (id: string) => void;
  /** Called on Ctrl/Cmd+click for multi-select toggle (slot rows only). */
  onToggleSelect?: ((id: string) => void) | undefined;
  /** Called on Shift+click for range select (slot rows only). */
  onRangeSelect?: ((id: string) => void) | undefined;
  onRename: (id: string, name: string) => void;
  onToggleVisible: (id: string) => void;
  onToggleLocked: (id: string) => void;
  onBringToFront: (id: string) => void;
  onSendToBack: (id: string) => void;
  onBringForward: (id: string) => void;
  onSendBackward: (id: string) => void;
  /** Delete this layer. */
  onDelete?: ((id: string) => void) | undefined;
  /** Add a mask sublayer to this slot (only for kind === 'slot'). */
  onAddMask?: ((slotId: string) => void) | undefined;
  /** Native DnD callbacks */
  onDragStart: (e: DragEvent<HTMLDivElement>, id: string) => void;
  onDragOver: (e: DragEvent<HTMLDivElement>, id: string) => void;
  onDrop: (e: DragEvent<HTMLDivElement>, id: string) => void;
  /** [P81-B] The row's place in the treegrid: its level, its indent, and whether it holds the list's one tab stop. */
  level: number;
  indent: number;
  tabStop: boolean;
  rowRef: (el: HTMLDivElement | null) => void;
  onFocusRow: (id: string) => void;
  /** [P81-B] A group row: whether it is open, and its Ungroup, which sits in its menu with Rename (designer, 2026-11-05). */
  expanded?: boolean | undefined;
  onToggleExpanded?: (() => void) | undefined;
  onUngroup?: (() => void) | undefined;
  /** [P81-B] Hidden because a group around it is: the name is muted, and the crossed eye stays the group's. */
  hiddenByGroup?: boolean | undefined;
}

/** Joins a name and its states the way the reader's language lists things ("Media Layer 1, Hidden, Locked"). */
function listForLanguage(language: string, parts: string[]): string {
  // `Intl.ListFormat` is ES2021, past the project's ES2020 library types, and in every browser the builder supports.
  const ListFormat = (Intl as unknown as { ListFormat?: new (lang: string, opts: object) => { format: (p: string[]) => string } }).ListFormat;
  try {
    if (ListFormat) return new ListFormat(language, { style: 'short', type: 'unit' }).format(parts);
    return parts.join(', ');
  } catch {
    return parts.join(', ');
  }
}

// ── Helpers ──────────────────────────────────────────────────

function TypeIcon({ item }: { item: LayerItem }) {
  if (item.kind === 'background') return <IconBg size={14} />;
  if (item.kind === 'graphic') return <IconStack2 size={14} />;
  if (item.kind === 'text') return <IconLetterT size={14} />;
  if (item.kind === 'mask') return <IconMask size={14} />;
  if (item.kind === 'group') return <IconLayersLinked size={13} />;
  return <IconPhoto size={14} />;
}

// ── Component ────────────────────────────────────────────────

export function LayerRow({
  item,
  template,
  isSelected,
  onSelect,
  onToggleSelect,
  onRangeSelect,
  onRename,
  onToggleVisible,
  onToggleLocked,
  onBringToFront,
  onSendToBack,
  onBringForward,
  onSendBackward,
  onDelete,
  onAddMask,
  onDragStart,
  onDragOver,
  onDrop,
  level,
  indent,
  tabStop,
  rowRef,
  onFocusRow,
  expanded,
  onToggleExpanded,
  onUngroup,
  hiddenByGroup = false,
}: LayerRowProps) {
  const { t, i18n } = useTranslation('mullion');
  const isBackground = item.kind === 'background';
  const isMask = item.kind === 'mask';
  const isGroup = item.kind === 'group';
  const isNonInteractive = isBackground || isMask;
  const visible = item.visible ?? true;
  const locked = (item.kind !== 'background' && item.kind !== 'mask') ? (item.locked ?? false) : false;
  const displayName = isGroup ? (item.name || t('lb_lp_group', 'Group')) : getLayerName(item, template);
  // A group's controls are a row's, named for the group.
  const names = isGroup
    ? {
        hide: t('lb_ctb_hide_group', 'Hide group'), show: t('lb_ctb_show_group', 'Show group'),
        lock: t('lb_ctb_lock_group', 'Lock group'), unlock: t('lb_ctb_unlock_group', 'Unlock group'),
        options: t('lb_row_group_options', 'Group options'), delete: t('lb_row_delete_group', 'Delete group'),
      }
    : {
        hide: t('lb_row_hide', 'Hide layer'), show: t('lb_row_show', 'Show layer'),
        lock: t('lb_row_lock', 'Lock layer'), unlock: t('lb_row_unlock', 'Unlock layer'),
        options: t('lb_row_options', 'Layer options'), delete: t('lb_row_delete', 'Delete layer'),
      };

  const { slots: missingSlots } = useMissingMedia();
  const missing = item.kind === 'slot' && missingSlots.has(item.id);
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const ownRef = useRef<HTMLDivElement | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const editDone = useRef(false);
  // Rename chosen from the menu: the menu, closing, hands focus to the field rather than back to its button.
  const renameFromMenu = useRef(false);

  function startEdit() {
    if (isBackground || isMask) return;
    editDone.current = false;
    setDraftName(displayName);
    setEditing(true);
    setTimeout(() => inputRef.current?.select(), 0);
  }

  // Once per rename: moving focus back to the row blurs the field, which would commit a second time.
  function finishEdit(commit: boolean, refocus: boolean) {
    if (editDone.current) return;
    editDone.current = true;
    renameFromMenu.current = false;
    const trimmed = draftName.trim();
    if (commit && trimmed && trimmed !== displayName) onRename(item.id, trimmed);
    setEditing(false);
    // A rename ended from the keyboard hands focus back to its row.
    if (refocus) ownRef.current?.focus();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') finishEdit(true, true);
    if (e.key === 'Escape') finishEdit(false, true);
  }

  /**
   * The row's own keys, pressed on the row itself: Enter selects (Control or Command adds a slot, Shift takes the range),
   * F2 renames, and Space, L, F and B hide, lock, raise and lower it as they did on the selection before.
   */
  function handleRowKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.target !== e.currentTarget) return;
    const key = e.key;
    if (key === 'Enter') {
      e.preventDefault();
      if (!isNonInteractive && item.kind === 'slot' && (e.ctrlKey || e.metaKey)) onToggleSelect?.(item.id);
      else if (!isNonInteractive && item.kind === 'slot' && e.shiftKey) onRangeSelect?.(item.id);
      else onSelect(item.id);
    } else if (key === 'F2') {
      e.preventDefault();
      startEdit();
    } else if (key === ' ' && !isBackground) {
      e.preventDefault();
      onToggleVisible(item.id);
    } else if ((key === 'l' || key === 'L') && !isNonInteractive) {
      e.preventDefault();
      onToggleLocked(item.id);
    } else if ((key === 'f' || key === 'F') && !isBackground && !isGroup) {
      e.preventDefault();
      onBringToFront(item.id);
    } else if ((key === 'b' || key === 'B') && !isBackground && !isGroup) {
      e.preventDefault();
      onSendToBack(item.id);
    }
  }

  // P81-I, I20: every kind is "Layer N", each counted on its own; the icon tells them apart, and a reader hears the kind.
  const kind = item.kind === 'slot' ? t('lb_row_kind_media', 'media')
    : item.kind === 'text' ? t('lb_row_kind_text', 'text')
    : item.kind === 'graphic' ? t('lb_row_kind_graphic', 'graphic')
    : null;
  const states = [
    displayName,
    ...(kind ? [kind] : []),
    ...(!isBackground && !visible ? [t('lb_row_state_hidden', 'Hidden')] : []),
    ...(!isBackground && visible && hiddenByGroup ? [t('lb_row_state_hidden_group', 'Hidden with its group')] : []),
    ...(locked ? [t('lb_row_state_locked', 'Locked')] : []),
    ...(missing ? [t('lb_slot_file_missing', 'File not found')] : []),
  ];

  function handleDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragOver(true);
    onDragOver(e, item.id);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    setDragOver(false);
    onDrop(e, item.id);
  }

  const setRef = (el: HTMLDivElement | null) => {
    ownRef.current = el;
    rowRef(el);
  };

  return (
    <div
      ref={setRef}
      role="row"
      aria-level={level}
      {...(isGroup ? { 'aria-expanded': !!expanded } : {})}
      aria-selected={isSelected}
      aria-label={listForLanguage(i18n.language, states)}
      tabIndex={tabStop ? 0 : -1}
      data-mullion-focus="inset"
      className={styles.row}
      style={{ '--layer-indent': `${indent}px` } as CSSProperties}
      data-layer-id={item.id}
      {...(menuOpen ? { 'data-menu-open': '' } : {})}
      {...((!visible || hiddenByGroup) && !isBackground ? { 'data-layer-hidden': '' } : {})}
      {...(dragOver ? { 'data-drop-target': '' } : {})}
      draggable={!isNonInteractive}
      onFocus={(e) => { if (e.target === e.currentTarget) onFocusRow(item.id); }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) delete e.currentTarget.dataset.keys; }}
      onPointerDown={(e) => { delete e.currentTarget.dataset.keys; }}
      onKeyDown={handleRowKeyDown}
      onDragStart={(e) => onDragStart(e as DragEvent<HTMLDivElement>, item.id)}
      onDragOver={handleDragOver}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      onClick={(e) => {
        // A click in the row's options menu bubbles here through React's portal; it is not a click on the row (I17).
        if (!e.currentTarget.contains(e.target as Node)) return;
        if (!isNonInteractive && item.kind === 'slot' && (e.ctrlKey || e.metaKey)) {
          onToggleSelect?.(item.id);
        } else if (!isNonInteractive && item.kind === 'slot' && e.shiftKey) {
          onRangeSelect?.(item.id);
        } else {
          onSelect(item.id);
        }
      }}
    >
      <div role="gridcell" className={styles.nameCell}>
        {isGroup && (
          // A pointer target only: the row's aria-expanded and the arrow keys carry it for everyone else.
          <span
            data-layer-chevron=""
            aria-hidden
            className={`${styles.glyph} ${styles.chevron}`}
            onClick={(e) => { e.stopPropagation(); onToggleExpanded?.(); }}
          >
            {expanded ? <IconChevronDown size={12} /> : <IconChevronRight size={12} />}
          </span>
        )}
        {!isNonInteractive && !isGroup && (
          <span className={styles.glyph} aria-hidden><IconGripVertical size={12} /></span>
        )}
        <span className={styles.glyph} aria-hidden><TypeIcon item={item} /></span>

        {/* Name: a double-click or F2 renames it. */}
        {editing ? (
          <TextInput
            ref={inputRef}
            size="xs"
            value={draftName}
            onChange={(e) => setDraftName(e.currentTarget.value)}
            onBlur={() => finishEdit(true, false)}
            onKeyDown={handleKeyDown}
            onClick={(e) => e.stopPropagation()}
            aria-label={t('lb_row_rename', 'Layer name')}
            // The rename sits in a 22px layer row, so the field takes that height rather than xs's 30px.
            style={{ flex: 1, minWidth: 0, '--mullion-control-height-xs': uiRem(22 / 16) }}
            autoFocus
          />
        ) : isGroup ? (
          // P30-G: the total descendant count. [P81-B] Beside the name, in textMuted (designer, 2026-11-05).
          <span className={styles.nameWithCount}>
            <span className={styles.name} onDoubleClick={startEdit} title={displayName}>{displayName}</span>
            <span className={styles.glyph}>{item.kind === 'group' ? item.totalDescendantCount : null}</span>
          </span>
        ) : (
          <span className={styles.name} onDoubleClick={startEdit} title={displayName}>
            {displayName}
          </span>
        )}

        {/* [P81-B] A slot whose file is gone, found from the list however the slots are stacked (designer, 2026-11-04).
            A state, not an action, so it always shows. */}
        {missing && (
          <span
            data-lb-missing=""
            role="img"
            aria-label={t('lb_slot_file_missing', 'File not found')}
            title={t('lb_slot_file_missing', 'File not found')}
            className={styles.warning}
          >
            {resolveRoleGlyph('warning', undefined)}
          </span>
        )}
      </div>

      {/* [P81-B] Actions show on hover and focus; a hidden layer's eye and a locked layer's lock always show. They are
          neutral, and none is a tab stop: the right arrow reaches them from the row. */}
      {!isBackground && (
        <span role="gridcell" className={styles.action} {...(!visible ? { 'data-active': '' } : {})}>
          <Tooltip label={visible ? names.hide : names.show} openDelay={400}>
            <ActionIcon
              size="xs"
              variant="subtle"
              tone="default"
              tabIndex={-1}
              aria-label={visible ? names.hide : names.show}
              onClick={(e) => { e.stopPropagation(); onToggleVisible(item.id); }}
            >
              {visible ? <IconEye size={12} /> : <IconEyeOff size={12} />}
            </ActionIcon>
          </Tooltip>
        </span>
      )}

      {!isNonInteractive && (
        <span role="gridcell" className={styles.action} {...(locked ? { 'data-active': '' } : {})}>
          <Tooltip label={locked ? names.unlock : names.lock} openDelay={400}>
            <ActionIcon
              size="xs"
              variant="subtle"
              tone="default"
              tabIndex={-1}
              aria-label={locked ? names.unlock : names.lock}
              onClick={(e) => { e.stopPropagation(); onToggleLocked(item.id); }}
            >
              {locked ? <IconLock size={12} /> : <IconLockOpen size={12} />}
            </ActionIcon>
          </Tooltip>
        </span>
      )}

      {!isNonInteractive && (
        <span role="gridcell" className={styles.action}>
          {/* [P81-I] I17: the row keeps its trigger shown while the menu is open, so the menu's anchor stays put. */}
          <Menu onChange={setMenuOpen}>
            <Menu.Trigger render={<ActionIcon size="xs"
                variant="subtle"
                tone="default"
                tabIndex={-1}
                aria-label={names.options}
                onClick={(e) => e.stopPropagation()} />}>
                <IconDots size={12} />
              </Menu.Trigger>
            <Menu.Content
              width={160}
              finalFocus={() => (renameFromMenu.current ? inputRef.current ?? true : true)}
            >
              {isGroup ? (
                <>
                  <Menu.Item leftSection={<IconLayersOff size={12} />} onClick={() => onUngroup?.()}>
                    {t('lb_lp_ungroup', 'Ungroup')}
                  </Menu.Item>
                  <Menu.Item
                    leftSection={<IconPencil size={12} />}
                    onClick={() => { renameFromMenu.current = true; startEdit(); }}
                  >
                    {t('lb_ctb_rename', 'Rename')}
                  </Menu.Item>
                </>
              ) : (
                <>
                <Menu.Item
                  leftSection={<IconLayoutAlignTop size={12} />}
                  onClick={() => onBringToFront(item.id)}
                >
                  {t('lb_row_bring_front', 'Bring to Front')}
                </Menu.Item>
                <Menu.Item
                  leftSection={<IconArrowUp size={12} />}
                  onClick={() => onBringForward(item.id)}
                >
                  {t('lb_row_bring_fwd', 'Bring Forward')}
                </Menu.Item>
                <Menu.Item
                  leftSection={<IconArrowDown size={12} />}
                  onClick={() => onSendBackward(item.id)}
                >
                  {t('lb_row_send_bwd', 'Send Backward')}
                </Menu.Item>
                <Menu.Item
                  leftSection={<IconLayoutAlignBottom size={12} />}
                  onClick={() => onSendToBack(item.id)}
                >
                  {t('lb_row_send_back', 'Send to Back')}
                </Menu.Item>
                {item.kind === 'slot' && onAddMask && (() => {
                  const slot = template.slots.find((s) => s.id === item.id);
                  const hasMask = !!slot?.maskLayer || !!slot?.maskUrl;
                  return !hasMask ? (
                    <>
                      <Menu.Divider />
                      <Menu.Item
                        leftSection={<IconMask size={12} />}
                        onClick={() => onAddMask(item.id)}
                      >
                        {t('lb_row_add_mask', 'Add Mask')}
                      </Menu.Item>
                    </>
                  ) : null;
                })()}
                </>
              )}
            </Menu.Content>
          </Menu>
        </span>
      )}

      {/* [P81-B] Neutral by rule 22: Undo restores a deleted layer (designer, 2026-11-04). */}
      {!isBackground && onDelete && (
        <span role="gridcell" className={styles.action}>
          <Tooltip label={names.delete} openDelay={400}>
            <ActionIcon
              size="xs"
              variant="subtle"
              tone="default"
              tabIndex={-1}
              onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}
              aria-label={names.delete}
            >
              <IconTrash size={11} />
            </ActionIcon>
          </Tooltip>
        </span>
      )}
    </div>
  );
}

setMullionDebugDisplayName(LayerRow, 'LayoutBuilder:LayerRow');