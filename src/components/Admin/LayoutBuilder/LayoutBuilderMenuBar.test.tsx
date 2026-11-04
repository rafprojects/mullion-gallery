import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent, screen, within } from '@/test/test-utils';
import '@testing-library/jest-dom/vitest';
import { createRef } from 'react';
import type { DockviewApi } from 'dockview';
import { LayoutBuilderMenuBar, type LayoutBuilderMenuBarProps } from './LayoutBuilderMenuBar';

function makeProps(overrides: Partial<LayoutBuilderMenuBarProps> = {}): LayoutBuilderMenuBarProps {
  return {
    canUndo: false,
    canRedo: false,
    hasSelection: false,
    onUndo: vi.fn(),
    onRedo: vi.fn(),
    onDuplicate: vi.fn(),
    onDelete: vi.fn(),
    onOpenHistory: vi.fn(),
    onOpenGridGenerator: vi.fn(),
    onExport: vi.fn(),
    onImport: vi.fn(),
    onSave: vi.fn(),
    onClose: vi.fn(),
    showGrid: false,
    setShowGrid: vi.fn(),
    showRulers: false,
    setShowRulers: vi.fn(),
    showMeasurements: false,
    setShowMeasurements: vi.fn(),
    showSlotIndices: true,
    setShowSlotIndices: vi.fn(),
    onAddGuide: vi.fn(),
    fitSlots: { label: 'Fit all slots to canvas', run: vi.fn(), disabled: false },
    dockApiRef: createRef<DockviewApi | null>(),
    templateId: 'tpl-1',
    rootId: 'root-1',
    layoutScope: 'global',
    setLayoutScope: vi.fn(),
    guideCount: 0,
    onClearGuides: vi.fn(),
    ...overrides,
  };
}

describe('LayoutBuilderMenuBar — Clear guides (P59-F)', () => {
  it('is disabled when there are no guides', () => {
    render(<LayoutBuilderMenuBar {...makeProps({ guideCount: 0 })} />);
    fireEvent.click(screen.getByText('View'));
    const item = screen.getByText('Clear guides').closest('[role="menuitem"]');
    // [P81-A] Base UI marks a disabled item with the bare attribute.
    expect(item).toHaveAttribute('data-disabled');
  });

  it('is enabled and calls onClearGuides when guides exist', () => {
    const onClearGuides = vi.fn();
    render(<LayoutBuilderMenuBar {...makeProps({ guideCount: 3, onClearGuides })} />);
    fireEvent.click(screen.getByText('View'));
    fireEvent.click(screen.getByText('Clear guides'));
    expect(onClearGuides).toHaveBeenCalledTimes(1);
  });
});

// [P81-B] Save is the header's one primary (designer, 2026-11-03, the builder pass §4.8).
describe('LayoutBuilderMenuBar — neutral (P81-B)', () => {
  it('draws its menu triggers neutral', () => {
    render(<LayoutBuilderMenuBar {...makeProps()} />);
    for (const name of ['File', 'Edit', 'View', 'Options']) {
      expect(screen.getByRole('button', { name }), name).toHaveAttribute('data-mullion-tone', 'default');
    }
  });

  it('draws Delete neutral, since Undo restores the slots', () => {
    render(<LayoutBuilderMenuBar {...makeProps({ hasSelection: true })} />);
    fireEvent.click(screen.getByText('Edit'));
    const item = screen.getByText('Delete').closest('[role="menuitem"]');
    expect(item).not.toHaveAttribute('data-mullion-tone', 'danger');
  });

  it('draws Clear guides neutral, since Undo restores the guides', () => {
    render(<LayoutBuilderMenuBar {...makeProps({ guideCount: 2 })} />);
    fireEvent.click(screen.getByText('View'));
    const item = screen.getByText('Clear guides').closest('[role="menuitem"]');
    expect(item).not.toHaveAttribute('data-mullion-tone', 'danger');
  });
});

// [P81-B] Part 3c: the footer's view toggles move into View as checkable items, which report their state, and the
// guides' add buttons come with them (designer, 2026-11-03, the builder pass's footer row).
describe('LayoutBuilderMenuBar — View and Options (P81-B)', () => {
  const state = (role: string, name: string) => screen.getByRole(role, { name }).getAttribute('aria-checked');

  it('reports the panels and the canvas toggles as checkable items', () => {
    render(<LayoutBuilderMenuBar {...makeProps({ showGrid: true, showRulers: false, showMeasurements: true, showSlotIndices: false })} />);
    fireEvent.click(screen.getByText('View'));
    expect(state('menuitemcheckbox', 'Layers')).toBe('true');
    expect(state('menuitemcheckbox', 'Show grid')).toBe('true');
    expect(state('menuitemcheckbox', 'Show rulers')).toBe('false');
    expect(state('menuitemcheckbox', 'Show measurements')).toBe('true');
    expect(state('menuitemcheckbox', 'Show slot numbers')).toBe('false');
  });

  it('toggles a canvas setting from its item', () => {
    const setShowRulers = vi.fn();
    const setShowSlotIndices = vi.fn();
    render(<LayoutBuilderMenuBar {...makeProps({ setShowRulers, setShowSlotIndices })} />);
    fireEvent.click(screen.getByText('View'));
    fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Show rulers' }));
    expect(setShowRulers).toHaveBeenCalledWith(true);
    fireEvent.click(screen.getByText('View'));
    fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Show slot numbers' }));
    expect(setShowSlotIndices).toHaveBeenCalledWith(false);
  });

  it('adds guides from View', () => {
    const onAddGuide = vi.fn();
    render(<LayoutBuilderMenuBar {...makeProps({ onAddGuide })} />);
    fireEvent.click(screen.getByText('View'));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Add vertical guide' }));
    fireEvent.click(screen.getByText('View'));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Add horizontal guide' }));
    expect(onAddGuide.mock.calls).toEqual([['x'], ['y']]);
  });

  it('chooses the workspace scope from a radio group', () => {
    const setLayoutScope = vi.fn();
    render(<LayoutBuilderMenuBar {...makeProps({ layoutScope: 'global', setLayoutScope })} />);
    fireEvent.click(screen.getByText('Options'));
    expect(screen.getByRole('group', { name: 'Layout workspace' })).toBeInTheDocument();
    expect(state('menuitemradio', 'Shared across all templates')).toBe('true');
    expect(state('menuitemradio', 'Save per template')).toBe('false');
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Save per template' }));
    expect(setLayoutScope).toHaveBeenCalledWith('per-template');
  });
});

// [P81-B] Part 3c: Fit … to canvas moves slots, so it is in Edit's Arrange group, named for what it moves
// (designer, 2026-11-03). It was a footer button in the Pro breakpoint switcher, so the free build had none.
describe('LayoutBuilderMenuBar — Fit (P81-B)', () => {
  it('offers the fit in an Arrange group in Edit, under the name it is given', () => {
    const run = vi.fn();
    render(<LayoutBuilderMenuBar {...makeProps({ fitSlots: { label: 'Fit selection to Tablet', run, disabled: false } })} />);
    fireEvent.click(screen.getByText('Edit'));
    const arrange = screen.getByRole('group', { name: 'Arrange' });
    fireEvent.click(within(arrange).getByRole('menuitem', { name: 'Fit selection to Tablet' }));
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('disables the fit when there is nothing to fit', () => {
    render(<LayoutBuilderMenuBar {...makeProps({ fitSlots: { label: 'Fit all slots to canvas', run: vi.fn(), disabled: true } })} />);
    fireEvent.click(screen.getByText('Edit'));
    expect(screen.getByRole('menuitem', { name: 'Fit all slots to canvas' })).toHaveAttribute('data-disabled');
  });
});
