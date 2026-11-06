import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Box, Center, Container, Group, Text, Menu, ActionIcon } from '@/ui';
import { IconUser, IconChevronDown, IconLogin } from '@tabler/icons-react';
import { type SpaceSwitcherSpace } from './SpaceSwitcher';
import { AuthMenuItems } from './AuthMenuItems';
import { useSpaceTarget } from './useSpaceTarget';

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
  /** The "Auth Bar Text" typography override (P81-B). */
  textStyle?: CSSProperties | undefined;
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
  textStyle,
}: AuthBarMinimalProps) {
  const { t } = useTranslation('mullion');
  const target = useSpaceTarget(instanceId, onOpenAdminPanel, onOpenSettings);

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
        // [P81-B] The page's ground and divider (rule 13), as the gallery's sticky header: a bar on the page.
        background: 'color-mix(in srgb, var(--mullion-color-background) 92%, transparent)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--mullion-color-border)',
        maxHeight: 32,
      }}
    >
      <Container {...(containerSize !== undefined ? { size: containerSize } : {})} fluid={containerFluid} paddingBlock={4} style={containerPaddingStyle}>
        <Group justify="space-between" wrap="nowrap" gap="3xs">
          {!isAuthenticated ? (
            <>
              <Text size="xs" tone="muted" truncate style={{ minWidth: 0, lineHeight: 1, ...textStyle }}>{t('auth_sign_in', 'Sign in')}</Text>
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
                <Text size="xs" truncate style={{ minWidth: 0, lineHeight: 1, ...textStyle }}>{email}</Text>
              </Group>
              <Menu>
                <Menu.Trigger render={<ActionIcon variant="subtle" size="sm" aria-label={t('auth_user_menu_label', 'User menu')} />}>
                  <IconChevronDown size={14} />
                </Menu.Trigger>
                {/* [P81-B] The ordinary menu edge: the hashed space accent was colour alone (designer, 2026-11-03). */}
                <Menu.Content width={200} side="bottom" align="end">
                  <AuthMenuItems isAdmin={isAdmin} instanceId={instanceId} pageSpaces={pageSpaces} target={target} onLogout={onLogout} />
                </Menu.Content>
              </Menu>
            </>)}
        </Group>
      </Container>
    </Box>
  );
}

AuthBarMinimal.displayName = 'AuthBarMinimal';
