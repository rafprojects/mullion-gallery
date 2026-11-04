import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@/test/test-utils';
import type { AdminCampaign } from '@/services/adminQuery';
import type { ApiClient } from '@/services/apiClient';
import type { CampaignActionsHandle } from '@/hooks/useAdminCampaignActions';
import { useCampaignsRows } from './useCampaignsRows';

const campaign = {
  id: '7', title: 'Harbour', description: '', companyId: '', status: 'active', visibility: 'public',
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

function Rows({ campaigns = [campaign] }: { campaigns?: AdminCampaign[] }) {
  const rows = useCampaignsRows({ campaigns, campaignActions: actions, apiClient });
  return <table><tbody>{rows}</tbody></table>;
}

// [P81-B] Designer, 2026-11-03: the custom-gallery icon is an annotation, quiet in `textMuted`; it was Mantine's
// violet. Its name and its tooltip are one string, so the table and the phone list say the same thing.
describe('useCampaignsRows', () => {
  it('draws the custom-gallery icon in textMuted, named as the phone list names it, its summary in parentheses', () => {
    render(<Rows />);
    const icon = screen.getByRole('img', { name: 'Custom gallery (Mode: unified)' });
    expect(icon.querySelector('svg')?.getAttribute('stroke')).toBe('var(--mullion-color-text-muted)');
  });

  // Designer, 2026-11-04: an override the summary cannot describe still names the icon, in the same parentheses. A
  // unified adapter saved while the mode is not unified is one: the summary reads the scopes the mode uses.
  it('names a gallery whose overrides the summary cannot describe', () => {
    const nested = { ...campaign, galleryOverrides: { breakpoints: { desktop: { unified: { adapterId: 'masonry' } } } } } as unknown as AdminCampaign;
    render(<Rows campaigns={[nested]} />);
    expect(screen.getByRole('img', { name: 'Custom gallery (nested overrides)' })).toBeInTheDocument();
  });
});
