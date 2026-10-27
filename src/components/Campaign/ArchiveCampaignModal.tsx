
import { Group, Stack, Text, Button, Modal } from '@/ui';
import { useTranslation } from 'react-i18next';
import type { Campaign } from '@/types';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';

interface ArchiveCampaignModalProps {
  opened: boolean;
  campaign: Campaign | null;
  onClose: () => void;
  onConfirm: () => void;
}

interface ArchiveCampaignModalContentProps {
  campaign: Campaign | null;
  onClose: () => void;
  onConfirm: () => void;
}

function ArchiveCampaignModalContent({ campaign, onClose, onConfirm }: ArchiveCampaignModalContentProps) {
  const { t } = useTranslation('mullion');
  return (
    <Stack gap="md">
      <Text>
        {t('campmodal_archive_msg', 'Are you sure you want to archive "{{title}}"? This action will mark it as archived.', { title: campaign?.title ?? '' })}
      </Text>
      <Group justify="flex-end" wrap="wrap" gap="sm">
        <Button variant="default" onClick={onClose}>
          {t('admin_cancel', 'Cancel')}
        </Button>
        {/* Primary, not danger: archiving can be undone (designer, 2026-10-27). */}
        <Button
          onClick={() => void onConfirm()}
          aria-label={t('admin_archive_campaign_aria', 'Archive campaign {{title}}', { title: campaign?.title ?? '' }).trim()}
        >
          {t('admin_archive', 'Archive')}
        </Button>
      </Group>
    </Stack>
  );
}

setMullionDebugDisplayName(ArchiveCampaignModalContent, 'ArchiveCampaignModalContent');

export function ArchiveCampaignModal({
  opened,
  campaign,
  onClose,
  onConfirm,
}: ArchiveCampaignModalProps) {
  const { t } = useTranslation('mullion');
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={t('campmodal_archive_title', 'Archive Campaign')}
      padding="md"
    >
      <ArchiveCampaignModalContent campaign={campaign} onClose={onClose} onConfirm={onConfirm} />
    </Modal>
  );
}

setMullionDebugDisplayName(ArchiveCampaignModal, 'ArchiveCampaignModal');