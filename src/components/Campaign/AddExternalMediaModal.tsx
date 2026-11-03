import { useTranslation } from 'react-i18next';
import type { RefObject } from 'react';

import { MediaAddModal } from '@/components/Admin/MediaAddModal';
import type { OEmbedResponse } from '@/types';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';

interface AddExternalMediaModalProps {
  opened: boolean;
  onClose: () => void;
  dropRef: RefObject<HTMLDivElement | null>;
  selectedFiles: File[];
  onSelectFiles: (files: File[]) => void;
  onRemoveFile?: (index: number) => void;
  previewUrl: string | null;
  uploadTitle: string;
  onUploadTitleChange: (value: string) => void;
  uploadCaption: string;
  onUploadCaptionChange: (value: string) => void;
  uploadProgresses: number[] | null;
  uploadErrors?: Array<string | null>;
  interruption?: string | null;
  uploading: boolean;
  onUpload: () => void;
  onDone?: () => void;
  externalUrl: string;
  onExternalUrlChange: (value: string) => void;
  externalError: string | null;
  onFetchOEmbed: () => void;
  externalLoading: boolean;
  onAddExternal: () => void;
  externalPreview: OEmbedResponse | null;
}

// [P81-A] No z-index of its own: dialogs share the modal layer and one opened later paints on top.
export function AddExternalMediaModal(props: AddExternalMediaModalProps) {
  const { t } = useTranslation('mullion');
  return <MediaAddModal {...props} title={t('auth_manage_media', 'Manage Media')} />;
}

setMullionDebugDisplayName(AddExternalMediaModal, 'AddExternalMediaModal');