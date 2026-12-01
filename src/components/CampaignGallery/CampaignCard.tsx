import { forwardRef } from 'react';
import { IconLock, IconEye, IconVideo, IconPhoto } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import { useFallbackImageSrc } from '@/utils/fallback';
import type { Campaign, GalleryBehaviorSettings } from '@/types';
import { DEFAULT_GALLERY_BEHAVIOR_SETTINGS } from '@/types';
import type { ApiClient } from '@/services/apiClient';
import { fixedGroundStyle, useTypographyStyle } from '@/hooks/useTypographyStyle';
import { toCss, toCssOrNumber } from '@mullion/shared-utils';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { RequestAccessForm } from './RequestAccessForm';
import { CompanyLogo } from '@/components/Common/CompanyLogo';
import styles from './CampaignCard.module.scss';

import { uiRem, Group, Stack, Text, Box, Badge, Card, inkOn, UnstyledButton, Image } from '@/ui';

/** A settings length in the size basis: a number is pixels, as Mantine's `h` read it. */
const thumbLength = (value: string | number): string => (typeof value === 'number' ? uiRem(value / 16) : value);

interface CampaignCardProps {
  campaign: Campaign;
  hasAccess: boolean;
  onClick: () => void;
  settings?: GalleryBehaviorSettings | undefined;
  apiClient?: ApiClient | undefined;
  maxWidth?: number | undefined;
  maxWidthUnit?: import('@mullion/shared-utils').CssWidthUnit | undefined;
}

export const CampaignCard = forwardRef<HTMLButtonElement, CampaignCardProps>(
  ({ campaign, hasAccess, onClick, settings, apiClient, maxWidth, maxWidthUnit = 'px' }, ref) => {
    const { t } = useTranslation('mullion');
    const fallbackSrc = useFallbackImageSrc();
    const borderRadius = settings?.cardBorderRadius ?? 8;
    const borderRadiusUnit = settings?.cardBorderRadiusUnit ?? 'px';
    const borderWidth = settings?.cardBorderWidth ?? 4;
    const borderMode = settings?.cardBorderMode ?? 'auto';
    const lockedOpacity = settings?.cardLockedOpacity ?? 0.5;
    const lockIconSize = settings?.cardLockIconSize ?? 32;
    const accessIconSize = settings?.cardAccessIconSize ?? 14;
    const badgeOffsetY = settings?.cardBadgeOffsetY ?? 8;
    const companyBadgeMaxWidth = settings?.cardCompanyBadgeMaxWidth ?? 160;
    const thumbnailHoverTransitionMs = settings?.cardThumbnailHoverTransitionMs ?? 300;
    const gradientStartOpacity = settings?.cardGradientStartOpacity ?? 0;
    const gradientEndOpacity = settings?.cardGradientEndOpacity ?? 0.85;
    // Resolve border color based on mode. [P81-B] A campaign with no company has no brand edge, so in the company's
    // mode it keeps the card's own outline (designer, 2026-11-08).
    const hasCompany = Boolean(campaign.companyId);
    let resolvedBorderColor: string | undefined = hasCompany ? campaign.company.brandColor : undefined;
    if (borderMode === 'single') {
      resolvedBorderColor = settings?.cardBorderColor ?? '#1ad1c4';
    } else if (borderMode === 'individual' && campaign.borderColor) {
      resolvedBorderColor = campaign.borderColor;
    }
    const thumbHeight = settings?.cardThumbnailHeight ?? 200;
    const thumbHeightUnit = settings?.cardThumbnailHeightUnit ?? 'px';
    const thumbFit = (settings?.cardThumbnailFit ?? 'cover') as 'cover' | 'contain';
    const scale = settings?.cardScale ?? 1;
    const scaledThumbHeight = Math.round(thumbHeight * scale);
    const scaledMinHeight = settings?.cardMinHeight ? Math.round(settings.cardMinHeight * scale) : settings?.cardMinHeight;
    const minHeightUnit = settings?.cardMinHeightUnit ?? 'px';
    const shadow = settings?.cardShadowPreset ?? 'subtle';
    const shadowMap: Record<string, string> = {
      none: 'none',
      subtle: '0 1px 3px rgba(0,0,0,0.12), 0 1px 2px rgba(0,0,0,0.06)',
      medium: '0 4px 6px rgba(0,0,0,0.1), 0 2px 4px rgba(0,0,0,0.06)',
      dramatic: '0 10px 25px rgba(0,0,0,0.2), 0 6px 10px rgba(0,0,0,0.1)',
    };
    const cardShadow = shadowMap[shadow] ?? shadowMap.subtle;
    const showBorder = settings?.showCardBorder !== false && borderWidth > 0;
    const showInfo = settings?.showCardInfoPanel !== false;
    const safeSettings = settings ?? DEFAULT_GALLERY_BEHAVIOR_SETTINGS;
    const cardTitleStyle = useTypographyStyle('cardTitle', safeSettings);
    // [P81-B] Offered in Settings > Typography since P21-I and never applied until now.
    const cardDescriptionStyle = useTypographyStyle('cardDescription', safeSettings);
    // [P81-B] The badges' ink is chosen for their own fill, so a colour override stops there (designer, 2026-11-03).
    const cardCompanyNameStyle = fixedGroundStyle(useTypographyStyle('cardCompanyName', safeSettings));
    const cardMediaCountsStyle = useTypographyStyle('cardMediaCounts', safeSettings);
    const accessBadgeTextStyle = fixedGroundStyle(useTypographyStyle('accessBadgeText', safeSettings));
    const thumbnailFade = `linear-gradient(to top, color-mix(in srgb, var(--mullion-color-background) ${Math.round(gradientEndOpacity * 100)}%, transparent) 0%, color-mix(in srgb, var(--mullion-color-background) ${Math.round(gradientStartOpacity * 100)}%, transparent) 100%)`;
    // [P81-B] Locked Card Opacity fades a locked card's imagery and marks, never its words or what a visitor acts on
    // (designer, 2026-11-08): faded whole, the form measured 2.06:1 and the title 3.27:1 on default-light.
    const fade = hasAccess ? undefined : lockedOpacity;
    const lockedInk = hasAccess ? undefined : 'var(--mullion-color-text-muted)';
    const edgeColor = !resolvedBorderColor || hasAccess
      ? resolvedBorderColor
      : `color-mix(in srgb, ${resolvedBorderColor} ${Math.round(lockedOpacity * 100)}%, transparent)`;
    const card = (
        <Card
          {...(styles.shell ? { className: styles.shell } : {})}
          padding={0}
          radius={toCssOrNumber(borderRadius, borderRadiusUnit)}
          withBorder={showBorder}
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            ...(showBorder && edgeColor ? { borderLeft: `${borderWidth}px solid ${edgeColor}` } : {}),
            boxShadow: cardShadow,
            ...(settings?.cardAspectRatio && settings.cardAspectRatio !== 'auto' ? { aspectRatio: settings.cardAspectRatio.replace(':', ' / ') } : {}),
            ...(scaledMinHeight ? { minHeight: toCss(scaledMinHeight, minHeightUnit) } : {}),
          }}
        >
          {/* Thumbnail Section */}
          <Card.Section
            {...(showInfo && styles.thumbSection ? { className: styles.thumbSection } : {})}
            style={{
              position: 'relative',
              ...(showInfo
                ? {
                    '--cc-thumb-h': thumbLength(toCssOrNumber(Math.round(scaledThumbHeight * 0.8), thumbHeightUnit)),
                    '--cc-thumb-h-sm': thumbLength(toCssOrNumber(scaledThumbHeight, thumbHeightUnit)),
                  }
                : { flex: 1, overflow: 'hidden' }),
            }}
            render={<div />}
          >
            <Image
              src={campaign.thumbnail}
              // [P81-B] A thumbnail whose file fails shows the brand placeholder in the gallery's theme.
              fallbackSrc={fallbackSrc}
              alt={campaign.title}
              // The section sets the responsive height (`.thumbSection`); the image fills it (P81-A).
              height="100%"
              fit={thumbFit}
              loading="lazy"
              style={{
                filter: hasAccess ? 'none' : 'grayscale(100%)',
                opacity: fade,
                transition: `transform ${thumbnailHoverTransitionMs}ms ease`
              }}
              {...(styles.thumbnailImage ? { className: styles.thumbnailImage } : {})}
            />

            {/* Overlay gradient */}
            {settings?.showCardThumbnailFade !== false && (
              <Box
                style={{ position: 'absolute', inset: '0',
                  background: thumbnailFade,
                  opacity: fade,
                  pointerEvents: 'none'
                }}
              />
            )}

            {/* Lock overlay for inaccessible cards */}
            {!hasAccess && (
              <Box
                style={{ position: 'absolute', inset: '0',
                  background: 'color-mix(in srgb, var(--mullion-color-background) 60%, transparent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '12px',
                }}
              >
                {apiClient ? (
                  <RequestAccessForm
                    campaignId={campaign.id}
                    campaignTitle={campaign.title}
                    apiClient={apiClient}
                  />
                ) : (
                  <Box
                    data-lock-chip=""
                    padding="lg"
                    // [P81-B] Opaque, with the floating edge, as the request panel (designer, 2026-11-08).
                    style={{
                      background: 'var(--mullion-color-surface)',
                      border: '1px solid var(--mullion-floating-bd)',
                      borderRadius: '9999px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <IconLock size={lockIconSize} color="var(--mullion-color-text-muted)" />
                  </Box>
                )}
              </Box>
            )}

            {/* Access indicator badge */}
            {hasAccess && settings?.showCardAccessBadge !== false && (
              <Badge tone="success" variant="filled" size="md"
                style={{ position: 'absolute', top: uiRem(badgeOffsetY / 16), right: uiRem(0.75) }}
                icon={<IconEye size={accessIconSize} />}
              >
                <span style={accessBadgeTextStyle}>{t('campcard_access', 'Access')}</span>
              </Badge>
            )}

            {/* Company badge */}
            {settings?.showCardCompanyName !== false && hasCompany && (
              <Badge tone="default" variant="filled" size="md"
                style={{ position: 'absolute', top: uiRem(badgeOffsetY / 16), left: uiRem(0.75), maxWidth: uiRem(companyBadgeMaxWidth / 16), backgroundColor: campaign.company.brandColor, color: inkOn(campaign.company.brandColor), overflow: 'hidden', textOverflow: 'ellipsis', opacity: fade }}
              >
                <Group gap="2xs">
                  <CompanyLogo logo={campaign.company.logo} companyName={campaign.company.name} />
                  <span style={cardCompanyNameStyle}>{campaign.company.name}</span>
                </Group>
              </Badge>
            )}
          </Card.Section>

          {/* Content Section */}
          {showInfo && (
            <Card.Section padding="md" {...(styles.body ? { className: styles.body } : {})}>
              <Stack gap="sm" {...(styles.bodyStack ? { className: styles.bodyStack } : {})}>
                {settings?.showCardTitle !== false && (
                  <Text weight={600} size="lg" lineClamp={1} style={{ ...cardTitleStyle, ...(lockedInk && { color: lockedInk }) }}>
                    {campaign.title}
                  </Text>
                )}

                {settings?.showCardDescription !== false && (
                  <Text size="sm" tone="muted" lineClamp={2} style={{ ...cardDescriptionStyle, ...(lockedInk && { color: lockedInk }) }}>
                    {campaign.description}
                  </Text>
                )}

                {/* Tags */}
                <Group gap="2xs">
                  {campaign.tags.map((tag) => (
                    <Badge tone="default" key={tag} variant="light" size="sm" {...(lockedInk && { style: { color: lockedInk } })}>
                      #{tag}
                    </Badge>
                  ))}
                </Group>

                {/* [P81-B] The icon set's glyphs in the count's own ink, not emoji (designer, 2026-11-08). */}
                {settings?.showCardMediaCounts !== false && (
                  <Group gap="xs" style={{ marginTop: 'auto' }} {...(styles.mediaStats ? { className: styles.mediaStats } : {})}>
                    <span className={styles.mediaStat} style={{ ...cardMediaCountsStyle, ...(lockedInk && { color: lockedInk }) }}><IconVideo size="1.1em" aria-hidden="true" />{t('campcard_videos', '{{count}} video', { count: campaign.videoCount ?? campaign.videos.length })}</span>
                    <span className={styles.mediaStat} style={{ ...cardMediaCountsStyle, ...(lockedInk && { color: lockedInk }) }}><IconPhoto size="1.1em" aria-hidden="true" />{t('campcard_images', '{{count}} image', { count: campaign.imageCount ?? campaign.images.length })}</span>
                  </Group>
                )}
              </Stack>
            </Card.Section>
          )}

          {/* Hover border effect */}
          {hasAccess && showBorder && resolvedBorderColor && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                border: `2px solid ${resolvedBorderColor}`,
                borderRadius: toCssOrNumber(borderRadius, borderRadiusUnit),
                pointerEvents: 'none',
              }}
            />
          )}
        </Card>
    );
    const outerStyle = {
      cursor: hasAccess ? 'pointer' : 'not-allowed',
      width: '100%',
      ...(maxWidth ? { maxWidth: toCss(maxWidth, maxWidthUnit) } : {}),
    };
    // A locked card opens nothing, and it holds the request form, which a button may not contain: it is a named group.
    return hasAccess ? (
      <UnstyledButton
        ref={ref}
        onClick={onClick}
        aria-label={t('campcard_open_aria', 'Open campaign {{title}}', { title: campaign.title })}
        {...(styles.card ? { className: styles.card } : {})}
        style={outerStyle}
      >
        {card}
      </UnstyledButton>
    ) : (
      <Box
        role="group"
        aria-label={t('campcard_locked_aria', 'Campaign {{title}} is locked', { title: campaign.title })}
        {...(styles.card ? { className: styles.card } : {})}
        style={outerStyle}
      >
        {card}
      </Box>
    );
  },
);

setMullionDebugDisplayName(CampaignCard, 'CampaignCard');
