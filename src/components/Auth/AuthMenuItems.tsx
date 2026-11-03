import { useTranslation } from 'react-i18next';
import { IconDashboard, IconLogout, IconSettings } from '@tabler/icons-react';
import { Menu } from '@/ui';
import { SpaceSwitcher, type SpaceSwitcherSpace } from './SpaceSwitcher';
import type { SpaceTarget } from './useSpaceTarget';

interface AuthMenuItemsProps {
  isAdmin: boolean;
  instanceId?: string | undefined;
  pageSpaces?: SpaceSwitcherSpace[] | undefined;
  target: SpaceTarget;
  onLogout: () => void;
}

/**
 * The signed-in auth menu's items, one list for every bar that has a menu
 * (designer, 2026-11-03): Admin Panel, Settings, the space group when there is
 * more than one space, a separator, and Sign out. Sign out is neutral by rule
 * 22, since signing in again undoes it.
 */
export function AuthMenuItems({ isAdmin, instanceId, pageSpaces, target, onLogout }: AuthMenuItemsProps) {
  const { t } = useTranslation('mullion');
  return (
    <>
      {isAdmin && (
        <>
          <Menu.Item leftSection={<IconDashboard size={14} />} onClick={target.openAdmin}>
            {t('auth_admin_panel', 'Admin Panel')}
          </Menu.Item>
          <Menu.Item leftSection={<IconSettings size={14} />} onClick={target.openSettings}>
            {t('auth_settings', 'Settings')}
          </Menu.Item>
          {instanceId && (
            <SpaceSwitcher
              inMenu
              activeInstanceId={target.activeInstanceId ?? instanceId}
              onSelect={target.select}
              pageSpaces={pageSpaces}
            />
          )}
          <Menu.Divider />
        </>
      )}
      <Menu.Item leftSection={<IconLogout size={14} />} onClick={onLogout}>
        {t('auth_sign_out', 'Sign out')}
      </Menu.Item>
    </>
  );
}
