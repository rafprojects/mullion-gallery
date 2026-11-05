import { describe, it, expect, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { render, screen, fireEvent, within } from '@/test/test-utils';
import { CampaignsMobileList } from './CampaignsMobileList';
import type { AdminCampaign } from '@/services/adminQuery';
import type { CampaignActionsHandle } from '@/hooks/useAdminCampaignActions';

function makeCampaign(overrides: Partial<AdminCampaign> = {}): AdminCampaign {
  return {
    id: '1',
    title: 'Test Campaign',
    description: '',
    companyId: '',
    status: 'active',
    visibility: 'public',
    createdAt: '',
    updatedAt: '',
    tags: [],
    publishAt: '',
    unpublishAt: '',
    layoutTemplateId: '',
    categories: [],
    ...overrides,
  };
}

function makeCampaignActions(overrides: Partial<CampaignActionsHandle> = {}): CampaignActionsHandle {
  return {
    selectedCampaignIds: new Set(),
    handleToggleCampaignSelect: vi.fn(),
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

const defaultProps = {
  isLoading: false,
  error: null,
  campaigns: [makeCampaign()],
  campaignActions: makeCampaignActions(),
  page: 1,
  totalPages: 1,
  total: 1,
  onPageChange: vi.fn(),
};

describe('CampaignsMobileList — rendering', () => {
  it('shows loader when isLoading is true', () => {
    render(<CampaignsMobileList {...defaultProps} isLoading campaigns={[]} />);
    // [P81-A] The framework's loader is a status, named by its label.
    expect(screen.getByRole('status')).toBeTruthy();
  });

  it('shows error message when error is set', () => {
    render(<CampaignsMobileList {...defaultProps} error="Something went wrong" campaigns={[]} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
  });

  it('renders a card for each campaign', () => {
    const campaigns = [makeCampaign({ id: '1', title: 'Alpha' }), makeCampaign({ id: '2', title: 'Beta' })];
    render(<CampaignsMobileList {...defaultProps} campaigns={campaigns} total={2} />);
    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(screen.getByText('Beta')).toBeInTheDocument();
  });

  it('renders campaign description when present', () => {
    render(<CampaignsMobileList {...defaultProps} campaigns={[makeCampaign({ description: 'A nice campaign' })]} />);
    expect(screen.getByText('A nice campaign')).toBeInTheDocument();
  });

  it('renders status badge', () => {
    render(<CampaignsMobileList {...defaultProps} />);
    expect(screen.getByText('active')).toBeInTheDocument();
  });

  it('renders visibility badge', () => {
    render(<CampaignsMobileList {...defaultProps} />);
    expect(screen.getByText('public')).toBeInTheDocument();
  });

  // [P81-B] Designer, 2026-11-03: the viewer's form, Edit plus a More actions menu, shared with the table.
  it('shows Edit and a More actions menu as its only actions', () => {
    render(<CampaignsMobileList {...defaultProps} />);
    const card = screen.getByText('Test Campaign').closest('.mullion-card') as HTMLElement;
    expect(within(card).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual([
      'Edit Test Campaign',
      'More actions for Test Campaign',
    ]);
  });

  it('offers Add media and Move, as the table does, when the host passes them', async () => {
    const user = userEvent.setup();
    render(<CampaignsMobileList {...defaultProps} onAddMedia={vi.fn()} canMoveCampaigns />);
    await user.click(screen.getByRole('button', { name: 'More actions for Test Campaign' }));
    expect(await screen.findByRole('menuitem', { name: 'Add media' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Move to another space' })).toBeInTheDocument();
  });

  it('shows pagination when totalPages > 1', () => {
    render(<CampaignsMobileList {...defaultProps} totalPages={3} total={30} />);
    expect(screen.getByText('30 campaigns')).toBeInTheDocument();
  });

  it('does not show pagination when only one page', () => {
    render(<CampaignsMobileList {...defaultProps} totalPages={1} />);
    expect(screen.queryByText(/campaigns/)).not.toBeInTheDocument();
  });
});

describe('CampaignsMobileList — scheduled badges', () => {
  it('shows Scheduled badge for future publishAt', () => {
    const future = new Date(Date.now() + 86_400_000).toISOString();
    render(<CampaignsMobileList {...defaultProps} campaigns={[makeCampaign({ publishAt: future })]} />);
    expect(screen.getByText('Scheduled')).toBeInTheDocument();
  });

  it('shows Expired badge for past unpublishAt', () => {
    const past = new Date(Date.now() - 86_400_000).toISOString();
    render(<CampaignsMobileList {...defaultProps} campaigns={[makeCampaign({ unpublishAt: past })]} />);
    expect(screen.getByText('Expired')).toBeInTheDocument();
  });

  it('shows Expiring soon badge when unpublishAt is within 24 hours', () => {
    const soon = new Date(Date.now() + 3_600_000).toISOString();
    render(<CampaignsMobileList {...defaultProps} campaigns={[makeCampaign({ unpublishAt: soon })]} />);
    expect(screen.getByText('Expiring soon')).toBeInTheDocument();
  });
});

describe('CampaignsMobileList — interactions', () => {
  it('calls handleEdit when Edit button clicked', () => {
    const handleEdit = vi.fn();
    render(<CampaignsMobileList {...defaultProps} campaignActions={makeCampaignActions({ handleEdit })} />);
    fireEvent.click(screen.getByRole('button', { name: /edit/i }));
    expect(handleEdit).toHaveBeenCalledWith(expect.objectContaining({ id: '1' }));
  });

  it('reaches Clone, Archive and Delete through the More actions menu', async () => {
    const user = userEvent.setup();
    const actions = makeCampaignActions();
    render(<CampaignsMobileList {...defaultProps} campaignActions={actions} />);
    for (const name of ['Clone', 'Archive', 'Delete']) {
      await user.click(screen.getByRole('button', { name: 'More actions for Test Campaign' }));
      await user.click(await screen.findByRole('menuitem', { name }));
    }
    expect(actions.setDuplicateSource).toHaveBeenCalledWith(expect.objectContaining({ id: '1' }));
    expect(actions.setConfirmArchive).toHaveBeenCalledWith(expect.objectContaining({ id: '1' }));
    expect(actions.setConfirmDelete).toHaveBeenCalledWith(expect.objectContaining({ id: '1' }));
  });

  it('reaches Restore through the menu on an archived campaign', async () => {
    const user = userEvent.setup();
    const setConfirmRestore = vi.fn();
    render(<CampaignsMobileList
      {...defaultProps}
      campaigns={[makeCampaign({ status: 'archived' })]}
      campaignActions={makeCampaignActions({ setConfirmRestore })}
    />);
    await user.click(screen.getByRole('button', { name: 'More actions for Test Campaign' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Restore' }));
    expect(setConfirmRestore).toHaveBeenCalledWith(expect.objectContaining({ id: '1' }));
  });

  // [P81-B] Designer, 2026-11-03: the selected card's edge repeats the checkbox's state in `primaryStroke`, as a
  // checked chip's edge does; it was Mantine's blue.
  it('draws a selected card\'s edge in primaryStroke', () => {
    render(<CampaignsMobileList {...defaultProps} campaignActions={makeCampaignActions({ selectedCampaignIds: new Set(['1']) })} />);
    const card = screen.getByText('Test Campaign').closest('.mullion-card') as HTMLElement;
    expect(card).toHaveAttribute('data-selected');
    expect(card.style.borderColor).toBe('var(--mullion-color-primary-stroke)');
  });

  // [P81-B] Designer, 2026-11-05: the card says what a campaign is in badges, so a custom gallery is one more, neutral,
  // in the badge row; the icon at the card's corner, whose summary was only in a tooltip, goes.
  it('shows a custom gallery as a neutral badge in the badge row, with its summary for a screen reader', () => {
    render(<CampaignsMobileList {...defaultProps} campaigns={[makeCampaign({ galleryOverrides: { mode: 'unified' } } as Partial<AdminCampaign>)]} />);
    expect(screen.queryByRole('img', { name: /^Custom gallery/ })).not.toBeInTheDocument();
    const badge = screen.getByText('Custom gallery').closest('.mullion-badge') as HTMLElement;
    expect(badge).toHaveAttribute('data-mullion-tone', 'default');
    expect(badge).toHaveTextContent('Custom gallery (Mode: unified)');
  });

  it('always shows checkbox without needing a select mode toggle', () => {
    render(<CampaignsMobileList {...defaultProps} />);
    expect(screen.getByRole('checkbox')).toBeInTheDocument();
  });

  it('shows grant count tooltip badge when grantSummary provided', () => {
    const grantSummary = new Map([[1, { grantCount: 3, userId: 'u1' }]]);
    render(<CampaignsMobileList {...defaultProps} grantSummary={grantSummary as never} />);
    expect(screen.getByText(/3 grants/)).toBeInTheDocument();
  });
});
