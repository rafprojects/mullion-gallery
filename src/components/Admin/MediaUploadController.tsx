/**
 * P50-I — Unified media upload container.
 *
 * A self-contained wrapper around {@link MediaAddModal} that owns the upload
 * state and routes uploads by a user-selected "Add to" target:
 *
 *  - **General library** → the campaign-agnostic overlay/asset library
 *    (`POST /admin/asset-library`), optionally marked universal.
 *  - **A campaign** → the campaign media flow (`POST /media/upload` then
 *    `addCampaignMediaBatch`).
 *
 * Used by the Layout Builder Media panel (defaults to the general library) and
 * the Admin → Campaigns "Add media" action (defaults to that campaign).
 *
 * Video/oEmbed embedding remains in MediaTab's richer flow; this controller
 * handles direct file uploads and direct image-URL registration.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Stack, Checkbox, notify, TagsInput } from '@/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { MediaAddModal } from './MediaAddModal';
import type { ApiClient } from '@/services/apiClient';
import type {
  BatchUploadResponse,
  CampaignMediaBatchRequestItem,
  OEmbedResponse,
} from '@/types';
import { useLatestRef, useXhrUpload } from '@mullion/shared-utils';
import { getAssetLibraryQueryKey } from '@/services/layoutTemplateQuery';
import { getMediaItemsQueryKey } from '@/services/adminQuery';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { useUploadQueue, type UploadOutcome } from '@/hooks/useUploadQueue';
import { classifyUploadError } from '@/utils/uploadFailure';

/** Sentinel target value for the campaign-agnostic general asset library. */
export const GENERAL_LIBRARY_TARGET = '__general__';

export interface MediaUploadControllerProps {
  opened: boolean;
  onClose: () => void;
  apiClient: ApiClient;
  campaigns: Array<{ id: number | string; title: string }>;
  /** `GENERAL_LIBRARY_TARGET` or a campaign id string. Defaults to the general library. */
  defaultTarget?: string;
  /** Whether the "General library" option is offered (default true). */
  allowGeneral?: boolean;
  /** Fired after a successful upload, with the target the upload routed to. */
  onUploaded?: (target: string) => void;
  /** Reopens the dialog from a toast raised after it was closed mid-upload ("Open"). */
  onReopen?: () => void;
  /** Called once the dialog is closed and holds nothing, so a host that keeps one per campaign can drop it. */
  onRelease?: () => void;
  title?: string;
  zIndex?: number;
}

export function MediaUploadController({
  opened,
  onClose,
  apiClient,
  campaigns,
  defaultTarget,
  allowGeneral = true,
  onUploaded,
  onReopen,
  onRelease,
  title,
  zIndex,
}: MediaUploadControllerProps) {
  const { t } = useTranslation('mullion');
  const queryClient = useQueryClient();
  const dropRef = useRef<HTMLDivElement>(null);
  const { uploadMany, batchProgress, isUploading, resetProgress } = useXhrUpload();

  const initialTarget = defaultTarget ?? (allowGeneral ? GENERAL_LIBRARY_TARGET : '');
  const [target, setTarget] = useState<string>(initialTarget);
  const queue = useUploadQueue();
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCaption, setUploadCaption] = useState('');
  const [markUniversal, setMarkUniversal] = useState(false);
  const [tags, setTags] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const openRef = useLatestRef(opened);

  const [externalUrl, setExternalUrl] = useState('');
  const [externalError, setExternalError] = useState<string | null>(null);
  const [externalPreview, setExternalPreview] = useState<OEmbedResponse | null>(null);

  // Re-seed the target whenever the modal (re)opens or the default changes, unless a list is waiting: reopened
  // from its toast, a retry must go where its files were going (P81-B).
  const listedRef = useLatestRef(queue.files.length);
  useEffect(() => {
    if (opened && listedRef.current === 0) {
      setTarget(defaultTarget ?? (allowGeneral ? GENERAL_LIBRARY_TARGET : ''));
    }
  }, [opened, defaultTarget, allowGeneral, listedRef]);

  const isGeneral = target === GENERAL_LIBRARY_TARGET;

  const holding = busy || isUploading || queue.files.length > 0;
  useEffect(() => {
    if (!opened && !holding) onRelease?.();
  }, [opened, holding, onRelease]);

  const targetOptions = [
    ...(allowGeneral ? [{ value: GENERAL_LIBRARY_TARGET, label: t('admin_upload_general_lib', 'General library (all campaigns)') }] : []),
    ...campaigns.map((c) => ({ value: String(c.id), label: c.title })),
  ];

  const { add: addToQueue, remove: removeFromQueue, clear: clearQueue } = queue;
  const resetState = useCallback(() => {
    clearQueue();
    setUploadTitle('');
    setUploadCaption('');
    setMarkUniversal(false);
    setTags([]);
    setExternalUrl('');
    setExternalError(null);
    setExternalPreview(null);
  }, [clearQueue]);

  // [P81-B] Close is the one way out (designer, 2026-11-03): it ends the list, or, mid-upload, hides it until the
  // upload ends, when a toast says how it went and offers to open it again.
  const handleClose = useCallback(() => {
    if (!(busy || isUploading)) resetState();
    onClose();
  }, [busy, isUploading, resetState, onClose]);

  const reopenAction = useCallback(
    () => (onReopen ? { action: { label: t('upload_open', 'Open'), onClick: onReopen } } : {}),
    [onReopen, t],
  );

  const handleSelectFiles = useCallback((files: File[]) => {
    addToQueue(files);
  }, [addToQueue]);

  // ── General library upload (per file → asset-library) ──────────────
  // [P81-B] One request a file, so each file's failure is sorted on its own: no answer is retried, a refusal is not.
  const uploadToGeneral = useCallback(async (files: File[]) => {
    const outcomes = new Map<File, UploadOutcome>();
    for (const file of files) {
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('name', uploadTitle.trim() || file.name.replace(/\.[^/.]+$/, ''));
        if (markUniversal) formData.append('is_universal', '1');
        if (tags.length) formData.append('tags', JSON.stringify(tags));
        await apiClient.postForm('/wp-json/mullion-gallery/v1/admin/asset-library', formData);
        outcomes.set(file, { kind: 'done' });
      } catch (err) {
        const failure = classifyUploadError(err);
        outcomes.set(file, failure.retryable ? { kind: 'unsent', reason: failure.reason } : { kind: 'refused', reason: failure.reason });
      }
    }
    await queryClient.invalidateQueries({ queryKey: getAssetLibraryQueryKey(apiClient) });
    return outcomes;
  }, [uploadTitle, markUniversal, tags, apiClient, queryClient]);

  // ── Campaign upload (batch → media/upload → addCampaignMediaBatch) ────
  const uploadToCampaign = useCallback(async (campaignId: string, files: File[]) => {
    const authHeaders = await apiClient.getAuthHeaders();
    const response = await uploadMany<BatchUploadResponse>({
      url: `${apiClient.getBaseUrl()}/wp-json/mullion-gallery/v1/media/upload`,
      files,
      headers: authHeaders,
      extraFields: { campaign_id: campaignId },
    });

    const single = files.length === 1;
    const batchItems: CampaignMediaBatchRequestItem[] = response.results
      .map((result, index) => ({ result, file: files[index] }))
      .filter(({ result, file }) => Boolean(file) && result.success && result.attachmentId && result.url)
      .map(({ result, file }) => ({
        type: file!.type.startsWith('image') ? ('image' as const) : ('video' as const),
        source: 'upload' as const,
        provider: 'wordpress',
        attachmentId: result.attachmentId!,
        url: result.url!,
        thumbnail: result.thumbnail ?? result.url,
        caption: single ? uploadCaption.trim() || uploadTitle.trim() || file!.name : file!.name,
        title: single ? uploadTitle.trim() || undefined : undefined,
      }));

    if (batchItems.length > 0) {
      await apiClient.addCampaignMediaBatch(campaignId, batchItems);
      await queryClient.invalidateQueries({ queryKey: getMediaItemsQueryKey(apiClient, campaignId) });
    }
    const outcomes = new Map<File, UploadOutcome>();
    response.results.forEach((result, index) => {
      const file = files[index];
      if (!file) return;
      outcomes.set(file, result.success
        ? { kind: 'done' }
        : { kind: 'refused', reason: result.error || t('admin_upload_failed_generic', 'Upload failed.') });
    });
    return outcomes;
  }, [apiClient, uploadMany, uploadCaption, uploadTitle, queryClient, t]);

  const { queued, settle, fail } = queue;
  const handleUpload = useCallback(async () => {
    const files = queued;
    if (files.length === 0 || !target) return;
    setBusy(true);
    try {
      const outcomes = isGeneral ? await uploadToGeneral(files) : await uploadToCampaign(target, files);
      const left = settle(outcomes);
      const outcomeList = [...outcomes.values()];
      const failures = outcomeList.filter((outcome) => outcome.kind !== 'done').length;
      const total = files.length;
      const succeeded = total - failures;
      if (succeeded > 0) {
        notify.show({
          message: isGeneral
            ? t('admin_upload_added_lib', '{{count}} file added to the asset library', { count: succeeded })
            : t('admin_upload_added', '{{count}} file added', { count: succeeded }),
          color: 'green',
          autoClose: 3000,
        });
        onUploaded?.(target);
      }
      if (failures > 0) {
        // [P81-B] The failures stay listed: a refusal with its reason, a dropped file queued to retry.
        notify.show({
          title: t('admin_upload_some_failed_title', 'Some uploads failed'),
          message: t('admin_upload_failed_msg', '{{failures}} of {{total}} file could not be uploaded.', { failures, total, count: total }),
          color: 'red',
          autoClose: 5000,
          ...(openRef.current ? {} : reopenAction()),
        });
      } else if (left.entries.length === 0) {
        // Closed only when nothing is left: a refusal from an earlier attempt stays for the record until Done.
        resetState();
        onClose();
      }
    } catch (err) {
      const failure = classifyUploadError(err);
      fail(files, failure);
      // While the dialog is open its line says this; a toast would say it again, farther from Retry.
      if (!openRef.current) {
        notify.show({
          title: t('admin_upload_failed_title', 'Upload failed'),
          message: failure.reason,
          color: 'red',
          autoClose: 5000,
          ...reopenAction(),
        });
      }
    } finally {
      setBusy(false);
      // A finished batch leaves no bars behind: at 100% a failed file read as uploaded.
      resetProgress();
    }
  }, [queued, target, isGeneral, uploadToGeneral, uploadToCampaign, settle, fail, onUploaded, resetState, onClose, resetProgress, t, openRef, reopenAction]);

  // ── External URL (direct image registration) ─────────────────────────
  const handleFetchExternal = useCallback(() => {
    setExternalError(null);
    if (!externalUrl.trim()) {
      setExternalError(t('admin_upload_enter_url', 'Enter a URL to preview.'));
      return;
    }
    setExternalPreview({ type: 'photo', thumbnail_url: externalUrl.trim(), title: externalUrl.trim() });
  }, [externalUrl, t]);

  const handleAddExternal = useCallback(async () => {
    const url = externalUrl.trim();
    if (!url || !target) return;
    setBusy(true);
    setExternalError(null);
    try {
      if (isGeneral) {
        await apiClient.post('/wp-json/mullion-gallery/v1/admin/asset-library', {
          url,
          name: url.split('/').pop() || 'external asset',
          ...(markUniversal ? { is_universal: true } : {}),
          ...(tags.length ? { tags } : {}),
        });
        await queryClient.invalidateQueries({ queryKey: getAssetLibraryQueryKey(apiClient) });
      } else {
        await apiClient.addCampaignMediaBatch(target, [{
          type: 'image',
          source: 'external',
          url,
          thumbnail: url,
        }]);
        await queryClient.invalidateQueries({ queryKey: getMediaItemsQueryKey(apiClient, target) });
      }
      notify.show({ message: t('admin_upload_ext_added', 'External asset added'), color: 'green', autoClose: 3000 });
      onUploaded?.(target);
      resetState();
      onClose();
    } catch (err) {
      setExternalError(err instanceof Error ? err.message : t('admin_upload_ext_fail', 'Failed to add external asset.'));
    } finally {
      setBusy(false);
    }
  }, [externalUrl, target, isGeneral, markUniversal, tags, apiClient, queryClient, onUploaded, resetState, onClose, t]);

  return (
    <MediaAddModal
      opened={opened}
      onClose={handleClose}
      {...(title !== undefined ? { title } : {})}
      {...(zIndex !== undefined ? { zIndex } : {})}
      dropRef={dropRef}
      selectedFiles={queue.files}
      onSelectFiles={handleSelectFiles}
      onRemoveFile={removeFromQueue}
      onClearFiles={clearQueue}
      uploadTitle={uploadTitle}
      onUploadTitleChange={setUploadTitle}
      uploadCaption={uploadCaption}
      onUploadCaptionChange={setUploadCaption}
      uploadProgresses={isGeneral ? null : batchProgress}
      uploadErrors={queue.refusals}
      interruption={queue.interruption}
      uploading={busy || isUploading}
      onUpload={handleUpload}
      externalUrl={externalUrl}
      onExternalUrlChange={setExternalUrl}
      externalError={externalError}
      onFetchOEmbed={handleFetchExternal}
      externalLoading={false}
      onAddExternal={handleAddExternal}
      externalPreview={externalPreview}
      targetOptions={targetOptions}
      targetValue={target}
      onTargetChange={(value) => setTarget(value ?? initialTarget)}
      targetExtra={
        isGeneral ? (
          <Stack gap="2xs">
            <Checkbox
              size="xs"
              label={t('admin_upload_universal', 'Make available to all spaces (universal)')}
              checked={markUniversal}
              onChange={(checked) => setMarkUniversal(checked)}
            />
            <TagsInput
              size="xs"
              label={t('admin_camp_tags_label', 'Tags')}
              placeholder={t('admin_upload_tags_ph', 'Add tags for filtering…')}
              value={tags}
              onChange={setTags}
              clearable
            />
          </Stack>
        ) : undefined
      }
    />
  );
}

setMullionDebugDisplayName(MediaUploadController, 'AdminPanel:MediaUploadController');
