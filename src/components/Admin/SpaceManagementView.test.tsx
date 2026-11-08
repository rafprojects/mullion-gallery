import { describe, it, expect, vi, beforeEach } from 'vitest';
import userEvent from '@testing-library/user-event';
import { render, screen, fireEvent, waitFor } from '@/test/test-utils';
import { SpaceManagementView } from './SpaceManagementView';
import type { ApiClient } from '@/services/apiClient';

const DELEGATED_SPACE = {
  id: 10,
  slug: 'delegated-space',
  name: 'Delegated Space',
  isolationMode: 'delegated' as const,
  isDefault: false,
  archived: false,
  grantCount: 0,
  effectiveLevel: 'owner' as const,
  createdAt: '2025-01-01',
  updatedAt: '2025-01-01',
};

const OPEN_SPACE = {
  id: 11,
  slug: 'open-space',
  name: 'Open Space',
  isolationMode: 'open' as const,
  isDefault: true,
  archived: false,
  grantCount: 0,
  effectiveLevel: 'owner' as const,
  createdAt: '2025-01-01',
  updatedAt: '2025-01-01',
};

const ASSET_A = { id: 'ov-uuid-1', url: 'https://ex.com/ov1.png', name: 'Asset Alpha', isUniversal: false, tags: [], uploadedAt: '2025-01-01' };
const ASSET_B = { id: 'ov-uuid-2', url: 'https://ex.com/ov2.png', name: 'Asset Beta', isUniversal: false, tags: [], uploadedAt: '2025-01-01' };
const FONT_A = { id: 'fo-uuid-1', url: 'https://ex.com/fa.woff2', name: 'Font Alpha', filename: 'fa.woff2', format: 'woff2', uploadedAt: '2025-01-01' };

const ARCHIVED_SPACE = {
  ...DELEGATED_SPACE,
  id: 12,
  slug: 'old-harbour',
  name: 'Old Harbour',
  archived: true,
};

function createMockApiClient(overrides: Partial<ApiClient> = {}): ApiClient {
  const get = vi.fn().mockImplementation((url: string) => {
    if (/\/spaces\/\d+\/library/.test(url)) {
      return Promise.resolve({ asset: ['ov-uuid-1'], font: [] });
    }
    if (/\/spaces\/\d+\/access/.test(url)) {
      return Promise.resolve([]);
    }
    if (/\/spaces($|\?)/.test(url) || url.endsWith('/spaces')) {
      return Promise.resolve(url.includes('include_archived=1') ? [DELEGATED_SPACE, OPEN_SPACE, ARCHIVED_SPACE] : [DELEGATED_SPACE, OPEN_SPACE]);
    }
    if (url.includes('/admin/asset-library')) {
      return Promise.resolve([ASSET_A, ASSET_B]);
    }
    if (url.includes('/admin/font-library')) {
      return Promise.resolve([FONT_A]);
    }
    return Promise.resolve([]);
  });

  return {
    get,
    post: vi.fn().mockResolvedValue({}),
    put: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
    postForm: vi.fn().mockResolvedValue({}),
    getBaseUrl: vi.fn().mockReturnValue('http://test'),
    getAuthHeaders: vi.fn().mockResolvedValue({}),
    ...overrides,
  } as unknown as ApiClient;
}

async function selectSpace(name: string) {
  await waitFor(() => expect(screen.getByText(name)).toBeInTheDocument());
  fireEvent.click(screen.getByText(name));
}

async function clickTab(label: string) {
  const tab = screen.getByRole('tab', { name: label });
  fireEvent.click(tab);
}

function renderView(apiClient: ApiClient, isSystemAdmin = false) {
  render(
    <SpaceManagementView
      apiClient={apiClient}
      onNotify={vi.fn()}
      onSpacesChanged={vi.fn()}
      isSystemAdmin={isSystemAdmin}
    />,
  );
}

describe('SpaceManagementView — create-space gating (P53-A)', () => {
  let apiClient: ReturnType<typeof createMockApiClient>;

  beforeEach(() => {
    apiClient = createMockApiClient();
    vi.clearAllMocks();
  });

  it('hides the create-space form for a non-system-admin', async () => {
    renderView(apiClient, false);
    // The space list still loads (editors can manage spaces they can access)…
    await waitFor(() => expect(screen.getByText('Open Space')).toBeInTheDocument());
    // …but creating a new space is system-admin only (spaces.create).
    expect(screen.queryByText(/Create new space/i)).not.toBeInTheDocument();
  });

  it('shows the create-space form for a system admin', async () => {
    renderView(apiClient, true);
    await waitFor(() => expect(screen.getByText('Open Space')).toBeInTheDocument());
    expect(screen.getByText(/Create new space/i)).toBeInTheDocument();
  });
});

// [P81-B] The carried row "wp-admin Spaces": a space was chosen only by clicking its bare row, which the keyboard
// cannot reach. Each name is now a button, and the chosen one is marked current.
describe('SpaceManagementView: choosing a space', () => {
  let apiClient: ReturnType<typeof createMockApiClient>;

  beforeEach(() => {
    apiClient = createMockApiClient();
    vi.clearAllMocks();
  });

  it('offers each space as a button the keyboard reaches, and marks the chosen one current', async () => {
    const user = userEvent.setup();
    renderView(apiClient);
    const open = await screen.findByRole('button', { name: 'Open Space' });
    const delegated = screen.getByRole('button', { name: 'Delegated Space' });
    expect(open).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('tab', { name: 'Settings' })).toHaveAttribute('aria-disabled', 'true');

    delegated.focus();
    await user.keyboard('{Enter}');
    expect(delegated).toHaveAttribute('aria-current', 'true');
    expect(open).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('tab', { name: 'Settings' })).not.toHaveAttribute('aria-disabled', 'true');
    expect(delegated.closest('tr')).toHaveAttribute('data-selected');

    open.focus();
    await user.keyboard(' ');
    expect(open).toHaveAttribute('aria-current', 'true');
    expect(delegated).not.toHaveAttribute('aria-current');
  });

  it('still selects a space when its row is clicked anywhere', async () => {
    renderView(apiClient);
    await screen.findByRole('button', { name: 'Open Space' });
    fireEvent.click(screen.getByText('open-space'));
    expect(screen.getByRole('button', { name: 'Open Space' })).toHaveAttribute('aria-current', 'true');
  });

  it('labels the default space with a plain "default" badge', async () => {
    renderView(apiClient);
    const row = (await screen.findByText('open-space')).closest('tr')!;
    expect(row).toHaveTextContent(/default/);
    expect(row.textContent).not.toMatch(/\{\{|\(default\)/);
  });

  it('draws the chosen row in the theme, not in a Mantine colour', async () => {
    renderView(apiClient);
    const row = (await screen.findByText('open-space')).closest('tr')!;
    fireEvent.click(row);
    expect(row.getAttribute('style') ?? '').not.toMatch(/mantine/);
  });
});

// [P81-B] Designer, 2026-11-05: Archive was a red bin, which says delete, and nothing could undo it. An archived
// space can now be restored, so Archive is neutral with the archive-box glyph, and the list can include archived spaces.
describe('SpaceManagementView: archiving and restoring a space', () => {
  let apiClient: ReturnType<typeof createMockApiClient>;

  beforeEach(() => {
    apiClient = createMockApiClient();
    vi.clearAllMocks();
  });

  it('draws Archive as a neutral action, not a danger one', async () => {
    renderView(apiClient);
    const archive = await screen.findByRole('button', { name: 'Archive Delegated Space' });
    expect(archive).not.toHaveAttribute('data-mullion-tone', 'danger');
  });

  it('hides archived spaces until "Include archived" is on, then offers each a Restore', async () => {
    renderView(apiClient);
    await screen.findByRole('button', { name: 'Open Space' });
    expect(screen.queryByText('Old Harbour')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('switch', { name: 'Include archived' }));
    const name = await screen.findByText('Old Harbour');
    const row = name.closest('tr')!;
    expect(row).toHaveTextContent('Archived');
    expect(screen.queryByRole('button', { name: 'Old Harbour' }), 'an archived space is not chosen').not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Restore Old Harbour' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Archive Old Harbour' })).not.toBeInTheDocument();
  });

  it('restores a space through its own route, and says so', async () => {
    const onNotify = vi.fn();
    render(<SpaceManagementView apiClient={apiClient} onNotify={onNotify} onSpacesChanged={vi.fn()} />);
    await screen.findByRole('button', { name: 'Open Space' });
    fireEvent.click(screen.getByRole('switch', { name: 'Include archived' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Restore Old Harbour' }));
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/wp-json/mullion-gallery/v1/spaces/12/restore', {}));
    await waitFor(() => expect(onNotify).toHaveBeenCalledWith({ type: 'success', text: 'Space "Old Harbour" restored' }));
  });
});

describe('SpaceManagementView — Library tab', () => {
  let apiClient: ReturnType<typeof createMockApiClient>;

  beforeEach(() => {
    apiClient = createMockApiClient();
    vi.clearAllMocks();
  });

  it('Library tab is disabled when no space is selected', async () => {
    renderView(apiClient);
    await waitFor(() => expect(screen.getByRole('tab', { name: 'Library' })).toBeInTheDocument());
    expect(screen.getByRole('tab', { name: 'Library' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('Library tab is enabled for open spaces and explains why there is nothing to manage', async () => {
    renderView(apiClient);
    await selectSpace('Open Space');
    const tab = screen.getByRole('tab', { name: 'Library' });
    expect(tab).not.toHaveAttribute('aria-disabled', 'true');
    await clickTab('Library');
    await waitFor(() =>
      expect(screen.getByText(/per-space selection only applies to/i)).toBeInTheDocument(),
    );
  });

  it('Library tab is enabled for delegated spaces', async () => {
    renderView(apiClient);
    await selectSpace('Delegated Space');
    expect(screen.getByRole('tab', { name: 'Library' })).not.toHaveAttribute('aria-disabled', 'true');
  });

  it('shows the asset grid and font controls after selecting Library tab', async () => {
    renderView(apiClient);
    await selectSpace('Delegated Space');
    await clickTab('Library');

    await waitFor(() => {
      expect(screen.getByRole('checkbox', { name: 'Asset Alpha' })).toBeInTheDocument();
      expect(screen.getByRole('checkbox', { name: 'Asset Beta' })).toBeInTheDocument();
      expect(screen.getByRole('checkbox', { name: 'Font Alpha' })).toBeInTheDocument();
    });
  });

  it('reflects current associations — associated asset is selected', async () => {
    renderView(apiClient);
    await selectSpace('Delegated Space');
    await clickTab('Library');

    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Asset Alpha' })).toBeInTheDocument());

    // ov-uuid-1 is associated → checked; ov-uuid-2 is not.
    expect(screen.getByRole('checkbox', { name: 'Asset Alpha' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Asset Beta' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Font Alpha' })).not.toBeChecked();
  });

  it('calls POST with assetType "asset" when an asset is associated', async () => {
    renderView(apiClient);
    await selectSpace('Delegated Space');
    await clickTab('Library');

    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Asset Beta' })).toBeInTheDocument());
    fireEvent.click(screen.getByRole('checkbox', { name: 'Asset Beta' }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        expect.stringContaining('/spaces/10/library'),
        { assetType: 'asset', assetId: 'ov-uuid-2' },
      );
    });
  });

  it('calls DELETE with assetType=asset query params when an asset is dissociated', async () => {
    renderView(apiClient);
    await selectSpace('Delegated Space');
    await clickTab('Library');

    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Asset Alpha' })).toBeInTheDocument());
    fireEvent.click(screen.getByRole('checkbox', { name: 'Asset Alpha' }));

    await waitFor(() => {
      expect(apiClient.delete).toHaveBeenCalled();
      const deleteUrl = (apiClient.delete as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
      expect(deleteUrl).toContain('/spaces/10/library');
      expect(deleteUrl).toContain('assetType=asset');
      expect(deleteUrl).toContain('assetId=ov-uuid-1');
    });
  });

  it('shows empty-state text when the global asset library is empty', async () => {
    const emptyClient = createMockApiClient({
      get: vi.fn().mockImplementation((url: string) => {
        if (/\/spaces\/\d+\/library/.test(url)) return Promise.resolve({ asset: [], font: [] });
        if (/\/spaces($|\?)/.test(url) || url.endsWith('/spaces')) return Promise.resolve([DELEGATED_SPACE]);
        if (url.includes('/admin/asset-library')) return Promise.resolve([]);
        if (url.includes('/admin/font-library')) return Promise.resolve([]);
        return Promise.resolve([]);
      }),
    });
    renderView(emptyClient);
    await selectSpace('Delegated Space');
    await clickTab('Library');

    await waitFor(() => expect(screen.getByText(/No assets in the global library yet/i)).toBeInTheDocument());
  });
});

// P75-I: space grants are viewer-only (P53-D reduced the endpoint's access_level
// enum to ['viewer']). This suite used to assert the P51-H dropdown POSTing
// `access_level: 'owner'` — the exact payload the server answers with
// "Invalid parameter(s): access_level". The role is a read-only badge now, and
// the grant form can only ever send 'viewer'.
describe('SpaceManagementView — Access tab role display (P75-I)', () => {
  const GRANT = {
    userId: 42,
    user: { displayName: 'Dana', email: 'dana@example.com' },
    access_level: 'viewer',
    grantedAt: '2025-01-01',
  };

  function clientWithGrants(grant: Record<string, unknown> = GRANT) {
    return createMockApiClient({
      get: vi.fn().mockImplementation((url: string) => {
        if (/\/spaces\/\d+\/resolve-user/.test(url)) return Promise.resolve({ found: true, id: 42 });
        if (/\/spaces\/\d+\/access/.test(url)) return Promise.resolve([grant]);
        if (/\/spaces($|\?)/.test(url) || url.endsWith('/spaces')) return Promise.resolve([DELEGATED_SPACE]);
        return Promise.resolve([]);
      }),
    });
  }

  beforeEach(() => vi.clearAllMocks());

  it('renders the grant role as a read-only badge reflecting the current level', async () => {
    renderView(clientWithGrants());
    await selectSpace('Delegated Space');
    await clickTab('Access');

    // [P81-B] Found by its role word: a badge is a span, which may not carry the aria-label it had.
    const row = (await screen.findByText('Dana')).closest('tr')!;
    const badge = [...row.querySelectorAll('.mullion-badge')].find((b) => /Viewer|Editor|Owner/.test(b.textContent ?? ''))!;
    expect(badge).toHaveTextContent(/viewer/i);
    expect(badge).not.toHaveAttribute('aria-label');
    expect(screen.queryByRole('option')).not.toBeInTheDocument();
  });

  it('still shows a legacy owner-level grant at its stored level', async () => {
    renderView(clientWithGrants({ ...GRANT, access_level: 'owner' }));
    await selectSpace('Delegated Space');
    await clickTab('Access');

    const row = (await screen.findByText('Dana')).closest('tr')!;
    const badge = [...row.querySelectorAll('.mullion-badge')].find((b) => /Viewer|Editor|Owner/.test(b.textContent ?? ''))!;
    expect(badge).toHaveTextContent(/Owner \(view-only\)/);
    expect(badge).toHaveTextContent(/treated as view-only/);
  });

  it('grants at the viewer level — the only one the server accepts', async () => {
    const apiClient = clientWithGrants();
    renderView(apiClient);
    await selectSpace('Delegated Space');
    await clickTab('Access');

    fireEvent.change(await screen.findByLabelText('User email'), { target: { value: 'dana@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Grant' }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/wp-json/mullion-gallery/v1/spaces/10/access',
        { userId: 42, access_level: 'viewer' },
      );
    });
  });

  it('offers no grantable role other than viewer', async () => {
    renderView(clientWithGrants());
    await selectSpace('Delegated Space');
    await clickTab('Access');

    await userEvent.setup().click(await screen.findByRole('combobox', { name: 'Role' }));
    expect(await screen.findByRole('option', { name: 'Viewer' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Editor' })).not.toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Owner' })).not.toBeInTheDocument();
  });
});

// P64-G: space-level revoke used to fire the DELETE instantly on click. It now
// goes through a confirm dialog, matching the campaign/company Access tab.
describe('SpaceManagementView — Access revoke confirmation (P64-G)', () => {
  const GRANT = {
    userId: 42,
    user: { displayName: 'Dana', email: 'dana@example.com' },
    access_level: 'viewer',
    grantedAt: '2025-01-01',
  };

  function clientWithGrants() {
    return createMockApiClient({
      get: vi.fn().mockImplementation((url: string) => {
        if (/\/spaces\/\d+\/access/.test(url)) return Promise.resolve([GRANT]);
        if (/\/spaces($|\?)/.test(url) || url.endsWith('/spaces')) return Promise.resolve([DELEGATED_SPACE]);
        return Promise.resolve([]);
      }),
    });
  }

  beforeEach(() => vi.clearAllMocks());

  async function openAccessTab(apiClient: ApiClient) {
    renderView(apiClient);
    await selectSpace('Delegated Space');
    await clickTab('Access');
    await screen.findByText('Dana');
  }

  it('opens a confirm dialog instead of revoking immediately on click', async () => {
    const apiClient = clientWithGrants();
    await openAccessTab(apiClient);

    fireEvent.click(screen.getByRole('button', { name: /revoke access/i }));

    expect(await screen.findByText(/revoke space access\?/i)).toBeInTheDocument();
    expect(apiClient.delete).not.toHaveBeenCalled();
  });

  it('does not call DELETE when the dialog is cancelled', async () => {
    const apiClient = clientWithGrants();
    await openAccessTab(apiClient);

    fireEvent.click(screen.getByRole('button', { name: /revoke access/i }));
    await screen.findByText(/revoke space access\?/i);
    fireEvent.click(screen.getByRole('button', { name: /^cancel$/i }));

    expect(apiClient.delete).not.toHaveBeenCalled();
  });

  it('calls DELETE to the space access endpoint when confirmed', async () => {
    const apiClient = clientWithGrants();
    await openAccessTab(apiClient);

    fireEvent.click(screen.getByRole('button', { name: /revoke access/i }));
    await screen.findByText(/revoke space access\?/i);
    fireEvent.click(screen.getByRole('button', { name: /^revoke$/i }));

    await waitFor(() => {
      expect(apiClient.delete).toHaveBeenCalledWith('/wp-json/mullion-gallery/v1/spaces/10/access/42');
    });
  });
});

// [P81-B] Found on the dev site (2026-11-08): the wp-admin Spaces page opened a space's Settings without its name, so
// the drawer's title read "Space 10" rather than the space it edits.
describe('SpaceManagementView, a space\'s Settings', () => {
  it('names the space in the drawer\'s title', async () => {
    renderView(createMockApiClient(), true);
    await selectSpace('Delegated Space');
    await clickTab('Settings');
    fireEvent.click(await screen.findByRole('button', { name: 'Configure display settings' }));
    const drawer = await screen.findByRole('dialog', { name: /^Settings/ }, { timeout: 5_000 });
    expect(drawer).toHaveAccessibleName(/Delegated Space/);
  });
});
