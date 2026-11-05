import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { AccessSummaryItem, AdminCampaign } from '@/services/adminQuery';
import type { CampaignActionsHandle } from '@/hooks/useAdminCampaignActions';
import { describeCampaignGalleryOverrides, formatGalleryOverrideSummary, hasCampaignGalleryOverrides } from '@/utils/campaignGalleryOverrides';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { CampaignRowActions } from './CampaignRowActions';
import { uiRem, Group, Stack, Text, Box, Center, Badge, Card, Checkbox, Tooltip, Loader, Pagination, VisuallyHidden } from '@/ui';

// Returns an i18next key + English default so the caller can translate in render.
function scheduleLabel(publishAt?: string, unpublishAt?: string): { key: string; text: string; tone: 'info' | 'warning' | 'danger' } | null {
  const now = Date.now();
  if (publishAt && new Date(publishAt).getTime() > now) return { key: 'admin_sched_scheduled', text: 'Scheduled', tone: 'info' };
  if (unpublishAt) {
    const end = new Date(unpublishAt).getTime();
    if (end <= now) return { key: 'admin_sched_expired', text: 'Expired', tone: 'danger' };
    if (end - now < 86_400_000) return { key: 'admin_sched_expiring', text: 'Expiring soon', tone: 'warning' };
  }
  return null;
}

interface Props {
  isLoading: boolean;
  error: string | null;
  campaigns: AdminCampaign[];
  campaignActions: CampaignActionsHandle;
  grantSummary?: Map<number, AccessSummaryItem> | undefined;
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
  /** Opens the upload dialog for a campaign, as the table's row does. */
  onAddMedia?: ((campaign: AdminCampaign) => void) | undefined;
  canMoveCampaigns?: boolean | undefined;
}

export function CampaignsMobileList({
  isLoading,
  error,
  campaigns,
  campaignActions,
  grantSummary,
  page,
  totalPages,
  total,
  onPageChange,
  onAddMedia,
  canMoveCampaigns = false,
}: Props) {
  const { t } = useTranslation('mullion');
  const {
    selectedCampaignIds, handleToggleCampaignSelect,
    handleEdit, setDuplicateSource, setMoveSource, handleExportCampaign, handleBinaryExportCampaign,
    binaryExportingIds, setConfirmRestore, setConfirmArchive, setConfirmDelete, restoringIds, archivingIds, deletingIds,
  } = campaignActions;

  const cards = useMemo(() => {
    const rowActions = {
      handleEdit, setDuplicateSource, setMoveSource, handleExportCampaign, handleBinaryExportCampaign,
      binaryExportingIds, setConfirmRestore, setConfirmArchive, setConfirmDelete, restoringIds, archivingIds, deletingIds,
    };
    return campaigns.map((c) => {
      const cid = String(c.id);
      const isSelected = selectedCampaignIds.has(cid);
      const sched = scheduleLabel(c.publishAt, c.unpublishAt);
      const summary = grantSummary?.get(Number(c.id));
      // One string for the icon's tooltip and its name, as on the table (designer, 2026-11-03).
      const customGalleryName = t('admin_custom_gallery', 'Custom gallery ({{summary}})', {
        summary: formatGalleryOverrideSummary(describeCampaignGalleryOverrides(c)) || t('admin_nested_overrides', 'nested overrides'),
      });

      return (
        <Card
          key={c.id}
          raised elevated
          radius="md"
          padding="sm"
          data-selected={isSelected || undefined}
          // The checkbox carries the state; the edge repeats it, as a checked chip's does (designer, 2026-11-03).
          style={{ borderColor: isSelected ? 'var(--mullion-color-primary-stroke)' : undefined }}
        >
          <Stack gap="2xs">
            {/* Title row */}
            <Group gap="2xs" justify="space-between" wrap="nowrap">
              <Group gap="2xs" style={{ flex: 1, minWidth: 0 }}>
                <Checkbox
                  checked={isSelected}
                  onChange={() => handleToggleCampaignSelect(cid)}
                  aria-label={t('admin_select_item', 'Select {{title}}', { title: c.title })}
                  size="xs"
                />
                <Text weight={600} size="sm" truncate style={{ flex: 1 }}>{c.title}</Text>
              </Group>
            </Group>

            {/* Description */}
            {c.description && (
              <Text size="xs" tone="muted" lineClamp={2}>{c.description}</Text>
            )}

            {/* Badges */}
            <Group gap="3xs" wrap="wrap">
              <Badge size="xs" variant="filled" tone={c.status === 'active' ? 'success' : c.status === 'archived' ? 'default' : 'warning'}>
                {c.status}
              </Badge>
              <Badge tone="default" size="xs" variant="light">{c.visibility}</Badge>
              {sched && <Badge size="xs" variant="light" tone={sched.tone}>{t(sched.key, sched.text)}</Badge>}
              {c.companyId && <Badge tone="default" size="xs" variant="outline">{c.companyId}</Badge>}
              {/* [P81-B] The card says what a campaign is in badges, so a custom gallery is one more; its summary, which
                  only a tooltip on a corner icon showed, is what a screen reader hears (designer, 2026-11-05). */}
              {hasCampaignGalleryOverrides(c) && (
                <Badge tone="default" size="xs" variant="light">
                  <span aria-hidden>{t('admin_custom_gallery_label', 'Custom gallery')}</span>
                  <VisuallyHidden>{customGalleryName}</VisuallyHidden>
                </Badge>
              )}
              {summary !== undefined && (
                <Tooltip label={t('admin_grant_count', '{{count}} grant', { count: summary.grantCount })}>
                  <Badge tone="default" size="xs" variant="light">{t('admin_grants_badge', '{{count}} grants', { count: summary.grantCount })}</Badge>
                </Tooltip>
              )}
            </Group>

            {/* Actions */}
            <Box style={{ marginTop: uiRem(0.125) }}>
              <CampaignRowActions campaign={c} campaignActions={rowActions} onAddMedia={onAddMedia} canMove={canMoveCampaigns} />
            </Box>
          </Stack>
        </Card>
      );
    });
  }, [
    campaigns, selectedCampaignIds, grantSummary, handleToggleCampaignSelect,
    handleEdit, setDuplicateSource, setMoveSource, handleExportCampaign, handleBinaryExportCampaign,
    binaryExportingIds, setConfirmRestore, setConfirmArchive, setConfirmDelete,
    restoringIds, archivingIds, deletingIds, onAddMedia, canMoveCampaigns, t,
  ]);

  if (error) return <Text tone="danger" role="alert">{error}</Text>;

  if (isLoading) {
    return <Center paddingBlock="xl"><Loader size="sm" /></Center>;
  }

  return (
    <>
      <Stack gap="sm">{cards}</Stack>
      {totalPages > 1 && (
        <Group justify="space-between" style={{ marginTop: 'var(--mullion-spacing-md, var(--mantine-spacing-md))' }}>
          <Text size="sm" tone="muted">{t('admin_campaign_count', '{{count}} campaigns', { count: total })}</Text>
          <Pagination value={page} onChange={onPageChange} total={totalPages} size="sm" />
        </Group>
      )}
    </>
  );
}

setMullionDebugDisplayName(CampaignsMobileList, 'AdminPanel:CampaignsMobileList');
