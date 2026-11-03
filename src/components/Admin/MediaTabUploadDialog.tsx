import { useCallback, useEffect, useRef } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { QueryClient } from '@tanstack/react-query';
import { useLatestRef } from '@mullion/shared-utils';
import type { ApiClient } from '@/services/apiClient';
import type { MediaItem } from '@/types';
import { useMediaUpload } from '@/hooks/useMediaUpload';
import { useMediaExternal } from '@/hooks/useMediaExternal';
import { NearDuplicateWarning } from '@/components/Common/NearDuplicateWarning';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { MediaAddModal } from './MediaAddModal';

interface MediaTabUploadDialogProps {
  apiClient: ApiClient;
  queryClient: QueryClient;
  /** The campaign this dialog's list belongs to, for as long as it is mounted. */
  campaignId: string;
  opened: boolean;
  /** Whether the tab shows this campaign; a question about a near duplicate waits until it does. */
  current: boolean;
  /** The tab's list, which this dialog orders new media after while its campaign is shown. */
  media: MediaItem[];
  /** Adds to the tab's list; the host ignores it once another campaign is shown. */
  setMedia: Dispatch<SetStateAction<MediaItem[]>>;
  maxBatchUploadSize: number;
  onCampaignsUpdated?: (() => void) | undefined;
  /** True from the toast's "Open", which also shows this campaign; false when the dialog closes. */
  onOpenChange: (open: boolean) => void;
  /** Called once the dialog is closed and holds nothing, so the tab can drop it. */
  onRelease: () => void;
}

/**
 * [P81-B] The Media tab's Add Media dialog for one campaign. The tab keeps one per campaign while it holds anything
 * (user decision, 2026-11-03), so an upload left running goes on into its own campaign, and the list of another
 * campaign opens empty.
 */
export function MediaTabUploadDialog({
  apiClient,
  queryClient,
  campaignId,
  opened,
  current,
  media,
  setMedia,
  maxBatchUploadSize,
  onCampaignsUpdated,
  onOpenChange,
  onRelease,
}: MediaTabUploadDialogProps) {
  const dropRef = useRef<HTMLDivElement | null>(null);
  const openedRef = useLatestRef(opened);
  const setAddOpen = useCallback<Dispatch<SetStateAction<boolean>>>(
    (next) => onOpenChange(typeof next === 'function' ? next(openedRef.current) : next),
    [onOpenChange, openedRef],
  );

  const {
    selectedFiles, uploadErrors, interruption, uploadTitle, setUploadTitle, uploadCaption, setUploadCaption,
    batchProgress, uploading, pendingNearDuplicates, nearDupLoading, handleSelectFiles, handleRemoveFile,
    handleClearFiles, handleCloseDialog, handleUpload, handleNearDupUseExisting, handleNearDupUploadAnyway,
    handleNearDupDismiss,
  } = useMediaUpload({ apiClient, campaignId, maxBatchUploadSize, media, setMedia, queryClient, onCampaignsUpdated, setAddOpen, addOpen: opened });

  const {
    externalUrl, setExternalUrl, externalPreview, externalLoading, externalError, handleAddExternal, handleFetchOEmbed,
  } = useMediaExternal({ apiClient, campaignId, setMedia, queryClient, onCampaignsUpdated, setAddOpen });

  const holding = uploading || selectedFiles.length > 0 || pendingNearDuplicates.length > 0;
  useEffect(() => {
    if (!opened && !holding) onRelease();
  }, [opened, holding, onRelease]);

  const nearDuplicate = current ? pendingNearDuplicates[0] : undefined;
  return (
    <>
      <MediaAddModal
        opened={opened}
        onClose={handleCloseDialog}
        dropRef={dropRef}
        selectedFiles={selectedFiles}
        onSelectFiles={handleSelectFiles}
        onRemoveFile={handleRemoveFile}
        onClearFiles={handleClearFiles}
        uploadTitle={uploadTitle}
        onUploadTitleChange={setUploadTitle}
        uploadCaption={uploadCaption}
        onUploadCaptionChange={setUploadCaption}
        uploadProgresses={batchProgress}
        uploadErrors={uploadErrors}
        interruption={interruption}
        uploading={uploading}
        onUpload={handleUpload}
        externalUrl={externalUrl}
        onExternalUrlChange={setExternalUrl}
        externalError={externalError}
        onFetchOEmbed={handleFetchOEmbed}
        externalLoading={externalLoading}
        onAddExternal={handleAddExternal}
        externalPreview={externalPreview}
      />
      {nearDuplicate && (
        <NearDuplicateWarning
          opened
          filename={nearDuplicate.filename}
          similarUrl={nearDuplicate.similarUrl}
          similarId={nearDuplicate.similarId}
          distance={nearDuplicate.distance}
          originalName={nearDuplicate.similarName}
          campaigns={nearDuplicate.campaigns}
          onUseExisting={handleNearDupUseExisting}
          onUploadAnyway={handleNearDupUploadAnyway}
          onDismiss={handleNearDupDismiss}
          loading={nearDupLoading}
        />
      )}
    </>
  );
}

setMullionDebugDisplayName(MediaTabUploadDialog, 'AdminPanel:MediaTabUploadDialog');
