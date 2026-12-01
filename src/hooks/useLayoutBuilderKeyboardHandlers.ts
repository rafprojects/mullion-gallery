import { useCallback, useEffect } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { buildGroupMap, collectDescendantSlotIds } from '@mullion/shared-utils';
import i18n from '@/i18n';
import type { UseLayoutBuilderReturn } from './useLayoutBuilderState';

// [P72-A] Module-level binding so a11y announcements are localizable outside JSX.
const t = i18n.t.bind(i18n);

/** Where typing belongs to the field, not the builder. */
const EDITABLE = 'input, textarea, select, [contenteditable=""], [contenteditable="true"]';
/** Widgets that own the arrow keys themselves, so an arrow there is not a nudge. */
const ARROW_WIDGETS =
  '[role="listbox"], [role="menu"], [role="menubar"], [role="radiogroup"], [role="slider"], [role="spinbutton"], [role="tablist"], [role="tree"], [role="grid"], [role="treegrid"], [role="combobox"]';

/**
 * The element a key press really came from. Past a shadow root the event's
 * `target` is retargeted to the host, so a check on `target` misses a field
 * inside one; the builder now renders in the overlay root, a shadow root (P81-A).
 */
function keyOrigin(e: KeyboardEvent): Element | null {
  const first = e.composedPath()[0];
  return first instanceof Element ? first : e.target instanceof Element ? e.target : null;
}

export function useLayoutBuilderKeyboardHandlers({
  opened,
  builder,
  announce,
  handleClose,
  handleDeleteSelected,
  handleDuplicateSelected,
  handleSave,
  clearNonSlotSelection,
  hasNonSlotSelection,
  setBuilderShortcutsOpen,
  scope,
}: {
  opened: boolean;
  builder: UseLayoutBuilderReturn;
  announce: (msg: string) => void;
  handleClose: () => void;
  handleDeleteSelected: () => void;
  handleDuplicateSelected: () => void;
  handleSave: () => Promise<boolean>;
  /** Clears every selection kept beside the slots' (P81-K). */
  clearNonSlotSelection: () => void;
  /** Whether a graphic, the background, a mask, a text layer or a guide is selected (P81-K). */
  hasNonSlotSelection: boolean;
  setBuilderShortcutsOpen: Dispatch<SetStateAction<boolean>>;
  /**
   * An element inside the builder's dialog, held in state so the listener moves
   * once it mounts. The listener goes on that dialog
   * rather than on `document`, because the framework dialog stops the keys it
   * handles itself (Escape, the arrows) before they reach the document (P81-A).
   */
  scope?: HTMLElement | null | undefined;
}) {
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // Typing in a field is the field's, wherever the field is (P80 follow-on, P81-A).
      const origin = keyOrigin(e);
      // [P81-B] With Shift or Caps Lock a browser reports the capital, so Ctrl+Shift+Z arrived as "Z" and never redid.
      // Letters compare in lower case; Shift's bracket shortcuts match "}" and "{", or the bracket keys themselves.
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (origin?.closest(EDITABLE) || (origin instanceof HTMLElement && origin.isContentEditable)) return;
      if (e.key.startsWith('Arrow') && origin?.closest(ARROW_WIDGETS)) return;
      // [P81-B] A plain key in an open menu is the menu's (its typeahead, or Delete or Escape meant for it): N in Edit
      // added a slot. So is one on an open popup's button, where a click can leave focus. Control and Command still reach.
      if (!e.ctrlKey && !e.metaKey && origin?.closest('[role="menu"], [aria-haspopup][aria-expanded="true"]')) return;
      // [P81-B] Delete on a focused guide removes the guide, not the selected slots (designer, 2026-11-05).
      if ((e.key === 'Delete' || e.key === 'Backspace') && origin?.closest('[data-lb-guide]')) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        handleDeleteSelected();
        e.preventDefault();
      }
      if ((e.metaKey || e.ctrlKey) && key === 'z' && !e.shiftKey) {
        builder.undo();
        e.preventDefault();
      }
      if ((e.metaKey || e.ctrlKey) && key === 'z' && e.shiftKey) {
        builder.redo();
        e.preventDefault();
      }
      if ((e.metaKey || e.ctrlKey) && key === 'd') {
        handleDuplicateSelected();
        e.preventDefault();
      }
      // Clipboard (P58-A): copy/paste through an in-memory app clipboard.
      if ((e.metaKey || e.ctrlKey) && key === 'c' && !e.shiftKey && !builder.isPreview) {
        const n = builder.copySlots([...builder.selectedSlotIds]);
        if (n > 0) announce(t('lbkbd_copied', 'Copied {{count}} layer', { count: n }));
        e.preventDefault();
      }
      if ((e.metaKey || e.ctrlKey) && key === 'v' && !e.shiftKey && !builder.isPreview) {
        const pastedIds = builder.pasteSlots();
        if (pastedIds.length > 0) {
          clearNonSlotSelection();
          announce(t('lbkbd_pasted', 'Pasted {{count}} layer', { count: pastedIds.length }));
        }
        e.preventDefault();
      }
      // Group / wrap-in-group / select-in-group (P30-G)
      if ((e.metaKey || e.ctrlKey) && key === 'g' && !e.shiftKey) {
        const ids = [...builder.selectedSlotIds];
        const groups = builder.template.groups ?? [];
        const groupMap = buildGroupMap(groups);

        // P30-G: detect if selection is exactly one complete group's descendants
        const fullySelectedGroup = groups.find((g) => {
          const descIds = collectDescendantSlotIds(g.id, groupMap);
          return (
            descIds.length > 0 &&
            descIds.length === builder.selectedSlotIds.size &&
            descIds.every((id) => builder.selectedSlotIds.has(id))
          );
        });

        if (fullySelectedGroup) {
          // Wrap the full group in a new parent group
          const newId = builder.wrapInGroup([fullySelectedGroup.id]);
          builder.selectGroup(newId);
          announce(t('lbkbd_group_wrapped', 'Group wrapped in parent group'));
        } else {
          const touchedGroup = groups.find((g) =>
            g.memberIds.some((id) => builder.selectedSlotIds.has(id))
          );
          if (touchedGroup) {
            // Any selected slot belongs to a group — expand selection to all descendants.
            builder.selectGroup(touchedGroup.id);
            announce(t('lbkbd_group_selected', 'Group selected'));
          } else if (ids.length >= 2) {
            builder.createGroup(ids);
            announce(t('lb_mod_group_created', 'Group created ({{count}} layer)', { count: ids.length }));
          }
        }
        e.preventDefault();
      }
      if ((e.metaKey || e.ctrlKey) && key === 'g' && e.shiftKey) {
        const groups = builder.template.groups ?? [];
        const selectedIds = builder.selectedSlotIds;
        if (groups.length > 0 && selectedIds.size > 0) {
          const shiftGGroupMap = buildGroupMap(groups);
          // P30-G fix: match by full descendant set, fall back to member overlap
          const targetGroup =
            groups.find((g) => {
              const descIds = collectDescendantSlotIds(g.id, shiftGGroupMap);
              return (
                descIds.length > 0 &&
                descIds.length === selectedIds.size &&
                descIds.every((id) => selectedIds.has(id))
              );
            }) ?? groups.find((g) => g.memberIds.some((id) => selectedIds.has(id)));
          if (targetGroup) {
            builder.dissolveGroup(targetGroup.id);
            announce(t('lb_mod_ungrouped', 'Ungrouped'));
          }
        }
        e.preventDefault();
      }
      // [P81-B] An Escape on an open menu's or popover's trigger is that popup's to close; reaching here, it closed
      // the whole builder when nothing was selected.
      if (e.key === 'Escape' && origin?.closest('[aria-expanded="true"]')) return;
      if (e.key === 'Escape') {
        // [P81-K] Any selection counts, not only the slots': with a text layer alone selected, Escape closed the builder.
        if (builder.selectedSlotIds.size > 0 || hasNonSlotSelection) {
          // Something is selected — deselect and absorb the event so the
          // Modal's own Escape-to-close handler does not fire.
          builder.clearSelection();
          clearNonSlotSelection();
          e.preventDefault();
          e.stopPropagation();
        } else {
          // Nothing selected — treat Escape as a modal close.
          handleClose();
        }
      }

      if ((e.metaKey || e.ctrlKey) && key === 's') {
        e.preventDefault();
        void handleSave();
      }

      if (e.key === '?') {
        setBuilderShortcutsOpen(true);
      }

      if (key === 'n' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !builder.isPreview) {
        const id = builder.addSlot();
        builder.selectSlot(id);
        clearNonSlotSelection();
        announce(t('lbkbd_new_slot', 'New layer added'));
        e.preventDefault();
      }

      // Z-index shortcuts (P15-G): ] = forward, [ = backward, Shift+] = front, Shift+[ = back
      const ids = Array.from(builder.selectedSlotIds);
      if (ids.length > 0) {
        if (e.shiftKey && (e.key === '}' || e.code === 'BracketRight')) {
          builder.bringToFront(ids);
          announce(t('lbkbd_brought_front', 'Brought to front'));
          e.preventDefault();
        } else if (e.key === ']') {
          builder.bringForward(ids);
          announce(t('lb_mod_ann_brought_forward', 'Brought forward'));
          e.preventDefault();
        } else if (e.shiftKey && (e.key === '{' || e.code === 'BracketLeft')) {
          builder.sendToBack(ids);
          announce(t('lbkbd_sent_back', 'Sent to back'));
          e.preventDefault();
        } else if (e.key === '[') {
          builder.sendBackward(ids);
          announce(t('lb_mod_ann_sent_backward', 'Sent backward'));
          e.preventDefault();
        }
      }

      // Arrow keys: nudge selected slots.
      // P58-A: Alt = fine (0.1%), Shift = large (10%), plain = 1% (Figma/Sketch convention).
      const step = e.altKey ? 0.1 : e.shiftKey ? 10 : 1;
      if (ids.length > 0) {
        if (e.key === 'ArrowLeft') {
          builder.nudgeSlots(ids, -step, 0);
          e.preventDefault();
        }
        if (e.key === 'ArrowRight') {
          builder.nudgeSlots(ids, step, 0);
          e.preventDefault();
        }
        if (e.key === 'ArrowUp') {
          builder.nudgeSlots(ids, 0, -step);
          e.preventDefault();
        }
        if (e.key === 'ArrowDown') {
          builder.nudgeSlots(ids, 0, step);
          e.preventDefault();
        }
      }
    },
    [announce, builder, handleClose, handleDeleteSelected, handleDuplicateSelected, handleSave, clearNonSlotSelection, hasNonSlotSelection, setBuilderShortcutsOpen],
  );

  // Attach/detach the listener whenever the modal opens/closes: on the builder's dialog when there
  // is one, so keys the dialog stops still arrive, and on the document otherwise.
  useEffect(() => {
    if (!opened) return;
    const target: EventTarget = scope?.closest('[role="dialog"]') ?? scope ?? document;
    const listener = handleKeyDown as EventListener;
    target.addEventListener('keydown', listener);
    return () => target.removeEventListener('keydown', listener);
  }, [opened, handleKeyDown, scope]);
}
