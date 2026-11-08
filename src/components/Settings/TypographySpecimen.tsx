import { IconPhoto } from '@tabler/icons-react';
import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Badge, MullionProvider, Text, Title } from '@/ui';
import { fixedGroundStyle, typographyOverrideToStyle } from '@/hooks/useTypographyStyle';
import type { TypographyOverride } from '@/types';
import { readInherited, type InheritedTypography } from '@/components/Common/typographyFields';
import cardStyles from '@/components/CampaignGallery/CampaignCard.module.scss';
import type { SpecimenTexts } from './typographyElements';
import styles from './TypographySpecimen.module.scss';

/** Marks the part of a specimen that carries the override, so the panel can measure it. */
const SPECIMEN_TARGET = { 'data-typography-target': '' } as const;

const sample = (t: TFunction) => t('typo_specimen', 'Harbour at dusk');

type Specimen = (style: CSSProperties, t: TFunction, texts: SpecimenTexts) => ReactNode;

/**
 * Each element drawn as its site draws it: the same component and props, or the
 * same badge or class, with the override on the part that carries it. Headings
 * take a lower level than their sites, which changes the tag and not the look
 * (a `Title`'s size is its `size`), so the drawer's outline is left alone. A
 * site that changes how it draws its element changes its specimen here too.
 */
const SPECIMENS: Record<string, Specimen> = {
  // CardGallery: the gallery's heading and subheading.
  viewerTitle: (style, t, texts) => <Title order={3} size={3} style={style} {...SPECIMEN_TARGET}>{texts.galleryTitle || t('cardgal_gallery_fallback', 'Gallery')}</Title>,
  viewerSubtitle: (style, t, texts) => <Text tone="muted" size="sm" style={style} {...SPECIMEN_TARGET}>{texts.gallerySubtitle || sample(t)}</Text>,
  // CampaignCard.
  cardTitle: (style, t) => <Text weight={600} size="lg" lineClamp={1} style={style} {...SPECIMEN_TARGET}>{sample(t)}</Text>,
  cardDescription: (style, t) => <Text size="sm" tone="muted" lineClamp={1} style={style} {...SPECIMEN_TARGET}>{sample(t)}</Text>,
  // The badges keep their own ink, as on the card.
  cardCompanyName: (style, t) => (
      <Badge tone="default" variant="filled" size="md">
        <span style={fixedGroundStyle(style)} {...SPECIMEN_TARGET}>{t('typo_specimen_company', 'Harbour Studio')}</span>
      </Badge>
    ),
  cardMediaCounts: (style, t) => (
      <span className={cardStyles.mediaStat} style={style} {...SPECIMEN_TARGET}>
        <IconPhoto size="1.1em" aria-hidden="true" />
        {t('campcard_images', '{{count}} image', { count: 12 })}
      </span>
    ),
  // CampaignViewer.
  campaignTitle: (style, t) => <Title order={3} size={3} style={style} {...SPECIMEN_TARGET}>{sample(t)}</Title>,
  campaignDescription: (style, t) => <Text tone="muted" style={{ lineHeight: 1.6, ...style }} {...SPECIMEN_TARGET}>{sample(t)}</Text>,
  campaignDate: (style) => (
      <Text size="sm" tone="muted" style={style} {...SPECIMEN_TARGET}>
        {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
      </Text>
    ),
  campaignAboutHeading: (style, t, texts) => (
      <Title order={3} size={4} style={style} {...SPECIMEN_TARGET}>{texts.aboutHeading || t('cv_about_fallback', 'About this Campaign')}</Title>
    ),
  campaignStatsValue: (style) => <Text size="xl" weight={600} style={style} {...SPECIMEN_TARGET}>12</Text>,
  campaignStatsLabel: (style, t) => <Text size="sm" tone="muted" style={style} {...SPECIMEN_TARGET}>{t('cv_images', 'Images')}</Text>,
  // AdapterHeading, above a gallery adapter.
  galleryLabel: (style, t) => <Title order={3} size={5} style={style} {...SPECIMEN_TARGET}>{t('typo_specimen_gallery', 'Photos')}</Title>,
  // The carousel's caption; the lightbox draws its caption larger, in white, over black.
  mediaCaption: (style, t) => <Text size="sm" tone="muted" style={style} {...SPECIMEN_TARGET}>{sample(t)}</Text>,
  // The classic bar's text; the minimal bar draws it at xs.
  authBarText: (style, t) => <Text size="sm" style={style} {...SPECIMEN_TARGET}>{t('auth_sign_in_prompt', 'Sign in to access private campaigns.')}</Text>,
  accessBadgeText: (style, t) => (
      <Badge tone="success" variant="filled" size="md">
        <span style={fixedGroundStyle(style)} {...SPECIMEN_TARGET}>{t('campcard_access', 'Access')}</span>
      </Badge>
    ),
};

interface TypographyInheritedProbeProps {
  elementId: string;
  texts?: SpecimenTexts | undefined;
  /** Measure again when this changes, such as the theme the probe sits in. */
  measureKey?: string | undefined;
  onInherited: (elementId: string, values: InheritedTypography) => void;
}

/**
 * An element drawn with no override and out of sight, where its theme values are read (P81-B). The Settings
 * specimen holds one; a gear popover beside its element holds one too, since it already sits in the gallery's
 * theme (designer, 2026-11-03: read the inherited value from the element wherever it is drawn).
 */
export function TypographyInheritedProbe({ elementId, texts = {}, measureKey, onInherited }: TypographyInheritedProbeProps) {
  const { t } = useTranslation('mullion');
  const twin = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // A theme's tokens can land in an effect after this one (a nested provider writes its own), so read a frame later.
    const frame = requestAnimationFrame(() => {
      const target = twin.current?.querySelector<HTMLElement>('[data-typography-target]');
      if (target) {
        const parent = target.parentElement ?? target;
        onInherited(elementId, readInherited(getComputedStyle(target), getComputedStyle(parent), getComputedStyle(target.ownerDocument.documentElement)));
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [measureKey, elementId, onInherited]);

  const specimen = SPECIMENS[elementId];
  if (!specimen) return null;
  return (
    <div ref={twin} className={styles.twin} aria-hidden="true">
      {specimen({}, t, texts)}
    </div>
  );
}

interface TypographySpecimenProps {
  elementId: string;
  override: TypographyOverride;
  /** The gallery's theme, which the specimen is drawn in whatever the drawer's chrome is. */
  themeId: string;
  texts: SpecimenTexts;
  onInherited: (elementId: string, values: InheritedTypography) => void;
}

/**
 * One line of an element in its current style, on the gallery theme's ground
 * (P81-B; designer, 2026-11-03), so the panel shows its result without the
 * viewer open. A visual preview of what the fields already hold, so hidden
 * from assistive technology. The probe beside it is where the theme's values
 * for the empty fields are read.
 */
export function TypographySpecimen({ elementId, override, themeId, texts, onInherited }: TypographySpecimenProps) {
  const { t } = useTranslation('mullion');
  const style = useMemo(() => typographyOverrideToStyle(override), [override]);
  const specimen = SPECIMENS[elementId];
  if (!specimen) return null;

  return (
    <div aria-hidden="true">
      <MullionProvider mode="lock" theme={themeId}>
        <div className={styles.ground}>
          {specimen(style, t, texts)}
          <TypographyInheritedProbe elementId={elementId} texts={texts} measureKey={themeId} onInherited={onInherited} />
        </div>
      </MullionProvider>
    </div>
  );
}
