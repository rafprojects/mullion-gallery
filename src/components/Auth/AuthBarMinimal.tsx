import { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Box, Center, Container, Group, Text, Menu, ActionIcon } from '@/ui';
import { IconUser, IconSettings, IconLogout, IconDashboard, IconChevronDown, IconLogin } from '@tabler/icons-react';
import { SpaceSwitcher, type SpaceSwitcherSpace } from './SpaceSwitcher';
import { spaceColor } from '@mullion/shared-utils';

interface AuthBarMinimalProps {
  email: string;
  isAdmin: boolean;
  isAuthenticated?: boolean | undefined;
  appMaxWidth?: number | undefined;
  appPadding?: number | undefined;
  onOpenAdminPanel: () => void;
  onOpenSettings: () => void;
  onOpenSignIn?: (() => void) | undefined;
  onLogout: () => void;
  instanceId?: string | undefined;
  /** Page spaces for the SpaceSwitcher (injected by the host). */
  pageSpaces?: SpaceSwitcherSpace[] | undefined;
}

function callOpener(instanceId: string, panel: 'settings' | 'admin') {
  const opener = (window as unknown as Record<string, unknown>)[`__mullionOpen_${instanceId}`];
  if (typeof opener === 'function') (opener as (p: string) => void)(panel);
}

export function AuthBarMinimal({
  email,
  isAdmin,
  isAuthenticated = true,
  appMaxWidth,
  appPadding,
  onOpenAdminPanel,
  onOpenSettings,
  onOpenSignIn,
  onLogout,
  instanceId,
  pageSpaces,
}: AuthBarMinimalProps) {
  const { t } = useTranslation('mullion');
  const [activeInstanceId, setActiveInstanceId] = useState(instanceId);
  const color = instanceId ? spaceColor(activeInstanceId ?? instanceId) : undefined;

  const handleOpenAdmin = useCallback(() => {
    if (activeInstanceId && activeInstanceId !== instanceId) callOpener(activeInstanceId, 'admin');
    else onOpenAdminPanel();
  }, [activeInstanceId, instanceId, onOpenAdminPanel]);

  const handleOpenSettings = useCallback(() => {
    if (activeInstanceId && activeInstanceId !== instanceId) callOpener(activeInstanceId, 'settings');
    else onOpenSettings();
  }, [activeInstanceId, instanceId, onOpenSettings]);

  const containerSize = appMaxWidth && appMaxWidth > 0 ? appMaxWidth : undefined;
  const containerFluid = !appMaxWidth || appMaxWidth === 0;
  const containerPaddingStyle = appPadding != null ? { paddingInline: appPadding } : undefined;

  return (
    <Box
      render={<nav />}
      aria-label={t('auth_user_nav_label', 'User navigation')}
      style={{
        position: 'sticky',
        top: 'var(--wp-admin--admin-bar--height, 0px)',
        zIndex: 'var(--z-header, 100)',
        background: 'color-mix(in srgb, var(--mantine-color-body) 92%, transparent)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--mantine-color-default-border)',
        maxHeight: 32,
      }}
    >
      <Container {...(containerSize !== undefined ? { size: containerSize } : {})} fluid={containerFluid} paddingBlock={4} style={containerPaddingStyle}>
        <Group justify="space-between" wrap="nowrap" gap="3xs">
          {!isAuthenticated ? (
            <>
              <Text size="xs" tone="muted" truncate style={{ minWidth: 0, lineHeight: 1 }}>{t('auth_sign_in', 'Sign in')}</Text>
              <ActionIcon size={22} variant="subtle" onClick={onOpenSignIn} aria-label={t('auth_sign_in', 'Sign in')}>
                <IconLogin size={14} />
              </ActionIcon>
            </>
          ) : (
            <>
              <Group gap="2xs" wrap="nowrap" style={{ minWidth: 0 }}>
                {/* [P81-B] Decoration, so not a button: an aria-hidden button still took focus (axe aria-hidden-focus). */}
                <Center inline render={<span aria-hidden />} style={{ inlineSize: 22, blockSize: 22, flex: 'none', color: 'var(--mullion-primary-text)' }}>
                  <IconUser size={14} />
                </Center>
                <Text size="xs" truncate style={{ minWidth: 0, lineHeight: 1 }}>{email}</Text>
              </Group>
              <Menu>
                <Menu.Trigger render={<ActionIcon variant="subtle" size="sm" aria-label={t('auth_user_menu_label', 'User menu')} />}>
                  <IconChevronDown size={14} />
                </Menu.Trigger>
                <Menu.Content
                  width={200}
                  side="bottom"
                  align="end"
                  {...(color ? { style: { borderColor: `var(--mantine-color-${color}-5)` } } : {})}
                >
                  {isAdmin && (
                    <>
                      <Menu.Item leftSection={<IconDashboard size={14} />} onClick={handleOpenAdmin}>
                        {t('auth_admin_panel', 'Admin Panel')}
                      </Menu.Item>
                      <Menu.Item leftSection={<IconSettings size={14} />} onClick={handleOpenSettings}>
                        {t('auth_settings', 'Settings')}
                      </Menu.Item>
                      {instanceId && (
                        <SpaceSwitcher
                          inMenu
                          activeInstanceId={activeInstanceId ?? instanceId}
                          onSelect={setActiveInstanceId}
                          pageSpaces={pageSpaces}
                        />
                      )}
                      <Menu.Divider />
                    </>
                  )}
                  <Menu.Item leftSection={<IconLogout size={14} />} onClick={onLogout} tone="danger">
                    {t('auth_sign_out', 'Sign out')}
                  </Menu.Item>
                </Menu.Content>
              </Menu>
            </>)}
        </Group>
      </Container>
    </Box>
  );
}

AuthBarMinimal.displayName = 'AuthBarMinimal';
