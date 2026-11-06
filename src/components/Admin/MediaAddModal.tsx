import { useState, useCallback, useRef, useEffect, useId, type RefObject } from 'react';
import DOMPurify from 'dompurify';
import { IconUpload, IconX, IconFile, IconVideo } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import type { OEmbedResponse } from '@/types';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { uploadAction, uploadActionLabel } from '@/hooks/useUploadQueue';
import photoControl from '@/components/Galleries/Shared/PhotoControl.module.scss';
import { uiRem, Group, Stack, Text, Card, Paper, ActionIcon, Button, FileButton, TextInput, Textarea, Select, Modal, Progress } from '@/ui';

interface MediaAddModalProps {
  opened: boolean;
  onClose: () => void;
  title?: string;
  zIndex?: number;
  dropRef: RefObject<HTMLDivElement | null>;
  selectedFiles: File[];
  onSelectFiles: (files: File[]) => void;
  onRemoveFile?: (index: number) => void;
  onClearFiles?: () => void;
  uploadTitle: string;
  onUploadTitleChange: (value: string) => void;
  uploadCaption: string;
  onUploadCaptionChange: (value: string) => void;
  /** One bar per file being sent, in the order the queued files are listed. */
  uploadProgresses: number[] | null;
  /** The server's reason for each refused file; a refused file is listed but not sent again. */
  uploadErrors?: Array<string | null>;
  /** Why the last upload did not finish, while the files it left wait to be retried. */
  interruption?: string | null;
  uploading: boolean;
  onUpload: () => void;
  externalUrl: string;
  onExternalUrlChange: (value: string) => void;
  externalError: string | null;
  onFetchOEmbed: () => void;
  externalLoading: boolean;
  onAddExternal: () => void;
  externalPreview: OEmbedResponse | null;
  /**
   * P50-I: optional "Add to" target selector. When `targetOptions` is provided
   * (and non-empty) an "Add to" Select is rendered above the dropzone. When
   * omitted the modal behaves exactly as before (MediaTab is unaffected).
   */
  targetOptions?: Array<{ value: string; label: string }>;
  targetValue?: string | null;
  onTargetChange?: (value: string | null) => void;
  targetLabel?: string;
  /** Optional node rendered directly under the "Add to" Select (e.g. a universal toggle). */
  targetExtra?: React.ReactNode;
}

export function MediaAddModal({
  opened,
  onClose,
  title,
  zIndex,
  dropRef,
  selectedFiles,
  onSelectFiles,
  onRemoveFile,
  onClearFiles,
  uploadTitle,
  onUploadTitleChange,
  uploadCaption,
  onUploadCaptionChange,
  uploadProgresses,
  uploadErrors = [],
  interruption = null,
  uploading,
  onUpload,
  externalUrl,
  onExternalUrlChange,
  externalError,
  onFetchOEmbed,
  externalLoading,
  onAddExternal,
  externalPreview,
  targetOptions,
  targetValue,
  onTargetChange,
  targetLabel,
  targetExtra,
}: MediaAddModalProps) {
  const { t } = useTranslation('mullion');
  // Each file's progress bar is named by the file name shown above it.
  const fileNameId = useId();
  const hasFiles = selectedFiles.length > 0;
  const showTargetSelect = Array.isArray(targetOptions) && targetOptions.length > 0;
  // [P81-B] What the button does follows from the list (designer, 2026-11-03): upload, retry, or done.
  const action = uploadAction({
    entries: selectedFiles.map((file, index) => ({ file, refusal: uploadErrors[index] ?? null })),
    interruption,
  });
  const queuedCount = action.count;
  const refusedCount = selectedFiles.length - queuedCount;
  const isBatchSelection = queuedCount > 1;
  const queuedProgressIndex = (index: number) => uploadErrors.slice(0, index).filter((error) => !error).length;

  const [isDragOver, setIsDragOver] = useState(false);
  const enterCountRef = useRef(0);

  // Per-file object URLs for thumbnail previews. Created/revoked as selectedFiles changes.
  const [thumbUrls, setThumbUrls] = useState<Map<string, string>>(new Map());

  useEffect(() => {
    const urls = new Map<string, string>();
    for (const file of selectedFiles) {
      if (!file.type.startsWith('image/')) continue;
      const key = `${file.name}-${file.size}-${file.lastModified}`;
      urls.set(key, URL.createObjectURL(file));
    }
    setThumbUrls(urls);
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [selectedFiles]);

  const handleDragEnter = useCallback(() => {
    enterCountRef.current++;
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    enterCountRef.current = Math.max(0, enterCountRef.current - 1);
    if (enterCountRef.current === 0) setIsDragOver(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  }, []);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    enterCountRef.current = 0;
    setIsDragOver(false);
    const files = e.dataTransfer?.files ? Array.from(e.dataTransfer.files) : [];
    if (files.length > 0) onSelectFiles(files);
  }, [onSelectFiles]);

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={title ?? t('admin_media_add', 'Add Media')}
      padding="md"
      size={hasFiles ? 'lg' : 'md'}
      {...(zIndex !== undefined ? { zIndex } : {})}
    >
      <Stack gap="md">
        {showTargetSelect && (
          <Stack gap="2xs">
            <Select
              label={targetLabel ?? t('admin_media_add_to', 'Add to')}
              data={targetOptions}
              value={targetValue ?? null}
              onChange={(value) => onTargetChange?.(value)}
            />
            {targetExtra}
          </Stack>
        )}
        <Paper raised elevated
          ref={dropRef}
          padding="md"
          role="region"
          aria-label={t('admin_media_dropzone_aria', 'File drop zone')}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          // [P81-B] The theme's colours in the zone's own roles: a divider at rest, and while a file is over it the
          // primary stroke with the `light` variant's wash. Whether the dashed edge stays is with the designer.
          style={{
            cursor: 'pointer',
            border: `2px dashed ${isDragOver ? 'var(--mullion-color-primary-stroke)' : 'var(--mullion-color-border)'}`,
            borderRadius: 'var(--mantine-radius-md)',
            transition: 'border-color 0.15s ease, background-color 0.15s ease',
            ...(isDragOver && {
              backgroundColor: 'color-mix(in srgb, var(--mullion-color-primary) 14%, var(--mullion-color-surface-raised))',
            }),
          }}
        >
          <Stack gap="sm">
            <Group justify="space-between" wrap="wrap" gap="sm">
              <Group>
                <FileButton
                  onChange={(value) => {
                    if (!value) return;
                    onSelectFiles(Array.isArray(value) ? value : [value]);
                  }}
                  accept="image/*,video/*"
                  multiple
                >
                  {(props) => <Button leftSection={<IconUpload />} {...props}>{t('admin_media_choose_files', 'Choose files')}</Button>}
                </FileButton>
                <Text size="sm" tone={isDragOver ? 'primary' : 'muted'} weight={isDragOver ? 600 : undefined}>
                  {isDragOver ? t('admin_media_drop_here', 'Drop files here') : t('admin_media_drag_drop', 'or drag & drop files here')}
                </Text>
              </Group>
              {/* [P81-B] The count is the list's heading alone (designer, 2026-11-03); a single file is named here. */}
              {selectedFiles.length === 1 && (
                <Text size="sm" tone="muted">{selectedFiles[0]?.name}</Text>
              )}
            </Group>

            {hasFiles && (
              <Stack gap="xs">
                <Group justify="space-between">
                  <Text size="sm" weight={500}>
                    {queuedCount > 0
                      ? t('admin_media_queued', '{{count}} file queued', { count: queuedCount })
                      : t('upload_refused_count', '{{count}} file not uploaded', { count: refusedCount })}
                  </Text>
                  {/* Neutral, by rule 22: clearing a selection destroys nothing. */}
                  {onClearFiles && (
                    <Button variant="subtle" tone="default" size="xs" onClick={onClearFiles} disabled={uploading}>
                      {t('admin_media_clear_all', 'Clear all')}
                    </Button>
                  )}
                </Group>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {selectedFiles.map((file, index) => {
                    const key = `${file.name}-${file.size}-${file.lastModified}`;
                    const url = thumbUrls.get(key);
                    const isImage = file.type.startsWith('image/');
                    const isVideo = file.type.startsWith('video/');
                    const error = uploadErrors[index] ?? null;
                    // A refused file is not sent, so it has no bar; the bars follow the queued files in order.
                    const progress = error ? null : (uploadProgresses?.[queuedProgressIndex(index)] ?? null);

                    return (
                      <div key={key} style={{ position: 'relative', width: 80 }}>
                        <div style={{
                          width: 80,
                          height: 80,
                          borderRadius: 6,
                          overflow: 'hidden',
                          // [P81-B] A thumbnail waits on a well, edged as a divider, or in the danger draw colour once refused.
                          border: `1px solid ${error ? 'var(--mullion-error-text)' : 'var(--mullion-color-border)'}`,
                          background: 'var(--mullion-color-surface2)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                          {isImage && url ? (
                            <img src={url} alt={file.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : isVideo ? (
                            <IconVideo size={32} color="var(--mantine-color-dimmed)" />
                          ) : (
                            <IconFile size={32} color="var(--mantine-color-dimmed)" />
                          )}
                        </div>
                        {onRemoveFile && (
                          // [P81-B] A control on a photo is the photo-control family: white on black (rules 21 and 24).
                          <ActionIcon
                            size="xs"
                            variant="filled"
                            tone="default"
                            className={photoControl.control}
                            style={{ position: 'absolute', top: 2, right: 2 }}
                            onClick={() => onRemoveFile(index)}
                            disabled={uploading}
                            aria-label={t('admin_media_remove_file', 'Remove {{name}}', { name: file.name })}
                          >
                            <IconX size={10} />
                          </ActionIcon>
                        )}
                        <Text id={`${fileNameId}-${index}`} size="xs" lineClamp={1} title={file.name} style={{ marginTop: uiRem(0.125) }}>{file.name}</Text>
                        {progress !== null && (
                          <Progress value={progress} size="xs" tone={error ? 'danger' : undefined} aria-labelledby={`${fileNameId}-${index}`} style={{ marginTop: uiRem(0.125) }} striped animated={uploading && progress < 100} />
                        )}
                        {/* A failure says so under the bar, with the glyph (designer, 2026-11-03). */}
                        {error && <Text size="xs" tone="danger" glyph lineClamp={2}>{error}</Text>}
                      </div>
                    );
                  })}
                </div>
              </Stack>
            )}

            {queuedCount === 1 && (
              <Stack gap="xs">
                <TextInput
                  label={t('admin_media_edit_title_label', 'Title')}
                  placeholder={t('admin_media_edit_title_ph', 'Enter a title (optional)')}
                  value={uploadTitle}
                  onChange={(e) => onUploadTitleChange(e.currentTarget.value)}
                />
                <Textarea
                  label={t('admin_media_edit_caption_label', 'Caption')}
                  placeholder={t('admin_media_add_caption_ph', 'Enter a caption or description (optional)')}
                  value={uploadCaption}
                  onChange={(e) => onUploadCaptionChange(e.currentTarget.value)}
                  minRows={2}
                  maxRows={4}
                />
              </Stack>
            )}

            {isBatchSelection && (
              <Text size="xs" tone="muted">
                {t('admin_media_batch_hint', 'When uploading multiple files, each item uses its filename as the default caption.')}
              </Text>
            )}
            {/* [P81-B] The line replaces the toast while the dialog is open, so it is announced, once (designer, 2026-11-03). */}
            {interruption && action.kind === 'retry' && (
              <Text size="sm" tone="danger" glyph role="alert">{interruption}</Text>
            )}
            {/* With only refused files left nothing can be sent, so the section offers nothing; Close is the way out. */}
            {action.kind !== 'done' && (
              <Group justify="flex-end">
                <Button
                  onClick={onUpload}
                  loading={uploading}
                  disabled={action.kind === 'none'}
                  variant="filled"
                  tone="primary"
                  leftSection={<IconUpload size={16} />}
                >
                  {uploadActionLabel(action, t)}
                </Button>
              </Group>
            )}
            <div
              role="status"
              aria-live="polite"
              aria-atomic="true"
              style={{ position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0,0,0,0)', whiteSpace: 'nowrap', border: 0 }}
            >
              {uploading && uploadProgresses && uploadProgresses.every((p) => p >= 100)
                ? t('admin_media_uploaded_status', '{{count}} file uploaded successfully', { count: queuedCount })
                : uploading
                  ? t('admin_media_uploading_status', 'Uploading {{count}} file…', { count: queuedCount })
                  : null}
            </div>
          </Stack>
        </Paper>

        <Text weight={600}>{t('admin_camp_add_url', 'Add External URL')}</Text>
        <Stack gap="sm">
          <TextInput
            label={t('admin_media_ext_url_label', 'External URL')}
            value={externalUrl}
            onChange={(e) => onExternalUrlChange(e.currentTarget.value)}
            placeholder={t('admin_media_ext_url_ph', 'https://youtube.com/...')}
            error={externalError}
            aria-label={t('admin_media_ext_url_aria', 'External media URL')}
          />
          <Group gap="sm">
            <Button onClick={onFetchOEmbed} loading={externalLoading} aria-label={t('admin_media_preview_aria', 'Preview external media')}>
              {t('admin_media_preview', 'Preview')}
            </Button>
            <Button onClick={onAddExternal} disabled={!externalUrl} aria-label={t('admin_media_add_ext_aria', 'Add external media')}>
              {t('admin_media_add_btn', 'Add')}
            </Button>
          </Group>
        </Stack>

        {externalPreview && (
          <Card raised elevated style={{ marginTop: 'var(--mullion-spacing-sm, var(--mantine-spacing-sm))' }}>
            <Stack>
              {externalPreview.html ? (
                <div
                  style={{ position: 'relative', paddingTop: '56.25%' }}
                >
                  <div
                    style={{ position: 'absolute', inset: 0 }}
                    dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(externalPreview.html, {
                      ADD_TAGS: ['iframe'],
                      // Explicit allowlist — no event-handler attributes can slip through.
                      ALLOWED_ATTR: ['allow', 'allowfullscreen', 'frameborder', 'src', 'title', 'width', 'height'],
                      ALLOWED_URI_REGEXP: /^https:\/\/(www\.)?(youtube\.com|youtube-nocookie\.com|player\.vimeo\.com|vimeo\.com|rumble\.com|dailymotion\.com|fast\.wistia\.(com|net))\//,
                    }) }}
                  />
                </div>
              ) : (
                <Group>
                  {externalPreview.thumbnail_url && (
                    <img
                      src={externalPreview.thumbnail_url}
                      style={{ height: 100, objectFit: 'cover', borderRadius: 4 }}
                      alt={externalPreview.title || t('admin_media_ext_preview_alt', 'External media preview')}
                    />
                  )}
                  <div>
                    <Text weight={600}>{externalPreview.title}</Text>
                    <Text size="sm" tone="muted">{externalPreview.provider_name}</Text>
                  </div>
                </Group>
              )}
            </Stack>
          </Card>
        )}

        <Group justify="flex-end">
          {/* An upload commits when it finishes, so there is nothing to cancel (designer, 2026-11-03). */}
          <Button variant="default" onClick={onClose}>
            {t('common_close', 'Close')}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}

setMullionDebugDisplayName(MediaAddModal, 'AdminPanel:MediaAddModal');
