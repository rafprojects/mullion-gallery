import { describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { render, screen } from '@/test/test-utils';
import type { AdminCampaign } from '@/services/adminQuery';
import type { CampaignActionsHandle } from '@/hooks/useAdminCampaignActions';
import { CampaignRowActions } from './CampaignRowActions';

function makeCampaign(overrides: Partial<AdminCampaign> = {}): AdminCampaign {
  return {
    id: '7', title: 'Harbour', description: '', companyId: '', status: 'active', visibility: 'public',
    createdAt: '', updatedAt: '', tags: [], publishAt: '', unpublishAt: '', layoutTemplateId: '', categories: [],
    ...overrides,
  };
}

function makeActions(overrides: Partial<CampaignActionsHandle> = {}): CampaignActionsHandle {
  return {
    handleEdit: vi.fn(),
    setDuplicateSource: vi.fn(),
    setMoveSource: vi.fn(),
    handleExportCampaign: vi.fn().mockResolvedValue(undefined),
    handleBinaryExportCampaign: vi.fn().mockResolvedValue(undefined),
    binaryExportingIds: new Set(),
    setConfirmRestore: vi.fn(),
    setConfirmArchive: vi.fn(),
    setConfirmDelete: vi.fn(),
    restoringIds: new Set(),
    archivingIds: new Set(),
    deletingIds: new Set(),
    ...overrides,
  } as unknown as CampaignActionsHandle;
}

const items = (menu: HTMLElement) =>
  Array.from(menu.querySelectorAll('[role="menuitem"]')).map((el) => el.textContent?.trim());

// [P81-B] Designer, 2026-11-03 (`designer-answers-canvas-and-small-2026-11-03.md`): a row's actions take the
// campaign viewer's form, "Edit" as the one visible action and a "More actions" menu with the rest, Restore in
// Archive's place on an archived row, so a long list no longer has a column of primary buttons.
describe('CampaignRowActions', () => {
  it('shows Edit and a More actions menu, and nothing else', () => {
    render(<CampaignRowActions campaign={makeCampaign()} campaignActions={makeActions()} onAddMedia={vi.fn()} canMove />);
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual([
      'Edit Harbour',
      'More actions for Harbour',
    ]);
    expect(screen.getByRole('button', { name: 'Edit Harbour' })).toHaveTextContent('Edit');
  });

  it('holds the rest in the menu, Delete last and in danger, Archive neutral', async () => {
    const user = userEvent.setup();
    render(<CampaignRowActions campaign={makeCampaign()} campaignActions={makeActions()} onAddMedia={vi.fn()} canMove />);
    await user.click(screen.getByRole('button', { name: 'More actions for Harbour' }));
    const menu = await screen.findByRole('menu');
    expect(items(menu)).toEqual([
      'Add media', 'Clone', 'Move to another space',
      'Export as ZIP (includes media)', 'Export as JSON (data only)',
      'Archive', 'Delete',
    ]);
    expect(screen.getByRole('menuitem', { name: 'Archive' })).not.toHaveAttribute('data-mullion-tone', 'danger');
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toHaveAttribute('data-mullion-tone', 'danger');
    // [P81-B] Designer, 2026-11-03: Delete is the one item that destroys, so it is a group of its own, a row away
    // from Archive for a pointer that overshoots.
    const runs = Array.from(menu.querySelectorAll('[role="menuitem"], [role="separator"]'))
      .map((el) => (el.getAttribute('role') === 'separator' ? '|' : el.textContent?.trim()));
    expect(runs.slice(-3)).toEqual(['Archive', '|', 'Delete']);
  });

  it('offers Restore in Archive\'s place on an archived row, and no filled button', async () => {
    const user = userEvent.setup();
    const setConfirmRestore = vi.fn();
    const campaign = makeCampaign({ status: 'archived' });
    render(<CampaignRowActions campaign={campaign} campaignActions={makeActions({ setConfirmRestore })} />);
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('data-variant'))).toEqual(['subtle', 'subtle']);
    await user.click(screen.getByRole('button', { name: 'More actions for Harbour' }));
    const menu = await screen.findByRole('menu');
    expect(items(menu)).toEqual([
      'Clone', 'Export as ZIP (includes media)', 'Export as JSON (data only)', 'Restore', 'Delete',
    ]);
    await user.click(screen.getByRole('menuitem', { name: 'Restore' }));
    expect(setConfirmRestore).toHaveBeenCalledWith(campaign);
  });

  it('runs each action for its own campaign', async () => {
    const user = userEvent.setup();
    const actions = makeActions();
    const onAddMedia = vi.fn();
    const campaign = makeCampaign();
    render(<CampaignRowActions campaign={campaign} campaignActions={actions} onAddMedia={onAddMedia} canMove />);
    await user.click(screen.getByRole('button', { name: 'Edit Harbour' }));
    expect(actions.handleEdit).toHaveBeenCalledWith(campaign);
    const choose = async (name: string) => {
      await user.click(screen.getByRole('button', { name: 'More actions for Harbour' }));
      await user.click(await screen.findByRole('menuitem', { name }));
    };
    await choose('Add media');
    expect(onAddMedia).toHaveBeenCalledWith(campaign);
    await choose('Clone');
    expect(actions.setDuplicateSource).toHaveBeenCalledWith(campaign);
    await choose('Move to another space');
    expect(actions.setMoveSource).toHaveBeenCalledWith(campaign);
    await choose('Export as ZIP (includes media)');
    expect(actions.handleBinaryExportCampaign).toHaveBeenCalledWith(campaign);
    await choose('Export as JSON (data only)');
    expect(actions.handleExportCampaign).toHaveBeenCalledWith(campaign);
    await choose('Archive');
    expect(actions.setConfirmArchive).toHaveBeenCalledWith(campaign);
    await choose('Delete');
    expect(actions.setConfirmDelete).toHaveBeenCalledWith(campaign);
  });

  it('shows work under way on its trigger, which stays usable, and disables only the action running', async () => {
    const user = userEvent.setup();
    render(<CampaignRowActions campaign={makeCampaign()} campaignActions={makeActions({ binaryExportingIds: new Set(['7']) })} />);
    const trigger = screen.getByRole('button', { name: 'More actions for Harbour' });
    expect(trigger).toHaveAttribute('aria-busy', 'true');
    expect(trigger).not.toBeDisabled();
    await user.click(trigger);
    expect(await screen.findByRole('menuitem', { name: 'Export as ZIP (includes media)' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('menuitem', { name: 'Clone' })).not.toHaveAttribute('aria-disabled', 'true');
  });
});
