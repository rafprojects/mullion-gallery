import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@/test/test-utils';
import type { AccessSummaryItem, AdminCampaign } from '@/services/adminQuery';
import type { ApiClient } from '@/services/apiClient';
import type { CampaignActionsHandle } from '@/hooks/useAdminCampaignActions';
import { useCampaignsRows } from './useCampaignsRows';

const campaign = {
  id: '7', title: 'Harbour', description: 'Harbour photos', companyId: '', status: 'active', visibility: 'public',
  createdAt: '', updatedAt: '', tags: [], publishAt: '', unpublishAt: '', layoutTemplateId: '', categories: [],
  galleryOverrides: { mode: 'unified' },
} as unknown as AdminCampaign;

const actions = {
  selectedCampaignIds: new Set(), handleToggleCampaignSelect: vi.fn(), handleEdit: vi.fn(), setDuplicateSource: vi.fn(),
  setMoveSource: vi.fn(), handleExportCampaign: vi.fn(), handleBinaryExportCampaign: vi.fn(), binaryExportingIds: new Set(),
  setConfirmRestore: vi.fn(), setConfirmArchive: vi.fn(), setConfirmDelete: vi.fn(),
  restoringIds: new Set(), archivingIds: new Set(), deletingIds: new Set(),
} as unknown as CampaignActionsHandle;

const apiClient = { get: vi.fn().mockResolvedValue([]) } as unknown as ApiClient;

function Rows({ campaigns = [campaign], grantSummary }: { campaigns?: AdminCampaign[]; grantSummary?: Map<number, AccessSummaryItem> }) {
  const rows = useCampaignsRows({ campaigns, campaignActions: actions, apiClient, grantSummary });
  return <table><tbody>{rows}</tbody></table>;
}

// [P81-B] Designer, 2026-11-05: what a tooltip on something unfocusable said is visible text. "Custom gallery" goes on
// the description line in `textMuted`, its summary in the text a screen reader hears; the counts say what they count.
describe('useCampaignsRows', () => {
  // Designer, 2026-11-05 (the second answer): its own line every time, with no separator; a "·" ending the first line
  // when the cell wrapped read as a typo.
  it('puts "Custom gallery" on its own muted line below the description, with its summary for a screen reader', () => {
    render(<Rows />);
    const description = screen.getByText('Harbour photos');
    expect(description).toHaveTextContent(/^Harbour photos$/);
    const line = screen.getByText('Custom gallery (Mode: unified)').closest('.mullion-text') as HTMLElement;
    expect(line).not.toBe(description);
    expect(line).not.toHaveTextContent('·');
    expect(line).toHaveAttribute('data-mullion-tone', 'muted');
    expect(screen.queryByRole('img', { name: /^Custom gallery/ }), 'no icon beside the title').not.toBeInTheDocument();
    expect(line.querySelector('svg')?.getAttribute('stroke')).toBe('var(--mullion-color-text-muted)');
  });

  // Designer, 2026-11-04: an override the summary cannot describe still has its summary, in the same parentheses.
  it('describes a gallery whose overrides the summary cannot describe', () => {
    const nested = { ...campaign, galleryOverrides: { breakpoints: { desktop: { unified: { adapterId: 'masonry' } } } } } as unknown as AdminCampaign;
    render(<Rows campaigns={[nested]} />);
    expect(screen.getByText('Custom gallery (nested overrides)')).toBeInTheDocument();
  });

  it('shows the grant and pending counts as "3 active" and "2 pending"', () => {
    const summary = new Map([[7, { id: 7, title: 'Harbour', grantCount: 3, pendingRequestCount: 2, capacity: null }]]);
    render(<Rows grantSummary={summary} />);
    expect(screen.getByText('3 active')).toBeInTheDocument();
    expect(screen.getByText('2 pending')).toBeInTheDocument();
    expect(screen.getByText('3 active grants')).toBeInTheDocument();
    expect(screen.getByText('2 pending requests')).toBeInTheDocument();
  });
});
