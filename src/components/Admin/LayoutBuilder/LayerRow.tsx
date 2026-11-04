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
  IconPhoto as IconBg,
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
}: LayerRowProps) {
  const isBackground = item.kind === 'background';
  const isMask = item.kind === 'mask';
  const isNonInteractive = isBackground || isMask;
  const visible = item.visible ?? true;
  const locked = (item.kind !== 'background' && item.kind !== 'mask') ? (item.locked ?? false) : false;
  const displayName = getLayerName(item, template);

  const { t, i18n } = useTranslation('mullion');
  const { slots: missingSlots } = useMissingMedia();
  const missing = item.kind === 'slot' && missingSlots.has(item.id);
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const ownRef = useRef<HTMLDivElement | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const editDone = useRef(false);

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
    } else if ((key === 'f' || key === 'F') && !isBackground) {
      e.preventDefault();
      onBringToFront(item.id);
    } else if ((key === 'b' || key === 'B') && !isBackground) {
      e.preventDefault();
      onSendToBack(item.id);
    }
  }

  const states = [
    displayName,
    ...(!isBackground && !visible ? [t('lb_row_state_hidden', 'Hidden')] : []),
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
      aria-selected={isSelected}
      aria-label={listForLanguage(i18n.language, states)}
      tabIndex={tabStop ? 0 : -1}
      data-mullion-focus="inset"
      className={styles.row}
      style={{ '--layer-indent': `${indent}px` } as CSSProperties}
      data-layer-id={item.id}
      {...(!visible && !isBackground ? { 'data-layer-hidden': '' } : {})}
      {...(dragOver ? { 'data-drop-target': '' } : {})}
      draggable={!isNonInteractive}
      onFocus={(e) => { if (e.target === e.currentTarget) onFocusRow(item.id); }}
      onKeyDown={handleRowKeyDown}
      onDragStart={(e) => onDragStart(e as DragEvent<HTMLDivElement>, item.id)}
      onDragOver={handleDragOver}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      onClick={(e) => {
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
        {!isNonInteractive && (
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
          <Tooltip label={visible ? t('lb_row_hide', 'Hide layer') : t('lb_row_show', 'Show layer')} openDelay={400}>
            <ActionIcon
              size="xs"
              variant="subtle"
              tone="default"
              tabIndex={-1}
              aria-label={visible ? t('lb_row_hide', 'Hide layer') : t('lb_row_show', 'Show layer')}
              onClick={(e) => { e.stopPropagation(); onToggleVisible(item.id); }}
            >
              {visible ? <IconEye size={12} /> : <IconEyeOff size={12} />}
            </ActionIcon>
          </Tooltip>
        </span>
      )}

      {!isNonInteractive && (
        <span role="gridcell" className={styles.action} {...(locked ? { 'data-active': '' } : {})}>
          <Tooltip label={locked ? t('lb_row_unlock', 'Unlock layer') : t('lb_row_lock', 'Lock layer')} openDelay={400}>
            <ActionIcon
              size="xs"
              variant="subtle"
              tone="default"
              tabIndex={-1}
              aria-label={locked ? t('lb_row_unlock', 'Unlock layer') : t('lb_row_lock', 'Lock layer')}
              onClick={(e) => { e.stopPropagation(); onToggleLocked(item.id); }}
            >
              {locked ? <IconLock size={12} /> : <IconLockOpen size={12} />}
            </ActionIcon>
          </Tooltip>
        </span>
      )}

      {!isNonInteractive && (
        <span role="gridcell" className={styles.action}>
          <Menu>
            <Menu.Trigger render={<ActionIcon size="xs"
                variant="subtle"
                tone="default"
                tabIndex={-1}
                aria-label={t('lb_row_options', 'Layer options')}
                onClick={(e) => e.stopPropagation()} />}>
                <IconDots size={12} />
              </Menu.Trigger>
            <Menu.Content width={160}>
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
            </Menu.Content>
          </Menu>
        </span>
      )}

      {/* [P81-B] Neutral by rule 22: Undo restores a deleted layer (designer, 2026-11-04). */}
      {!isBackground && onDelete && (
        <span role="gridcell" className={styles.action}>
          <Tooltip label={t('lb_row_delete', 'Delete layer')} openDelay={400}>
            <ActionIcon
              size="xs"
              variant="subtle"
              tone="default"
              tabIndex={-1}
              onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}
              aria-label={t('lb_row_delete', 'Delete layer')}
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