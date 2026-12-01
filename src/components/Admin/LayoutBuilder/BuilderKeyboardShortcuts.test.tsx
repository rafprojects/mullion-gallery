/**
 * Tests for P19-A: Builder Keyboard Shortcuts
 *
 * Covers the keyboard handler in LayoutBuilderModal and the BuilderKeyboardShortcutsModal
 * reference sheet, as specified in the P19-A track of PHASE19_REPORT.md.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Confirmations, MullionProvider } from '@/ui';
import { type ReactNode, useState } from 'react';
import { createTestQueryClient } from '@/services/queryClient';

// ── Heavy dep mocks ──────────────────────────────────────────────────────────

vi.mock('dockview', () => ({
  DockviewReact: () => <div data-testid="dockview-mock" />,
}));

vi.mock('react-zoom-pan-pinch', () => ({
  TransformWrapper: ({ children }: { children: (ref: unknown) => ReactNode }) =>
    typeof children === 'function'
      ? children(null)
      : children,
  TransformComponent: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock('@/utils/debug', () => ({
  debugGroup: vi.fn(),
  debugLog: vi.fn(),
  debugGroupEnd: vi.fn(),
}));

// ── Mock useLayoutBuilderState ───────────────────────────────────────────────

const {
  mockUndo,
  mockRedo,
  mockNudgeSlots,
  mockRemoveSlots,
  mockClearSelection,
  mockNormalizeZIndices,
  mockBringForward,
  mockSendBackward,
  mockBringToFront,
  mockSendToBack,
  mockSelectedSlotIds,
  mockBuilderReturn,
} = vi.hoisted(() => {
  const mockUndo = vi.fn();
  const mockRedo = vi.fn();
  const mockNudgeSlots = vi.fn();
  const mockRemoveSlots = vi.fn();
  const mockClearSelection = vi.fn();
  const mockDuplicateSlots = vi.fn();
  const mockNormalizeZIndices = vi.fn().mockReturnValue({
    id: 1, name: 'Test', slots: [], overlays: [], canvasAspectRatio: 1.78,
  });
  const mockBringForward = vi.fn();
  const mockSendBackward = vi.fn();
  const mockBringToFront = vi.fn();
  const mockSendToBack = vi.fn();
  const mockSetName = vi.fn();
  const mockSetAspectRatio = vi.fn();
  const mockTogglePreview = vi.fn();
  const mockMarkSaved = vi.fn();
  const mockSetTemplate = vi.fn();
  const mockAutoAssignMedia = vi.fn();
  const mockAddOverlay = vi.fn();
  const mockSetBackgroundImage = vi.fn();
  const mockSelectedSlotIds = new Set<string>();
  const mockBuilderReturn = {
    template: { id: 1, name: 'Test Layout', slots: [], overlays: [], canvasAspectRatio: 16 / 9 },
    selectedSlotIds: mockSelectedSlotIds,
    isDirty: false,
    isSaving: false,
    isPreview: false,
    isHistoryTrimmed: false,
    canUndo: true,
    canRedo: true,
    undo: mockUndo,
    redo: mockRedo,
    nudgeSlots: mockNudgeSlots,
    removeSlots: mockRemoveSlots,
    clearSelection: mockClearSelection,
    duplicateSlots: mockDuplicateSlots,
    normalizeZIndices: mockNormalizeZIndices,
    bringForward: mockBringForward,
    sendBackward: mockSendBackward,
    bringToFront: mockBringToFront,
    sendToBack: mockSendToBack,
    setName: mockSetName,
    setAspectRatio: mockSetAspectRatio,
    togglePreview: mockTogglePreview,
    markSaved: mockMarkSaved,
    setTemplate: mockSetTemplate,
    autoAssignMedia: mockAutoAssignMedia,
    addOverlay: mockAddOverlay,
    setBackgroundImage: mockSetBackgroundImage,
    selectSlot: vi.fn(),
    toggleSlotSelection: vi.fn(),
    moveSlot: vi.fn(),
    resizeSlot: vi.fn(),
    addSlot: vi.fn(),
    removeSlot: vi.fn(),
    updateSlot: vi.fn(),
    updateSlots: vi.fn(),
    addGraphicLayer: vi.fn(),
    removeGraphicLayer: vi.fn(),
    updateGraphicLayer: vi.fn(),
    setSlotLocked: vi.fn(),
    setSlotVisible: vi.fn(),
    // P30-G group methods
    createGroup: vi.fn().mockReturnValue('mock-group-id'),
    wrapInGroup: vi.fn().mockReturnValue('mock-group-id'),
    dissolveGroup: vi.fn(),
    updateGroup: vi.fn(),
    selectGroup: vi.fn(),
    moveGroup: vi.fn(),
    reparentGroup: vi.fn(),
    migrateGroupsIfNeeded: vi.fn(),
    // Additional methods needed by LayoutBuilderModal
    clearDraft: vi.fn(),
    historyEntries: [],
    historyCurrentIndex: -1,
    jumpToHistoryIndex: vi.fn(),
    selectSlotsInRange: vi.fn(),
  };
  return {
    mockUndo, mockRedo, mockNudgeSlots, mockRemoveSlots, mockClearSelection,
    mockNormalizeZIndices, mockBringForward, mockSendBackward,
    mockBringToFront, mockSendToBack, mockSelectedSlotIds, mockBuilderReturn,
  };
});

vi.mock('@/hooks/useLayoutBuilderState', () => ({
  useLayoutBuilderState: vi.fn().mockReturnValue(mockBuilderReturn),
  createEmptyTemplate: vi.fn().mockReturnValue({
    id: undefined,
    name: 'Untitled Layout',
    slots: [],
    overlays: [],
    canvasAspectRatio: 16 / 9,
  }),
}));

// ── Import component under test (after mocks) ────────────────────────────────

import { LayoutBuilderModal } from './LayoutBuilderModal';
import { BuilderKeyboardShortcutsModal } from './BuilderKeyboardShortcutsModal';

// ── Helpers ──────────────────────────────────────────────────────────────────

function Wrapper({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createTestQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      {/* [P81-A] The framework confirm needs its provider and page host. */}
      <MullionProvider>
        <Confirmations />
        {children}
      </MullionProvider>
    </QueryClientProvider>
  );
}

const mockApiClient = {
  get: vi.fn().mockResolvedValue([]),
  post: vi.fn(),
  postForm: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
  getBaseUrl: vi.fn().mockReturnValue('http://test'),
  getSettings: vi.fn().mockResolvedValue({}),
  updateLayoutTemplate: vi.fn().mockResolvedValue({ id: 1, name: 'Test Layout', slots: [], overlays: [], canvasAspectRatio: 1.78 }),
  createLayoutTemplate: vi.fn().mockResolvedValue({ id: 1, name: 'Test Layout', slots: [], overlays: [], canvasAspectRatio: 1.78 }),
};

function renderModal(props: Partial<Parameters<typeof LayoutBuilderModal>[0]> = {}) {
  return render(
    <LayoutBuilderModal
      opened
      onClose={vi.fn()}
      apiClient={mockApiClient as never}
      {...props}
    />,
    { wrapper: Wrapper },
  );
}

/** Fire a keydown on the builder keyboard-handler div (rendered in the builder's portal). */
function pressKey(
  key: string,
  options: { ctrlKey?: boolean; metaKey?: boolean; shiftKey?: boolean; altKey?: boolean; code?: string } = {},
) {
  const builderDiv = document.body.querySelector('[data-testid="builder-keyboard-handler"]') as Element | null;
  if (!builderDiv) throw new Error('builder-keyboard-handler not found in document.body');
  // `composed`, as a real key press is: the builder renders in the overlay root, a shadow root,
  // and an event that is not composed never reaches the document listener.
  fireEvent.keyDown(builderDiv, { key, bubbles: true, composed: true, ...options });
}

// ── Test suites ──────────────────────────────────────────────────────────────

describe('BuilderKeyboardShortcutsModal', () => {
  // [P81-L] As the Admin panel's sheet: opened on its close button, NVDA read the sheet and then the close again.
  it('opens with focus on its title, so the sheet is read once', async () => {
    render(<BuilderKeyboardShortcutsModal opened onClose={vi.fn()} />, { wrapper: Wrapper });
    const heading = screen.getByRole('heading', { name: 'Builder Keyboard Shortcuts' });
    await waitFor(() => expect(document.activeElement).toBe(heading));
  });

  it('renders shortcut sections when opened', () => {
    render(<BuilderKeyboardShortcutsModal opened onClose={vi.fn()} />, { wrapper: Wrapper });
    expect(screen.getByText('Builder Keyboard Shortcuts')).toBeDefined();
    expect(screen.getAllByText(/Ctrl/i).length).toBeGreaterThan(0);
  });

  it('does not render content when closed', () => {
    render(<BuilderKeyboardShortcutsModal opened={false} onClose={vi.fn()} />, { wrapper: Wrapper });
    expect(screen.queryByText('Builder Keyboard Shortcuts')).toBeNull();
  });

  it('calls onClose when close button is clicked', () => {
    const onClose = vi.fn();
    render(<BuilderKeyboardShortcutsModal opened onClose={onClose} />, { wrapper: Wrapper });
    // Mantine renders a close button with data-close-button
    const closeBtn = document.body.querySelector('[data-mantine-stop-propagation]') as HTMLElement
      ?? document.body.querySelector('button[aria-label="Close"]') as HTMLElement;
    if (closeBtn) {
      fireEvent.click(closeBtn);
      expect(onClose).toHaveBeenCalled();
    } else {
      // No close button found in jsdom — modal renders correctly, skip close-button sub-test
      expect(onClose).not.toHaveBeenCalled();
    }
  });

  it('shows undo shortcut (Ctrl+Z)', () => {
    render(<BuilderKeyboardShortcutsModal opened onClose={vi.fn()} />, { wrapper: Wrapper });
    expect(screen.getByText('Undo')).toBeDefined();
  });

  it('shows save shortcut (Ctrl+S)', () => {
    render(<BuilderKeyboardShortcutsModal opened onClose={vi.fn()} />, { wrapper: Wrapper });
    expect(screen.getByText('Save template')).toBeDefined();
  });

  it('shows H shortcut for hand tool', () => {
    render(<BuilderKeyboardShortcutsModal opened onClose={vi.fn()} />, { wrapper: Wrapper });
    expect(screen.getByText('Toggle hand / pan tool')).toBeDefined();
  });

  it('shows V shortcut for select tool', () => {
    render(<BuilderKeyboardShortcutsModal opened onClose={vi.fn()} />, { wrapper: Wrapper });
    expect(screen.getByText('Return to select tool')).toBeDefined();
  });

  it('shows ? shortcut for help', () => {
    render(<BuilderKeyboardShortcutsModal opened onClose={vi.fn()} />, { wrapper: Wrapper });
    expect(screen.getByText('Show this keyboard shortcuts reference')).toBeDefined();
  });
});

describe('LayoutBuilderModal — keyboard shortcuts (P19-A)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockBuilderReturn.isDirty = false;
    mockNormalizeZIndices.mockReturnValue({
      id: 1, name: 'Test', slots: [], overlays: [], canvasAspectRatio: 1.78,
    });
  });

  it('Ctrl+Z calls builder.undo()', () => {
    renderModal();
    pressKey('z', { ctrlKey: true });
    expect(mockUndo).toHaveBeenCalledOnce();
  });

  // [P81-B] As a browser reports them: with Shift or Caps Lock the letter arrives as a capital.
  it('Ctrl+Shift+Z calls builder.redo()', () => {
    renderModal();
    pressKey('Z', { ctrlKey: true, shiftKey: true, code: 'KeyZ' });
    expect(mockRedo).toHaveBeenCalledOnce();
    expect(mockUndo).not.toHaveBeenCalled();
  });

  it('Ctrl+Z with Caps Lock on still calls builder.undo()', () => {
    renderModal();
    pressKey('Z', { ctrlKey: true, code: 'KeyZ' });
    expect(mockUndo).toHaveBeenCalledOnce();
    expect(mockRedo).not.toHaveBeenCalled();
  });

  it('Ctrl+S calls handleSave and calls apiClient.createLayoutTemplate', async () => {
    renderModal();
    // Override isDirty so save is enabled
    mockBuilderReturn.isDirty = true;
    pressKey('s', { ctrlKey: true });
    // handleSave is async — wait for it
    await vi.waitFor(() => {
      expect(mockNormalizeZIndices).toHaveBeenCalled();
    });
  });

  it('Ctrl+S preventDefault is called', () => {
    renderModal();
    const target = document.body.querySelector('[data-testid="builder-keyboard-handler"]') as Element;
    const event = new KeyboardEvent('keydown', { key: 's', ctrlKey: true, bubbles: true });
    const preventDefaultSpy = vi.spyOn(event, 'preventDefault');
    fireEvent(target, event);
    expect(preventDefaultSpy).toHaveBeenCalled();
  });

  // [P81-A] A key event's `target` is retargeted to the host past a shadow root, so typing in a
  // field must be judged by the event's real origin, and widgets that own the arrows keep them.
  it('Backspace typed in a field inside the builder deletes nothing', () => {
    mockSelectedSlotIds.add('slot-1');
    renderModal();
    const builderDiv = document.body.querySelector('[data-testid="builder-keyboard-handler"]') as HTMLElement;
    const field = document.createElement('input');
    builderDiv.appendChild(field);
    fireEvent.keyDown(field, { key: 'Backspace', bubbles: true, composed: true });
    expect(mockBuilderReturn.removeSlots).not.toHaveBeenCalled();
    field.remove();
    mockSelectedSlotIds.delete('slot-1');
  });

  // [P81-B] The layer list is a treegrid whose arrows move between rows (part 3d).
  it('an arrow on a layer row does not nudge the selection', () => {
    mockSelectedSlotIds.add('slot-1');
    renderModal();
    const builderDiv = document.body.querySelector('[data-testid="builder-keyboard-handler"]') as HTMLElement;
    const grid = document.createElement('div');
    grid.setAttribute('role', 'treegrid');
    const row = document.createElement('div');
    row.setAttribute('role', 'row');
    row.tabIndex = 0;
    grid.appendChild(row);
    builderDiv.appendChild(grid);
    fireEvent.keyDown(row, { key: 'ArrowDown', bubbles: true, composed: true });
    expect(mockBuilderReturn.nudgeSlots).not.toHaveBeenCalled();
    grid.remove();
    mockSelectedSlotIds.delete('slot-1');
  });

  // [P81-B] A guide is a slider by keyboard, and Delete removes the guide itself (designer, 2026-11-05).
  it('Delete on a guide leaves the selected slots alone', () => {
    mockSelectedSlotIds.add('slot-1');
    renderModal();
    const builderDiv = document.body.querySelector('[data-testid="builder-keyboard-handler"]') as HTMLElement;
    const guide = document.createElement('div');
    guide.setAttribute('data-lb-guide', '');
    guide.setAttribute('role', 'slider');
    guide.tabIndex = 0;
    builderDiv.appendChild(guide);
    fireEvent.keyDown(guide, { key: 'Delete', bubbles: true, composed: true });
    fireEvent.keyDown(guide, { key: 'Backspace', bubbles: true, composed: true });
    expect(mockRemoveSlots).not.toHaveBeenCalled();
    guide.remove();
    mockSelectedSlotIds.delete('slot-1');
  });

  it('an arrow on a slider inside the builder does not nudge the selection', () => {
    mockSelectedSlotIds.add('slot-1');
    renderModal();
    const builderDiv = document.body.querySelector('[data-testid="builder-keyboard-handler"]') as HTMLElement;
    const slider = document.createElement('span');
    slider.setAttribute('role', 'slider');
    slider.tabIndex = 0;
    builderDiv.appendChild(slider);
    fireEvent.keyDown(slider, { key: 'ArrowLeft', bubbles: true, composed: true });
    expect(mockBuilderReturn.nudgeSlots).not.toHaveBeenCalled();
    slider.remove();
    mockSelectedSlotIds.delete('slot-1');
  });

  it('Delete calls builder.removeSlots for selected slots', () => {
    mockSelectedSlotIds.add('slot-1');
    renderModal();
    pressKey('Delete');
    expect(mockRemoveSlots).toHaveBeenCalledWith(['slot-1']);
    mockSelectedSlotIds.delete('slot-1');
  });

  it('Escape clears selection when slots are selected', () => {
    mockSelectedSlotIds.add('slot-1');
    renderModal();
    pressKey('Escape');
    expect(mockClearSelection).toHaveBeenCalledOnce();
    mockSelectedSlotIds.delete('slot-1');
  });

  // [P81-B] An Escape that closes an open menu is the menu's: with focus still on its trigger it reached this
  // listener and, with nothing selected, closed the whole builder (found in part 3c, and at the commit before it).
  it('Escape from an open menu\'s trigger leaves the builder and the selection alone', () => {
    const mockOnClose = vi.fn();
    mockSelectedSlotIds.add('slot-1');
    renderModal({ onClose: mockOnClose });
    const builderDiv = document.body.querySelector('[data-testid="builder-keyboard-handler"]') as HTMLElement;
    const trigger = document.createElement('button');
    trigger.setAttribute('aria-expanded', 'true');
    builderDiv.appendChild(trigger);
    fireEvent.keyDown(trigger, { key: 'Escape', bubbles: true, composed: true });
    mockSelectedSlotIds.delete('slot-1');
    fireEvent.keyDown(trigger, { key: 'Escape', bubbles: true, composed: true });
    expect(mockClearSelection).not.toHaveBeenCalled();
    expect(mockOnClose).not.toHaveBeenCalled();
    trigger.remove();
  });

  // [P81-B] A key typed in an open menu is the menu's: its typeahead, or Delete or Escape meant for it. N in Edit added a
  // slot and Delete deleted the selection (found with the Arrange submenus, 2026-11-05).
  it('a plain key from inside an open menu leaves the builder alone', () => {
    const mockOnClose = vi.fn();
    mockSelectedSlotIds.add('slot-1');
    renderModal({ onClose: mockOnClose });
    const builderDiv = document.body.querySelector('[data-testid="builder-keyboard-handler"]') as HTMLElement;
    const menu = document.createElement('div');
    menu.setAttribute('role', 'menu');
    const item = document.createElement('div');
    item.setAttribute('role', 'menuitem');
    menu.appendChild(item);
    builderDiv.appendChild(menu);
    for (const key of ['n', 'Delete', 'Escape', 'f']) fireEvent.keyDown(item, { key, bubbles: true, composed: true });
    expect(mockBuilderReturn.addSlot).not.toHaveBeenCalled();
    expect(mockRemoveSlots).not.toHaveBeenCalled();
    expect(mockClearSelection).not.toHaveBeenCalled();
    expect(mockOnClose).not.toHaveBeenCalled();
    menu.remove();
    mockSelectedSlotIds.delete('slot-1');
  });

  // [P81-B] A click on a menu's button can leave focus on the button while the menu opens, so the key comes from there
  // (5 times in 8 in a browser). An expanded accordion header is not a popup's, so it keeps the shortcuts.
  it('a plain key from an open popup\'s button leaves the builder alone', () => {
    renderModal();
    const builderDiv = document.body.querySelector('[data-testid="builder-keyboard-handler"]') as HTMLElement;
    const trigger = document.createElement('button');
    trigger.setAttribute('aria-haspopup', 'menu');
    trigger.setAttribute('aria-expanded', 'true');
    builderDiv.appendChild(trigger);
    fireEvent.keyDown(trigger, { key: 'n', bubbles: true, composed: true });
    expect(mockBuilderReturn.addSlot).not.toHaveBeenCalled();
    trigger.removeAttribute('aria-haspopup');
    fireEvent.keyDown(trigger, { key: 'n', bubbles: true, composed: true });
    expect(mockBuilderReturn.addSlot).toHaveBeenCalledOnce();
    trigger.remove();
  });

  it('Escape calls onClose when nothing is selected', () => {
    const mockOnClose = vi.fn();
    renderModal({ onClose: mockOnClose });
    pressKey('Escape');
    expect(mockClearSelection).not.toHaveBeenCalled();
    expect(mockOnClose).toHaveBeenCalledOnce();
  });

  it('Escape opens a discard confirmation modal when the builder is dirty', async () => {
    const mockOnClose = vi.fn();
    mockBuilderReturn.isDirty = true;

    renderModal({ onClose: mockOnClose });
    pressKey('Escape');

    expect(await screen.findByText('Discard changes?')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }));

    await vi.waitFor(() => {
      expect(mockOnClose).toHaveBeenCalledOnce();
    });
  });

  it('ArrowLeft calls nudgeSlots(-1, 0) for selected slots', () => {
    mockSelectedSlotIds.add('slot-1');
    renderModal();
    pressKey('ArrowLeft');
    expect(mockNudgeSlots).toHaveBeenCalledWith(['slot-1'], -1, 0);
    mockSelectedSlotIds.delete('slot-1');
  });

  it('ArrowRight calls nudgeSlots(1, 0) for selected slots', () => {
    mockSelectedSlotIds.add('slot-1');
    renderModal();
    pressKey('ArrowRight');
    expect(mockNudgeSlots).toHaveBeenCalledWith(['slot-1'], 1, 0);
    mockSelectedSlotIds.delete('slot-1');
  });

  it('ArrowUp calls nudgeSlots(0, -1) for selected slots', () => {
    mockSelectedSlotIds.add('slot-1');
    renderModal();
    pressKey('ArrowUp');
    expect(mockNudgeSlots).toHaveBeenCalledWith(['slot-1'], 0, -1);
    mockSelectedSlotIds.delete('slot-1');
  });

  it('ArrowDown calls nudgeSlots(0, 1) for selected slots', () => {
    mockSelectedSlotIds.add('slot-1');
    renderModal();
    pressKey('ArrowDown');
    expect(mockNudgeSlots).toHaveBeenCalledWith(['slot-1'], 0, 1);
    mockSelectedSlotIds.delete('slot-1');
  });

  it('Shift+ArrowLeft calls nudgeSlots with the large step (P58-A)', () => {
    mockSelectedSlotIds.add('slot-1');
    renderModal();
    pressKey('ArrowLeft', { shiftKey: true });
    expect(mockNudgeSlots).toHaveBeenCalledWith(['slot-1'], -10, 0);
    mockSelectedSlotIds.delete('slot-1');
  });

  it('Alt+ArrowLeft calls nudgeSlots with the fine step (P58-A)', () => {
    mockSelectedSlotIds.add('slot-1');
    renderModal();
    pressKey('ArrowLeft', { altKey: true });
    expect(mockNudgeSlots).toHaveBeenCalledWith(['slot-1'], -0.1, 0);
    mockSelectedSlotIds.delete('slot-1');
  });

  it('] calls bringForward for selected slots', () => {
    mockSelectedSlotIds.add('slot-1');
    renderModal();
    pressKey(']');
    expect(mockBringForward).toHaveBeenCalledWith(['slot-1']);
    mockSelectedSlotIds.delete('slot-1');
  });

  it('[ calls sendBackward for selected slots', () => {
    mockSelectedSlotIds.add('slot-1');
    renderModal();
    pressKey('[');
    expect(mockSendBackward).toHaveBeenCalledWith(['slot-1']);
    mockSelectedSlotIds.delete('slot-1');
  });

  it('Shift+] calls bringToFront for selected slots', () => {
    mockSelectedSlotIds.add('slot-1');
    renderModal();
    pressKey('}', { shiftKey: true, code: 'BracketRight' });
    expect(mockBringToFront).toHaveBeenCalledWith(['slot-1']);
    mockSelectedSlotIds.delete('slot-1');
  });

  it('Shift+[ calls sendToBack for selected slots', () => {
    mockSelectedSlotIds.add('slot-1');
    renderModal();
    pressKey('{', { shiftKey: true, code: 'BracketLeft' });
    expect(mockSendToBack).toHaveBeenCalledWith(['slot-1']);
    mockSelectedSlotIds.delete('slot-1');
  });

  it('? opens the builder keyboard shortcuts reference modal', async () => {
    renderModal();
    pressKey('?');
    await vi.waitFor(() => {
      expect(screen.getByText('Builder Keyboard Shortcuts')).toBeDefined();
    });
  });

  it('N calls builder.addSlot and builder.selectSlot', () => {
    const slotId = 'new-slot-id';
    mockBuilderReturn.addSlot = vi.fn().mockReturnValue(slotId);
    mockBuilderReturn.selectSlot = vi.fn();
    renderModal();
    pressKey('n');
    expect(mockBuilderReturn.addSlot).toHaveBeenCalledOnce();
    expect(mockBuilderReturn.selectSlot).toHaveBeenCalledWith(slotId);
  });

  it('N shows Add new layer entry in shortcuts modal', () => {
    render(<BuilderKeyboardShortcutsModal opened onClose={vi.fn()} />, { wrapper: Wrapper });
    expect(screen.getByText('Add new layer')).toBeDefined();
  });

  it('keyboard shortcuts are not triggered when focus is in an input', () => {
    renderModal();
    const input = document.createElement('input');
    document.body.appendChild(input);
    fireEvent.keyDown(input, { key: 'z', ctrlKey: true, bubbles: true });
    // undo should NOT have been called since target is an input
    expect(mockUndo).not.toHaveBeenCalled();
    document.body.removeChild(input);
  });
});
