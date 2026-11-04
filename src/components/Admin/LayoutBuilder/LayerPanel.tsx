import { useEffect, useId, useRef, useState, type CSSProperties, type DragEvent, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { IconChevronDown, IconChevronRight, IconLayersLinked, IconLayersOff } from '@tabler/icons-react';
import { buildLayerList, getLayerName, type GroupLayerItem, type LayerItem } from '@/utils/layerList';
import { LayerRow } from './LayerRow';
import type { LayoutTemplate } from '@/types';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { uiRem, Stack, Text, ActionIcon, Tooltip, ScrollArea } from '@/ui';
import styles from './LayerRow.module.scss';

// ── Props ────────────────────────────────────────────────────

export interface LayerPanelProps {
  template: LayoutTemplate;
  /** Set of currently-selected slot IDs (from builder state). */
  selectedSlotIds?: Set<string> | null | undefined;
  /** ID of the currently-selected graphic layer / overlay (local modal state). */
  selectedOverlayId?: string | null | undefined;
  /** ID of the currently-selected text layer (P59-B). */
  selectedTextId?: string | null | undefined;
  /** Whether the Background row is currently selected. */
  isBackgroundSelected?: boolean | undefined;
  /** Slot ID whose mask sublayer is currently selected. */
  selectedMaskSlotId?: string | null | undefined;
  onSelectSlot: (id: string) => void;
  /** Called on Ctrl/Cmd+click for multi-select toggle. */
  onToggleSelectSlot?: ((id: string) => void) | undefined;
  /** Called on Shift+click with the target ID; consumer computes and applies range. */
  onRangeSelectSlot?: ((id: string) => void) | undefined;
  onSelectOverlay: (id: string) => void;
  /** Called when the user clicks the Background row. */
  onSelectBackground?: () => void;
  /** Called when the user clicks a mask sublayer row. */
  onSelectMask?: (parentSlotId: string) => void;
  onRenameSlot: (id: string, name: string) => void;
  onRenameOverlay: (id: string, name: string) => void;
  onToggleSlotVisible: (id: string) => void;
  onToggleOverlayVisible: (id: string) => void;
  onToggleSlotLocked: (id: string) => void;
  onToggleOverlayLocked: (id: string) => void;
  /** Text layer callbacks (P59-B). */
  onSelectText?: (id: string) => void;
  onRenameText?: (id: string, name: string) => void;
  onToggleTextVisible?: (id: string) => void;
  onToggleTextLocked?: (id: string) => void;
  /** Toggle mask sublayer visibility (parentSlotId). */
  onToggleMaskVisible?: (parentSlotId: string) => void;
  onReorderLayers: (draggedId: string, targetId: string) => void;
  onBringToFront: (id: string) => void;
  onSendToBack: (id: string) => void;
  onBringForward: (id: string) => void;
  onSendBackward: (id: string) => void;
  /** Delete a specific layer by ID. */
  onDeleteLayer?: (id: string, kind: 'slot' | 'graphic' | 'text' | 'mask') => void;
  /** Add an empty mask sublayer to a slot. */
  onAddMask?: (slotId: string) => void;
  /** Called when the user clicks a group row — should select all group slot members. */
  onSelectGroup?: (groupId: string) => void;
  /** Called to dissolve a group by ID. */
  onDissolveGroup?: (groupId: string) => void;
  /** Called to toggle a group's collapsed state. */
  onToggleGroupCollapsed?: (groupId: string, collapsed: boolean) => void;
  /**
   * Called when a group is dragged onto another group row to reparent it.
   * Dragging groupA onto groupB calls onReparentGroup(groupA, groupB).
   * P30-G: drag-reparent in the layer panel.
   */
  onReparentGroup?: (groupId: string, newParentId: string) => void;
  /** When non-empty, narrows the list to matching layers; ancestor groups of matches stay visible. */
  filterText?: string;
}

// ── Indent per nesting depth (px) ────────────────────────────
const INDENT_PX = 12;

// ── Component ────────────────────────────────────────────────

export function LayerPanel({
  template,
  selectedSlotIds,
  selectedOverlayId,
  selectedTextId,
  isBackgroundSelected,
  selectedMaskSlotId,
  onSelectSlot,
  onToggleSelectSlot,
  onRangeSelectSlot,
  onSelectOverlay,
  onSelectBackground,
  onSelectMask,
  onRenameSlot,
  onRenameOverlay,
  onToggleSlotVisible,
  onToggleOverlayVisible,
  onToggleSlotLocked,
  onToggleOverlayLocked,
  onSelectText,
  onRenameText,
  onToggleTextVisible,
  onToggleTextLocked,
  onToggleMaskVisible,
  onReorderLayers,
  onBringToFront,
  onSendToBack,
  onBringForward,
  onSendBackward,
  onDeleteLayer,
  onAddMask,
  onSelectGroup,
  onDissolveGroup,
  onToggleGroupCollapsed,
  onReparentGroup,
  filterText,
}: LayerPanelProps) {
  const { t } = useTranslation('mullion');
  const layers = buildLayerList(template);

  // ── Filter layers ─────────────────────────────────────────
  const needle = filterText?.trim().toLowerCase() ?? '';
  const displayedLayers = needle
    ? (() => {
        const matchingIds = new Set(
          layers
            .filter(
              (l) =>
                l.kind !== 'group' &&
                getLayerName(l, template).toLowerCase().includes(needle),
            )
            .map((l) => l.id),
        );
        const ancestorGroupIds = new Set<string>();
        for (const l of layers) {
          if (matchingIds.has(l.id)) {
            for (const gid of l.ancestorGroupIds) ancestorGroupIds.add(gid);
          }
        }
        return layers.filter(
          (l) => matchingIds.has(l.id) || (l.kind === 'group' && ancestorGroupIds.has(l.id)),
        );
      })()
    : layers;
  const dragIdRef = useRef<string | null>(null);
  // Local collapsed state for groups (mirrors group.collapsed but tracked here for instant UI)
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());

  useEffect(() => {
    setCollapsedGroups(new Set(
      (template.groups ?? [])
        .filter((group) => group.collapsed)
        .map((group) => group.id),
    ));
  }, [template.groups]);

  // ── Drag handlers ─────────────────────────────────────────

  function handleDragStart(e: DragEvent<HTMLDivElement>, id: string) {
    dragIdRef.current = id;
    e.dataTransfer.effectAllowed = 'move';
    // Minimal ghost data so DnD works in all browsers
    e.dataTransfer.setData('text/plain', id);
  }

  function handleDragOver(e: DragEvent<HTMLDivElement>, _targetId: string) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }

  function handleDrop(e: DragEvent<HTMLDivElement>, targetId: string) {
    e.preventDefault();
    const draggedId = dragIdRef.current;
    if (draggedId && draggedId !== targetId) {
      // P30-G: group → group drop = reparent; slot → slot = z-index reorder.
      // Cross-type drops (group→slot or slot→group) are a no-op: computeReorderedZIndices
      // ignores group IDs, so falling through would record a phantom history entry.
      const draggedIsGroup = layers.some((l) => l.kind === 'group' && l.id === draggedId);
      const targetIsGroup = layers.some((l) => l.kind === 'group' && l.id === targetId);
      if (draggedIsGroup && targetIsGroup && onReparentGroup) {
        onReparentGroup(draggedId, targetId);
      } else if (!draggedIsGroup && !targetIsGroup) {
        onReorderLayers(draggedId, targetId);
      }
      // else: cross-type drop — no-op
    }
    dragIdRef.current = null;
  }

  // ── Keyboard: a treegrid with one tab stop (P81-B, part 3d) ──
  // The arrows move focus between rows and into a row's actions; Enter on a row selects it (LayerRow). The tab stop
  // follows focus while the list holds it, and otherwise sits on the selected row, so Tab returns to the selection.
  const headingId = useId();
  const rowEls = useRef(new Map<string, HTMLDivElement>());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [hasFocus, setHasFocus] = useState(false);

  const visibleRows = displayedLayers.filter(
    (item) => needle || !item.ancestorGroupIds.some((gid) => collapsedGroups.has(gid)),
  );
  const visibleIds = visibleRows.map((item) => item.id);

  function rowSelected(item: LayerItem): boolean {
    if (item.kind === 'group') {
      return item.descendantSlotIds.length > 0 && item.descendantSlotIds.every((id) => selectedSlotIds?.has(id));
    }
    return (item.kind === 'slot' && (selectedSlotIds?.has(item.id) ?? false) && !selectedMaskSlotId) ||
      (item.kind === 'graphic' && item.id === selectedOverlayId) ||
      (item.kind === 'text' && item.id === selectedTextId) ||
      (item.kind === 'background' && !!isBackgroundSelected) ||
      (item.kind === 'mask' && item.parentSlotId === selectedMaskSlotId);
  }

  const selectedRowId = visibleRows.find((item) => item.kind !== 'group' && rowSelected(item))?.id;
  const tabStopId = hasFocus && activeId && visibleIds.includes(activeId)
    ? activeId
    : selectedRowId ?? (activeId && visibleIds.includes(activeId) ? activeId : visibleIds[0]);

  const rowRef = (id: string) => (el: HTMLDivElement | null) => {
    if (el) rowEls.current.set(id, el);
    else rowEls.current.delete(id);
  };

  function focusRow(id: string | undefined) {
    if (!id) return;
    setActiveId(id);
    rowEls.current.get(id)?.focus();
  }

  function toggleGroup(groupId: string, collapse: boolean) {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (collapse) next.add(groupId);
      else next.delete(groupId);
      return next;
    });
    onToggleGroupCollapsed?.(groupId, collapse);
  }

  /** The row a row sits under: a mask's slot, or the innermost group around it. */
  function parentRowId(item: LayerItem): string | undefined {
    if (item.kind === 'mask') return item.parentSlotId;
    return item.ancestorGroupIds[item.ancestorGroupIds.length - 1];
  }

  function handleGridKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const target = e.target as HTMLElement;
    if (target.closest('input, textarea')) return;
    const rowEl = target.closest<HTMLElement>('[role="row"]');
    const id = rowEl?.dataset.layerId;
    const index = id ? visibleIds.indexOf(id) : -1;
    if (!rowEl || index < 0) return;
    const item = visibleRows[index]!;
    const onRow = target === rowEl;
    const actions = [...rowEl.querySelectorAll<HTMLElement>('[role="gridcell"] button')];
    const at = actions.indexOf(target);

    switch (e.key) {
      case 'ArrowDown':
        focusRow(visibleIds[index + 1] ?? (onRow ? undefined : id));
        break;
      case 'ArrowUp':
        focusRow(visibleIds[index - 1] ?? (onRow ? undefined : id));
        break;
      case 'Home':
        if (!onRow) return;
        focusRow(visibleIds[0]);
        break;
      case 'End':
        if (!onRow) return;
        focusRow(visibleIds[visibleIds.length - 1]);
        break;
      case 'ArrowRight':
        if (onRow && item.kind === 'group' && collapsedGroups.has(item.id)) toggleGroup(item.id, false);
        else (onRow ? actions[0] : actions[at + 1])?.focus();
        break;
      case 'ArrowLeft':
        if (!onRow) {
          if (at > 0) actions[at - 1]!.focus();
          else focusRow(id);
        } else if (item.kind === 'group' && !collapsedGroups.has(item.id)) {
          toggleGroup(item.id, true);
        } else {
          focusRow(parentRowId(item));
        }
        break;
      default:
        return;
    }
    e.preventDefault();
  }

  // ── Render ────────────────────────────────────────────────

  return (
    <Stack
      gap={0}
      style={{
        width: '100%',
        height: '100%',
        background: 'var(--mullion-builder-surface)',
        color: 'var(--mullion-builder-text)',
      }}
    >
      <Text
        id={headingId}
        size="xs"
        weight={600}
        style={{ paddingInline: uiRem(0.375), paddingBlock: uiRem(0.25),
          borderBottom: '1px solid var(--mullion-builder-border)',
          letterSpacing: '0.05em',
          textTransform: 'uppercase',
          color: 'var(--mullion-builder-text-muted)',
        }}
      >
        {t('lb_lp_layers', 'Layers')}
      </Text>

      {/* The rows hold the list's one tab stop, so the scroller is not a second one. */}
      <ScrollArea.Autosize scrollbarSize={4} tabIndex={-1} style={{ maxHeight: uiRem(28.75) }}>
        <div
          role="treegrid"
          aria-labelledby={headingId}
          aria-multiselectable="true"
          onKeyDown={handleGridKeyDown}
          onFocus={() => setHasFocus(true)}
          onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHasFocus(false); }}
          style={{ display: 'flex', flexDirection: 'column', paddingBlock: 4 }}
        >
          {visibleRows.map((item) => {
            const indentLeft = item.depth * INDENT_PX;

            // ── Group row ──────────────────────────────────────
            if (item.kind === 'group') {
              const groupItem = item as GroupLayerItem;
              const isCollapsed = collapsedGroups.has(groupItem.id);
              const name = groupItem.name || t('lb_lp_group', 'Group');
              return (
                <div
                  key={groupItem.id}
                  ref={rowRef(groupItem.id)}
                  role="row"
                  aria-level={item.depth + 1}
                  aria-expanded={!isCollapsed}
                  aria-selected={rowSelected(groupItem)}
                  aria-label={name}
                  tabIndex={tabStopId === groupItem.id ? 0 : -1}
                  data-mullion-focus="inset"
                  data-layer-id={groupItem.id}
                  className={styles.row}
                  style={{ '--layer-indent': `${indentLeft}px` } as CSSProperties}
                  draggable
                  onFocus={(e) => { if (e.target === e.currentTarget) setActiveId(groupItem.id); }}
                  onKeyDown={(e) => {
                    if (e.target !== e.currentTarget || e.key !== 'Enter') return;
                    e.preventDefault();
                    onSelectGroup?.(groupItem.id);
                  }}
                  onDragStart={(e) => handleDragStart(e as DragEvent<HTMLDivElement>, groupItem.id)}
                  onDragOver={(e) => handleDragOver(e as DragEvent<HTMLDivElement>, groupItem.id)}
                  onDrop={(e) => handleDrop(e as DragEvent<HTMLDivElement>, groupItem.id)}
                  onClick={() => onSelectGroup?.(groupItem.id)}
                >
                  <div role="gridcell" className={styles.nameCell}>
                    {/* A pointer target only: the row's aria-expanded and the arrow keys carry it for everyone else. */}
                    <span
                      data-layer-chevron=""
                      aria-hidden
                      className={`${styles.glyph} ${styles.chevron}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleGroup(groupItem.id, !isCollapsed);
                      }}
                    >
                      {isCollapsed ? <IconChevronRight size={12} /> : <IconChevronDown size={12} />}
                    </span>
                    <span className={styles.glyph} aria-hidden><IconLayersLinked size={13} /></span>
                    {/* P30-G: the total descendant count, not just direct members. [P81-B] Beside the name, as a count
                        describes its row; at the row's end it was where the actions now appear (designer, 2026-11-05). */}
                    <span className={styles.nameWithCount}>
                      <span className={styles.name}>{name}</span>
                      <span className={styles.glyph}>{groupItem.totalDescendantCount}</span>
                    </span>
                  </div>
                  {onDissolveGroup && (
                    <span role="gridcell" className={styles.action}>
                      <Tooltip label={t('lb_lp_ungroup', 'Ungroup')}>
                        <ActionIcon
                          size="xs"
                          variant="subtle"
                          tone="default"
                          tabIndex={-1}
                          onClick={(e) => {
                            e.stopPropagation();
                            onDissolveGroup(groupItem.id);
                          }}
                          aria-label={t('lb_lp_ungroup', 'Ungroup')}
                        >
                          <IconLayersOff size={12} />
                        </ActionIcon>
                      </Tooltip>
                    </span>
                  )}
                </div>
              );
            }

            // ── Layer rows ────────────────────────────
            const isBackground = item.kind === 'background';
            const isMask = item.kind === 'mask';

            return (
              <LayerRow
                key={item.id}
                item={item}
                template={template}
                isSelected={rowSelected(item)}
                level={item.depth + 1}
                // Mask sublayers sit one step further in than their depth, under their slot's grip.
                indent={isMask ? indentLeft + INDENT_PX : indentLeft}
                tabStop={tabStopId === item.id}
                rowRef={rowRef(item.id)}
                onFocusRow={setActiveId}
                onSelect={(_id) => {
                  if (isBackground) onSelectBackground?.();
                  else if (isMask) onSelectMask?.(item.parentSlotId);
                  else if (item.kind === 'graphic') onSelectOverlay(item.id);
                  else if (item.kind === 'text') onSelectText?.(item.id);
                  else onSelectSlot(item.id);
                }}
                onToggleSelect={item.kind === 'slot' ? onToggleSelectSlot : undefined}
                onRangeSelect={item.kind === 'slot' ? onRangeSelectSlot : undefined}
                onRename={(id, name) => {
                  if (item.kind === 'slot') onRenameSlot(id, name);
                  else if (item.kind === 'graphic') onRenameOverlay(id, name);
                  else if (item.kind === 'text') onRenameText?.(id, name);
                }}
                onToggleVisible={(id) => {
                  if (item.kind === 'slot') onToggleSlotVisible(id);
                  else if (item.kind === 'graphic') onToggleOverlayVisible(id);
                  else if (item.kind === 'text') onToggleTextVisible?.(id);
                  else if (item.kind === 'mask') onToggleMaskVisible?.(item.parentSlotId);
                }}
                onToggleLocked={(id) => {
                  if (item.kind === 'slot') onToggleSlotLocked(id);
                  else if (item.kind === 'graphic') onToggleOverlayLocked(id);
                  else if (item.kind === 'text') onToggleTextLocked?.(id);
                }}
                onBringToFront={onBringToFront}
                onSendToBack={onSendToBack}
                onBringForward={onBringForward}
                onSendBackward={onSendBackward}
                onDelete={onDeleteLayer ? (id) => {
                  if (item.kind === 'mask') onDeleteLayer(item.parentSlotId, 'mask');
                  else if (item.kind === 'graphic') onDeleteLayer(id, 'graphic');
                  else if (item.kind === 'text') onDeleteLayer(id, 'text');
                  else onDeleteLayer(id, 'slot');
                } : undefined}
                onAddMask={onAddMask}
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
              />
            );
          })}
        </div>
      </ScrollArea.Autosize>
    </Stack>
  );
}

setMullionDebugDisplayName(LayerPanel, 'LayoutBuilder:LayerPanel');
