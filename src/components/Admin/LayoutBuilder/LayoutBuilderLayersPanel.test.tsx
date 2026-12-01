/**
 * P62-A gating tests for LayoutBuilderLayersPanel.
 *
 * Scope: the "Add text" pro-feature gate only. Heavy children (LayerPanel) and
 * the builder context are mocked so the test isolates the toolbar entry point.
 */
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@/test/test-utils';
import '@testing-library/jest-dom/vitest';

// Spy on the shared pro-upsell helper (no Notifications provider needed).
const showProUpsell = vi.fn();
vi.mock('@/utils/mullionUpsell', () => ({
  showProUpsell: (...args: unknown[]) => showProUpsell(...args),
}));

// Isolate the toolbar: stub the heavy layer tree and its data builder.
vi.mock('./LayerPanel', () => ({ LayerPanel: () => null }));
vi.mock('@/utils/layerList', () => ({ buildLayerList: () => [] }));
vi.mock('@mullion/shared-utils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@mullion/shared-utils')>()),
  useRootId: () => 'test-root',
}));

const addText = vi.fn(() => 'new-text-id');
let selectedSlotIds = new Set<string>();

function makeBuilder() {
  const noop = vi.fn();
  return {
    isPreview: false,
    template: { slots: [], overlays: [], texts: [], groups: [], guides: [], breakpointOverrides: {} },
    selectedSlotIds,
    addText,
    addSlot: noop,
    clearSelection: noop,
    bringForward: noop, bringToFront: noop, sendBackward: noop, sendToBack: noop,
    dissolveGroup: noop, removeOverlay: noop, removeSlots: noop, removeText: noop,
    renameOverlay: noop, renameSlot: noop, renameText: noop, reorderLayers: noop,
    reparentGroup: noop, selectGroup: noop, selectSlot: noop, selectSlotsInRange: noop,
    toggleOverlayLocked: noop, toggleOverlayVisible: noop, toggleSlotLocked: noop,
    toggleSlotSelection: noop, toggleSlotVisible: noop, toggleTextLocked: noop,
    toggleTextVisible: noop, updateGroup: noop, updateSlot: noop, updateSlots: noop,
  };
}

vi.mock('./BuilderDockContext', () => ({
  useBuilderDock: () => ({
    builder: makeBuilder(),
    selectedOverlayId: null, setSelectedOverlayId: vi.fn(),
    isBackgroundSelected: false, setIsBackgroundSelected: vi.fn(),
    selectedMaskSlotId: null, setSelectedMaskSlotId: vi.fn(),
    selectedTextId: null, setSelectedTextId: vi.fn(), clearNonSlotSelection: vi.fn(),
    setSelectedGuideId: vi.fn(),
    designAssetsOpen: false, setDesignAssetsOpen: vi.fn(),
    bgSectionRef: { current: null }, dockApiRef: { current: null },
    handleDeleteSelected: vi.fn(), handleDuplicateSelected: vi.fn(),
    handleGroupVisibilityToggle: vi.fn(), handleGroupLockToggle: vi.fn(),
    handleGroupRename: vi.fn(), handleDeleteGroup: vi.fn(),
  }),
}));

// Imported after mocks are registered.
import { LayoutBuilderLayersPanel } from './LayoutBuilderLayersPanel';
import { expectNoA11yViolations } from '@/test/axe';

const panelProps = {} as never;

describe('LayoutBuilderLayersPanel — text-layer pro gate', () => {
  beforeEach(() => {
    addText.mockClear();
    showProUpsell.mockClear();
  });
  afterEach(() => {
    delete (window as { __MULLION_CONFIG__?: unknown }).__MULLION_CONFIG__;
  });

  it('unlicensed: clicking "Add text" upsells and does not add a text layer', () => {
    delete (window as { __MULLION_CONFIG__?: unknown }).__MULLION_CONFIG__;
    render(<LayoutBuilderLayersPanel {...panelProps} />);

    fireEvent.click(screen.getByLabelText('Add text'));

    expect(showProUpsell).toHaveBeenCalledTimes(1);
    expect(showProUpsell).toHaveBeenCalledWith('upsell_text_layers', expect.any(String), expect.any(String));
    expect(addText).not.toHaveBeenCalled();
  });

  it('licensed: clicking "Add text" adds a text layer and does not upsell', () => {
    window.__MULLION_CONFIG__ = { license: { isPro: true, tier: null, upgradeUrl: '' } };
    render(<LayoutBuilderLayersPanel {...panelProps} />);

    fireEvent.click(screen.getByLabelText('Add text'));

    expect(addText).toHaveBeenCalledTimes(1);
    expect(showProUpsell).not.toHaveBeenCalled();
  });

  it('has no structural a11y violations', async () => {
    window.__MULLION_CONFIG__ = { license: { isPro: true, tier: null, upgradeUrl: '' } };
    const { container } = render(<LayoutBuilderLayersPanel {...panelProps} />);
    await expectNoA11yViolations(container);
  });
});

// [P81-B] Align and distribute moved to Edit's Arrange group and the selection toolbar, and nothing is left behind
// here: the Layers panel is about order, visibility and locking (designer, 2026-11-05).
describe('LayoutBuilderLayersPanel — no arrange bar (P81-B)', () => {
  afterEach(() => { selectedSlotIds = new Set(); });

  it('shows no align or distribute control with several slots selected', () => {
    selectedSlotIds = new Set(['s1', 's2', 's3']);
    render(<LayoutBuilderLayersPanel {...panelProps} />);
    expect(screen.queryByRole('button', { name: /^Align|^Center|^Distribute/ })).toBeNull();
  });
});

// [P81-B] The panel's toolbar is neutral, as the header's controls are: teal is for Save and the selection, and the
// delete takes no danger tone by rule 22, since Undo restores the slots (part 3d).
describe('LayoutBuilderLayersPanel — a neutral toolbar (P81-B)', () => {
  it('draws add, mask, delete and duplicate as neutral subtle icons', () => {
    window.__MULLION_CONFIG__ = { license: { isPro: true, tier: null, upgradeUrl: '' } };
    render(<LayoutBuilderLayersPanel {...panelProps} />);
    for (const name of ['Add layer', 'Add text', 'Add mask to selected layer', 'Delete selected layers', 'Duplicate selected layers']) {
      const button = screen.getByRole('button', { name });
      expect(button, name).toHaveAttribute('data-mullion-tone', 'default');
      expect(button, name).toHaveAttribute('data-variant', 'subtle');
    }
  });
});
