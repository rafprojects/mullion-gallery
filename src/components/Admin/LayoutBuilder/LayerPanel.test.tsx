import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@/test/test-utils';
import { LayerPanel, type LayerPanelProps } from './LayerPanel';
import { MissingMediaContext } from './missingMedia';

// ── Fixtures ──────────────────────────────────────────────────────────────────

// Cast to LayoutTemplate to keep the fixture minimal — tests only exercise
// layer-panel logic, not slot/overlay rendering details.
const template = {
  id: 'tpl-1',
  name: 'Test',
  schemaVersion: 1,
  canvasAspectRatio: 1,
  canvasMinWidth: 200,
  canvasMaxWidth: 0,
  backgroundColor: '#000',
  createdAt: '',
  updatedAt: '',
  tags: [],
  slots: [
    {
      id: 'slot-1',
      x: 0, y: 0, width: 100, height: 100, zIndex: 2,
      shape: 'rectangle' as const,
      borderRadius: 0, borderWidth: 0, borderColor: '#fff',
      objectFit: 'cover' as const, objectPosition: '50% 50%',
      clickAction: 'lightbox' as const, hoverEffect: 'none' as const,
    },
    {
      id: 'slot-2',
      x: 0, y: 0, width: 100, height: 100, zIndex: 1,
      shape: 'rectangle' as const,
      borderRadius: 0, borderWidth: 0, borderColor: '#fff',
      objectFit: 'cover' as const, objectPosition: '50% 50%',
      clickAction: 'lightbox' as const, hoverEffect: 'none' as const,
    },
  ],
  overlays: [
    {
      id: 'overlay-1',
      imageUrl: '',
      x: 0, y: 0, width: 50, height: 50, zIndex: 3,
      opacity: 1, pointerEvents: false,
    },
  ],
} satisfies import('@/types').LayoutTemplate;

function makeProps(overrides: Partial<LayerPanelProps> = {}): LayerPanelProps {
  return {
    template,
    selectedSlotIds: new Set<string>(),
    selectedOverlayId: null,
    isBackgroundSelected: false,
    onSelectSlot: vi.fn(),
    onSelectOverlay: vi.fn(),
    onSelectBackground: vi.fn(),
    onRenameSlot: vi.fn(),
    onRenameOverlay: vi.fn(),
    onToggleSlotVisible: vi.fn(),
    onToggleOverlayVisible: vi.fn(),
    onToggleSlotLocked: vi.fn(),
    onToggleOverlayLocked: vi.fn(),
    onReorderLayers: vi.fn(),
    onBringToFront: vi.fn(),
    onSendToBack: vi.fn(),
    onBringForward: vi.fn(),
    onSendBackward: vi.fn(),
    ...overrides,
  };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

/** A layer's row in the treegrid, by its id. */
function row(id: string) {
  return document.querySelector<HTMLElement>(`[role="row"][data-layer-id="${id}"]`)!;
}

/** The row holding the list's one tab stop. */
function tabStop() {
  const stops = [...document.querySelectorAll<HTMLElement>('[role="treegrid"] [tabindex="0"]')];
  expect(stops, 'one tab stop in the list').toHaveLength(1);
  return stops[0]!;
}

// ── Rendering tests ───────────────────────────────────────────────────────────

describe('LayerPanel', () => {
  it('renders all layers including background', () => {
    render(<LayerPanel {...makeProps()} />);
    expect(screen.getByText('Graphic Layer 1')).toBeInTheDocument();
    expect(screen.getByText('Media Layer 1')).toBeInTheDocument();
    expect(screen.getByText('Media Layer 2')).toBeInTheDocument();
    expect(screen.getByText('Background')).toBeInTheDocument();
  });

  it('renders the section header', () => {
    render(<LayerPanel {...makeProps()} />);
    expect(screen.getByText('Layers')).toBeInTheDocument();
  });

  it('honors persisted collapsed groups on first render', async () => {
    const groupedTemplate = {
      ...template,
      groups: [{ id: 'group-1', name: 'Grouped', memberIds: ['slot-1'], collapsed: true }],
    } satisfies import('@/types').LayoutTemplate;

    render(<LayerPanel {...makeProps({ template: groupedTemplate })} />);

    expect(screen.getByText('Grouped')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText('Media Layer 1')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Media Layer 2')).toBeInTheDocument();
  });

  // [P81-B] The layer rows are a treegrid with one tab stop: the arrow keys move focus, Enter selects, and the
  // selected rows are reported (the frame batch, part 3d). The arrows used to select as they moved.
  it('is one treegrid named Layers, its tab stop on the selected row', () => {
    render(<LayerPanel {...makeProps({ selectedSlotIds: new Set(['slot-2']) })} />);
    const tree = screen.getByRole('treegrid', { name: 'Layers' });
    expect(tree).toHaveAttribute('aria-multiselectable', 'true');
    expect(tabStop()).toBe(row('slot-2'));
    expect(row('slot-2')).toHaveAttribute('aria-selected', 'true');
    expect(row('slot-1')).toHaveAttribute('aria-selected', 'false');
    for (const button of tree.querySelectorAll('button')) expect(button).toHaveAttribute('tabindex', '-1');
  });

  it('puts the tab stop on the first row when nothing is selected', () => {
    render(<LayerPanel {...makeProps()} />);
    expect(tabStop()).toBe(row('overlay-1'));
  });

  it('moves focus with the arrows, Home and End, without selecting', () => {
    const props = makeProps();
    render(<LayerPanel {...props} />);
    row('overlay-1').focus();
    fireEvent.keyDown(row('overlay-1'), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(row('slot-1'));
    expect(tabStop()).toBe(row('slot-1'));
    fireEvent.keyDown(row('slot-1'), { key: 'End' });
    expect(document.activeElement).toBe(row('background'));
    fireEvent.keyDown(row('background'), { key: 'ArrowDown' });
    expect(document.activeElement, 'stays on the last row').toBe(row('background'));
    fireEvent.keyDown(row('background'), { key: 'Home' });
    expect(document.activeElement).toBe(row('overlay-1'));
    fireEvent.keyDown(row('overlay-1'), { key: 'ArrowUp' });
    expect(document.activeElement).toBe(row('overlay-1'));
    expect(props.onSelectSlot).not.toHaveBeenCalled();
    expect(props.onSelectOverlay).not.toHaveBeenCalled();
  });

  it('selects the focused row with Enter, adds a slot with Control, and ranges with Shift', () => {
    const props = makeProps({ onToggleSelectSlot: vi.fn(), onRangeSelectSlot: vi.fn() });
    render(<LayerPanel {...props} />);
    fireEvent.keyDown(row('slot-1'), { key: 'Enter' });
    expect(props.onSelectSlot).toHaveBeenCalledWith('slot-1');
    fireEvent.keyDown(row('slot-2'), { key: 'Enter', ctrlKey: true });
    expect(props.onToggleSelectSlot).toHaveBeenCalledWith('slot-2');
    fireEvent.keyDown(row('slot-2'), { key: 'Enter', shiftKey: true });
    expect(props.onRangeSelectSlot).toHaveBeenCalledWith('slot-2');
    fireEvent.keyDown(row('overlay-1'), { key: 'Enter' });
    expect(props.onSelectOverlay).toHaveBeenCalledWith('overlay-1');
    fireEvent.keyDown(row('background'), { key: 'Enter' });
    expect(props.onSelectBackground).toHaveBeenCalled();
  });

  it('moves into a row’s actions with the right arrow and back with the left', () => {
    render(<LayerPanel {...makeProps()} />);
    row('slot-1').focus();
    fireEvent.keyDown(row('slot-1'), { key: 'ArrowRight' });
    const hide = within(row('slot-1')).getByRole('button', { name: 'Hide layer' });
    expect(document.activeElement).toBe(hide);
    fireEvent.keyDown(hide, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(within(row('slot-1')).getByRole('button', { name: 'Lock layer' }));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' });
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(row('slot-1'));
    fireEvent.keyDown(row('slot-1'), { key: 'ArrowRight' });
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement, 'down from an action goes to the next row').toBe(row('slot-2'));
  });

  it('keeps Space, L, F and B on the focused row', () => {
    const props = makeProps();
    render(<LayerPanel {...props} />);
    fireEvent.keyDown(row('slot-1'), { key: ' ' });
    expect(props.onToggleSlotVisible).toHaveBeenCalledWith('slot-1');
    fireEvent.keyDown(row('overlay-1'), { key: 'l' });
    expect(props.onToggleOverlayLocked).toHaveBeenCalledWith('overlay-1');
    fireEvent.keyDown(row('slot-2'), { key: 'F' });
    expect(props.onBringToFront).toHaveBeenCalledWith('slot-2');
    fireEvent.keyDown(row('overlay-1'), { key: 'b' });
    expect(props.onSendToBack).toHaveBeenCalledWith('overlay-1');
    fireEvent.keyDown(row('background'), { key: ' ' });
    fireEvent.keyDown(row('background'), { key: 'f' });
    expect(props.onToggleSlotVisible).toHaveBeenCalledTimes(1);
    expect(props.onBringToFront).toHaveBeenCalledTimes(1);
  });

  it('renames the focused row with F2, and returns focus to it', () => {
    const props = makeProps();
    render(<LayerPanel {...props} />);
    row('slot-1').focus();
    fireEvent.keyDown(row('slot-1'), { key: 'F2' });
    const field = within(row('slot-1')).getByRole('textbox');
    fireEvent.change(field, { target: { value: 'Hero' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(props.onRenameSlot).toHaveBeenCalledWith('slot-1', 'Hero');
    expect(document.activeElement).toBe(row('slot-1'));
    expect(props.onSelectSlot, 'Enter in the field is not the row’s').not.toHaveBeenCalled();
  });

  it('names each row with its states', () => {
    const hiddenLocked = {
      ...template,
      slots: [{ ...template.slots[0]!, visible: false, locked: true }, template.slots[1]!],
    } satisfies import('@/types').LayoutTemplate;
    render(
      <MissingMediaContext.Provider value={{ slots: new Set(['slot-1']), report: vi.fn() }}>
        <LayerPanel {...makeProps({ template: hiddenLocked })} />
      </MissingMediaContext.Provider>,
    );
    expect(screen.getByRole('row', { name: 'Media Layer 1, Hidden, Locked, File not found' })).toBe(row('slot-1'));
    expect(screen.getByRole('row', { name: 'Media Layer 2' })).toBe(row('slot-2'));
  });

  // [P81-B] Designer, 2026-11-04: actions show on hover and focus, active states always, the delete is neutral.
  it('marks the active states to stay shown, and draws the delete neutral', () => {
    const hiddenLocked = {
      ...template,
      slots: [{ ...template.slots[0]!, visible: false, locked: true }, template.slots[1]!],
    } satisfies import('@/types').LayoutTemplate;
    render(<LayerPanel {...makeProps({ template: hiddenLocked, onDeleteLayer: vi.fn() })} />);
    const cell = (r: HTMLElement, name: string) => within(r).getByRole('button', { name }).closest('[role="gridcell"]')!;
    expect(cell(row('slot-1'), 'Show layer')).toHaveAttribute('data-active');
    expect(cell(row('slot-1'), 'Unlock layer')).toHaveAttribute('data-active');
    expect(cell(row('slot-2'), 'Hide layer')).not.toHaveAttribute('data-active');
    expect(cell(row('slot-2'), 'Lock layer')).not.toHaveAttribute('data-active');
    expect(within(row('slot-2')).getByRole('button', { name: 'Delete layer' })).toHaveAttribute('data-mullion-tone', 'default');
    for (const name of ['Show layer', 'Unlock layer']) {
      expect(within(row('slot-1')).getByRole('button', { name })).toHaveAttribute('data-mullion-tone', 'default');
    }
    for (const el of document.querySelectorAll<HTMLElement>('[role="treegrid"] [style]')) {
      expect(el.getAttribute('style')).not.toMatch(/mantine/);
    }
  });

  it('expands and collapses a group with the arrows, and goes to its parent from a child', async () => {
    const onToggleGroupCollapsed = vi.fn();
    const groupedTemplate = {
      ...template,
      groups: [{ id: 'group-1', name: 'Grouped', memberIds: ['slot-1'], collapsed: false }],
    } satisfies import('@/types').LayoutTemplate;
    render(<LayerPanel {...makeProps({ template: groupedTemplate, onToggleGroupCollapsed })} />);
    const group = screen.getByRole('row', { name: 'Grouped' });
    expect(group).toHaveAttribute('aria-expanded', 'true');
    expect(row('slot-1')).toHaveAttribute('aria-level', '2');

    row('slot-1').focus();
    fireEvent.keyDown(row('slot-1'), { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(group);
    fireEvent.keyDown(group, { key: 'ArrowLeft' });
    await waitFor(() => expect(group).toHaveAttribute('aria-expanded', 'false'));
    expect(onToggleGroupCollapsed).toHaveBeenCalledWith('group-1', true);
    expect(screen.queryByText('Media Layer 1')).not.toBeInTheDocument();
    fireEvent.keyDown(group, { key: 'ArrowRight' });
    await waitFor(() => expect(group).toHaveAttribute('aria-expanded', 'true'));
  });

  it('selects a group with Enter', () => {
    const onSelectGroup = vi.fn();
    const groupedTemplate = {
      ...template,
      groups: [{ id: 'group-1', name: 'Grouped', memberIds: ['slot-1'], collapsed: false }],
    } satisfies import('@/types').LayoutTemplate;
    render(<LayerPanel {...makeProps({ template: groupedTemplate, onSelectGroup })} />);
    fireEvent.keyDown(screen.getByRole('row', { name: 'Grouped' }), { key: 'Enter' });
    expect(onSelectGroup).toHaveBeenCalledWith('group-1');
  });

  // ── Drop triggers onReorderLayers ────────────────────────────────────────

  it('drop on a different row calls onReorderLayers', () => {
    const onReorderLayers = vi.fn();
    render(<LayerPanel {...makeProps({ onReorderLayers })} />);

    // Find the row containers by their drag-handle presence
    const rows = document.querySelectorAll<HTMLElement>('[draggable="true"]');
    // rows[0] → overlay-1 (highest z-index), rows[1] → slot-1
    const dragSource = rows[0];
    const dropTarget = rows[1];

    fireEvent.dragStart(dragSource, { dataTransfer: { setData: vi.fn(), effectAllowed: '' } });
    fireEvent.dragOver(dropTarget, { dataTransfer: { dropEffect: '' } });
    fireEvent.drop(dropTarget, { dataTransfer: {} });

    expect(onReorderLayers).toHaveBeenCalledWith('overlay-1', 'slot-1');
  });

  // ── P30-G: nested group tree rendering ───────────────────────────────────

  it('renders child group headers under their parent group', () => {
    const nestedTemplate = {
      ...template,
      slots: [
        ...template.slots,
        {
          id: 'slot-3',
          x: 0, y: 0, width: 10, height: 10, zIndex: 5,
          shape: 'rectangle' as const,
          borderRadius: 0, borderWidth: 0, borderColor: '#fff',
          objectFit: 'cover' as const, objectPosition: '50% 50%',
          clickAction: 'lightbox' as const, hoverEffect: 'none' as const,
        },
      ],
      groups: [
        {
          id: 'gParent',
          name: 'Parent Group',
          memberIds: [] as string[],
          childGroupIds: ['gChild'],
          parentGroupId: null as null,
          x: 0, y: 0, width: 100, height: 100,
        },
        {
          id: 'gChild',
          name: 'Child Group',
          memberIds: ['slot-3'],
          childGroupIds: [] as string[],
          parentGroupId: 'gParent' as string,
          x: 0, y: 0, width: 10, height: 10,
        },
      ],
    } satisfies import('@/types').LayoutTemplate;

    render(<LayerPanel {...makeProps({ template: nestedTemplate })} />);

    expect(screen.getByText('Parent Group')).toBeInTheDocument();
    expect(screen.getByText('Child Group')).toBeInTheDocument();
  });

  it('collapsing parent group hides child group and its member slots', async () => {
    const nestedTemplate = {
      ...template,
      slots: [
        ...template.slots,
        {
          id: 'slot-3',
          x: 0, y: 0, width: 10, height: 10, zIndex: 5,
          shape: 'rectangle' as const,
          borderRadius: 0, borderWidth: 0, borderColor: '#fff',
          objectFit: 'cover' as const, objectPosition: '50% 50%',
          clickAction: 'lightbox' as const, hoverEffect: 'none' as const,
          name: 'Slot Three',
        },
      ],
      groups: [
        {
          id: 'gParent',
          name: 'Parent Group',
          memberIds: [] as string[],
          childGroupIds: ['gChild'],
          parentGroupId: null as null,
          collapsed: false,
        },
        {
          id: 'gChild',
          name: 'Child Group',
          memberIds: ['slot-3'],
          childGroupIds: [] as string[],
          parentGroupId: 'gParent' as string,
        },
      ],
    } satisfies import('@/types').LayoutTemplate;

    render(<LayerPanel {...makeProps({ template: nestedTemplate })} />);

    // Initially visible
    expect(screen.getByText('Child Group')).toBeInTheDocument();
    expect(screen.getByText('Slot Three')).toBeInTheDocument();

    // Click the chevron on the parent group's row: a pointer target, as the arrow keys expand and collapse.
    fireEvent.click(screen.getByRole('row', { name: 'Parent Group' }).querySelector('[data-layer-chevron]')!);

    // Child group and its slot should now be hidden
    await waitFor(() => {
      expect(screen.queryByText('Child Group')).not.toBeInTheDocument();
      expect(screen.queryByText('Slot Three')).not.toBeInTheDocument();
    });
    // Parent group header itself should still be visible
    expect(screen.getByText('Parent Group')).toBeInTheDocument();
  });

  it('shows total descendant count (not just direct member count)', () => {
    // gParent has 0 direct members but 1 nested slot in gChild
    const nestedTemplate = {
      ...template,
      slots: [
        ...template.slots,
        {
          id: 'slot-3',
          x: 0, y: 0, width: 10, height: 10, zIndex: 5,
          shape: 'rectangle' as const,
          borderRadius: 0, borderWidth: 0, borderColor: '#fff',
          objectFit: 'cover' as const, objectPosition: '50% 50%',
          clickAction: 'lightbox' as const, hoverEffect: 'none' as const,
        },
      ],
      groups: [
        {
          id: 'gParent',
          name: 'Parent Group',
          memberIds: [] as string[],
          childGroupIds: ['gChild'],
          parentGroupId: null as null,
        },
        {
          id: 'gChild',
          name: 'Child Group',
          memberIds: ['slot-3'],
          childGroupIds: [] as string[],
          parentGroupId: 'gParent' as string,
        },
      ],
    } satisfies import('@/types').LayoutTemplate;

    render(<LayerPanel {...makeProps({ template: nestedTemplate })} />);

    // The Parent Group row should show "1" (one descendant slot), not "0"
    const parentHeader = screen.getByRole('row', { name: 'Parent Group' });
    expect(parentHeader).toBeInTheDocument();
    // The count badge should show "1"
    // Check the text content of the header includes "1"
    expect(parentHeader.textContent).toContain('1');
  });

  // ── P30-G: drag-reparent ─────────────────────────────────────────────────

  it('dropping a group onto another group calls onReparentGroup', () => {
    const onReparentGroup = vi.fn();
    const onReorderLayers = vi.fn();
    const twoGroupTemplate = {
      ...template,
      groups: [
        {
          id: 'gA',
          name: 'Group A',
          memberIds: ['slot-1'],
          childGroupIds: [] as string[],
          parentGroupId: null as null,
        },
        {
          id: 'gB',
          name: 'Group B',
          memberIds: ['slot-2'],
          childGroupIds: [] as string[],
          parentGroupId: null as null,
        },
      ],
    } satisfies import('@/types').LayoutTemplate;

    render(<LayerPanel {...makeProps({ template: twoGroupTemplate, onReparentGroup, onReorderLayers })} />);

    // Both group headers are draggable
    const groupRows = document.querySelectorAll<HTMLElement>('[draggable="true"][role="row"][aria-expanded]');
    expect(groupRows.length).toBeGreaterThanOrEqual(2);

    const dragSource = groupRows[0]; // gA or gB depending on z-order
    const dropTarget = groupRows[1];

    fireEvent.dragStart(dragSource, { dataTransfer: { setData: vi.fn(), effectAllowed: '' } });
    fireEvent.dragOver(dropTarget, { dataTransfer: { dropEffect: '' } });
    fireEvent.drop(dropTarget, { dataTransfer: {} });

    expect(onReparentGroup).toHaveBeenCalledTimes(1);
    expect(onReorderLayers).not.toHaveBeenCalled();
  });

  // ── P30-G: isGroupSelected uses descendant slots ──────────────────────────

  it('group row is selected when all descendant slots are selected', () => {
    const nestedTemplate = {
      ...template,
      slots: [
        ...template.slots,
        {
          id: 'slot-3',
          x: 0, y: 0, width: 10, height: 10, zIndex: 5,
          shape: 'rectangle' as const,
          borderRadius: 0, borderWidth: 0, borderColor: '#fff',
          objectFit: 'cover' as const, objectPosition: '50% 50%',
          clickAction: 'lightbox' as const, hoverEffect: 'none' as const,
        },
      ],
      groups: [
        {
          id: 'gParent',
          name: 'Parent Group',
          memberIds: [] as string[],
          childGroupIds: ['gChild'],
          parentGroupId: null as null,
        },
        {
          id: 'gChild',
          name: 'Child Group',
          memberIds: ['slot-3'],
          childGroupIds: [] as string[],
          parentGroupId: 'gParent' as string,
        },
      ],
    } satisfies import('@/types').LayoutTemplate;

    // Select the descendant slot (slot-3) — parent group should show selected state
    const { container } = render(
      <LayerPanel
        {...makeProps({
          template: nestedTemplate,
          selectedSlotIds: new Set(['slot-3']),
        })}
      />,
    );

    // [P81-B] Reported as selected, and drawn with the rail by its attribute rather than Mantine's blue ground.
    expect(within(container).getByRole('row', { name: 'Parent Group' })).toHaveAttribute('aria-selected', 'true');
  });

  // ── P57-D: filterText ─────────────────────────────────────────────────────

  it('filterText narrows the list to matching layers', () => {
    const namedTemplate = {
      ...template,
      slots: [
        { ...template.slots[0]!, name: 'Hero Image' },
        { ...template.slots[1]!, name: 'Thumb Image' },
      ],
    } satisfies import('@/types').LayoutTemplate;

    render(<LayerPanel {...makeProps({ template: namedTemplate, filterText: 'hero' })} />);
    expect(screen.getByText('Hero Image')).toBeInTheDocument();
    expect(screen.queryByText('Thumb Image')).not.toBeInTheDocument();
    expect(screen.queryByText('Graphic Layer 1')).not.toBeInTheDocument();
    expect(screen.queryByText('Background')).not.toBeInTheDocument();
  });

  it('filterText with no match renders an empty list without crashing', () => {
    render(<LayerPanel {...makeProps({ filterText: 'zzznomatch' })} />);
    expect(screen.queryByText('Media Layer 1')).not.toBeInTheDocument();
    expect(screen.queryByText('Graphic Layer 1')).not.toBeInTheDocument();
    expect(screen.queryByText('Background')).not.toBeInTheDocument();
  });

  it('clearing filterText restores the full list', () => {
    const { rerender } = render(<LayerPanel {...makeProps({ filterText: 'zzznomatch' })} />);
    expect(screen.queryByText('Media Layer 1')).not.toBeInTheDocument();

    rerender(<LayerPanel {...makeProps({ filterText: '' })} />);
    expect(screen.getByText('Media Layer 1')).toBeInTheDocument();
    expect(screen.getByText('Media Layer 2')).toBeInTheDocument();
    expect(screen.getByText('Graphic Layer 1')).toBeInTheDocument();
  });

  it('filterText keeps ancestor groups of matched slots visible', () => {
    const groupedTemplate = {
      ...template,
      slots: [
        { ...template.slots[0]!, name: 'Slot Alpha' },
        { ...template.slots[1]!, name: 'Slot Beta' },
      ],
      groups: [
        {
          id: 'g1',
          name: 'My Group',
          memberIds: ['slot-1'],
          childGroupIds: [] as string[],
          parentGroupId: null as null,
        },
      ],
    } satisfies import('@/types').LayoutTemplate;

    render(<LayerPanel {...makeProps({ template: groupedTemplate, filterText: 'alpha' })} />);
    // 'My Group' is ancestor of slot-1 ('Slot Alpha') → stays visible
    expect(screen.getByText('My Group')).toBeInTheDocument();
    expect(screen.getByText('Slot Alpha')).toBeInTheDocument();
    // 'Slot Beta' is not in the group and doesn't match → hidden
    expect(screen.queryByText('Slot Beta')).not.toBeInTheDocument();
  });
});

// [P81-B] Designer, 2026-11-04 (`designer-signoff-builder-canvas-followups-2026-11-04.md`): slots overlap, so the canvas's
// warning can be covered; a missing file is found from the list, its row showing the same glyph and tooltip.
describe('LayerPanel, a slot whose file is gone', () => {
  it('shows the warning glyph on that slot\'s row only, named and tipped "File not found"', () => {
    render(
      <MissingMediaContext.Provider value={{ slots: new Set(['slot-2']), report: vi.fn() }}>
        <LayerPanel {...makeProps()} />
      </MissingMediaContext.Provider>,
    );
    const marks = document.querySelectorAll('[data-lb-missing]');
    expect(marks).toHaveLength(1);
    expect(marks[0]).toHaveAttribute('title', 'File not found');
    expect(screen.getByRole('img', { name: 'File not found' })).toBe(marks[0]);
    expect(marks[0]!.closest('[data-layer-id]')).toHaveAttribute('data-layer-id', 'slot-2');
  });
});

// [P81-B] Designer, 2026-11-05 (`designer-answers-guides-group-2026-11-05.md`): the group row takes a layer row's four
// controls, drawn and behaving as a row's, and Ungroup and Rename go in its menu. Its one icon, Ungroup, was misread as
// a hidden layer's crossed eye.
describe('LayerPanel, the group row', () => {
  const grouped = (over: Partial<import('@/types').LayoutGroup> = {}) => ({
    ...template,
    groups: [{ id: 'group-1', name: 'Grouped', memberIds: ['slot-1'], collapsed: false, ...over }],
  }) satisfies import('@/types').LayoutTemplate;

  function groupProps(over: Partial<LayerPanelProps> = {}) {
    return makeProps({
      onSelectGroup: vi.fn(), onDissolveGroup: vi.fn(), onToggleGroupVisible: vi.fn(),
      onToggleGroupLocked: vi.fn(), onRenameGroup: vi.fn(), onDeleteGroup: vi.fn(), ...over,
    });
  }

  it('has the eye, the lock, its options and the delete, and no Ungroup icon', () => {
    render(<LayerPanel {...groupProps({ template: grouped() })} />);
    const group = row('group-1');
    const names = within(group).getAllByRole('button').map((b) => b.getAttribute('aria-label'));
    expect(names).toEqual(['Hide group', 'Lock group', 'Group options', 'Delete group']);
    for (const b of within(group).getAllByRole('button')) expect(b).toHaveAttribute('data-mullion-tone', 'default');
  });

  it('shows a hidden or locked group\'s state at all times, and names it', () => {
    render(<LayerPanel {...groupProps({ template: grouped({ visible: false, locked: true }) })} />);
    const group = screen.getByRole('row', { name: 'Grouped, Hidden, Locked' });
    const cell = (name: string) => within(group).getByRole('button', { name }).closest('[role="gridcell"]')!;
    expect(cell('Show group')).toHaveAttribute('data-active');
    expect(cell('Unlock group')).toHaveAttribute('data-active');
  });

  it('wires the eye, the lock and the delete to the group', () => {
    const props = groupProps({ template: grouped({ visible: false }) });
    render(<LayerPanel {...props} />);
    const group = row('group-1');
    fireEvent.click(within(group).getByRole('button', { name: 'Show group' }));
    expect(props.onToggleGroupVisible).toHaveBeenCalledWith('group-1', true);
    fireEvent.click(within(group).getByRole('button', { name: 'Lock group' }));
    expect(props.onToggleGroupLocked).toHaveBeenCalledWith('group-1', true);
    fireEvent.click(within(group).getByRole('button', { name: 'Delete group' }));
    expect(props.onDeleteGroup).toHaveBeenCalledWith('group-1');
    expect(props.onSelectGroup, 'a control is not a click on the row').not.toHaveBeenCalled();
  });

  it('holds Ungroup, then Rename, in its menu', async () => {
    const props = groupProps({ template: grouped() });
    render(<LayerPanel {...props} />);
    fireEvent.click(within(row('group-1')).getByRole('button', { name: 'Group options' }));
    const items = await screen.findAllByRole('menuitem');
    expect(items.map((i) => i.textContent)).toEqual(['Ungroup', 'Rename']);
    fireEvent.click(items[0]!);
    expect(props.onDissolveGroup).toHaveBeenCalledWith('group-1');
  });

  // [P81-B] Designer, 2026-11-05 (`designer-signoff-builder-2026-11-05.md`): a hidden group's members are hidden too, so
  // their names are muted; the crossed eye stays the group's, and a member's own eye works as before.
  it('mutes the names of a hidden group\'s members, without a crossed eye of their own', () => {
    render(<LayerPanel {...groupProps({ template: grouped({ visible: false }) })} />);
    const member = row('slot-1');
    expect(member).toHaveAttribute('data-layer-hidden');
    expect(member).toHaveAccessibleName('Media Layer 1, Hidden with its group');
    const eye = within(member).getByRole('button', { name: 'Hide layer' });
    expect(eye.closest('[role="gridcell"]')).not.toHaveAttribute('data-active');
    expect(row('slot-2'), 'outside the group').not.toHaveAttribute('data-layer-hidden');
  });

  it('renames with F2 and toggles with Space and L, as a layer row does', () => {
    const props = groupProps({ template: grouped() });
    render(<LayerPanel {...props} />);
    const group = row('group-1');
    fireEvent.keyDown(group, { key: ' ' });
    expect(props.onToggleGroupVisible).toHaveBeenCalledWith('group-1', false);
    fireEvent.keyDown(group, { key: 'l' });
    expect(props.onToggleGroupLocked).toHaveBeenCalledWith('group-1', true);
    fireEvent.keyDown(group, { key: 'F2' });
    const field = within(row('group-1')).getByRole('textbox', { name: 'Layer name' });
    fireEvent.change(field, { target: { value: 'Header' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(props.onRenameGroup).toHaveBeenCalledWith('group-1', 'Header');
  });
});
