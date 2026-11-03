import { useMemo } from 'react';
import { Lightbox } from '@/components/Galleries/Shared/Lightbox';
import { fixedGroundStyle, useTypographyStyle } from '@/hooks/useTypographyStyle';
import type { GalleryBehaviorSettings, MediaItem } from '@/types';

interface AdapterLightboxProps {
  isOpen: boolean;
  media: MediaItem[];
  currentIndex: number;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  /** The adapter's behaviour settings — supplies the five lightbox props below. */
  settings: GalleryBehaviorSettings;
}

/**
 * Thin wrapper around {@link Lightbox} that owns the five
 * `settings.lightbox*` → prop mappings which every gallery adapter previously
 * hand-copied byte-for-byte (Phase 70-A). The variable pieces — open state,
 * media list, current index and the three navigation callbacks — stay owned by
 * each adapter and are threaded through unchanged, so behaviour is identical.
 */
export function AdapterLightbox({
  isOpen,
  media,
  currentIndex,
  onPrev,
  onNext,
  onClose,
  settings,
}: AdapterLightboxProps) {
  // [P81-B] "Media Caption" was offered in Settings > Typography since P21-I and never applied until now. Its type
  // reaches the lightbox; its colours do not, since rule 15 fixes the caption's white on black.
  const mediaCaptionStyle = useTypographyStyle('mediaCaption', settings);
  const captionStyle = useMemo(() => fixedGroundStyle(mediaCaptionStyle), [mediaCaptionStyle]);
  return (
    <Lightbox
      isOpen={isOpen}
      media={media}
      currentIndex={currentIndex}
      onPrev={onPrev}
      onNext={onNext}
      onClose={onClose}
      videoMaxWidth={settings.lightboxVideoMaxWidth}
      videoMaxWidthUnit={settings.lightboxVideoMaxWidthUnit}
      videoHeight={settings.lightboxVideoHeight}
      videoHeightUnit={settings.lightboxVideoHeightUnit}
      mediaMaxHeight={settings.lightboxMediaMaxHeight}
      captionStyle={captionStyle}
    />
  );
}
