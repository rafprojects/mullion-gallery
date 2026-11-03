import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@/test/test-utils';
import { ArchiveCompanyModal } from './ArchiveCompanyModal';

const mockCompany = {
    id: 1,
    name: 'Acme Corp',
    activeCampaigns: 2,
    campaigns: [
        { id: 1, title: 'Campaign A', status: 'active' },
        { id: 2, title: 'Campaign B', status: 'active' },
        { id: 3, title: 'Campaign C', status: 'archived' },
    ],
};

describe('ArchiveCompanyModal', () => {
    it('renders company name in the confirmation when opened', () => {
        render(
            <ArchiveCompanyModal
                opened={true}
                company={mockCompany}
                archiveRevokeAccess={false}
                onArchiveRevokeAccessChange={vi.fn()}
                onClose={vi.fn()}
                onConfirm={vi.fn()}
                accessSaving={false}
            />,
        );

        const title = screen.getByText('Archive all company campaigns');
        expect(screen.getByRole('dialog')).toContainElement(title);
    });

    it('confirms in primary, and in danger only while revoking grants, which restore does not undo', () => {
        // [P81-A] Rule 22: danger is for what destroys. The campaigns come back with Restore; a
        // revoked grant does not, so ticking "Also revoke" is what makes this confirm red.
        const props = {
            opened: true,
            company: mockCompany,
            onArchiveRevokeAccessChange: vi.fn(),
            onClose: vi.fn(),
            onConfirm: vi.fn(),
            accessSaving: false,
        };
        const { rerender } = render(<ArchiveCompanyModal {...props} archiveRevokeAccess={false} />);
        const confirm = () => screen.getByRole('button', { name: /Archive 2 campaigns? for Acme Corp/i });
        expect(confirm().getAttribute('data-mullion-tone')).toBe('primary');
        rerender(<ArchiveCompanyModal {...props} archiveRevokeAccess />);
        expect(confirm().getAttribute('data-mullion-tone')).toBe('danger');
    });

    it('renders with null company without crashing', () => {
        expect(() =>
            render(
                <ArchiveCompanyModal
                    opened={true}
                    company={null}
                    archiveRevokeAccess={false}
                    onArchiveRevokeAccessChange={vi.fn()}
                    onClose={vi.fn()}
                    onConfirm={vi.fn()}
                    accessSaving={false}
                />,
            ),
        ).not.toThrow();
    });
});
