/**
 * P12-C: the visitor lightbox.
 *
 * P81-B: a framework dialog, so it stacks over the campaign viewer as one
 * dialog over another. Escape closes the top dialog only, focus is contained
 * and returns to whatever opened it, and the page's scroll is locked, all by
 * the dialog. It was a Mantine portal at z-index 9999 with a key listener on
 * `window`, which a dialog under it also heard.
 *
 * Its ground is its own opaque black (designer, 2026-11-03: at 0.93 the viewer
 * under it showed through), apart from the 0.60 backdrop, so it opens without
 * the shared backdrop. Its controls are the
 * viewer's over-photo family, and its caption follows a letterboxed photo
 * (designer, 2026-10-27); the layout is in `Lightbox.module.scss`.
 */
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ActionIcon, CloseButton, Modal, Stack, Text, VisuallyHidden } from '@/ui';
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import { toCss } from '@mullion/shared-utils';
import { useSwipe } from '@mullion/shared-utils';
import { KeyboardHintOverlay } from './KeyboardHintOverlay';
import photoControl from './PhotoControl.module.scss';
import styles from './Lightbox.module.scss';
import { mediaAlt } from '@/utils/mediaAlt';

const cx = (...names: Array<string | undefined>) => names.filter(Boolean).join(' ');

const TRANSITION_MS = 250;

/** Minimal media shape required by Lightbox — a structural subset of the app's MediaItem type. */
export interface LightboxMediaItem {
  id: string;
  url: string;
  /** 'video' renders a video element or iframe; anything else renders an image. */
  type: string;
  caption?: string | undefined;
  embedUrl?: string | undefined;
}

export interface LightboxProps {
  isOpen: boolean;
  media: LightboxMediaItem[];
  currentIndex: number;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  /** Max width for video iframes/elements (default 1100px) */
  videoMaxWidth?: number;
  /** Unit for videoMaxWidth (default 'px') */
  videoMaxWidthUnit?: string;
  /** Height for embedded video iframes (default '70dvh') */
  videoHeight?: number;
  /** Unit for videoHeight (default 'px') */
  videoHeightUnit?: string;
  /** CSS max-height for all media (default '85dvh') */
  mediaMaxHeight?: string;
  /** The "Media Caption" typography override (P81-B). */
  captionStyle?: CSSProperties | undefined;
}

export function Lightbox({ isOpen, media, currentIndex, onPrev, onNext, onClose, videoMaxWidth, videoMaxWidthUnit, videoHeight, videoHeightUnit, mediaMaxHeight, captionStyle }: LightboxProps) {
  const { t } = useTranslation('mullion');
  const current = media[currentIndex];

  // Resolve lightbox sizing — settings → props → hardcoded defaults
  const resolvedVideoMaxWidth = videoMaxWidth != null
    ? toCss(videoMaxWidth, videoMaxWidthUnit ?? 'px')
    : '1100px';
  const resolvedVideoHeight = videoHeight != null
    ? toCss(videoHeight, videoHeightUnit ?? 'px')
    : '70dvh';
  const resolvedMediaMaxHeight = mediaMaxHeight || '85dvh';

  // The dialog fades itself; the media grows into place a frame after it opens.
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!isOpen) {
      setVisible(false);
      return undefined;
    }
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setVisible(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [isOpen]);

  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const swipeHandlers = useSwipe({
    onSwipeLeft: onNext,
    onSwipeRight: onPrev,
  });

  // The arrows move between items. Escape is the dialog's, and closes only the top one.
  const handleKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onPrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      onNext();
    }
  };

  if (!current) return null;

  const position = t('lightbox_position', '{{current}} of {{total}}', { current: currentIndex + 1, total: media.length });
  const announcement = current.caption
    ? t('lightbox_announce', '{{caption}}, {{position}}', { caption: current.caption, position })
    : position;

  return (
    <Modal
      opened={isOpen}
      onClose={onClose}
      fullScreen
      withBackdrop={false}
      withCloseButton={false}
      padding={0}
      scrollBody={false}
      transition="fade"
      transitionDuration={TRANSITION_MS}
      initialFocus={closeButtonRef}
      onKeyDown={handleKey}
      aria-label={t('lightbox_aria_label', 'Media lightbox')}
      style={{ background: '#000', color: 'white' }}
    >
      {/* The whole stage: clicking outside the media closes */}
      <div
        {...swipeHandlers}
        className={styles.stage}
        onClick={onClose}
        style={{ '--lightbox-media-max': resolvedMediaMaxHeight, '--lightbox-transition-ms': `${TRANSITION_MS}ms` } as CSSProperties}
      >
        <CloseButton
          ref={closeButtonRef}
          size="lg"
          className={cx(photoControl.control, styles.close)}
          aria-label={t('lightbox_close', 'Close lightbox')}
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
        />

        {/* The media grows into place; stopPropagation keeps a click on it from closing */}
        <div className={styles.media} style={{ transform: visible ? 'scale(1)' : 'scale(0.92)' }}>
          {current.type === 'video' ? (
            current.embedUrl ? (
              <iframe
                key={current.id}
                src={current.embedUrl}
                title={current.caption || t('lightbox_video_title', 'Campaign video')}
                allowFullScreen
                onClick={(e) => e.stopPropagation()}
                style={{
                  width: '90vw',
                  maxWidth: resolvedVideoMaxWidth,
                  height: resolvedVideoHeight,
                  border: 'none',
                  borderRadius: 4,
                  display: 'block',
                }}
              />
            ) : (
              <video
                key={current.id}
                src={current.url}
                controls
                autoPlay
                onClick={(e) => e.stopPropagation()}
                style={{ maxWidth: resolvedVideoMaxWidth }}
              />
            )
          ) : (
            <img
              key={current.id}
              src={current.url}
              alt={mediaAlt(current, t('lightbox_image_alt', 'Campaign image'))}
              onClick={(e) => e.stopPropagation()}
            />
          )}
        </div>

        {media.length > 1 && (
          <>
            <ActionIcon
              size="xl"
              variant="subtle"
              className={cx(photoControl.control, styles.arrow, styles.prev)}
              aria-label={t('lightbox_prev', 'Previous image (lightbox)')}
              onClick={(e) => {
                e.stopPropagation();
                onPrev();
              }}
            >
              <IconChevronLeft size={32} />
            </ActionIcon>
            <ActionIcon
              size="xl"
              variant="subtle"
              className={cx(photoControl.control, styles.arrow, styles.next)}
              aria-label={t('lightbox_next', 'Next image (lightbox)')}
              onClick={(e) => {
                e.stopPropagation();
                onNext();
              }}
            >
              <IconChevronRight size={32} />
            </ActionIcon>
          </>
        )}

        <div className={styles.caption}>
          {/* Shown once per session to a fine pointer, above the caption rather than over it */}
          <KeyboardHintOverlay visible={isOpen} />
          {/* What a screen reader hears, once per photo: the caption and the position, politely */}
          <VisuallyHidden aria-live="polite" aria-atomic="true">
            {announcement}
          </VisuallyHidden>
          <Stack gap="xs" aria-hidden="true">
            {current.caption && (
              <Text size="lg" weight={600} style={{ color: 'white', ...captionStyle }}>
                {current.caption}
              </Text>
            )}
            <Text size="sm" style={{ color: 'white' }}>
              {t('lightbox_counter', '{{current}} / {{total}}', { current: currentIndex + 1, total: media.length })}
            </Text>
          </Stack>
        </div>
      </div>
    </Modal>
  );
}

Lightbox.displayName = 'Lightbox';
