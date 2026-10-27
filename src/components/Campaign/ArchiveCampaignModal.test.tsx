import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '../../test/test-utils';
import type { Campaign } from '@/types';
import { ArchiveCampaignModal } from './ArchiveCampaignModal';

const campaign = { id: '7', title: 'Harbour at dusk' } as Campaign;

describe('ArchiveCampaignModal', () => {
  it('confirms in the primary tone, since archiving can be undone', async () => {
    // [P81-A] Designer, 2026-10-27: danger is for what destroys or fails. A red Archive would
    // teach admins that red can mean "reversible", which costs us on the day it means Delete.
    render(<ArchiveCampaignModal opened campaign={campaign} onClose={vi.fn()} onConfirm={vi.fn()} />);
    const confirm = await screen.findByRole('button', { name: 'Archive campaign Harbour at dusk' });
    expect(confirm.getAttribute('data-mullion-tone')).toBe('primary');
  });
});
