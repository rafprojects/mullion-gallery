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
        expect(screen.getByRole('button', { name: /^Archive and revoke/ }).getAttribute('data-mullion-tone')).toBe('danger');
    });

    it('says so in words while revoking, not by colour alone (designer, 2026-11-03)', () => {
        // Rule 5: the button reads "Archive and revoke", and a line under the checkbox says what
        // cannot be undone. Untick it and both go back.
        const props = {
            opened: true,
            company: mockCompany,
            onArchiveRevokeAccessChange: vi.fn(),
            onClose: vi.fn(),
            onConfirm: vi.fn(),
            accessSaving: false,
        };
        const note = 'Revoked access is not restored if you restore these campaigns.';
        const { rerender } = render(<ArchiveCompanyModal {...props} archiveRevokeAccess={false} />);
        expect(screen.queryByText(note)).toBeNull();
        expect(screen.queryByText('Archive and revoke')).toBeNull();
        rerender(<ArchiveCompanyModal {...props} archiveRevokeAccess />);
        const confirm = screen.getByRole('button', { name: /^Archive and revoke/ });
        expect(confirm.textContent).toContain('Archive and revoke');
        expect(confirm.getAttribute('aria-label')).toBe('Archive and revoke access for Acme Corp');
        expect(screen.getByText(note)).toBeInTheDocument();
        expect(screen.getByRole('checkbox', { name: /Also revoke/ }).getAttribute('aria-describedby')).toBeTruthy();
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
