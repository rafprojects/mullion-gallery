import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  IconChevronDown,
  IconDeviceFloppy,
  IconDownload,
  IconUpload,
  IconX,
  IconArrowBackUp,
  IconArrowForwardUp,
  IconCopy,
  IconTrash,
  IconHistory,
  IconGrid4x4,
  IconRefresh,
  IconArrowsMinimize,
  IconSeparatorVertical,
  IconSeparatorHorizontal,
  IconLayoutAlignLeft,
  IconLayoutDistributeHorizontal,
} from '@tabler/icons-react';
import type { DockviewApi } from 'dockview';
import type { LayoutScope } from '@/hooks/useBuilderWorkspacePrefs';
import { uiRem, Group, Button, Menu, Divider } from '@/ui';
import { SIDE_PANELS, addSidePanel, type SidePanel } from './dockPanels';
import type { ArrangeSlots } from './arrangeSlots';
import { AlignItems, DistributeItems } from './ArrangeMenuItems';


const PANEL_LABELS: Record<SidePanel, string> = {
  layers: 'Layers',
  media: 'Media & Assets',
  properties: 'Properties',
};

export interface LayoutBuilderMenuBarProps {
  // builder state
  canUndo: boolean;
  canRedo: boolean;
  hasSelection: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onOpenHistory: () => void;
  onOpenGridGenerator: () => void;
  // file actions
  onExport: () => void;
  onImport: () => void;
  onSave: () => void;
  onClose: () => void;
  // view prefs
  showGrid: boolean;
  setShowGrid: (v: boolean) => void;
  showRulers: boolean;
  setShowRulers: (v: boolean) => void;
  showMeasurements: boolean;
  setShowMeasurements: (v: boolean) => void;
  centerOnNewSlot: boolean;
  setCenterOnNewSlot: (v: boolean) => void;
  showSlotIndices: boolean;
  setShowSlotIndices: (v: boolean) => void;
  // dockview
  dockApiRef: React.RefObject<DockviewApi | null>;
  templateId: string;
  rootId: string;
  // options
  layoutScope: LayoutScope;
  setLayoutScope: (scope: LayoutScope) => void;
  // guides (P59-F)
  guideCount: number;
  onClearGuides: () => void;
  onAddGuide: (axis: 'x' | 'y') => void;
  /** [P81-B] Fit … to canvas, named for what it moves (part 3c). */
  fitSlots: { label: string; run: () => void; disabled: boolean };
  /** [P81-B] Align and distribute, from the Layers panel (designer, 2026-11-05). */
  arrange: ArrangeSlots;
}

// [P81-B] Neutral triggers: Save is the header's one primary (designer, 2026-11-03, the builder pass §4.8).
function MenuButton({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Menu>
      <Menu.Trigger render={<Button variant="subtle" tone="default"
          size="xs" compact
          rightSection={<IconChevronDown size={10} />}
          style={{ fontWeight: 500, fontSize: 12, letterSpacing: 0 }} />}>
          {label}
        </Menu.Trigger>
      <Menu.Content width={220} side="bottom" align="start">{children}</Menu.Content>
    </Menu>
  );
}

export function LayoutBuilderMenuBar({
  canUndo, canRedo, hasSelection,
  onUndo, onRedo, onDuplicate, onDelete, onOpenHistory, onOpenGridGenerator,
  onExport, onImport, onSave, onClose,
  showGrid, setShowGrid,
  showRulers, setShowRulers,
  showMeasurements, setShowMeasurements,
  centerOnNewSlot, setCenterOnNewSlot,
  showSlotIndices, setShowSlotIndices,
  dockApiRef, templateId, rootId,
  layoutScope, setLayoutScope,
  guideCount, onClearGuides, onAddGuide, fitSlots, arrange,
}: LayoutBuilderMenuBarProps) {
  const { t } = useTranslation('mullion');
  const panelTitle = useCallback((id: SidePanel) => t(`lb_menu_panel_${id}`, PANEL_LABELS[id]), [t]);
  // Track which side panels are open — queried from dockview on each menu open.
  const [openPanels, setOpenPanels] = useState<Set<SidePanel>>(new Set(SIDE_PANELS));

  const refreshPanelState = useCallback(() => {
    const api = dockApiRef.current;
    if (!api) return;
    setOpenPanels(new Set(SIDE_PANELS.filter((id) => !!api.getPanel(id))));
  }, [dockApiRef]);

  const togglePanel = useCallback((id: SidePanel) => {
    const api = dockApiRef.current;
    if (!api) return;
    const panel = api.getPanel(id);
    if (panel) {
      panel.api.close();
      setOpenPanels((prev) => { const next = new Set(prev); next.delete(id); return next; });
    } else {
      addSidePanel(api, id, panelTitle(id));
      setOpenPanels((prev) => new Set([...prev, id]));
    }
  }, [dockApiRef, panelTitle]);

  const handleResetLayout = useCallback(() => {
    const api = dockApiRef.current;
    if (!api) return;
    // Clear persisted layout for the active scope.
    const key = layoutScope === 'per-template' && templateId
      ? `mullion_builder_${rootId}_template_${templateId}_layout`
      : `mullion_builder_${rootId}_layout`;
    try { localStorage.removeItem(key); } catch { /* ignore */ }
    // Remove all panels and restore defaults.
    for (const id of SIDE_PANELS) {
      try { api.getPanel(id)?.api.close(); } catch { /* ignore */ }
    }
    try { api.getPanel('canvas')?.api.close(); } catch { /* ignore */ }
    const layersPanel = api.addPanel({ id: 'layers', component: 'layers', title: panelTitle('layers') });
    api.addPanel({ id: 'media', component: 'media', title: panelTitle('media'), position: { direction: 'within', referencePanel: layersPanel } });
    const canvasPanel = api.addPanel({ id: 'canvas', component: 'canvas', tabComponent: 'canvas', title: t('lb_menu_panel_canvas', 'Canvas'), position: { direction: 'right', referencePanel: layersPanel } });
    api.addPanel({ id: 'properties', component: 'properties', title: panelTitle('properties'), position: { direction: 'right', referencePanel: canvasPanel } });
    setOpenPanels(new Set(SIDE_PANELS));
  }, [dockApiRef, layoutScope, rootId, templateId, panelTitle, t]);

  return (
    <Group gap="4xs" wrap="nowrap">
      {/* ── File ── */}
      <MenuButton label={t('lb_menu_file', 'File')}>
        <Menu.Item leftSection={<IconDeviceFloppy size={14} />} onClick={onSave}>
          {t('lb_menu_save', 'Save')}
        </Menu.Item>
        <Menu.Divider />
        <Menu.Item leftSection={<IconDownload size={14} />} onClick={onExport}>
          {t('lb_menu_export', 'Export template…')}
        </Menu.Item>
        <Menu.Item leftSection={<IconUpload size={14} />} onClick={onImport}>
          {t('lb_menu_import', 'Import from file…')}
        </Menu.Item>
        <Menu.Divider />
        <Menu.Item leftSection={<IconX size={14} />} onClick={onClose}>
          {t('lb_menu_close', 'Close editor')}
        </Menu.Item>
      </MenuButton>

      {/* ── Edit ── */}
      <MenuButton label={t('lb_menu_edit', 'Edit')}>
        <Menu.Item leftSection={<IconArrowBackUp size={14} />} onClick={onUndo} disabled={!canUndo}>
          {t('lb_menu_undo', 'Undo')}
        </Menu.Item>
        <Menu.Item leftSection={<IconArrowForwardUp size={14} />} onClick={onRedo} disabled={!canRedo}>
          {t('lb_menu_redo', 'Redo')}
        </Menu.Item>
        <Menu.Divider />
        <Menu.Item leftSection={<IconCopy size={14} />} onClick={onDuplicate} disabled={!hasSelection}>
          {t('lb_menu_duplicate', 'Duplicate')}
        </Menu.Item>
        {/* [P81-B] Neutral by rule 22: Undo restores the slots, and the guides below. */}
        <Menu.Item leftSection={<IconTrash size={14} />} onClick={onDelete} disabled={!hasSelection}>
          {t('lb_menu_delete', 'Delete')}
        </Menu.Item>
        <Menu.Divider />
        {/* [P81-B] Fit … to canvas moves slots, so it is an arrange action, named for what it moves (part 3c). Align
            and distribute joined it from the Layers panel; Distribute opens with two, to say it needs three. */}
        <Menu.Group label={t('lb_menu_arrange', 'Arrange')}>
          <Menu.Submenu label={t('lb_menu_align', 'Align')} leftSection={<IconLayoutAlignLeft size={14} />}
            disabled={!arrange.canAlign} width={220}>
            <AlignItems arrange={arrange} />
          </Menu.Submenu>
          <Menu.Submenu label={t('lb_menu_distribute', 'Distribute')} leftSection={<IconLayoutDistributeHorizontal size={14} />}
            disabled={!arrange.canAlign} width={260}>
            <DistributeItems arrange={arrange} />
          </Menu.Submenu>
          <Menu.Item leftSection={<IconArrowsMinimize size={14} />} onClick={fitSlots.run} disabled={fitSlots.disabled}>
            {fitSlots.label}
          </Menu.Item>
        </Menu.Group>
        <Menu.Divider />
        <Menu.Item leftSection={<IconGrid4x4 size={14} />} onClick={onOpenGridGenerator}>
          {t('lb_menu_gen_grid', 'Generate grid…')}
        </Menu.Item>
        <Menu.Divider />
        <Menu.Item leftSection={<IconHistory size={14} />} onClick={onOpenHistory}>
          {t('lb_menu_history', 'History…')}
        </Menu.Item>
      </MenuButton>

      {/* ── View ── */}
      <Menu onChange={(opened) => { if (opened) (refreshPanelState)(); }}>
        <Menu.Trigger render={<Button variant="subtle" tone="default"
            size="xs" compact
            rightSection={<IconChevronDown size={10} />}
            style={{ fontWeight: 500, fontSize: 12, letterSpacing: 0 }} />}>
            {t('lb_menu_view', 'View')}
          </Menu.Trigger>
        <Menu.Content width={220} side="bottom" align="start">
          {/* [P81-B] Checkable items, which report their state; a check drawn into a plain item said nothing. The
              footer's view switches and guide buttons moved here (part 3c). */}
          <Menu.Group label={t('lb_menu_panels', 'Panels')}>
            {SIDE_PANELS.map((id) => (
              <Menu.CheckboxItem key={id} checked={openPanels.has(id)} onCheckedChange={() => togglePanel(id)} closeOnClick>
                {panelTitle(id)}
              </Menu.CheckboxItem>
            ))}
          </Menu.Group>
          <Menu.Divider />
          <Menu.Group label={t('lb_menu_canvas', 'Canvas')}>
            <Menu.CheckboxItem checked={showGrid} onCheckedChange={setShowGrid} closeOnClick>
              {t('lb_menu_show_grid', 'Show grid')}
            </Menu.CheckboxItem>
            <Menu.CheckboxItem checked={showRulers} onCheckedChange={setShowRulers} closeOnClick>
              {t('lb_menu_show_rulers', 'Show rulers')}
            </Menu.CheckboxItem>
            <Menu.CheckboxItem checked={showMeasurements} onCheckedChange={setShowMeasurements} closeOnClick>
              {t('lb_menu_show_meas', 'Show measurements')}
            </Menu.CheckboxItem>
            <Menu.CheckboxItem checked={showSlotIndices} onCheckedChange={setShowSlotIndices} closeOnClick>
              {t('lb_menu_show_indices', 'Show layer numbers')}
            </Menu.CheckboxItem>
          </Menu.Group>
          <Menu.Divider />
          <Menu.Group label={t('lb_menu_guides', 'Guides')}>
            <Menu.Item leftSection={<IconSeparatorVertical size={14} />} onClick={() => onAddGuide('x')}>
              {t('lb_canvas_add_vguide', 'Add vertical guide')}
            </Menu.Item>
            <Menu.Item leftSection={<IconSeparatorHorizontal size={14} />} onClick={() => onAddGuide('y')}>
              {t('lb_canvas_add_hguide', 'Add horizontal guide')}
            </Menu.Item>
            <Menu.Item leftSection={<IconTrash size={14} />} onClick={onClearGuides} disabled={guideCount === 0}>
              {t('lb_menu_clear_guides', 'Clear guides')}
            </Menu.Item>
          </Menu.Group>
          <Menu.Divider />
          <Menu.Item leftSection={<IconRefresh size={14} />} onClick={handleResetLayout}>
            {t('lb_menu_reset_layout', 'Reset layout')}
          </Menu.Item>
        </Menu.Content>
      </Menu>

      {/* ── Options ── */}
      <MenuButton label={t('lb_menu_options', 'Options')}>
        {/* [P81-B] One of two, so a radio group that reports which. */}
        <Menu.RadioGroup
          label={t('lb_menu_workspace', 'Layout workspace')}
          value={layoutScope}
          onChange={(v) => setLayoutScope(v as LayoutScope)}
        >
          <Menu.RadioItem value="global" closeOnClick>{t('lb_menu_scope_global', 'Shared across all templates')}</Menu.RadioItem>
          <Menu.RadioItem value="per-template" closeOnClick>{t('lb_menu_scope_per', 'Save per template')}</Menu.RadioItem>
        </Menu.RadioGroup>
        <Menu.Divider />
        {/* [P81-I] I19: adding a slot no longer zooms; this centres it instead, for those who want it (the user, 2026-11-30). */}
        <Menu.CheckboxItem checked={centerOnNewSlot} onCheckedChange={setCenterOnNewSlot} closeOnClick>
          {t('lb_menu_center_new_layer', 'Center on new layer')}
        </Menu.CheckboxItem>
      </MenuButton>

      <Divider orientation="vertical" style={{ marginInline: uiRem(0.25) }} />
    </Group>
  );
}
