import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Group, Text, Box, Container, Button, ActionIcon, Menu, Tooltip, useMediaQuery } from '@/ui';
import { IconSettings, IconDotsVertical } from '@tabler/icons-react';
import type { GalleryBehaviorSettings } from '@/types';
import { getMullionDebugProps } from '@/utils/mullionDebug';
import { usePageSpaces } from '@/hooks/usePageSpaces';
import { AuthBarFloating } from './AuthBarFloating';
import { AuthBarMinimal } from './AuthBarMinimal';
import { AuthMenuItems } from './AuthMenuItems';
import { useSpaceTarget } from './useSpaceTarget';
import { SpaceSwitcher, type SpaceSwitcherSpace } from './SpaceSwitcher';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';

interface AuthBarProps {
  email: string;
  isAdmin: boolean;
  isAuthenticated?: boolean | undefined;
  appMaxWidth?: number | undefined;
  appPadding?: number | undefined;
  displayMode?: GalleryBehaviorSettings['authBarDisplayMode'] | undefined;
  dragMargin?: number | undefined;
  onOpenAdminPanel: () => void;
  onOpenSettings: () => void;
  onOpenSignIn?: (() => void) | undefined;
  onLogout: () => void;
  /** P48-I: stable instance ID used by SpaceSwitcher to identify this gallery. */
  instanceId?: string | undefined;
  /** The "Auth Bar Text" typography override, for the text a bar shows (P81-B). */
  textStyle?: CSSProperties | undefined;
}

/** Detect scroll direction for auto-hide mode. */
function useScrollDirection() {
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setHidden(y > lastY.current && y > 80);
      lastY.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return hidden;
}

export function AuthBar({
  email,
  isAdmin,
  isAuthenticated = true,
  appMaxWidth,
  appPadding,
  displayMode = 'floating',
  dragMargin = 16,
  onOpenAdminPanel,
  onOpenSettings,
  onOpenSignIn,
  onLogout,
  instanceId,
  textStyle,
}: AuthBarProps) {
  // [P51-J] The WP-global page-spaces read stays app-side; inject into the
  // generic AuthBar variants + SpaceSwitcher as a prop.
  const pageSpaces = usePageSpaces();

  // Route to the appropriate sub-component based on mode
  if (displayMode === 'floating' || displayMode === 'draggable') {
    return (
      <AuthBarFloating
        email={email}
        isAdmin={isAdmin}
        isAuthenticated={isAuthenticated}
        draggable={displayMode === 'draggable'}
        dragMargin={dragMargin}
        onOpenAdminPanel={onOpenAdminPanel}
        onOpenSettings={onOpenSettings}
        onOpenSignIn={onOpenSignIn}
        onLogout={onLogout}
        instanceId={instanceId}
        pageSpaces={pageSpaces}
      />
    );
  }

  if (displayMode === 'minimal') {
    return (
      <AuthBarMinimal
        email={email}
        isAdmin={isAdmin}
        isAuthenticated={isAuthenticated}
        appMaxWidth={appMaxWidth}
        appPadding={appPadding}
        onOpenAdminPanel={onOpenAdminPanel}
        onOpenSettings={onOpenSettings}
        onOpenSignIn={onOpenSignIn}
        onLogout={onLogout}
        instanceId={instanceId}
        pageSpaces={pageSpaces}
        textStyle={textStyle}
      />
    );
  }

  // 'bar' and 'auto-hide' both render the full bar
  return (
    <AuthBarFull
      email={email}
      isAdmin={isAdmin}
      isAuthenticated={isAuthenticated}
      appMaxWidth={appMaxWidth}
      appPadding={appPadding}
      autoHide={displayMode === 'auto-hide'}
      onOpenAdminPanel={onOpenAdminPanel}
      onOpenSettings={onOpenSettings}
      onOpenSignIn={onOpenSignIn}
      onLogout={onLogout}
      instanceId={instanceId}
      pageSpaces={pageSpaces}
      textStyle={textStyle}
    />
  );
}

setMullionDebugDisplayName(AuthBar, 'AuthBar');

/** The original full-width bar, with optional auto-hide behavior. */
function AuthBarFull({
  email,
  isAdmin,
  isAuthenticated = true,
  appMaxWidth,
  appPadding,
  autoHide = false,
  onOpenAdminPanel,
  onOpenSettings,
  onOpenSignIn,
  onLogout,
  instanceId,
  pageSpaces,
  textStyle,
}: Omit<AuthBarProps, 'displayMode' | 'dragMargin'> & { autoHide?: boolean; pageSpaces?: SpaceSwitcherSpace[] | undefined }) {
  const { t } = useTranslation('mullion');
  const target = useSpaceTarget(instanceId, onOpenAdminPanel, onOpenSettings);

  const hidden = useScrollDirection();
  const shouldHide = autoHide && hidden;
  const isMobile = useMediaQuery('(max-width: 36em)'); // ≤ 576px
  const containerSize = appMaxWidth && appMaxWidth > 0 ? appMaxWidth : undefined;
  const containerFluid = !appMaxWidth || appMaxWidth === 0;
  const containerPaddingStyle = appPadding != null ? { paddingInline: appPadding } : undefined;

  return (
    <Box
      {...getMullionDebugProps('AuthBar')}
      render={<nav />}
      aria-label={t('auth_user_nav_label', 'User navigation')}
      style={{
        position: 'sticky',
        top: 'var(--wp-admin--admin-bar--height, 0px)',
        zIndex: 'var(--z-header, 100)',
        // [P81-B] The page's ground and divider (rule 13), as the gallery's sticky header: a bar on the page.
        background: 'color-mix(in srgb, var(--mullion-color-background) 92%, transparent)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--mullion-color-border)',
        transform: shouldHide ? 'translateY(-100%)' : 'translateY(0)',
        transition: 'transform 0.3s ease',
      }}
    >
      <Container {...getMullionDebugProps('AuthBar', 'container')} {...(containerSize !== undefined ? { size: containerSize } : {})} fluid={containerFluid} paddingBlock="sm" style={containerPaddingStyle}>
        <Group {...getMullionDebugProps('AuthBar', 'content')} justify="space-between" wrap="nowrap" gap="sm">
          {!isAuthenticated ? (
            <>
              <Text size="sm" tone="muted" style={textStyle}>{t('auth_sign_in_prompt', 'Sign in to access private campaigns.')}</Text>
              <Button variant="light" size="sm" onClick={onOpenSignIn}>{t('auth_sign_in', 'Sign in')}</Button>
            </>
          ) : (
            <>
              <Text size="sm" truncate style={{ minWidth: 0, ...textStyle }}>
                {t('auth_signed_in_as', 'Signed in as {{email}}', { email })}
              </Text>

              {isMobile ? (
                /* ── Mobile: single overflow menu ── */
                <Menu>
                  <Menu.Trigger render={<ActionIcon {...getMullionDebugProps('AuthBar', 'menu-trigger')} variant="default" size="lg" aria-label={t('auth_user_menu_label', 'User menu')} />}>
                      <IconDotsVertical size={18} />
                    </Menu.Trigger>
                  <Menu.Content width={200} side="bottom" align="end" {...getMullionDebugProps('AuthBar', 'menu-dropdown')}>
                    <AuthMenuItems isAdmin={isAdmin} instanceId={instanceId} pageSpaces={pageSpaces} target={target} onLogout={onLogout} />
                  </Menu.Content>
                </Menu>
              ) : (
                /* ── Desktop: inline controls ── */
                <Group {...getMullionDebugProps('AuthBar', 'desktop-actions')} gap="sm" wrap="nowrap">
                  {isAdmin && (
                    <>
                      <Button
                        variant="default"
                        onClick={target.openAdmin}
                        className="mullion-admin-btn"
                        size="sm"
                      >
                        {t('auth_admin_panel', 'Admin Panel')}
                      </Button>
                      <Tooltip label={t('auth_settings', 'Settings')}>
                        <ActionIcon
                          variant="default"
                          size="lg"
                          className="mullion-admin-btn"
                          onClick={target.openSettings}
                          aria-label={t('auth_settings', 'Settings')}
                        >
                          <IconSettings size={20} />
                        </ActionIcon>
                      </Tooltip>
                      {instanceId && (
                        <SpaceSwitcher
                          activeInstanceId={target.activeInstanceId ?? instanceId}
                          onSelect={target.select}
                          pageSpaces={pageSpaces}
                        />
                      )}
                    </>
                  )}
                  <Button
                    variant="subtle"
                    onClick={onLogout}
                    size="sm"
                  >
                    {t('auth_sign_out', 'Sign out')}
                  </Button>
                </Group>
              )}
            </>)}
        </Group>
      </Container>
    </Box>
  );
}

setMullionDebugDisplayName(AuthBarFull, 'AuthBarFull');