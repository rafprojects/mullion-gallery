/**
 * P12-C: the visitor lightbox.
 *
 * P81-B: a framework dialog, so it stacks over the campaign viewer as one
 * dialog over another. Escape closes the top dialog only, focus is contained
 * and returns to whatever opened it, and the page's scroll is locked, all by
 * the dialog. It was a Mantine portal at z-index 9999 with a key listener on
 * `window`, which a dialog under it also heard.
 *
 * Its ground is its own 0.93 black (the designer keeps it apart from the 0.60
 * backdrop), so it opens without the shared backdrop.
 */
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ActionIcon, Box, Modal, Stack, Text, uiRem } from '@/ui';
import { IconX, IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import { toCss } from '@mullion/shared-utils';
import { useSwipe } from '@mullion/shared-utils';
import { KeyboardHintOverlay } from './KeyboardHintOverlay';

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
}

export function Lightbox({ isOpen, media, currentIndex, onPrev, onNext, onClose, videoMaxWidth, videoMaxWidthUnit, videoHeight, videoHeightUnit, mediaMaxHeight }: LightboxProps) {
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
      style={{ background: 'rgba(0,0,0,0.93)', color: 'white' }}
    >
      {/* The whole stage: clicking outside the media closes */}
      <Box
        {...swipeHandlers}
        onClick={onClose}
        style={{
          position: 'relative',
          inlineSize: '100%',
          blockSize: '100%',
          touchAction: 'pan-y',
        }}
      >
        {/* Close button */}
        <ActionIcon
          ref={closeButtonRef}
          size="lg"
          variant="light"
          tone="primary"
          aria-label={t('lightbox_close', 'Close lightbox')}
          style={{ position: 'absolute', top: uiRem(1), right: uiRem(1), zIndex: 1 }}
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
        >
          <IconX size={24} />
        </ActionIcon>

        {/* Centred image — stopPropagation prevents accidental close on img click */}
        <Box
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: visible ? 'scale(1)' : 'scale(0.92)',
            transition: `transform ${TRANSITION_MS}ms ease`,
          }}
        >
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
                style={{
                  maxWidth: resolvedVideoMaxWidth,
                  maxHeight: resolvedMediaMaxHeight,
                  borderRadius: 4,
                  display: 'block',
                }}
              />
            )
          ) : (
            <img
              key={current.id}
              src={current.url}
              alt={current.caption || t('lightbox_image_alt', 'Campaign image')}
              onClick={(e) => e.stopPropagation()}
              style={{
                maxWidth: '90vw',
                maxHeight: resolvedMediaMaxHeight,
                objectFit: 'contain',
                borderRadius: 4,
                display: 'block',
              }}
            />
          )}
        </Box>

        {/* Navigation arrows */}
        {media.length > 1 && (
          <>
            <ActionIcon
              size="xl"
              variant="light"
              tone="primary"
              aria-label={t('lightbox_prev', 'Previous image (lightbox)')}
              style={{ position: 'absolute', top: '50%', left: uiRem(1), transform: 'translateY(-50%)' }}
              onClick={(e) => {
                e.stopPropagation();
                onPrev();
              }}
            >
              <IconChevronLeft size={32} />
            </ActionIcon>
            <ActionIcon
              size="xl"
              variant="light"
              tone="primary"
              aria-label={t('lightbox_next', 'Next image (lightbox)')}
              style={{ position: 'absolute', top: '50%', right: uiRem(1), transform: 'translateY(-50%)' }}
              onClick={(e) => {
                e.stopPropagation();
                onNext();
              }}
            >
              <IconChevronRight size={32} />
            </ActionIcon>
          </>
        )}

        {/* Caption & counter */}
        <Box
          padding="lg"
          // The caption can overlap a wide image, so it sits on the black scrim every
          // caption over an image uses (COLOR-SPEC rule 15), with white ink only.
          style={{
            position: 'absolute',
            bottom: '0',
            left: '0',
            right: '0',
            pointerEvents: 'none',
            paddingBottom: 'calc(var(--mantine-spacing-lg) + env(safe-area-inset-bottom, 0px))',
            background: 'linear-gradient(transparent, rgba(0,0,0,0.6) var(--mantine-spacing-lg))',
          }}
        >
          <Stack gap="xs">
            {current.caption && (
              <Text size="lg" weight={600} style={{ color: 'white' }}>
                {current.caption}
              </Text>
            )}
            <Text size="sm" style={{ color: 'white' }} aria-live="polite" aria-atomic="true">
              {t('lightbox_counter', '{{current}} / {{total}}', { current: currentIndex + 1, total: media.length })}
            </Text>
          </Stack>
        </Box>

        {/* Keyboard hint (shown once per session) */}
        <KeyboardHintOverlay visible={isOpen} />
      </Box>
    </Modal>
  );
}

Lightbox.displayName = 'Lightbox';
