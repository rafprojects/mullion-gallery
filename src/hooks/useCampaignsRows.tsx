import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { IconLayoutGrid } from '@tabler/icons-react';
import type { AccessSummaryItem, AdminCampaign } from '@/services/adminQuery';
import type { CampaignCategoryEntry } from '@/services/apiClient';
import { useAllCompanies, usePatchCampaign } from '@/services/adminQuery';
import type { CampaignActionsHandle } from '@/hooks/useAdminCampaignActions';
import { describeCampaignGalleryOverrides, formatGalleryOverrideSummary, hasCampaignGalleryOverrides } from '@/utils/campaignGalleryOverrides';
import { CompanyCombobox } from '@/components/Common/CompanyCombobox';
import { CampaignRowActions } from '@/components/Admin/CampaignRowActions';
import type { ApiClient } from '@/services/apiClient';
import { uiRem, Group, Text, Box, Badge, Checkbox, notify, VisuallyHidden, Select, Table } from '@/ui';

function toSlug(name: string): string {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

interface Options {
  campaigns: AdminCampaign[];
  campaignActions: CampaignActionsHandle;
  apiClient: ApiClient;
  /** Map of campaign id (number) → AccessSummaryItem. Undefined while loading. */
  grantSummary?: Map<number, AccessSummaryItem> | undefined;
  /** P50-A: show the owner-only "Move" action (host computes space gating). */
  canMoveCampaigns?: boolean;
  /** P50-I: open the unified media-upload modal targeting this campaign. */
  onAddMedia?: (campaign: AdminCampaign) => void;
  /** P52-C: all categories for ID→name resolution in the listing. */
  categoryItems?: CampaignCategoryEntry[];
}

export function useCampaignsRows({ campaigns, campaignActions, grantSummary, apiClient, canMoveCampaigns = false, onAddMedia, categoryItems }: Options) {
  const { t } = useTranslation('mullion');
  const {
    selectedCampaignIds, handleToggleCampaignSelect,
    handleEdit, setDuplicateSource, setMoveSource, handleExportCampaign, handleBinaryExportCampaign,
    binaryExportingIds, setConfirmRestore, setConfirmArchive, setConfirmDelete, restoringIds, archivingIds, deletingIds,
  } = campaignActions;

  const { mutate: patchCampaign } = usePatchCampaign(apiClient);
  const { companies, companiesLoading } = useAllCompanies(apiClient);

  return useMemo(() => {
    const statusOptions = [
      { value: 'draft', label: t('admin_status_draft', 'Draft') },
      { value: 'active', label: t('admin_status_active', 'Active') },
      { value: 'archived', label: t('admin_status_archived', 'Archived') },
    ];
    const visibilityOptions = [
      { value: 'public', label: t('admin_visibility_public', 'Public') },
      { value: 'private', label: t('admin_visibility_private', 'Private') },
    ];
    const catMap = new Map((categoryItems ?? []).map((cat) => [cat.id, cat.name]));
    const rowActions = {
      handleEdit, setDuplicateSource, setMoveSource, handleExportCampaign, handleBinaryExportCampaign,
      binaryExportingIds, setConfirmRestore, setConfirmArchive, setConfirmDelete, restoringIds, archivingIds, deletingIds,
    };
    return campaigns.map((c) => {
      const cid = String(c.id);
      const isSelected = selectedCampaignIds.has(cid);
      const galleryOverrideSummary = describeCampaignGalleryOverrides(c);
      const overrideText = formatGalleryOverrideSummary(galleryOverrideSummary) || t('admin_nested_overrides', 'nested overrides');
      const summary = grantSummary?.get(Number(c.id));

      // Wall-clock read for a display-only schedule badge (Scheduled/Expiring/Expired).
      // This memo already re-runs whenever `campaigns` (or other deps) change, so the
      // badge is refreshed on the same cadence as the rest of the row — a live-ticking
      // clock isn't needed here, so this doesn't need an effect/interval to be "pure".
      // eslint-disable-next-line react-hooks/purity
      const now = Date.now();
      let sched: { text: string; tone: 'info' | 'warning' | 'danger' } | null = null;
      if (c.publishAt && new Date(c.publishAt).getTime() > now) {
        sched = { text: t('admin_sched_scheduled', 'Scheduled'), tone: 'info' };
      } else if (c.unpublishAt) {
        const end = new Date(c.unpublishAt).getTime();
        if (end <= now) sched = { text: t('admin_sched_expired', 'Expired'), tone: 'danger' };
        else if (end - now < 86_400_000) sched = { text: t('admin_sched_expiring', 'Expiring soon'), tone: 'warning' };
      }

      return (
        <Table.Tr key={c.id} data-selected={isSelected || undefined}>
          <Table.Td style={{ width: uiRem(2.25) }}>
            <Checkbox
              checked={isSelected}
              onChange={() => handleToggleCampaignSelect(cid)}
              aria-label={t('admin_select_item', 'Select {{title}}', { title: c.title })}
            />
          </Table.Td>
          <Table.Td>
            <Box>
              <Text weight={600}>{c.title}</Text>
              {/* [P81-B] A custom gallery is said on the description line, quiet in textMuted; its summary, which only a
                  tooltip showed, is the text a screen reader hears (designer, 2026-11-05). */}
              <Text size="xs" tone="muted">
                {c.description?.slice(0, 120)}
                {hasCampaignGalleryOverrides(c) && (
                  <>
                    {c.description ? <span aria-hidden> · </span> : null}
                    {/* One unit, so a narrow cell moves it to the next line whole. */}
                    <span aria-hidden style={{ whiteSpace: 'nowrap' }}>
                      <IconLayoutGrid size={12} color="var(--mullion-color-text-muted)" style={{ verticalAlign: '-0.1em' }} />
                      {' '}{t('admin_custom_gallery_label', 'Custom gallery')}
                    </span>
                    <VisuallyHidden>{t('admin_custom_gallery', 'Custom gallery ({{summary}})', { summary: overrideText })}</VisuallyHidden>
                  </>
                )}
              </Text>
            </Box>
          </Table.Td>
          <Table.Td>
            <Group gap="3xs" wrap="nowrap" align="center">
              <Select
                size="xs"
                data={statusOptions}
                value={c.status}
                onChange={(v) => {
                  if (!v || v === c.status) return;
                  const status = v as AdminCampaign['status'];
                  patchCampaign(
                    { id: cid, apiPatch: { status }, optimisticPatch: { status } },
                    { onError: () => notify.show({ message: t('admin_camprow_fail_status', 'Failed to update status.'), color: 'red', autoClose: 3000 }) },
                  );
                }}
                style={{ minWidth: 90 }}
                width={120}
                aria-label={t('admin_camprow_status_aria', 'Status for {{title}}', { title: c.title })}
              />
              {sched && <Badge variant="light" tone={sched.tone} size="xs">{sched.text}</Badge>}
            </Group>
          </Table.Td>
          <Table.Td>
            <Select
              size="xs"
              data={visibilityOptions}
              value={c.visibility}
              onChange={(v) => {
                if (!v || v === c.visibility) return;
                const visibility = v as AdminCampaign['visibility'];
                patchCampaign(
                  { id: cid, apiPatch: { visibility }, optimisticPatch: { visibility } },
                  { onError: () => notify.show({ message: t('admin_camprow_fail_visibility', 'Failed to update visibility.'), color: 'red', autoClose: 3000 }) },
                );
              }}
              style={{ minWidth: 80 }}
              aria-label={t('admin_camprow_visibility_aria', 'Visibility for {{title}}', { title: c.title })}
            />
          </Table.Td>
          <Table.Td>
            <CompanyCombobox
              value={c.companyId}
              onChange={(v) => {
                if (v === c.companyId) return;
                const existing = companies.find((co) => co.slug === v);
                const companyPayload = existing ? v : { name: v, slug: toSlug(v) };
                patchCampaign(
                  { id: cid, apiPatch: { company: companyPayload } },
                  { onError: () => notify.show({ message: t('admin_camprow_fail_company', 'Failed to update company.'), color: 'red', autoClose: 3000 }) },
                );
              }}
              companies={companies}
              loading={companiesLoading}
              size="xs"
              placeholder={c.companyName ?? c.companyId ?? '—'}
            />
          </Table.Td>
          <Table.Td>
            {summary !== undefined ? (
              <Group gap="3xs" wrap="nowrap">
                {/* [P81-B] Each count says what it counts, which only its tooltip did (designer, 2026-11-05). */}
                <Badge tone="default" variant="light" size="sm">
                  <span aria-hidden>{t('admin_access_n_active', '{{count}} active', { count: summary.grantCount })}</span>
                  <VisuallyHidden>{t('admin_camprow_grants_tt', '{{count}} active grant', { count: summary.grantCount })}</VisuallyHidden>
                </Badge>
                {summary.pendingRequestCount > 0 && (
                  <Badge tone="warning" variant="outline" size="sm">
                    <span aria-hidden>{t('admin_req_n_pending', '{{count}} pending', { count: summary.pendingRequestCount })}</span>
                    <VisuallyHidden>{t('admin_camprow_pending_tt', '{{count}} pending request', { count: summary.pendingRequestCount })}</VisuallyHidden>
                  </Badge>
                )}
              </Group>
            ) : (
              <Text size="xs" tone="muted">—</Text>
            )}
          </Table.Td>
          <Table.Td>
            {c.tags.length > 0 ? (
              <Group gap="3xs" wrap="wrap">
                {c.tags.map((tag) => (
                  <Badge tone="default" key={tag} size="xs" variant="light">{tag}</Badge>
                ))}
              </Group>
            ) : (
              <Text size="xs" tone="muted">—</Text>
            )}
          </Table.Td>
          <Table.Td>
            {(c.categories ?? []).length > 0 ? (
              <Group gap="3xs" wrap="wrap">
                {(c.categories ?? []).map((id) => (
                  <Badge tone="default" key={id} size="xs" variant="outline">{catMap.get(id) ?? id}</Badge>
                ))}
              </Group>
            ) : (
              <Text size="xs" tone="muted">—</Text>
            )}
          </Table.Td>
          <Table.Td>
            <CampaignRowActions campaign={c} campaignActions={rowActions} onAddMedia={onAddMedia} canMove={canMoveCampaigns} />
          </Table.Td>
        </Table.Tr>
      );
    });
  }, [t, campaigns, selectedCampaignIds, grantSummary, companies, companiesLoading, patchCampaign, handleToggleCampaignSelect, handleEdit, setDuplicateSource, setMoveSource, canMoveCampaigns, onAddMedia, categoryItems, handleExportCampaign, handleBinaryExportCampaign, binaryExportingIds, setConfirmRestore, setConfirmArchive, setConfirmDelete, restoringIds, archivingIds, deletingIds]);
}
