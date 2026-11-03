import { useEffect } from 'react';
import type { ApiClient } from '@/services/apiClient';
import type { Campaign } from '@/types';
import { useExternalMediaModal } from '@/hooks/useExternalMediaModal';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { AddExternalMediaModal } from './AddExternalMediaModal';

interface ManageMediaDialogProps {
  apiClient: ApiClient;
  campaign: Campaign;
  opened: boolean;
  onClose: () => void;
  onReopen: () => void;
  /** Called once the dialog is closed and holds nothing, so App can drop it. */
  onRelease: () => void;
  onMutate: () => Promise<unknown>;
  onNotify: (msg: { type: 'error' | 'success'; text: string }) => void;
}

/**
 * [P81-B] One campaign's Manage Media dialog. App keeps one per campaign while it holds anything (user decision,
 * 2026-11-03), so an upload left running goes on into its own campaign, and another campaign's opens on its own list.
 */
export function ManageMediaDialog({ apiClient, campaign, opened, onClose, onReopen, onRelease, onMutate, onNotify }: ManageMediaDialogProps) {
  const dialog = useExternalMediaModal({ apiClient, campaign, opened, onClose, onReopen, onMutate, onNotify });
  const { holding } = dialog;
  useEffect(() => {
    if (!opened && !holding) onRelease();
  }, [opened, holding, onRelease]);

  return (
    <AddExternalMediaModal
      opened={opened}
      dropRef={dialog.dropRef}
      selectedFiles={dialog.selectedFiles}
      onSelectFiles={dialog.setSelectedFiles}
      onRemoveFile={dialog.removeSelectedFile}
      previewUrl={dialog.previewUrl}
      uploadTitle={dialog.uploadTitle}
      onUploadTitleChange={dialog.setUploadTitle}
      uploadCaption={dialog.uploadCaption}
      onUploadCaptionChange={dialog.setUploadCaption}
      uploadProgresses={dialog.uploadProgresses}
      uploadErrors={dialog.uploadErrors}
      interruption={dialog.interruption}
      uploading={dialog.uploading}
      onUpload={dialog.confirmUploadMedia}
      externalUrl={dialog.externalMediaUrl}
      onExternalUrlChange={dialog.setExternalMediaUrl}
      externalError={dialog.externalMediaError}
      onFetchOEmbed={dialog.fetchExternalPreview}
      externalLoading={dialog.externalMediaLoading}
      onAddExternal={dialog.confirmAddExternalMedia}
      externalPreview={dialog.externalMediaPreview}
      onClose={dialog.closeExternalMediaModal}
    />
  );
}

setMullionDebugDisplayName(ManageMediaDialog, 'ManageMediaDialog');
