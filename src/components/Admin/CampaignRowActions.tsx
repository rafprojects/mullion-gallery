import {
  IconArchive, IconArchiveOff, IconArrowsExchange, IconCopy, IconDots, IconDownload, IconFileZip, IconPencil,
  IconPhotoPlus, IconTrash,
} from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import type { AdminCampaign } from '@/services/adminQuery';
import type { CampaignActionsHandle } from '@/hooks/useAdminCampaignActions';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { ActionIcon, Button, Group, Loader, Menu } from '@/ui';

/** The part of the campaign actions a row uses; a host picks these out so its memo can depend on them. */
export type CampaignRowActionHandlers = Pick<
  CampaignActionsHandle,
  | 'handleEdit' | 'setDuplicateSource' | 'setMoveSource' | 'handleExportCampaign' | 'handleBinaryExportCampaign'
  | 'binaryExportingIds' | 'setConfirmRestore' | 'setConfirmArchive' | 'setConfirmDelete'
  | 'restoringIds' | 'archivingIds' | 'deletingIds'
>;

interface CampaignRowActionsProps {
  campaign: AdminCampaign;
  campaignActions: CampaignRowActionHandlers;
  /** Opens the upload dialog for this campaign; the item is absent without it. */
  onAddMedia?: ((campaign: AdminCampaign) => void) | undefined;
  /** Whether "Move to another space" is offered (the host works out the space gating). */
  canMove?: boolean | undefined;
}

/**
 * [P81-B] A campaign row's actions in the campaign viewer's form (designer, 2026-11-03): Edit is the one
 * visible action, the rest sit in a "More actions" menu, and Restore takes Archive's place on an archived row.
 * The table and the phone list share it, so both offer the same actions.
 */
export function CampaignRowActions({ campaign, campaignActions, onAddMedia, canMove = false }: CampaignRowActionsProps) {
  const { t } = useTranslation('mullion');
  const {
    handleEdit, setDuplicateSource, setMoveSource, handleExportCampaign, handleBinaryExportCampaign,
    binaryExportingIds, setConfirmRestore, setConfirmArchive, setConfirmDelete, restoringIds, archivingIds, deletingIds,
  } = campaignActions;
  const id = String(campaign.id);
  const exporting = binaryExportingIds.has(id);
  const restoring = restoringIds.has(id);
  const archiving = archivingIds.has(id);
  const deleting = deletingIds.has(id);
  // The buttons each showed their own work under way; the trigger shows it now, and stays usable for the rest.
  const busy = exporting || restoring || archiving || deleting;

  return (
    <Group gap="3xs" wrap="nowrap">
      <Button
        variant="subtle"
        size="xs"
        leftSection={<IconPencil size={14} />}
        onClick={() => handleEdit(campaign)}
        aria-label={t('admin_edit_item', 'Edit {{title}}', { title: campaign.title })}
      >
        {t('admin_edit', 'Edit')}
      </Button>
      <Menu>
        <Menu.Trigger
          render={
            <ActionIcon
              size="sm"
              variant="subtle"
              aria-label={t('cv_more_actions', 'More actions for {{title}}', { title: campaign.title })}
              {...(busy ? { 'aria-busy': true } : {})}
            />
          }
        >
          {busy ? <Loader size={14} aria-hidden /> : <IconDots size={14} />}
        </Menu.Trigger>
        <Menu.Content side="bottom" align="end">
          {onAddMedia && (
            <Menu.Item leftSection={<IconPhotoPlus size={14} />} onClick={() => onAddMedia(campaign)}>
              {t('lb_mp_add_media', 'Add media')}
            </Menu.Item>
          )}
          <Menu.Item leftSection={<IconCopy size={14} />} onClick={() => setDuplicateSource(campaign)}>
            {t('admin_clone', 'Clone')}
          </Menu.Item>
          {canMove && (
            <Menu.Item leftSection={<IconArrowsExchange size={14} />} onClick={() => setMoveSource(campaign)}>
              {t('admin_camprow_move_tt', 'Move to another space')}
            </Menu.Item>
          )}
          <Menu.Divider />
          <Menu.Item leftSection={<IconFileZip size={14} />} disabled={exporting} onClick={() => void handleBinaryExportCampaign(campaign)}>
            {t('admin_export_zip_media', 'Export as ZIP (includes media)')}
          </Menu.Item>
          <Menu.Item leftSection={<IconDownload size={14} />} onClick={() => void handleExportCampaign(campaign)}>
            {t('admin_export_json', 'Export as JSON (data only)')}
          </Menu.Item>
          <Menu.Divider />
          {campaign.status === 'archived' ? (
            <Menu.Item leftSection={<IconArchiveOff size={14} />} disabled={restoring} onClick={() => setConfirmRestore(campaign)}>
              {t('admin_restore', 'Restore')}
            </Menu.Item>
          ) : (
            <Menu.Item leftSection={<IconArchive size={14} />} disabled={archiving} onClick={() => setConfirmArchive(campaign)}>
              {t('admin_archive', 'Archive')}
            </Menu.Item>
          )}
          {/* The one item that destroys: a group of its own, a row away from Archive (designer, 2026-11-03). */}
          <Menu.Divider />
          <Menu.Item tone="danger" leftSection={<IconTrash size={14} />} disabled={deleting} onClick={() => setConfirmDelete(campaign)}>
            {t('admin_delete', 'Delete')}
          </Menu.Item>
        </Menu.Content>
      </Menu>
    </Group>
  );
}

setMullionDebugDisplayName(CampaignRowActions, 'AdminPanel:CampaignRowActions');
