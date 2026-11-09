import { useState, useEffect } from 'react';
import { Group, Stack, Text, Button, Checkbox, Modal } from '@/ui';
import { useTranslation } from 'react-i18next';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';

interface AdminCampaignBulkDeleteModalProps {
  opened: boolean;
  count: number;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (opts: { purgeAnalytics: boolean }) => void;
}

export function AdminCampaignBulkDeleteModal({
  opened,
  count,
  loading = false,
  onClose,
  onConfirm,
}: AdminCampaignBulkDeleteModalProps) {
  const { t } = useTranslation('mullion');
  const [purgeAnalytics, setPurgeAnalytics] = useState(false);

  useEffect(() => {
    if (!opened) setPurgeAnalytics(false);
  }, [opened]);

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={t('admin_bulk_delete_title', 'Delete {{count}} campaign?', { count })}
      padding="md"
    >
      <Stack gap="sm">
        <Text>
          {t('admin_bulk_delete_msg', 'This will permanently delete {{count}} selected campaign, its media references, and pending access requests. This cannot be undone.', { count })}
        </Text>
        <Checkbox
          checked={purgeAnalytics}
          onChange={(checked) => setPurgeAnalytics(checked)}
          label={t('admin_bulk_delete_purge', 'Also purge all analytics data for these campaigns')}
        />
        <Group justify="flex-end" style={{ marginTop: 'var(--mullion-spacing-sm)' }}>
          <Button variant="default" onClick={onClose} disabled={loading}>
            {t('admin_cancel', 'Cancel')}
          </Button>
          {/* The word alone: the danger tone's cross beside the corner's close would be two crosses that do opposite
              things (designer, 2026-11-09), as the framework's confirm already decides. */}
          <Button
            tone="danger"
            leftSection={false}
            loading={loading}
            disabled={loading}
            onClick={() => onConfirm({ purgeAnalytics })}
          >
            {t('admin_bulk_delete_confirm', 'Delete {{count}} campaign', { count })}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}

setMullionDebugDisplayName(AdminCampaignBulkDeleteModal, 'AdminCampaignBulkDeleteModal');
