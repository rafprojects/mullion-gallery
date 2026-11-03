
import { ScrollArea } from '@mantine/core';
import { Stack, Text, Alert, Box, Checkbox } from '@/ui';
import { Trans, useTranslation } from 'react-i18next';
import { ConfirmModal } from '@/components/Common/ConfirmModal';
import { getMullionDebugProps, setMullionDebugDisplayName } from '@/utils/mullionDebug';

type CompanyCampaign = { id: number; title: string; status: string };

type CompanySummary = {
  id: number;
  name: string;
  activeCampaigns: number;
  campaigns: CompanyCampaign[];
};

interface ArchiveCompanyModalProps {
  opened: boolean;
  company: CompanySummary | null;
  archiveRevokeAccess: boolean;
  onArchiveRevokeAccessChange: (value: boolean) => void;
  onClose: () => void;
  onConfirm: () => void;
  accessSaving: boolean;
}

export function ArchiveCompanyModal({
  opened,
  company,
  archiveRevokeAccess,
  onArchiveRevokeAccessChange,
  onClose,
  onConfirm,
  accessSaving,
}: ArchiveCompanyModalProps) {
  const { t } = useTranslation('mullion');
  const campaignsToArchive = (Array.isArray(company?.campaigns) ? company.campaigns : []).filter((c) => c.status !== 'archived');
  const activeCount = company?.activeCampaigns ?? 0;

  return (
    <ConfirmModal
      opened={opened}
      onClose={onClose}
      onConfirm={onConfirm}
      title={t('admin_archco_title', 'Archive all company campaigns')}
      message={
        <Text>
          <Trans
            i18nKey="admin_archco_msg"
            count={activeCount}
            values={{ name: company?.name, count: activeCount }}
            components={{ strong: <strong /> }}
            defaults="Archive all campaigns for <strong>{{name}}</strong>? This will archive {{count}} active campaign."
          />
        </Text>
      }
      // Rule 22: Restore brings the campaigns back, but not a revoked grant, so only revoking is
      // danger, and it says so in words as well as colour (rule 5; designer, 2026-11-03).
      confirmLabel={archiveRevokeAccess
        ? t('admin_archco_confirm_revoke', 'Archive and revoke')
        : t('admin_archco_confirm', 'Archive {{count}} Campaign', { count: activeCount })}
      confirmTone={archiveRevokeAccess ? 'danger' : 'primary'}
      confirmAriaLabel={archiveRevokeAccess
        ? t('admin_archco_confirm_revoke_aria', 'Archive and revoke access for {{name}}', { name: company?.name ?? t('admin_archco_company', 'company') })
        : t('admin_archco_confirm_aria', 'Archive {{count}} campaign for {{name}}', { count: activeCount, name: company?.name ?? t('admin_archco_company', 'company') })}
      loading={accessSaving}
    >
      {campaignsToArchive.length > 0 && (
        <Box {...getMullionDebugProps('ArchiveCompanyModal', 'campaign-list')}>
          <Text size="sm" weight={500} style={{ marginBottom: 'var(--mullion-spacing-xs, var(--mantine-spacing-xs))' }}>{t('admin_archco_list_heading', 'Campaigns to be archived:')}</Text>
          <ScrollArea {...getMullionDebugProps('ArchiveCompanyModal', 'campaign-scroll')} style={{ maxHeight: 150 }}>
            <Stack gap="3xs">
              {campaignsToArchive.map((c) => (
                <Text key={c.id} size="sm" tone="muted">• {c.title}</Text>
              ))}
            </Stack>
          </ScrollArea>
        </Box>
      )}

      <Checkbox
        {...getMullionDebugProps('ArchiveCompanyModal', 'revoke-access')}
        label={t('admin_archco_revoke', 'Also revoke all company-level access grants')}
        checked={archiveRevokeAccess}
        onChange={(checked) => onArchiveRevokeAccessChange(checked)}
        {...(archiveRevokeAccess
          ? { description: t('admin_archco_revoke_note', 'Revoked access is not restored if you restore these campaigns.') }
          : {})}
      />

      <Alert {...getMullionDebugProps('ArchiveCompanyModal', 'warning')} tone="warning" variant="light">
        <Text size="sm">{t('admin_archco_warning', 'Access grants for individual campaigns will be preserved but become inactive.')}</Text>
      </Alert>
    </ConfirmModal>
  );
}

setMullionDebugDisplayName(ArchiveCompanyModal, 'AdminPanel:ArchiveCompanyModal');