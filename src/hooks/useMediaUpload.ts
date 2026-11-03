import { useCallback, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { useLatestRef, useXhrUpload } from '@mullion/shared-utils';
import { getErrorMessage } from '@mullion/shared-utils';
import i18n from '@/i18n';
import { getMediaItemsQueryKey } from '@/services/adminQuery';
import type { ApiClient } from '@/services/apiClient';
import type {
  BatchUploadResponse,
  CampaignMediaBatchRequestItem,
  MediaItem,
  UploadDuplicateCampaign,
} from '@/types';
import type { QueryClient } from '@tanstack/react-query';
import { notify } from '@/ui';
import { useUploadQueue, type UploadOutcome } from './useUploadQueue';
import { classifyUploadError } from '@/utils/uploadFailure';

export interface NearDuplicateEntry {
  file: File;
  filename: string;
  similarId: number;
  similarUrl: string;
  distance: number;
  similarName: string;
  campaigns: UploadDuplicateCampaign[];
}

// [P71-E] Notification copy routed through the shared i18next instance (outside JSX).
const t = i18n.t.bind(i18n);

function normalizeSelectedFiles(value: File | File[] | null): File[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function getNextMediaOrder(items: MediaItem[]): number {
  return items.reduce((maxOrder, item) => Math.max(maxOrder, item.order ?? 0), 0) + 1;
}

export function useMediaUpload({
  apiClient,
  campaignId,
  maxBatchUploadSize,
  media,
  setMedia,
  queryClient,
  onCampaignsUpdated,
  setAddOpen,
  addOpen = false,
}: {
  apiClient: ApiClient;
  campaignId: string;
  maxBatchUploadSize: number;
  media: MediaItem[];
  setMedia: Dispatch<SetStateAction<MediaItem[]>>;
  queryClient: QueryClient;
  onCampaignsUpdated?: (() => void) | undefined;
  setAddOpen: Dispatch<SetStateAction<boolean>>;
  /** Whether the dialog is open: its line says a failure while it is, and a toast does once it is not. */
  addOpen?: boolean | undefined;
}) {
  const openRef = useLatestRef(addOpen);
  // Our own flag, set for the whole attempt: the transport's lasts only for the request.
  const busyRef = useRef(false);
  const queue = useUploadQueue();
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCaption, setUploadCaption] = useState('');
  const [pendingNearDuplicates, setPendingNearDuplicates] = useState<NearDuplicateEntry[]>([]);
  const [nearDupLoading, setNearDupLoading] = useState(false);

  const { upload, uploadMany, batchProgress, isUploading: uploading, resetProgress } = useXhrUpload();

  const handleSelectFiles = useCallback((value: File | File[] | null) => {
    if (value === null) return;
    const incoming = normalizeSelectedFiles(value);
    const mediaFiles = incoming.filter((f) => f.type.startsWith('image/') || f.type.startsWith('video/'));
    const skippedCount = incoming.length - mediaFiles.length;

    if (skippedCount > 0) {
      notify.show({
        title: t('mediaup_skipped_title', 'Some files were skipped'),
        message: t('mediaup_skipped_msg', '{{count}} non-media file was ignored.', { count: skippedCount }),
        color: 'yellow',
      });
    }

    const { queued, truncated } = queue.add(mediaFiles, maxBatchUploadSize);
    if (truncated) {
      notify.show({
        title: t('mediaup_batch_limit_title', 'Batch limit reached'),
        message: t('mediaup_batch_limit_msg', 'Only the first {{count}} files were kept.', { count: maxBatchUploadSize }),
        color: 'yellow',
      });
    }
    if (queued.length !== 1) {
      setUploadTitle('');
      setUploadCaption('');
    }
  }, [maxBatchUploadSize, queue]);

  const { remove: handleRemoveFile, clear: clearQueue } = queue;

  const handleClearFiles = useCallback(() => {
    clearQueue();
    setUploadTitle('');
    setUploadCaption('');
  }, [clearQueue]);

  // [P81-B] Close (designer, 2026-11-03): it ends the list, or, mid-upload, only hides it until the upload ends.
  const handleCloseDialog = useCallback(() => {
    if (!busyRef.current) handleClearFiles();
    setAddOpen(false);
  }, [handleClearFiles, setAddOpen]);

  /** For a toast raised while the dialog is closed: "Open" brings the list back as it was left. */
  const reopen = useCallback(() => ({ label: t('upload_open', 'Open'), onClick: () => setAddOpen(true) }), [setAddOpen]);

  async function handleUpload() {
    // [P81-B] Only the queued files go: a refused file stays listed, and is not sent again.
    const selectedFiles = queue.queued;
    if (selectedFiles.length === 0) return;

    busyRef.current = true;
    try {
      const authHeaders = await apiClient.getAuthHeaders();
      const uploadResponse = await uploadMany<BatchUploadResponse>({
        url: `${apiClient.getBaseUrl()}/wp-json/mullion-gallery/v1/media/upload`,
        files: selectedFiles,
        headers: authHeaders,
        extraFields: { campaign_id: String(campaignId) },
      });

      const nextOrder = getNextMediaOrder(media);
      const successfulUploadEntries = uploadResponse.results
        .map((result, index) => ({ result, file: selectedFiles[index] }))
        .filter(({ result, file }) => Boolean(file) && result.success && result.attachmentId && result.url);

      const batchItems: CampaignMediaBatchRequestItem[] = successfulUploadEntries.map(({ result, file }, index) => ({
        type: file!.type.startsWith('image') ? 'image' : 'video',
        source: 'upload',
        provider: 'wordpress',
        attachmentId: result.attachmentId!,
        url: result.url!,
        thumbnail: result.thumbnail ?? result.url,
        caption: selectedFiles.length === 1
          ? uploadCaption.trim() || uploadTitle.trim() || file!.name
          : file!.name,
        title: selectedFiles.length === 1 ? uploadTitle.trim() || undefined : undefined,
        order: nextOrder + index,
      }));

      let addedMedia: MediaItem[] = [];
      let batchAddFailures = 0;

      if (batchItems.length > 0) {
        const batchAddResponse = await apiClient.addCampaignMediaBatch(campaignId, batchItems);
        addedMedia = batchAddResponse.added;
        batchAddFailures = batchAddResponse.failed.length;

        if (addedMedia.length > 0) {
          setMedia((current) => [...current, ...addedMedia]);
          queryClient.setQueryData<MediaItem[]>(
            getMediaItemsQueryKey(apiClient, campaignId),
            (prev) => [...(prev ?? []), ...addedMedia],
          );
          onCampaignsUpdated?.();
        }
      }

      // Separate near-duplicates (interactive resolution) from hard errors.
      const nearDupEntries: NearDuplicateEntry[] = uploadResponse.results
        .map((result, index) => ({ result, file: selectedFiles[index] }))
        .filter(({ result, file }) => Boolean(file) && !result.success && result.near_duplicate === true)
        .map(({ result, file }) => ({
          file: file!,
          filename: file!.name,
          similarId: result.similar_id!,
          similarUrl: result.similar_url!,
          distance: result.distance ?? 0,
          similarName: result.similar_name ?? '',
          campaigns: result.similar_campaigns ?? [],
        }));

      const nearDupFiles = new Set(nearDupEntries.map((e) => e.file));

      const outcomes = new Map<File, UploadOutcome>();
      uploadResponse.results.forEach((result, index) => {
        const file = selectedFiles[index];
        // A near-duplicate leaves the list for its own question below, as an arrived file does.
        if (file && (result.success || result.near_duplicate === true)) outcomes.set(file, { kind: 'done' });
      });

      const failedUploadEntries = uploadResponse.results
        .map((result, index) => {
          let error: string | null = null;
          if (!result.success && !result.near_duplicate) {
            if (result.duplicate && result.existing_name) {
              const name = result.existing_name;
              const camps = result.existing_campaigns ?? [];
              if (camps.length === 0) {
                error = `Already uploaded as '${name}'`;
              } else if (camps.length === 1) {
                error = `Already uploaded as '${name}' — used in ${camps[0]!.title}`;
              } else {
                error = `Already uploaded as '${name}' — used in ${camps.length} campaigns`;
              }
            } else {
              error = result.error ?? 'Upload failed.';
            }
          }
          return { file: selectedFiles[index], error };
        })
        .filter((entry): entry is { file: File; error: string } =>
          Boolean(entry.file) && Boolean(entry.error) && !nearDupFiles.has(entry.file!),
        );

      if (nearDupEntries.length > 0) {
        setPendingNearDuplicates((prev) => [...prev, ...nearDupEntries]);
      }

      const uploadedCount = addedMedia.length;
      const totalCount = selectedFiles.length;
      const hasFailures = failedUploadEntries.length > 0 || batchAddFailures > 0;

      for (const entry of failedUploadEntries) outcomes.set(entry.file, { kind: 'refused', reason: entry.error });
      const left = queue.settle(outcomes);
      const closedWithList = !openRef.current && left.entries.length > 0;
      if (left.entries.length === 0) {
        setUploadTitle('');
        setUploadCaption('');
        setAddOpen(false);
      }

      const completeMessage = t('mediaup_complete_msg', '{{uploaded}} of {{total}} file uploaded successfully.', { uploaded: uploadedCount, total: totalCount, count: totalCount });
      const addFailClause = batchAddFailures > 0
        ? ' ' + t('mediaup_add_fail_clause', '{{count}} file could not be added to the campaign.', { count: batchAddFailures })
        : '';
      notify.show({
        title: hasFailures ? t('mediaup_complete_issues_title', 'Upload complete with issues') : t('mediaup_complete_title', 'Upload complete'),
        message: completeMessage + addFailClause,
        color: hasFailures ? 'yellow' : 'blue',
        ...(closedWithList ? { action: reopen() } : {}),
      });
    } catch (err) {
      console.error(err);
      const failure = classifyUploadError(err);
      queue.fail(selectedFiles, failure);
      // [P81-B] While the dialog is open its line says this; a toast would say it again, farther from Retry.
      if (!openRef.current) {
        notify.show({ title: t('mediaup_upload_failed_title', 'Upload failed'), message: failure.reason, color: 'red', action: reopen() });
      }
    } finally {
      busyRef.current = false;
      resetProgress();
    }
  }

  // P38-MD1: Near-duplicate resolution handlers.
  async function handleNearDupUseExisting() {
    const entry = pendingNearDuplicates[0];
    if (!entry) return;
    setNearDupLoading(true);
    try {
      const nextOrder = getNextMediaOrder(media);
      const batchAddResponse = await apiClient.addCampaignMediaBatch(campaignId, [{
        type: 'image',
        source: 'upload',
        provider: 'wordpress',
        attachmentId: entry.similarId,
        url: entry.similarUrl,
        thumbnail: entry.similarUrl,
        caption: entry.filename,
        order: nextOrder,
      }]);
      if (batchAddResponse.added.length > 0) {
        setMedia((current) => [...current, ...batchAddResponse.added]);
        queryClient.setQueryData<MediaItem[]>(
          getMediaItemsQueryKey(apiClient, campaignId),
          (prev) => [...(prev ?? []), ...batchAddResponse.added],
        );
        onCampaignsUpdated?.();
        notify.show({ title: t('mediaup_existing_added_title', 'Existing image added'), message: t('mediaup_existing_added_msg', 'Using existing image for "{{filename}}".', { filename: entry.filename }), color: 'blue' });
      }
    } catch (err) {
      notify.show({ title: t('mediaup_add_image_failed_title', 'Failed to add image'), message: getErrorMessage(err, t('mediaup_add_image_failed_msg', 'Could not add existing image.')), color: 'red' });
    } finally {
      setNearDupLoading(false);
      setPendingNearDuplicates((prev) => prev.slice(1));
    }
  }

  async function handleNearDupUploadAnyway() {
    const entry = pendingNearDuplicates[0];
    if (!entry) return;
    setNearDupLoading(true);
    try {
      const authHeaders = await apiClient.getAuthHeaders();
      const singleResult = await upload<{ attachmentId: number; url: string; thumbnail?: string }>({
        url: `${apiClient.getBaseUrl()}/wp-json/mullion-gallery/v1/media/upload`,
        file: entry.file,
        headers: authHeaders,
        extraFields: { force: '1', campaign_id: String(campaignId) },
      });
      const nextOrder = getNextMediaOrder(media);
      const batchAddResponse = await apiClient.addCampaignMediaBatch(campaignId, [{
        type: entry.file.type.startsWith('image') ? 'image' : 'video',
        source: 'upload',
        provider: 'wordpress',
        attachmentId: singleResult.attachmentId,
        url: singleResult.url,
        thumbnail: singleResult.thumbnail ?? singleResult.url,
        caption: entry.filename,
        order: nextOrder,
      }]);
      if (batchAddResponse.added.length > 0) {
        setMedia((current) => [...current, ...batchAddResponse.added]);
        queryClient.setQueryData<MediaItem[]>(
          getMediaItemsQueryKey(apiClient, campaignId),
          (prev) => [...(prev ?? []), ...batchAddResponse.added],
        );
        onCampaignsUpdated?.();
        notify.show({ title: t('mediaup_uploaded_title', 'Image uploaded'), message: t('mediaup_uploaded_msg', '"{{filename}}" uploaded successfully.', { filename: entry.filename }), color: 'blue' });
      }
    } catch (err) {
      notify.show({ title: t('mediaup_upload_failed_title', 'Upload failed'), message: getErrorMessage(err, t('mediaup_upload_failed_msg', 'Upload failed.')), color: 'red' });
    } finally {
      setNearDupLoading(false);
      setPendingNearDuplicates((prev) => prev.slice(1));
    }
  }

  function handleNearDupDismiss() {
    setPendingNearDuplicates((prev) => prev.slice(1));
  }

  return {
    selectedFiles: queue.files,
    uploadErrors: queue.refusals,
    interruption: queue.interruption,
    uploadAction: queue.action,
    uploadTitle,
    setUploadTitle,
    uploadCaption,
    setUploadCaption,
    batchProgress,
    uploading,
    pendingNearDuplicates,
    nearDupLoading,
    handleSelectFiles,
    handleRemoveFile,
    handleClearFiles,
    handleCloseDialog,
    handleUpload,
    handleNearDupUseExisting,
    handleNearDupUploadAnyway,
    handleNearDupDismiss,
  };
}
