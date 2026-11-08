import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { isFallbackImageSrc } from '@/utils/fallback';
import { IconAdjustments, IconArchive, IconCalendar, IconDots, IconLock, IconPencil, IconPhoto, IconTag, IconWorld } from '@tabler/icons-react';
import type { Campaign, GalleryBehaviorSettings, GalleryConfig } from '@/types';
import type { ApiClient } from '@/services/apiClient';
import { useBreakpoint } from '@/hooks/useBreakpoint';
import { useTypographyStyle } from '@/hooks/useTypographyStyle';
import { useInContextSave } from '@/hooks/useInContextSave';
import { InContextEditor } from '@/components/Common/InContextEditor';
import { TypographyEditor } from '@/components/Common/TypographyEditor';
import { TypographyInheritedProbe } from '@/components/Settings/TypographySpecimen';
import { useInheritedTypography } from '@/components/Common/typographyFields';
import { GalleryConfigEditorLoader } from '@/components/Common/GalleryConfigEditorLoader';
import { buildGradientCss } from '@mullion/shared-utils';
import { toCss, toCssOrNumber } from '@mullion/shared-utils';
import { loadGoogleFontsFromOverrides } from '@mullion/shared-utils';
import { GOOGLE_FONT_NAMES } from '@/data/googleFontNames';
import { useCampaignContext } from '@/contexts/CampaignContext';
import { getErrorMessage } from '@mullion/shared-utils';
import { CompanyLogo } from '@/components/Common/CompanyLogo';
import { resolveCampaignViewerGalleryShellLayout } from '@/utils/campaignViewerLayout';
import {
  buildCampaignGalleryOverrideEditorValue,
  hasCampaignGalleryOverrides,
} from '@/utils/campaignGalleryOverrides';
import { getMullionDebugProps, setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { UnifiedGallerySection } from './UnifiedGallerySection';
import { PerTypeGallerySection } from './PerTypeGallerySection';
import { uiRem, Group, Stack, Title, Text, SimpleGrid, Box, Center, Badge, Paper, Alert, inkOn, Switch, Button, notify, Modal, CloseButton, ActionIcon, Menu, Image, Loader, useMediaQuery } from '@/ui';
import styles from './CampaignViewer.module.scss';
import photoControl from '@/components/Galleries/Shared/PhotoControl.module.scss';

/** A settings length in the size basis: a number is pixels, as Mantine's `h` read it. */
const coverLength = (value: string | number): string => (typeof value === 'number' ? uiRem(value / 16) : value);

const LazyGalleryConfigEditorModal = lazy(() =>
  import('@/components/Common/GalleryConfigEditorModal').then((module) => ({
    default: module.GalleryConfigEditorModal,
  })),
);

interface CampaignViewerProps {
  spaceId?: number;
  campaign: Campaign;
  opened: boolean;
  hasAccess: boolean;
  galleryBehaviorSettings: GalleryBehaviorSettings;
  isAdmin: boolean;
  apiClient?: ApiClient | undefined;
  onCampaignsUpdated?: (() => Promise<unknown> | void) | undefined;
  onNotify?: ((message: { type: 'error' | 'success'; text: string }) => void) | undefined;
  onClose: () => void;
}

type CampaignViewerInContextSave = ReturnType<typeof useInContextSave>;
type CampaignViewerBreakpoint = ReturnType<typeof useBreakpoint>['breakpoint'];

interface CampaignViewerCoverHeaderProps {
  displayedCampaign: Campaign;
  settings: GalleryBehaviorSettings;
  isAdmin: boolean;
  inContextSave: CampaignViewerInContextSave;
  campaignTitleStyle: React.CSSProperties | undefined;
  campaignDateStyle: React.CSSProperties | undefined;
  coverHeights: { base: string | number; sm: string | number; md: string | number };
  /** An admin's actions, on the title's meta line; absent for visitors. */
  adminActions?: CampaignAdminActionHandlers | undefined;
  /** [P81-B] Whether there is a photo to show; without one there is no band, and the close sits in a header row. */
  hasPhoto: boolean;
  onCoverError: () => void;
  /** The dialog's ordinary close, for the header row. */
  close: ReactNode;
}

interface CampaignAdminActionHandlers {
  onEdit: () => void;
  onEditGalleryConfig?: (() => void) | undefined;
  onManageMedia?: (() => void) | undefined;
  onArchive?: (() => void) | undefined;
}

/**
 * [P81-A] An admin's actions on the campaign, from inside the viewer. "Edit
 * campaign" is in words rather than a third gear (designer, 2026-10-26). The
 * viewer is a modal dialog, so the floating Admin menu behind it is out of
 * reach while it is open, and its other campaign actions sit in a menu beside
 * the edit action (user decision, 2026-10-26); what they open stacks over the viewer.
 * Archive is neutral because it can be undone (designer, 2026-10-27).
 */
function CampaignAdminActions({ actions, title }: { actions: CampaignAdminActionHandlers; title: string }) {
  const { t } = useTranslation('mullion');
  const { onEdit, onEditGalleryConfig, onManageMedia, onArchive } = actions;
  return (
    <Group gap="3xs" wrap="nowrap">
      <Button variant="subtle" size="xs" leftSection={<IconPencil size={14} />} onClick={onEdit}>
        {t('cv_edit_campaign', 'Edit campaign')}
      </Button>
      {(onEditGalleryConfig || onManageMedia || onArchive) && (
        <Menu>
          <Menu.Trigger
            render={
              <ActionIcon
                size="sm"
                variant="subtle"
                aria-label={t('cv_more_actions', 'More actions for {{title}}', { title })}
              />
            }
          >
            <IconDots size={14} />
          </Menu.Trigger>
          <Menu.Content side="bottom" align="start">
            {onEditGalleryConfig && (
              <Menu.Item leftSection={<IconAdjustments size={14} />} onClick={onEditGalleryConfig}>
                {t('cv_edit_gallery_config', 'Edit campaign gallery')}
              </Menu.Item>
            )}
            {onManageMedia && (
              <Menu.Item leftSection={<IconPhoto size={14} />} onClick={onManageMedia}>
                {t('cv_manage_media', 'Manage media')}
              </Menu.Item>
            )}
            {onArchive && (
              <Menu.Item leftSection={<IconArchive size={14} />} onClick={onArchive}>
                {t('auth_archive', 'Archive')}
              </Menu.Item>
            )}
          </Menu.Content>
        </Menu>
      )}
    </Group>
  );
}

function CampaignViewerCoverHeader({
  displayedCampaign,
  settings,
  isAdmin,
  inContextSave,
  campaignTitleStyle,
  campaignDateStyle,
  coverHeights,
  adminActions,
  hasPhoto,
  onCoverError,
  close,
}: CampaignViewerCoverHeaderProps) {
  const { t } = useTranslation('mullion');
  const [titleInherited, onTitleInherited] = useInheritedTypography();
  const badgeAndGear = (
    <>
      {/* [P81-B] No badge for a campaign with no company (designer, 2026-11-08). */}
      {settings.showCampaignCompanyName !== false && Boolean(displayedCampaign.companyId) && (
        <Badge tone="default" variant="filled"
          style={{ backgroundColor: displayedCampaign.company.brandColor, color: inkOn(displayedCampaign.company.brandColor) }}
          size="lg"
        >
          <Group gap="2xs">
            <CompanyLogo logo={displayedCampaign.company.logo} companyName={displayedCampaign.company.name} />
            <span>{displayedCampaign.company.name}</span>
          </Group>
        </Badge>
      )}
      <InContextEditor
        visible={isAdmin && settings.showInContextEditors}
        position="inline"
      >
        <Stack gap="sm">
          <Text weight={600} size="sm">{t('cv_hdr', 'Campaign Header')}</Text>
          <Switch label={t('cv_show_company', 'Show Company Name')} checked={settings.showCampaignCompanyName !== false} onChange={(checked) => inContextSave('showCampaignCompanyName', checked)} size="xs" />
          <Switch label={t('cv_show_date', 'Show Date')} checked={settings.showCampaignDate !== false} onChange={(checked) => inContextSave('showCampaignDate', checked)} size="xs" />
          {/* The title sits on the theme's own ground now, so its values are read as the other popovers' are. */}
          <TypographyInheritedProbe elementId="campaignTitle" texts={{}} onInherited={onTitleInherited} />
          <TypographyEditor
            title={t('cv_title_typo', 'Title Typography')}
            inherited={titleInherited}
            value={settings.typographyOverrides.campaignTitle ?? {}}
            onChange={(value) => {
              const overrides = { ...settings.typographyOverrides };
              if (Object.keys(value).length === 0) delete overrides.campaignTitle;
              else overrides.campaignTitle = value;
              inContextSave('typographyOverrides', overrides);
            }}
          />
        </Stack>
      </InContextEditor>
    </>
  );
  return (
    // [P81-B] The photo keeps its full height and the title and date follow it on `surface`, moving the content down
    // (designer, 2026-11-03): a cover's photo is its point. The badge, the gear and the close stay on the photo. With no
    // photo there is no band (designer, 2026-11-05): they sit in a plain row above the title, the close the dialog's own.
    <div>
      {!hasPhoto ? (
        <Group data-cv-header-row="" className={styles.headerRow} justify="space-between" align="center" wrap="nowrap">
          <Group gap="xs">{badgeAndGear}</Group>
          {close}
        </Group>
      ) : (
      <Box
        className={styles.cover}
        style={{
          position: 'relative',
          '--cv-cover-h-base': coverLength(coverHeights.base),
          '--cv-cover-h-sm': coverLength(coverHeights.sm),
          '--cv-cover-h-md': coverLength(coverHeights.md),
        }}
        render={<div />}
      >
        <Image
          src={displayedCampaign.coverImage}
          // [P81-B] A cover whose file fails takes the band with it, rather than show a placeholder at cover size.
          onError={onCoverError}
          alt={displayedCampaign.title}
          // `.cover` sets the responsive height from the three properties above; the image fills it.
          height="100%"
          fit="cover"
          // Square: the dialog's clip rounds its top into the dialog's corners, and its foot meets the text.
          loading="lazy"
        />

        {/* The company badge, then the admin's cover gear clear of it by `xs` (designer, 2026-10-26). */}
        <Group gap="xs" style={{ position: 'absolute', top: uiRem(1), left: uiRem(1), zIndex: 10 }}>
          {badgeAndGear}
        </Group>
      </Box>
      )}

      <Box className={styles.coverText} {...(!hasPhoto ? { 'data-no-photo': '' } : {})}>
        <Title order={2} size={3} style={{ marginBottom: 'var(--mullion-spacing-sm)', ...campaignTitleStyle }}>
          {displayedCampaign.title}
        </Title>
        {(settings.showCampaignDate !== false || adminActions) && (
          <Group gap="lg" wrap="wrap" align="center">
            {settings.showCampaignDate !== false && (
            <Group gap="3xs">
              <IconCalendar size={16} color="var(--mullion-color-text-muted)" />
              <Text size="sm" tone="muted" style={campaignDateStyle}>
                {new Date(displayedCampaign.createdAt).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </Text>
            </Group>
            )}
            {settings.showCampaignDate !== false && settings.showCampaignTags !== false && (
              <Group gap="3xs">
                <IconTag size={16} color="var(--mullion-color-text-muted)" />
                <Text size="sm" tone="muted">
                  {displayedCampaign.tags.join(', ')}
                </Text>
              </Group>
            )}
            {adminActions && <CampaignAdminActions actions={adminActions} title={displayedCampaign.title} />}
          </Group>
        )}
      </Box>
    </div>
  );
}

interface CampaignViewerGalleryContentProps {
  hasAccess: boolean;
  displayedCampaign: Campaign;
  galleryShellLayout: ReturnType<typeof resolveCampaignViewerGalleryShellLayout>;
  settings: GalleryBehaviorSettings;
  breakpoint: CampaignViewerBreakpoint;
  isAdmin: boolean;
  apiClient?: ApiClient | undefined;
}

function CampaignViewerGalleryContent({
  hasAccess,
  displayedCampaign,
  galleryShellLayout,
  settings,
  breakpoint,
  isAdmin,
  apiClient,
}: CampaignViewerGalleryContentProps) {
  const { t } = useTranslation('mullion');
  if (!hasAccess || (displayedCampaign.videos.length === 0 && displayedCampaign.images.length === 0)) {
    return null;
  }

  return (
    <Box
      {...getMullionDebugProps('CampaignViewer', 'gallery-shell')}
      style={{
        width: '100%',
        maxWidth: galleryShellLayout.maxWidth,
        marginInline: 'auto',
        paddingLeft: galleryShellLayout.paddingLeft,
        paddingRight: galleryShellLayout.paddingRight,
        flex: 1,
        display: 'flex',
        flexDirection: 'column' as const,
        justifyContent: settings.modalGalleryVerticalAlign === 'center' ? 'center' : settings.modalGalleryVerticalAlign === 'end' ? 'flex-end' : undefined,
        transform: settings.modalGalleryOffsetY ? `translateY(${toCss(settings.modalGalleryOffsetY, settings.modalGalleryOffsetYUnit ?? 'px')})` : undefined,
      }}
    >
      <Suspense fallback={
        <Center paddingBlock="xl" style={{ minHeight: uiRem(12.5) }}>
          <Stack align="center" gap="xs">
            <Loader size="md" />
            <Text size="sm" tone="muted">{t('cv_loading', 'Loading gallery…')}</Text>
          </Stack>
        </Center>
      }>
        <Stack gap={galleryShellLayout.galleryGap} style={{ width: '100%' }}>
          {galleryShellLayout.galleryMode === 'unified' ? (
            <UnifiedGallerySection campaign={displayedCampaign} settings={settings} breakpoint={breakpoint} isAdmin={isAdmin} apiClient={apiClient} />
          ) : (
            <PerTypeGallerySection campaign={displayedCampaign} settings={settings} breakpoint={breakpoint} isAdmin={isAdmin} apiClient={apiClient} />
          )}
        </Stack>
      </Suspense>
    </Box>
  );
}

interface CampaignViewerStatsSectionProps {
  displayedCampaign: Campaign;
  settings: GalleryBehaviorSettings;
  isAdmin: boolean;
  inContextSave: CampaignViewerInContextSave;
  campaignStatsValueStyle: React.CSSProperties | undefined;
  campaignStatsLabelStyle: React.CSSProperties | undefined;
}

function CampaignViewerStatsSection({
  displayedCampaign,
  settings,
  isAdmin,
  inContextSave,
  campaignStatsValueStyle,
  campaignStatsLabelStyle,
}: CampaignViewerStatsSectionProps) {
  const { t } = useTranslation('mullion');
  return (
    <Box render={<section />} role="region" aria-labelledby="campaign-stats-heading" style={{ position: 'relative' }}>
      <InContextEditor
        visible={isAdmin && settings.showInContextEditors}
        position="top-right"
      >
        <Stack gap="sm">
          <Text weight={600} size="sm">{t('cv_stats_section', 'Stats Section')}</Text>
          <Switch label={t('cv_show_stats', 'Show Stats')} checked={settings.showCampaignStats !== false} onChange={(checked) => inContextSave('showCampaignStats', checked)} size="xs" />
          <Switch label={t('cv_admin_only', 'Admin Only')} checked={!!settings.campaignStatsAdminOnly} onChange={(checked) => inContextSave('campaignStatsAdminOnly', checked)} size="xs" />
        </Stack>
      </InContextEditor>
      <Title order={3} size={6} style={{ marginBottom: 'var(--mullion-spacing-sm)' }} id="campaign-stats-heading" className="mullion-sr-only">{t('cv_stats_heading', 'Campaign Statistics')}</Title>
      <SimpleGrid className={styles.stats} cols={{ base: 2, sm: 4 }} paddingBlock="sm" style={{ borderTopWidth: 1, borderTopColor: 'var(--mullion-color-border)' }}>
        <Paper padding="md" radius="md" withBorder style={{ textAlign: 'center' }}>
          <Text size="xl" weight={600} style={campaignStatsValueStyle}>{displayedCampaign.videos.length}</Text>
          <Text size="sm" tone="muted" style={campaignStatsLabelStyle}>{t('cv_videos', 'Videos')}</Text>
        </Paper>
        <Paper padding="md" radius="md" withBorder style={{ textAlign: 'center' }}>
          <Text size="xl" weight={600} style={campaignStatsValueStyle}>{displayedCampaign.images.length}</Text>
          <Text size="sm" tone="muted" style={campaignStatsLabelStyle}>{t('cv_images', 'Images')}</Text>
        </Paper>
        <Paper padding="md" radius="md" withBorder style={{ textAlign: 'center' }}>
          <Text size="xl" weight={600} style={campaignStatsValueStyle}>{displayedCampaign.tags.length}</Text>
          <Text size="sm" tone="muted" style={campaignStatsLabelStyle}>{t('cv_tags', 'Tags')}</Text>
        </Paper>
        <Paper padding="md" radius="md" withBorder style={{ textAlign: 'center' }}>
          {/* [P81-B] The icon set's glyph in the value's ink, where an emoji was (found on the dev site, 2026-11-08). */}
          <Text size="xl" weight={600} style={campaignStatsValueStyle}>
            {displayedCampaign.visibility === 'public'
              ? <IconWorld size="1em" aria-hidden="true" />
              : <IconLock size="1em" aria-hidden="true" />}
          </Text>
          <Text size="sm" tone="muted" style={campaignStatsLabelStyle}>
            {displayedCampaign.visibility === 'public' ? t('cv_public', 'Public') : t('cv_private', 'Private')}
          </Text>
        </Paper>
      </SimpleGrid>
    </Box>
  );
}

export function CampaignViewer({
  campaign,
  opened,
  hasAccess,
  galleryBehaviorSettings,
  isAdmin,
  apiClient,
  onCampaignsUpdated,
  onNotify,
  onClose,
  spaceId,
}: CampaignViewerProps) {
  const { t } = useTranslation('mullion');
  const s = galleryBehaviorSettings;
  const [aboutInherited, onAboutInherited] = useInheritedTypography();
  const { setActiveCampaign, setOnEditGalleryConfig, onEditCampaign, onAddExternalMedia, onArchiveCampaign } = useCampaignContext();
  const [viewerCampaign, setViewerCampaign] = useState(campaign);
  const [galleryConfigEditorOpen, setGalleryConfigEditorOpen] = useState(false);
  const [galleryConfigEditorValue, setGalleryConfigEditorValue] = useState<Partial<GalleryConfig> | undefined>(undefined);
  const [galleryConfigPreviewBaseline, setGalleryConfigPreviewBaseline] = useState<Partial<GalleryConfig> | undefined>(undefined);
  const [isSavingGalleryConfig, setIsSavingGalleryConfig] = useState(false);

  useEffect(() => {
    setViewerCampaign(campaign);
    setGalleryConfigEditorOpen(false);
    setGalleryConfigEditorValue(undefined);
    setGalleryConfigPreviewBaseline(undefined);
  }, [campaign]);

  const openGalleryConfigEditor = useCallback((nextCampaign: Campaign) => {
    setViewerCampaign((current) => (current.id === nextCampaign.id ? current : nextCampaign));
    setGalleryConfigEditorValue(buildCampaignGalleryOverrideEditorValue(nextCampaign));
    setGalleryConfigPreviewBaseline(nextCampaign.galleryOverrides);
    setGalleryConfigEditorOpen(true);
  }, []);

  const closeGalleryConfigEditor = useCallback(() => {
    setViewerCampaign((current) => ({
      ...current,
      galleryOverrides: galleryConfigPreviewBaseline,
    }));
    setGalleryConfigEditorOpen(false);
    setGalleryConfigEditorValue(undefined);
    setGalleryConfigPreviewBaseline(undefined);
  }, [galleryConfigPreviewBaseline]);

  const persistCampaignGalleryConfig = useCallback(async (
    nextState: Pick<Campaign, 'galleryOverrides'>,
  ) => {
    if (isSavingGalleryConfig) {
      return;
    }

    if (!isAdmin) {
      onNotify?.({ type: 'error', text: t('cv_err_admin', 'Admin permissions required.') });
      return;
    }

    if (!apiClient) {
      onNotify?.({ type: 'error', text: t('cv_err_no_client', 'Campaign API client unavailable.') });
      return;
    }

    setIsSavingGalleryConfig(true);

    const payload = {
      galleryOverrides: nextState.galleryOverrides ?? null,
    };

    try {
      await apiClient.put(`/wp-json/mullion-gallery/v1/campaigns/${encodeURIComponent(viewerCampaign.id)}`, payload);

      setViewerCampaign((current) => ({
        ...current,
        galleryOverrides: nextState.galleryOverrides,
        updatedAt: new Date().toISOString(),
      }));
      setGalleryConfigEditorOpen(false);
      setGalleryConfigEditorValue(undefined);
      setGalleryConfigPreviewBaseline(undefined);
      onNotify?.({ type: 'success', text: t('cv_saved', 'Campaign gallery config updated.') });
      await onCampaignsUpdated?.();
    } catch (err) {
      onNotify?.({
        type: 'error',
        text: getErrorMessage(err, t('cv_err_save', 'Failed to save campaign gallery config.')),
      });
    } finally {
      setIsSavingGalleryConfig(false);
    }
  }, [apiClient, isAdmin, isSavingGalleryConfig, onCampaignsUpdated, onNotify, viewerCampaign.id, t]);

  const handleGalleryConfigSave = useCallback((galleryOverrides: GalleryConfig | undefined) => {
    void persistCampaignGalleryConfig({
      galleryOverrides,
    });
  }, [persistCampaignGalleryConfig]);

  const handleGalleryConfigPreviewChange = useCallback((galleryOverrides: GalleryConfig | undefined) => {
    setViewerCampaign((current) => ({
      ...current,
      galleryOverrides,
    }));
  }, []);

  // P22-K5: Keep CampaignContext in sync with viewer open/close
  useEffect(() => {
    if (!opened) {
      setActiveCampaign(null);
      setOnEditGalleryConfig(undefined);
      return;
    }

    setActiveCampaign(viewerCampaign);
    setOnEditGalleryConfig(openGalleryConfigEditor);

    return () => {
      setActiveCampaign(null);
      setOnEditGalleryConfig(undefined);
    };
  }, [opened, openGalleryConfigEditor, setActiveCampaign, setOnEditGalleryConfig, viewerCampaign]);
  // P22-L1: Preload Google Fonts referenced in typography overrides
  useEffect(() => {
    loadGoogleFontsFromOverrides(s.typographyOverrides, GOOGLE_FONT_NAMES);
  }, [s.typographyOverrides]);
  const inContextSave = useInContextSave(apiClient, s, 500, (err) => {
    notify.show({ color: 'red', message: getErrorMessage(err, 'Failed to save settings.') });
  }, spaceId);
  const campaignTitleStyle = useTypographyStyle('campaignTitle', s);
  const campaignDateStyle = useTypographyStyle('campaignDate', s);
  const campaignAboutHeadingStyle = useTypographyStyle('campaignAboutHeading', s);
  const campaignDescriptionStyle = useTypographyStyle('campaignDescription', s);
  const campaignStatsValueStyle = useTypographyStyle('campaignStatsValue', s);
  const campaignStatsLabelStyle = useTypographyStyle('campaignStatsLabel', s);
  const coverH = s.modalCoverHeight;
  const coverHUnit = s.modalCoverHeightUnit ?? 'px';
  const coverHBase = Math.round(coverH * 0.67);
  const coverHSm = Math.round(coverH * 0.83);
  const transition = s.modalTransition === 'slide-up' ? 'slide-up' : s.modalTransition as 'pop' | 'fade';
  const displayedCampaign = viewerCampaign;
  // Reactive media query so fullScreen updates on orientation changes / resizes
  const isMobile = useMediaQuery('(max-width: 48em)'); // ≤ 768px
  // P15-A: Per-breakpoint adapter resolution
  const containerRef = useRef<HTMLDivElement>(null);
  // The campaign viewer is intentionally width-clamped, so container width
  // tends to collapse desktop screens into the tablet breakpoint. Use the
  // viewport here so desktop/tablet/mobile map to the actual device size.
  const { breakpoint } = useBreakpoint(containerRef, { source: 'viewport' });
  const galleryShellLayout = resolveCampaignViewerGalleryShellLayout(galleryBehaviorSettings, displayedCampaign.galleryOverrides);
  // P21-F: Fullscreen and conditional rendering
  const useFullscreen = !!isMobile || !!s.campaignModalFullscreen;
  const galleriesOnly = s.campaignOpenMode === 'galleries-only';
  const showStats = (s.showCampaignStats !== false) && (!s.campaignStatsAdminOnly || isAdmin);
  // P22-P4: Modal dimension clamping — only apply pixel clamps for px units;
  // relative units (%, vw, etc.) are emitted raw and let CSS resolve them.
  const MODAL_MIN_WIDTH = 600;
  const MODAL_MAX_WIDTH = 1600;
  const MODAL_MIN_HEIGHT_DVH = 50;
  const MODAL_MAX_HEIGHT_DVH = 95;
  const modalMaxWidthUnit = s.modalMaxWidthUnit ?? 'px';
  const rawModalWidth = s.modalMaxWidth || 1200;
  const modalWidthValue = modalMaxWidthUnit === 'px'
    ? Math.max(MODAL_MIN_WIDTH, Math.min(MODAL_MAX_WIDTH, rawModalWidth))
    : rawModalWidth;
  const clampedMaxHeight = Math.max(MODAL_MIN_HEIGHT_DVH, Math.min(MODAL_MAX_HEIGHT_DVH, s.modalMaxHeight));
  const modalSize = useFullscreen ? '100%' : toCss(modalWidthValue, modalMaxWidthUnit);
  const innerPaddingUnit = s.modalInnerPaddingUnit ?? 'px';
  const clampedInnerPadding = innerPaddingUnit === 'px'
    ? Math.max(0, Math.min(48, s.modalInnerPadding))
    : s.modalInnerPadding;
  const contentMaxWidth = useFullscreen
    ? (s.fullscreenContentMaxWidth > 0 ? toCss(s.fullscreenContentMaxWidth, s.fullscreenContentMaxWidthUnit ?? 'px') : '100%')
    : (s.modalContentMaxWidth > 0 ? toCss(s.modalContentMaxWidth, s.modalContentMaxWidthUnit ?? 'px') : '100%');
  const coverHeights = {
    base: toCssOrNumber(coverHBase, coverHUnit),
    sm: toCssOrNumber(coverHSm, coverHUnit),
    md: toCssOrNumber(coverH, coverHUnit),
  };
  // P22-K3: Modal background style (only applied in fullscreen)
  const modalBgStyle = useMemo<React.CSSProperties | undefined>(() => {
    if (!useFullscreen) return undefined;
    const t = s.modalBgType ?? 'theme';
    if (t === 'transparent') return { background: 'transparent' };
    if (t === 'solid' && s.modalBgColor) return { background: s.modalBgColor };
    if (t === 'gradient') {
      const css = buildGradientCss(s.modalBgGradient);
      if (css) return { background: css };
    }
    return undefined; // 'theme' = no override
  }, [useFullscreen, s.modalBgType, s.modalBgColor, s.modalBgGradient]);
  const showCover = !galleriesOnly && s.showCampaignCoverImage !== false;
  // [P81-B] A photo to show: a cover that is set, is not the placeholder, and has not failed to load (designer,
  // 2026-11-05). Keyed on the cover, so another campaign's cover is tried afresh.
  const [failedCover, setFailedCover] = useState<string | null>(null);
  const cover = displayedCampaign.coverImage;
  const hasPhoto = !!cover && !isFallbackImageSrc(cover) && failedCover !== cover;
  const closeLabel = t('cv_close_aria', 'Close campaign viewer');
  const adminActions: CampaignAdminActionHandlers | undefined = isAdmin && onEditCampaign
    ? {
        onEdit: () => onEditCampaign(displayedCampaign),
        onEditGalleryConfig: () => openGalleryConfigEditor(displayedCampaign),
        onManageMedia: onAddExternalMedia ? () => onAddExternalMedia(displayedCampaign) : undefined,
        onArchive: onArchiveCampaign ? () => onArchiveCampaign(displayedCampaign) : undefined,
      }
    : undefined;
  return (
    <Modal
      {...getMullionDebugProps('CampaignViewer')}
      opened={opened}
      onClose={onClose}
      closeOnEscape={true}
      closeOnClickOutside={true}
      size={modalSize}
      padding={0}
      // P60-D: the campaign draws its own cover header, so the dialog is named
      // rather than titled, and its close button floats over the cover.
      withCloseButton={false}
      aria-label={t('cv_modal_title', 'Campaign details for {{title}}', { title: displayedCampaign.title })}
      transition={transition}
      transitionDuration={s.modalTransitionDuration}
      radius={useFullscreen ? 0 : 'lg'}
      fullScreen={useFullscreen}
      style={useFullscreen ? { maxHeight: '100dvh', ...modalBgStyle } : { maxHeight: `${clampedMaxHeight}dvh` }}
    >
      {/* Over the photo, a photo control; with no photo to show, the header row holds the dialog's ordinary close. */}
      {!(showCover && !hasPhoto) && (
        <CloseButton
          {...getMullionDebugProps('CampaignViewer', 'close')}
          className={photoControl.control}
          size="lg"
          onClick={onClose}
          aria-label={closeLabel}
          style={{ position: 'absolute', top: uiRem(0.5), right: uiRem(0.5), zIndex: 10, width: uiRem(2.25), height: uiRem(2.25) }}
        />
      )}
      {/* Cover Image Header — hidden in galleries-only mode or when cover image disabled */}
      {showCover && (
        <CampaignViewerCoverHeader
          displayedCampaign={displayedCampaign}
          settings={s}
          isAdmin={isAdmin}
          inContextSave={inContextSave}
          campaignTitleStyle={campaignTitleStyle}
          campaignDateStyle={campaignDateStyle}
          coverHeights={coverHeights}
          adminActions={adminActions}
          hasPhoto={hasPhoto}
          onCoverError={() => setFailedCover(cover)}
          close={<CloseButton {...getMullionDebugProps('CampaignViewer', 'close')} size="lg" onClick={onClose} aria-label={closeLabel} />}
        />
      )}

      {/* Content */}
      <Box
        {...getMullionDebugProps('CampaignViewer', 'content-shell')}
        ref={containerRef}
        style={{ width: '100%', maxWidth: contentMaxWidth, marginLeft: 'auto', marginRight: 'auto', padding: galleriesOnly ? 0 : toCssOrNumber(clampedInnerPadding, innerPaddingUnit), display: 'flex', flexDirection: 'column' as const, flex: 1, justifyContent: s.modalContentVerticalAlign === 'center' ? 'center' : s.modalContentVerticalAlign === 'bottom' ? 'flex-end' : undefined }}
      >
        <Stack gap="lg" style={{ width: '100%' }}>
          {/* With the cover hidden there is no meta line, so the admin's action leads the content. */}
          {adminActions && !showCover && (
            <Group>
              <CampaignAdminActions actions={adminActions} title={displayedCampaign.title} />
            </Group>
          )}
          {/* Description — hidden in galleries-only mode */}
          {!galleriesOnly && s.showCampaignAbout !== false && (
            <Box style={{ position: 'relative' }}>
              <InContextEditor
                visible={isAdmin && s.showInContextEditors}
                position="top-right"
              >
                <Stack gap="sm">
                  <Text weight={600} size="sm">{t('cv_about_section', 'About Section')}</Text>
                  <Switch label={t('cv_show_about', 'Show About')} checked={Boolean(s.showCampaignAbout)} onChange={(checked) => inContextSave('showCampaignAbout', checked)} size="xs" />
                  <Switch label={t('cv_show_description', 'Show Description')} checked={Boolean(s.showCampaignDescription)} onChange={(checked) => inContextSave('showCampaignDescription', checked)} size="xs" />
                  {/* [P81-B] The heading beside this popover, read where it is drawn, fills the empty fields. */}
                  <TypographyInheritedProbe
                    elementId="campaignAboutHeading"
                    texts={{ aboutHeading: s.campaignAboutHeadingText }}
                    onInherited={onAboutInherited}
                  />
                  <TypographyEditor
                    title={t('cv_heading_typo', 'Heading Typography')}
                    inherited={aboutInherited}
                    value={s.typographyOverrides['campaignAboutHeading'] ?? {}}
                    onChange={(v) => {
                      const o = { ...s.typographyOverrides };
                      if (Object.keys(v).length === 0) delete o['campaignAboutHeading'];
                      else o['campaignAboutHeading'] = v;
                      inContextSave('typographyOverrides', o);
                    }}
                  />
                </Stack>
              </InContextEditor>
              <Title order={2} size={4} style={{ marginBottom: 'var(--mullion-spacing-sm)', ...campaignAboutHeadingStyle }}>{s.campaignAboutHeadingText || t('cv_about_fallback', 'About this Campaign')}</Title>
              {s.showCampaignDescription !== false && (
                <Text tone="muted" style={{ lineHeight: 1.6, ...campaignDescriptionStyle }}>
                  {displayedCampaign.description}
                </Text>
              )}
            </Box>
          )}

          {/* Access notice */}
          {!hasAccess && (
            <Alert tone="danger" variant="filled" aria-live="assertive">
              <Text size="sm" weight={600}>
                {t('cv_private_notice', 'This campaign is private. Sign in or request access to view media.')}
              </Text>
            </Alert>
          )}

          <CampaignViewerGalleryContent
            hasAccess={hasAccess}
            displayedCampaign={displayedCampaign}
            galleryShellLayout={galleryShellLayout}
            settings={galleryBehaviorSettings}
            breakpoint={breakpoint}
            isAdmin={isAdmin}
            apiClient={apiClient}
          />

          {hasAccess && displayedCampaign.videos.length === 0 && displayedCampaign.images.length === 0 && (
            <Text tone="muted" align="center" style={{ paddingBlock: 'var(--mullion-spacing-xl)' }}>{t('cv_no_media', 'No media available for this campaign.')}</Text>
          )}

          {/* Campaign Stats — conditional */}
          {!galleriesOnly && showStats && (
            <CampaignViewerStatsSection
              displayedCampaign={displayedCampaign}
              settings={s}
              isAdmin={isAdmin}
              inContextSave={inContextSave}
              campaignStatsValueStyle={campaignStatsValueStyle}
              campaignStatsLabelStyle={campaignStatsLabelStyle}
            />
          )}
        </Stack>
      </Box>

      {galleryConfigEditorOpen && (
        <Suspense fallback={<GalleryConfigEditorLoader />}>
          <LazyGalleryConfigEditorModal
            opened={galleryConfigEditorOpen}
            onClose={closeGalleryConfigEditor}
            title={t('cv_config_title', 'Campaign Gallery Config')}
            value={galleryConfigEditorValue}
            contextSummary={hasCampaignGalleryOverrides(displayedCampaign)
              ? t('cv_config_summary_custom', 'This campaign currently stores custom gallery overrides. Changes preview in the viewer immediately, revert on cancel, and persist only when you save.')
              : t('cv_config_summary_inherit', 'This campaign is currently inheriting global gallery settings. Changes preview in the viewer immediately, revert on cancel, and persist only when you save.')}
            onChange={handleGalleryConfigPreviewChange}
            onSave={handleGalleryConfigSave}
            saveLabel={t('cv_config_save', 'Save Campaign Gallery Config')}
            clearLabel={t('cv_config_clear', 'Preview Inherited Gallery Settings')}
            clearMode="draft"
            unifiedAdapterDescription={t('cv_unified_desc', 'Adapter applied when this campaign renders images and videos together.')}
            blurEnabled={s.settingsDrawerBlurEnabled}
          />
        </Suspense>
      )}
    </Modal>
  );
}

setMullionDebugDisplayName(CampaignViewer, 'CampaignViewer');