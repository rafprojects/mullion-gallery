import { useState, useCallback, useEffect } from 'react';
import {
  IconPlus, IconTrash, IconAlertCircle, IconUserPlus, IconSettings, IconInfoCircle, IconArchive, IconArchiveOff,
} from '@tabler/icons-react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { ApiClient } from '@/services/apiClient';
import { useSpaces } from '@/services/adminQuery';
import { SettingsPanel } from './SettingsPanel';
import { SpaceAssetLibrary } from './SpaceAssetLibrary';
import type { AssetLibraryItem } from '@/components/Admin/LayoutBuilder/BuilderDockContext';
import type { FontLibraryEntry } from '@mullion/shared-utils';
import { uiRem, Stack, Group, Text, Alert, Center, Badge, Button, ActionIcon, Switch, Checkbox, TextInput, confirm, VisuallyHidden, Tooltip, Select, Tabs, Loader, Table, Divider, UnstyledButton } from '@/ui';
import styles from './SpaceManagementView.module.scss';

interface SpaceGrant {
  userId: number;
  user?: { displayName: string; email: string };
  access_level?: string;
  grantedAt?: string;
  expires_at?: string | null;
  is_expired?: boolean;
}

export interface SpaceManagementViewProps {
  apiClient: ApiClient;
  onNotify: (message: { type: 'error' | 'success'; text: string }) => void;
  onSpacesChanged: () => void;
  /**
   * P53-A: creating a space is a System Admin action (`spaces.create` =
   * require_system_admin). Editors can manage spaces they have access to
   * (archive / settings / access / library) but not create new ones.
   */
  isSystemAdmin?: boolean;
}

/**
 * Full space management UI (create / archive / per-space settings / access grants).
 * Rendered both inside SpaceManagementModal (admin panel header) and standalone
 * on the WP-admin "Spaces" page (see main.tsx #mullion-spaces-admin mount).
 */
export function SpaceManagementView({ apiClient, onNotify, onSpacesChanged, isSystemAdmin = false }: SpaceManagementViewProps) {
  const { t } = useTranslation('mullion');
  // P53-D → P75-I: space grants are viewer-only. The server's access_level enum
  // is ['viewer']; managing a space comes from the mullion_editor role plus space
  // access, not from the grant level. Offering Editor/Owner here made every
  // default grant fail with rest_invalid_param ("Invalid parameter(s): access_level").
  const spaceRoleOptions = [
    { value: 'viewer', label: t('admin_space_role_viewer', 'Viewer') },
  ];
  // Display-only labels: 'viewer' is the sole grantable level, the other two
  // only ever render for grants stored before P53-D.
  const spaceRoleLabel = (level: string) => {
    if (level === 'editor') return t('admin_space_role_editor', 'Editor');
    if (level === 'owner') return t('admin_space_role_owner', 'Owner');
    return t('admin_space_role_viewer', 'Viewer');
  };
  const [includeArchived, setIncludeArchived] = useState(false);
  const { spaces, spacesLoading, mutateSpaces } = useSpaces(apiClient, { includeArchived });
  const [selectedSpaceId, setSelectedSpaceId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<string | null>('spaces');

  // Create space form
  const [createName, setCreateName] = useState('');
  const [createSlug, setCreateSlug] = useState('');
  const [createIsolation, setCreateIsolation] = useState(false);
  const [createSaving, setCreateSaving] = useState(false);

  // Grant management
  const [grantEmail, setGrantEmail] = useState('');
  const [grantRole, setGrantRole] = useState<string>('viewer');
  const [grantSaving, setGrantSaving] = useState(false);

  const [settingsPanelOpen, setSettingsPanelOpen] = useState(false);
  const selectedSpace = spaces.find((s) => s.id === selectedSpaceId) ?? null;

  // Close the settings drawer whenever the selected space changes.
  useEffect(() => { setSettingsPanelOpen(false); }, [selectedSpaceId]);

  const { data: grants, isLoading: grantsLoading, refetch: refetchGrants } = useQuery({
    queryKey: ['space-grants', apiClient.getBaseUrl(), selectedSpaceId],
    queryFn: async () => {
      const res = await apiClient.get<{ items?: SpaceGrant[] } | SpaceGrant[]>(
        `/wp-json/mullion-gallery/v1/spaces/${selectedSpaceId}/access`
      );
      if (Array.isArray(res)) return res;
      return (res as { items?: SpaceGrant[] }).items ?? [];
    },
    enabled: selectedSpaceId !== null && activeTab === 'access',
    staleTime: 30_000,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const libraryTabActive = activeTab === 'library';
  const isDelegated = selectedSpace?.isolationMode === 'delegated';

  const { data: allAssets, isLoading: assetsLoading } = useQuery({
    queryKey: ['asset-library', apiClient.getBaseUrl()],
    queryFn: async () =>
      (await apiClient.get<AssetLibraryItem[]>('/wp-json/mullion-gallery/v1/admin/asset-library')) ?? [],
    enabled: libraryTabActive && isDelegated,
    staleTime: 30_000,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const { data: allFonts, isLoading: fontsLoading } = useQuery({
    queryKey: ['font-library', apiClient.getBaseUrl()],
    queryFn: async () =>
      (await apiClient.get<FontLibraryEntry[]>('/wp-json/mullion-gallery/v1/admin/font-library')) ?? [],
    enabled: libraryTabActive && isDelegated,
    staleTime: 30_000,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const { data: spaceLibrary, isLoading: libraryLoading, refetch: refetchLibrary } = useQuery({
    queryKey: ['space-library', apiClient.getBaseUrl(), selectedSpaceId],
    queryFn: async () =>
      apiClient.get<{ asset: string[]; font: string[] }>(
        `/wp-json/mullion-gallery/v1/spaces/${selectedSpaceId}/library`
      ),
    enabled: libraryTabActive && isDelegated && selectedSpaceId !== null,
    staleTime: 30_000,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const toggleLibraryAsset = useCallback(async (
    assetType: 'asset' | 'font',
    assetId: string,
    checked: boolean,
  ): Promise<void> => {
    if (!selectedSpaceId) return;
    if (checked) {
      await apiClient.post(`/wp-json/mullion-gallery/v1/spaces/${selectedSpaceId}/library`, {
        assetType,
        assetId,
      });
    } else {
      const params = new URLSearchParams({ assetType, assetId });
      await apiClient.delete(
        `/wp-json/mullion-gallery/v1/spaces/${selectedSpaceId}/library?${params.toString()}`
      );
    }
  }, [apiClient, selectedSpaceId]);

  const handleLibraryToggle = useCallback(async (
    assetType: 'asset' | 'font',
    assetId: string,
    checked: boolean,
  ) => {
    try {
      await toggleLibraryAsset(assetType, assetId, checked);
      await refetchLibrary();
    } catch (err) {
      onNotify({ type: 'error', text: (err as Error).message ?? t('admin_space_lib_fail', 'Failed to update library') });
    }
  }, [toggleLibraryAsset, refetchLibrary, onNotify, t]);

  const handleBulkLibraryToggle = useCallback(async (assetIds: string[], associated: boolean) => {
    const current = new Set(spaceLibrary?.asset ?? []);
    // Only act on assets that actually need changing.
    const targets = assetIds.filter((id) => associated ? !current.has(id) : current.has(id));
    if (targets.length === 0) return;
    try {
      for (const id of targets) {
        await toggleLibraryAsset('asset', id, associated);
      }
      await refetchLibrary();
    } catch (err) {
      onNotify({ type: 'error', text: (err as Error).message ?? t('admin_space_lib_fail', 'Failed to update library') });
    }
  }, [spaceLibrary, toggleLibraryAsset, refetchLibrary, onNotify, t]);

  const autoSlug = (name: string) =>
    name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  const handleNameChange = useCallback((name: string) => {
    setCreateName(name);
    if (!createSlug || createSlug === autoSlug(createName)) {
      setCreateSlug(autoSlug(name));
    }
  }, [createName, createSlug]);

  const handleCreateSpace = useCallback(async () => {
    if (!createName.trim()) return;
    setCreateSaving(true);
    try {
      const res = await apiClient.post<{ id: number }>('/wp-json/mullion-gallery/v1/spaces', {
        name: createName.trim(),
        slug: createSlug.trim() || autoSlug(createName.trim()),
        isolation_mode: createIsolation ? 'delegated' : 'open',
      });
      setCreateName('');
      setCreateSlug('');
      setCreateIsolation(false);
      await mutateSpaces();
      onSpacesChanged();
      onNotify({ type: 'success', text: t('admin_space_created', 'Space "{{name}}" created', { name: createName.trim() }) });
      setSelectedSpaceId(res.id);
      setActiveTab('settings');
    } catch (err) {
      onNotify({ type: 'error', text: (err as Error).message ?? t('admin_space_create_fail', 'Failed to create space') });
    } finally {
      setCreateSaving(false);
    }
  }, [apiClient, createName, createSlug, createIsolation, mutateSpaces, onSpacesChanged, onNotify, t]);

  const handleArchiveSpace = useCallback(async (spaceId: number, spaceName: string) => {
    try {
      await apiClient.delete(`/wp-json/mullion-gallery/v1/spaces/${spaceId}`);
      await mutateSpaces();
      onSpacesChanged();
      if (selectedSpaceId === spaceId) {
        setSelectedSpaceId(null);
        setActiveTab('spaces');
      }
      onNotify({ type: 'success', text: t('admin_space_archived', 'Space "{{name}}" archived', { name: spaceName }) });
    } catch (err) {
      onNotify({ type: 'error', text: (err as Error).message ?? t('admin_space_archive_fail', 'Failed to archive space') });
    }
  }, [apiClient, mutateSpaces, onSpacesChanged, onNotify, selectedSpaceId, t]);

  const handleRestoreSpace = useCallback(async (spaceId: number, spaceName: string) => {
    try {
      await apiClient.post(`/wp-json/mullion-gallery/v1/spaces/${spaceId}/restore`, {});
      await mutateSpaces();
      onSpacesChanged();
      onNotify({ type: 'success', text: t('admin_space_restored', 'Space "{{name}}" restored', { name: spaceName }) });
    } catch (err) {
      onNotify({ type: 'error', text: (err as Error).message ?? t('admin_space_restore_fail', 'Failed to restore space') });
    }
  }, [apiClient, mutateSpaces, onSpacesChanged, onNotify, t]);

  const handleGrantAccess = useCallback(async () => {
    if (!grantEmail.trim() || !selectedSpaceId) return;
    setGrantSaving(true);
    try {
      const resolveRes = await apiClient.get<{ found: boolean; id?: number }>(
        `/wp-json/mullion-gallery/v1/spaces/${selectedSpaceId}/resolve-user?search=${encodeURIComponent(grantEmail.trim())}`,
      );
      if (!resolveRes?.found || !resolveRes.id) {
        onNotify({ type: 'error', text: t('admin_space_no_user', 'No WordPress user found with that email') });
        setGrantSaving(false);
        return;
      }
      await apiClient.post(`/wp-json/mullion-gallery/v1/spaces/${selectedSpaceId}/access`, {
        userId: resolveRes.id,
        access_level: grantRole,
      });
      setGrantEmail('');
      await refetchGrants();
      onNotify({ type: 'success', text: t('admin_space_access_granted', 'Access granted') });
    } catch (err) {
      onNotify({ type: 'error', text: (err as Error).message ?? t('admin_space_grant_fail', 'Failed to grant access') });
    } finally {
      setGrantSaving(false);
    }
  }, [apiClient, grantEmail, grantRole, selectedSpaceId, refetchGrants, onNotify, t]);

  const handleRevokeAccess = useCallback(async (userId: number) => {
    if (!selectedSpaceId) return;
    try {
      await apiClient.delete(`/wp-json/mullion-gallery/v1/spaces/${selectedSpaceId}/access/${userId}`);
      await refetchGrants();
      onNotify({ type: 'success', text: t('admin_space_access_revoked', 'Access revoked') });
    } catch (err) {
      onNotify({ type: 'error', text: (err as Error).message ?? t('admin_space_revoke_fail', 'Failed to revoke access') });
    }
  }, [apiClient, selectedSpaceId, refetchGrants, onNotify, t]);

  // P64-G: revoking space access is destructive and fired instantly on click;
  // gate it behind a confirm dialog (plain confirm — space access has no
  // campaign/company duality), matching the campaign/company Access tab.
  const requestRevokeAccess = useCallback((grant: SpaceGrant) => {
    const name = grant.user?.displayName ?? t('admin_space_user_lc', 'user {{id}}', { id: grant.userId });
    void confirm({
      title: t('admin_space_revoke_confirm_title', 'Revoke space access?'),
      children: (
        <Text size="sm">
          {t('admin_space_revoke_confirm_body', 'Revoke access to this space for {{name}}?', { name })}
        </Text>
      ),
      labels: {
        confirm: t('admin_space_revoke_confirm_button', 'Revoke'),
        cancel: t('admin_space_revoke_confirm_cancel', 'Cancel'),
      },
      confirmProps: { color: 'red' },
      onConfirm: () => { void handleRevokeAccess(grant.userId); },
    });
  }, [handleRevokeAccess, t]);

  // P51-H added an inline role dropdown here (re-POSTing the grant with a new
  // access_level, which upsert_space_grant applies in place). P75-I removed it:
  // space grants are viewer-only since P53-D, so every level it could pick other
  // than the current one was rejected with rest_invalid_param.

  return (
    <>
    <Tabs value={activeTab} onChange={setActiveTab}>
      <Tabs.List>
        <Tabs.Tab value="spaces">{t('admin_space_tab_spaces', 'Spaces')}</Tabs.Tab>
        <Tabs.Tab value="settings" disabled={!selectedSpaceId}>{t('admin_space_tab_settings', 'Settings')}</Tabs.Tab>
        <Tabs.Tab value="access" disabled={!selectedSpaceId}>{t('admin_space_tab_access', 'Access')}</Tabs.Tab>
        <Tabs.Tab value="library" disabled={!selectedSpaceId}>{t('admin_space_tab_library', 'Library')}</Tabs.Tab>
      </Tabs.List>

      <Tabs.Panel keepMounted value="spaces" style={{ paddingTop: 'var(--mullion-spacing-md)' }}>
        <Stack gap="md">
          {/* [P81-B] As the campaign list's: archived spaces are listed only when asked for, each with a Restore. */}
          <Switch
            size="sm"
            label={t('admin_include_archived', 'Include archived')}
            checked={includeArchived}
            onChange={(checked) => setIncludeArchived(checked)}
          />
          {spacesLoading ? (
            <Center paddingBlock="md"><Loader size="sm" /></Center>
          ) : (
            <Table striped highlightOnHover withTableBorder>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>{t('admin_space_th_name', 'Name')}</Table.Th>
                  <Table.Th>{t('admin_space_th_slug', 'Slug')}</Table.Th>
                  <Table.Th>{t('admin_space_th_mode', 'Mode')}</Table.Th>
                  <Table.Th />
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {spaces.filter((s) => includeArchived || !s.archived).map((space) => space.archived ? (
                  // An archived space is listed to be restored, not chosen: the other tabs act on active spaces.
                  <Table.Tr key={space.id} data-archived="">
                    <Table.Td>
                      <Group gap="xs">
                        <Text size="sm" tone="muted">{space.name}</Text>
                        <Badge tone="default" size="xs" variant="light">{t('admin_status_archived', 'Archived')}</Badge>
                      </Group>
                    </Table.Td>
                    <Table.Td><Text size="sm" tone="muted">{space.slug}</Text></Table.Td>
                    <Table.Td>
                      <Badge size="xs" tone="default" variant="outline">
                        {t(`admin_space_mode_${space.isolationMode}`, space.isolationMode)}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Tooltip label={t('admin_space_restore_tt', 'Restore space')}>
                        <ActionIcon
                          variant="subtle"
                          tone="default"
                          size="sm"
                          onClick={() => void handleRestoreSpace(space.id, space.name)}
                          aria-label={t('admin_space_restore_aria', 'Restore {{name}}', { name: space.name })}
                        >
                          <IconArchiveOff size={14} />
                        </ActionIcon>
                      </Tooltip>
                    </Table.Td>
                  </Table.Tr>
                ) : (
                  // [P81-B] The name is the control, so the keyboard can choose a space; a click anywhere on the row
                  // still chooses it. The chosen row takes the selected-row rail rather than Mantine's blue ground.
                  <Table.Tr
                    key={space.id}
                    className={styles.row}
                    {...(selectedSpaceId === space.id ? { 'data-selected': '' } : {})}
                    onClick={() => setSelectedSpaceId(space.id)}
                  >
                    <Table.Td>
                      <Group gap="xs">
                        <UnstyledButton
                          className={styles.name}
                          onClick={() => setSelectedSpaceId(space.id)}
                          {...(selectedSpaceId === space.id ? { 'aria-current': 'true' as const } : {})}
                        >
                          {space.name}
                        </UnstyledButton>
                        {space.isDefault && <Badge tone="default" size="xs" variant="light">{t('admin_space_default_badge', 'default')}</Badge>}
                      </Group>
                    </Table.Td>
                    <Table.Td><Text size="sm" tone="muted">{space.slug}</Text></Table.Td>
                    <Table.Td>
                      <Badge size="xs" tone="default" variant="outline">
                        {t(`admin_space_mode_${space.isolationMode}`, space.isolationMode)}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      {!space.isDefault && (
                        // [P81-B] Neutral with the archive-box glyph (designer, 2026-11-05): an archived space can be
                        // restored, so archiving is not a delete, and red is for what destroys or fails (rule 22).
                        <Tooltip label={t('admin_space_archive_tt', 'Archive space')}>
                          <ActionIcon
                            variant="subtle"
                            tone="default"
                            size="sm"
                            onClick={(e) => { e.stopPropagation(); void handleArchiveSpace(space.id, space.name); }}
                            aria-label={t('admin_space_archive_aria', 'Archive {{name}}', { name: space.name })}
                          >
                            <IconArchive size={14} />
                          </ActionIcon>
                        </Tooltip>
                      )}
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          )}

          {/* P53-A: creating a space is system-admin only (spaces.create). */}
          {isSystemAdmin && <>
          <Divider label={t('admin_space_create_divider', 'Create new space')} labelPosition="center" />

          <Stack gap="sm">
            <Group grow align="flex-start">
              <TextInput
                label={t('admin_space_name_label', 'Space name')}
                placeholder={t('admin_space_name_ph', 'My Gallery Space')}
                value={createName}
                onChange={(e) => handleNameChange(e.currentTarget.value)}
                required
                size="sm"
              />
              <TextInput
                label={t('admin_space_slug_label', 'Slug')}
                placeholder={t('admin_space_slug_ph', 'my-gallery-space')}
                value={createSlug}
                onChange={(e) => setCreateSlug(e.currentTarget.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                size="sm"
              />
            </Group>
            <Stack gap="xs">
              <Switch
                label={t('admin_space_delegated_label', 'Delegated isolation mode')}
                description={t('admin_space_delegated_desc', 'Only explicit grantees can access this space. Admins without a grant are denied.')}
                checked={createIsolation}
                onChange={(checked) => setCreateIsolation(checked)}
                size="sm"
              />
              {createIsolation && (
                <Alert icon={<IconAlertCircle size={14} />} tone="warning" variant="light" padding="xs">
                  {t('admin_space_delegated_alert', 'In delegated mode, WordPress admins without an explicit grant cannot access this space. Make sure to add yourself as an owner before saving.')}
                </Alert>
              )}
            </Stack>
            <Group justify="flex-end">
              <Button
                leftSection={<IconPlus size={14} />}
                onClick={() => void handleCreateSpace()}
                loading={createSaving}
                disabled={!createName.trim()}
                size="sm"
              >
                {t('admin_space_create_btn', 'Create space')}
              </Button>
            </Group>
          </Stack>
          </>}
        </Stack>
      </Tabs.Panel>

      <Tabs.Panel keepMounted value="settings" style={{ paddingTop: 'var(--mullion-spacing-md)' }}>
        {selectedSpace ? (
          <Stack gap="sm">
            <Text size="sm" tone="muted">
              {t('admin_space_settings_pre', 'Configure display settings for ')}<Text span weight={500}>{selectedSpace.name}</Text>{t('admin_space_settings_post', '. Unset fields inherit the global defaults.')}
            </Text>
            <Button
              leftSection={<IconSettings size={14} />}
              variant="light"
              size="sm"
              onClick={() => setSettingsPanelOpen(true)}
            >
              {t('admin_space_settings_btn', 'Configure display settings')}
            </Button>
          </Stack>
        ) : (
          <Text tone="muted" size="sm">{t('admin_space_settings_empty', 'Select a space from the Spaces tab to edit its settings.')}</Text>
        )}
      </Tabs.Panel>

      <Tabs.Panel keepMounted value="access" style={{ paddingTop: 'var(--mullion-spacing-md)' }}>
        {selectedSpace ? (
          <Stack gap="md">
            <Text size="sm" weight={500}>{t('admin_space_grants_for', 'Access grants for {{name}}', { name: selectedSpace.name })}</Text>

            {grantsLoading ? (
              <Center paddingBlock="md"><Loader size="sm" /></Center>
            ) : grants && grants.length > 0 ? (
              <Table striped withTableBorder>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>{t('admin_space_th_user', 'User')}</Table.Th>
                    <Table.Th>{t('admin_space_th_role', 'Role')}</Table.Th>
                    <Table.Th>{t('admin_space_th_granted', 'Granted')}</Table.Th>
                    <Table.Th />
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {grants.map((grant) => (
                    <Table.Tr key={grant.userId}>
                      <Table.Td>
                        <Stack gap={0}>
                          {/* [P81-B] A grant whose user no longer exists, as the campaign Access tab names it. */}
                          <Text size="sm">{grant.user?.displayName ?? t('accessrow_user_deleted', 'Deleted user')}</Text>
                          {grant.user?.email
                            ? <Text size="xs" tone="muted">{grant.user.email}</Text>
                            : !grant.user && <Text size="xs" tone="muted">{t('admin_space_user_num', 'User #{{id}}', { id: grant.userId })}</Text>}
                        </Stack>
                      </Table.Td>
                      {/* P75-I: read-only — grants are viewer-only (P53-D). A legacy
                          editor/owner grant still shows its own stored level. */}
                      <Table.Td>
                        {/* [P81-B] No aria-label: a badge is a span, which may not carry one; the Role header names the cell.
                            A legacy level says it is view-only, which only its tooltip did (designer, 2026-11-05). */}
                        <Badge variant="light" size="md" tone="default">
                          {(grant.access_level ?? 'viewer') === 'viewer'
                            ? spaceRoleLabel('viewer')
                            : t('admin_role_view_only', '{{role}} (view-only)', { role: spaceRoleLabel(grant.access_level ?? 'viewer') })}
                          <VisuallyHidden>
                            {`: ${(grant.access_level ?? 'viewer') === 'viewer'
                              ? t('admin_space_role_viewer_tip', 'Can view this space')
                              : t('admin_space_role_legacy_tip', 'Legacy grant level — treated as view-only. Managing comes from the Gallery Editor role.')}`}
                          </VisuallyHidden>
                        </Badge>
                      </Table.Td>
                      <Table.Td>
                        <Text size="xs" tone="muted">
                          {grant.grantedAt ? new Date(grant.grantedAt).toLocaleDateString() : '—'}
                        </Text>
                      </Table.Td>
                      <Table.Td>
                        <Tooltip label={t('admin_space_revoke_tt', 'Revoke access')}>
                          <ActionIcon
                            variant="subtle"
                            tone="danger"
                            size="sm"
                            onClick={() => requestRevokeAccess(grant)}
                            aria-label={t('admin_space_revoke_aria', 'Revoke access')}
                          >
                            <IconTrash size={14} />
                          </ActionIcon>
                        </Tooltip>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            ) : (
              <Text size="sm" tone="muted">{t('admin_space_no_grants', 'No access grants. Everyone with the manage_mullion capability can access this space.')}</Text>
            )}

            <Divider label={t('admin_space_grant_divider', 'Grant access')} labelPosition="center" />

            <Group align="flex-end" gap="sm">
              <TextInput
                label={t('admin_space_email_label', 'User email')}
                placeholder={t('admin_space_email_ph', 'user@example.com')}
                value={grantEmail}
                onChange={(e) => setGrantEmail(e.currentTarget.value)}
                size="sm"
                style={{ flex: 1 }}
              />
              <Select
                label={t('admin_space_role_label', 'Role')}
                data={spaceRoleOptions}
                value={grantRole}
                onChange={(v) => setGrantRole(v ?? 'viewer')}
                size="sm"
                style={{ width: uiRem(7.5) }}
              />
              <Button
                leftSection={<IconUserPlus size={14} />}
                onClick={() => void handleGrantAccess()}
                loading={grantSaving}
                disabled={!grantEmail.trim()}
                size="sm"
              >
                {t('admin_space_grant_btn', 'Grant')}
              </Button>
            </Group>
          </Stack>
        ) : (
          <Text tone="muted" size="sm">{t('admin_space_access_empty', 'Select a space from the Spaces tab to manage access.')}</Text>
        )}
      </Tabs.Panel>

      <Tabs.Panel keepMounted value="library" style={{ paddingTop: 'var(--mullion-spacing-md)' }}>
        {!selectedSpace ? (
          <Text tone="muted" size="sm">{t('admin_space_library_empty', 'Select a space from the Spaces tab to manage its shared library.')}</Text>
        ) : !isDelegated ? (
          <Alert icon={<IconInfoCircle size={16} />} tone="info" variant="light">
            <Text size="sm" weight={500} style={{ marginBottom: uiRem(0.125) }}>{t('admin_space_open_title', '{{name}} is an open space.', { name: selectedSpace.name })}</Text>
            <Text size="sm">
              {t('admin_space_open_desc', 'Open spaces can use every asset in the library — per-space selection only applies to delegated spaces. Switch this space to delegated isolation mode to restrict its assets.')}
            </Text>
          </Alert>
        ) : (
          <Stack gap="lg">
            <Text size="sm" tone="muted">
              {t('admin_space_lib_pre', 'Select the assets ')}<Text span weight={500}>{selectedSpace.name}</Text>{t('admin_space_lib_post', ' is allowed to use. Unselected assets are hidden in this space.')}
            </Text>

            <Stack gap="xs">
              <Text size="sm" weight={500}>{t('admin_space_assets', 'Assets')}</Text>
              <SpaceAssetLibrary
                assets={allAssets ?? []}
                associatedIds={spaceLibrary?.asset ?? []}
                onToggle={(id, on) => void handleLibraryToggle('asset', id, on)}
                onBulkToggle={(ids, on) => void handleBulkLibraryToggle(ids, on)}
                loading={assetsLoading || libraryLoading}
              />
            </Stack>

            <Stack gap="xs">
              <Text size="sm" weight={500}>{t('admin_space_fonts', 'Fonts')}</Text>
              {fontsLoading || libraryLoading ? (
                <Center paddingBlock="xs"><Loader size="sm" /></Center>
              ) : !allFonts?.length ? (
                <Text size="xs" tone="muted">{t('admin_space_no_fonts', 'No fonts in the global library.')}</Text>
              ) : (
                allFonts.map((font) => (
                  <Checkbox
                    key={font.id}
                    label={font.name}
                    checked={spaceLibrary?.font?.includes(font.id) ?? false}
                    onChange={(checked) => void handleLibraryToggle('font', font.id, checked)}
                    size="sm"
                  />
                ))
              )}
            </Stack>
          </Stack>
        )}
      </Tabs.Panel>
    </Tabs>

    {selectedSpace && (
      <SettingsPanel
        opened={settingsPanelOpen}
        apiClient={apiClient}
        onClose={() => setSettingsPanelOpen(false)}
        onNotify={onNotify}
        spaceId={selectedSpace.id}
        // [P81-B] Its name, as the front end gives it; without it the title read "Space 15" (found on the dev site).
        spaceName={selectedSpace.name}
        isSystemAdmin={isSystemAdmin}
      />
    )}
    </>
  );
}
