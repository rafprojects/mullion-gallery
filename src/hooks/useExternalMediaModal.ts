/**
 * useExternalMediaModal
 *
 * State and handlers for one campaign's Manage Media dialog. [P81-B] App keeps a dialog per campaign while it holds
 * anything (user decision, 2026-11-03), so this hook is given its campaign and its open state rather than holding them.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ApiClient } from '@/services/apiClient';
import { useGetSettings } from '@/services/settingsQuery';
import type {
  BatchUploadResponse,
  Campaign,
  CampaignMediaBatchRequestItem,
  OEmbedResponse,
} from '@/types';
import { ApiError } from '@/services/apiClient';
import { getErrorMessage } from '@mullion/shared-utils';
import { useLatestRef, useXhrUpload } from '@mullion/shared-utils';
import i18n from '@/i18n';
import { notify } from '@/ui';
import { useUploadQueue, type UploadOutcome } from './useUploadQueue';
import { classifyUploadError } from '@/utils/uploadFailure';

function normalizeSelectedFiles(value: File | File[] | null): File[] {
  if (!value) {
    return [];
  }

  return Array.isArray(value) ? value : [value];
}

interface UseExternalMediaModalOptions {
  apiClient: ApiClient;
  /** The campaign the dialog adds to, for as long as it is mounted. */
  campaign: Campaign;
  opened: boolean;
  onClose: () => void;
  /** Opens the dialog again from a toast raised after it was closed mid-upload ("Open"). */
  onReopen: () => void;
  onMutate: () => Promise<unknown>;
  onNotify: (msg: { type: 'error' | 'success'; text: string }) => void;
}

export function useExternalMediaModal({
  apiClient,
  campaign: externalMediaCampaign,
  opened,
  onClose,
  onReopen,
  onMutate,
  onNotify,
}: UseExternalMediaModalOptions) {
  const openRef = useLatestRef(opened);
  const busyRef = useRef(false);
  const [externalMediaUrl, setExternalMediaUrl] = useState('');
  const [externalMediaError, setExternalMediaError] = useState<string | null>(null);
  const [externalMediaPreview, setExternalMediaPreview] = useState<OEmbedResponse | null>(null);
  const [externalMediaLoading, setExternalMediaLoading] = useState(false);
  const queue = useUploadQueue();
  const selectedFiles = queue.files;
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCaption, setUploadCaption] = useState('');
  const dropRef = useRef<HTMLDivElement | null>(null);
  const { data: settingsResponse } = useGetSettings(apiClient);
  const { uploadMany, isUploading: uploading, batchProgress, resetProgress } = useXhrUpload();
  const maxBatchUploadSize = settingsResponse?.maxBatchUploadSize ?? 20;

  const handleSelectFiles = useCallback((value: File | File[] | null) => {
    const nextFiles = normalizeSelectedFiles(value);
    const mediaFiles = nextFiles.filter((file) => file.type.startsWith('image/') || file.type.startsWith('video/'));
    if (nextFiles.length !== mediaFiles.length) {
      onNotify({ type: 'error', text: 'Only image and video files can be uploaded.' });
    }

    // [P81-B] A choice adds to the list, as in the other upload dialogs, so a refused file stays beside it.
    const { queued, truncated } = queue.add(mediaFiles, maxBatchUploadSize);
    if (truncated) {
      onNotify({ type: 'error', text: `Only the first ${maxBatchUploadSize} files were kept.` });
    }
    if (queued.length !== 1) {
      setUploadTitle('');
      setUploadCaption('');
    }
  }, [maxBatchUploadSize, onNotify, queue]);

  useEffect(() => {
    const element = dropRef.current;
    if (!element) {
      return;
    }

    const handleDragOver = (event: globalThis.DragEvent) => {
      event.preventDefault();
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'copy';
      }
    };

    const handleDrop = (event: globalThis.DragEvent) => {
      event.preventDefault();
      const files = event.dataTransfer?.files ? Array.from(event.dataTransfer.files) : [];
      if (files.length > 0) {
        handleSelectFiles(files);
      }
    };

    element.addEventListener('dragover', handleDragOver);
    element.addEventListener('drop', handleDrop);

    return () => {
      element.removeEventListener('dragover', handleDragOver);
      element.removeEventListener('drop', handleDrop);
    };
  }, [handleSelectFiles, maxBatchUploadSize]);

  useEffect(() => {
    if (selectedFiles.length !== 1) {
      setPreviewUrl(null);
      return;
    }

    const nextPreviewUrl = URL.createObjectURL(selectedFiles[0]!);
    setPreviewUrl(nextPreviewUrl);

    return () => URL.revokeObjectURL(nextPreviewUrl);
  }, [selectedFiles]);

  const resetModalState = () => {
    queue.clear();
    setPreviewUrl(null);
    setUploadTitle('');
    setUploadCaption('');
    setExternalMediaUrl('');
    setExternalMediaError(null);
    setExternalMediaPreview(null);
    setExternalMediaLoading(false);
    resetProgress();
  };

  function getMediaTypeFromUrl(url: string): 'image' | 'video' {
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp', '.tiff'];
    const lowerUrl = url.toLowerCase();
    if (imageExtensions.some((extension) => lowerUrl.includes(extension))) {
      return 'image';
    }
    return 'video';
  }

  function isValidExternalUrl(value: string) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:';
    } catch {
      return false;
    }
  }

  /** For a toast raised while the dialog is closed: "Open" brings the list back as it was left. */
  const reopen = { label: i18n.t('upload_open', 'Open'), onClick: onReopen };

  const confirmAddExternalMedia = async () => {
    if (!externalMediaUrl) return;
    if (!isValidExternalUrl(externalMediaUrl)) {
      setExternalMediaError('Please enter a valid https URL.');
      onNotify({ type: 'error', text: 'Please enter a valid https URL.' });
      return;
    }

    const order =
      externalMediaCampaign.videos.length +
      externalMediaCampaign.images.length +
      1;

    try {
      await apiClient.post(
        `/wp-json/mullion-gallery/v1/campaigns/${externalMediaCampaign.id}/media`,
        {
          type: externalMediaPreview?.type || getMediaTypeFromUrl(externalMediaUrl),
          source: 'external',
          provider: externalMediaPreview?.provider ?? externalMediaPreview?.provider_name ?? 'external',
          url: externalMediaUrl,
          caption: externalMediaPreview?.title || undefined,
          thumbnail: externalMediaPreview?.thumbnail_url || undefined,
          order,
        },
      );
      onNotify({ type: 'success', text: 'Media added.' });
      onClose();
      resetModalState();
      await onMutate();
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        onNotify({ type: 'error', text: 'Admin permissions required.' });
      } else {
        onNotify({ type: 'error', text: getErrorMessage(err, 'Failed to add media.') });
      }
    }
  };

  const fetchExternalPreview = async () => {
    if (!externalMediaUrl) return;
    if (!isValidExternalUrl(externalMediaUrl)) {
      setExternalMediaError('Please enter a valid https URL.');
      return;
    }

    try {
      setExternalMediaLoading(true);
      setExternalMediaError(null);
      const response = await apiClient.get<OEmbedResponse>(
        `/wp-json/mullion-gallery/v1/oembed?url=${encodeURIComponent(externalMediaUrl)}`,
      );
      setExternalMediaPreview(response);
      onNotify({ type: 'success', text: response.title ?? 'Preview available.' });
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to preview external media.');
      setExternalMediaError(message);
      onNotify({ type: 'error', text: message });
    } finally {
      setExternalMediaLoading(false);
    }
  };

  const confirmUploadMedia = async () => {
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
      });

      const baseOrder = externalMediaCampaign.videos.length + externalMediaCampaign.images.length + 1;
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
        order: baseOrder + index,
      }));

      let batchAddFailures = 0;
      if (batchItems.length > 0) {
        const batchAddResponse = await apiClient.addCampaignMediaBatch(externalMediaCampaign.id, batchItems);
        batchAddFailures = batchAddResponse.failed.length;
      }

      const failedUploadEntries = uploadResponse.results
        .map((result, index) => ({
          file: selectedFiles[index],
          error: result.success ? null : (result.error ?? 'Upload failed.'),
        }))
        .filter((entry): entry is { file: File; error: string } => Boolean(entry.file) && Boolean(entry.error));

      const outcomes = new Map<File, UploadOutcome>(selectedFiles.map((file) => [file, { kind: 'done' }]));
      for (const entry of failedUploadEntries) outcomes.set(entry.file, { kind: 'refused', reason: entry.error });
      const left = queue.settle(outcomes);
      if (left.entries.length === 0) {
        onClose();
        resetModalState();
      }

      const successCount = batchItems.length - batchAddFailures;
      const hasFailures = failedUploadEntries.length > 0 || batchAddFailures > 0;
      const summary = `${successCount} of ${selectedFiles.length} file${selectedFiles.length === 1 ? '' : 's'} uploaded successfully.${batchAddFailures > 0 ? ` ${batchAddFailures} file${batchAddFailures === 1 ? '' : 's'} could not be added to the campaign.` : ''}`;
      // A list left behind a closed dialog is reached from the toast. A finish after the dialog closed is said in a
      // toast too: the page's line sits behind the campaign viewer this dialog opens from (P81-I, I24).
      if (!openRef.current && left.entries.length > 0) {
        notify.show({ message: summary, color: 'red', action: reopen });
      } else if (!openRef.current) {
        notify.show({ message: summary, color: hasFailures ? 'red' : 'green' });
      } else {
        onNotify({ type: hasFailures ? 'error' : 'success', text: summary });
      }
      await onMutate();
    } catch (err) {
      const failure = classifyUploadError(err);
      queue.fail(selectedFiles, failure);
      // [P81-B] While the dialog is open its line says this; once it is closed, a toast with "Open".
      if (!openRef.current) notify.show({ message: failure.reason, color: 'red', action: reopen });
    } finally {
      busyRef.current = false;
      resetProgress();
    }
  };

  // [P81-B] Close ends the list, or, mid-upload, hides it until the upload ends (designer, 2026-11-03).
  const closeExternalMediaModal = () => {
    if (!busyRef.current) resetModalState();
    onClose();
  };

  return {
    opened,
    closeExternalMediaModal,
    dropRef,
    selectedFiles,
    setSelectedFiles: handleSelectFiles,
    removeSelectedFile: queue.remove,
    uploadErrors: queue.refusals,
    interruption: queue.interruption,
    previewUrl,
    uploadTitle,
    setUploadTitle,
    uploadCaption,
    setUploadCaption,
    uploadProgresses: batchProgress,
    uploading,
    confirmUploadMedia,
    externalMediaUrl,
    setExternalMediaUrl,
    externalMediaError,
    externalMediaPreview,
    externalMediaLoading,
    fetchExternalPreview,
    confirmAddExternalMedia,
    /** Whether the dialog has anything to keep: files listed, or a request under way. */
    holding: uploading || selectedFiles.length > 0,
  };
}
