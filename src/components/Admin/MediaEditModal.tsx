
import { Group, Stack, Button, TextInput, Textarea, Modal } from '@/ui';
import { useTranslation } from 'react-i18next';
import { useDirtyGuard } from '@mullion/shared-utils';
import { DiscardChangesConfirm } from '@/components/Common/DiscardChangesConfirm';
import { getMullionDebugProps, setMullionDebugDisplayName } from '@/utils/mullionDebug';

interface MediaEditModalProps {
  opened: boolean;
  onClose: () => void;
  editingTitle: string;
  onEditingTitleChange: (value: string) => void;
  editingCaption: string;
  onEditingCaptionChange: (value: string) => void;
  editingAlt: string;
  onEditingAltChange: (value: string) => void;
  editingThumbnail: string | undefined;
  onEditingThumbnailChange: (value: string) => void;
  onSave: () => void;
}

interface MediaEditFormProps {
  editingTitle: string;
  onEditingTitleChange: (value: string) => void;
  editingCaption: string;
  onEditingCaptionChange: (value: string) => void;
  editingAlt: string;
  onEditingAltChange: (value: string) => void;
  editingThumbnail: string | undefined;
  onEditingThumbnailChange: (value: string) => void;
  onClose: () => void;
  onSave: () => void;
}

function MediaEditForm({
  editingTitle,
  onEditingTitleChange,
  editingCaption,
  onEditingCaptionChange,
  editingAlt,
  onEditingAltChange,
  editingThumbnail,
  onEditingThumbnailChange,
  onClose,
  onSave,
}: MediaEditFormProps) {
  const { t } = useTranslation('mullion');
  return (
    <Stack {...getMullionDebugProps('MediaEditModal', 'stack')} gap="md">
      <TextInput
        label={t('admin_media_edit_title_label', 'Title')}
        placeholder={t('admin_media_edit_title_ph', 'Enter a title (optional)')}
        value={editingTitle}
        onChange={(e) => onEditingTitleChange(e.currentTarget.value)}
        description={t('admin_media_edit_title_desc', 'Optional display title for this media item')}
      />
      <Textarea
        label={t('admin_media_edit_caption_label', 'Caption')}
        placeholder={t('admin_media_edit_caption_ph', 'Enter a caption or description')}
        value={editingCaption}
        onChange={(e) => onEditingCaptionChange(e.currentTarget.value)}
        minRows={2}
        maxRows={4}
        description={t('admin_media_edit_caption_desc', 'Descriptive text shown with the media')}
      />
      {/* [P81-E] The image's own text alternative, read where the image is (the user's decision, 2026-11-08). */}
      <TextInput
        label={t('admin_media_edit_alt_label', 'Alt text')}
        value={editingAlt}
        onChange={(e) => onEditingAltChange(e.currentTarget.value)}
        description={t('admin_media_edit_alt_desc', 'Describes the image for people who cannot see it. Left empty, the caption is read instead.')}
      />
      <TextInput
        label={t('admin_media_edit_thumb_label', 'Thumbnail URL')}
        placeholder={t('admin_media_edit_thumb_ph', 'https://...')}
        value={editingThumbnail ?? ''}
        onChange={(e) => onEditingThumbnailChange(e.currentTarget.value)}
        description={t('admin_media_edit_thumb_desc', 'Custom preview image URL (optional)')}
      />
      <Group {...getMullionDebugProps('MediaEditModal', 'actions')} justify="flex-end" wrap="wrap" gap="sm">
        <Button variant="default" onClick={onClose}>{t('admin_cancel', 'Cancel')}</Button>
        <Button onClick={onSave}>{t('admin_save', 'Save')}</Button>
      </Group>
    </Stack>
  );
}

setMullionDebugDisplayName(MediaEditForm, 'AdminPanel:MediaEditForm');

export function MediaEditModal({
  opened,
  onClose,
  editingTitle,
  onEditingTitleChange,
  editingCaption,
  onEditingCaptionChange,
  editingAlt,
  onEditingAltChange,
  editingThumbnail,
  onEditingThumbnailChange,
  onSave,
}: MediaEditModalProps) {
  const { t } = useTranslation('mullion');
  const { confirmOpen, guardedClose, confirmDiscard, cancelDiscard } = useDirtyGuard({
    current: { editingTitle, editingCaption, editingAlt, editingThumbnail },
    isOpen: opened,
    onClose,
  });

  return (
    <>
      <Modal
        {...getMullionDebugProps('MediaEditModal')}
        opened={opened}
        onClose={guardedClose}
        title={<span {...getMullionDebugProps('MediaEditModal', 'title')}>{t('admin_media_edit_modal_title', 'Edit Media')}</span>}
        padding="md"
      >
        <MediaEditForm
          editingTitle={editingTitle}
          onEditingTitleChange={onEditingTitleChange}
          editingCaption={editingCaption}
          onEditingCaptionChange={onEditingCaptionChange}
          editingAlt={editingAlt}
          onEditingAltChange={onEditingAltChange}
          editingThumbnail={editingThumbnail}
          onEditingThumbnailChange={onEditingThumbnailChange}
          onClose={guardedClose}
          onSave={onSave}
        />
      </Modal>

      <DiscardChangesConfirm opened={confirmOpen} onKeepEditing={cancelDiscard} onDiscard={confirmDiscard} />
    </>
  );
}

setMullionDebugDisplayName(MediaEditModal, 'AdminPanel:MediaEditModal');
