import { useCallback, useState } from 'react';

function callOpener(instanceId: string, panel: 'settings' | 'admin') {
  const opener = (window as unknown as Record<string, unknown>)[`__mullionOpen_${instanceId}`];
  if (typeof opener === 'function') (opener as (p: string) => void)(panel);
}

export interface SpaceTarget {
  /** The space Admin Panel and Settings open, this gallery's own until another is chosen. */
  activeInstanceId: string | undefined;
  select: (instanceId: string) => void;
  openAdmin: () => void;
  openSettings: () => void;
}

/**
 * Which gallery's panels the bar opens. A gallery other than this one is opened
 * through the opener it registered on `window` (P48-I).
 */
export function useSpaceTarget(
  instanceId: string | undefined,
  onOpenAdminPanel: () => void,
  onOpenSettings: () => void,
): SpaceTarget {
  const [chosen, select] = useState(instanceId);
  const activeInstanceId = chosen ?? instanceId;
  const openAdmin = useCallback(() => {
    if (activeInstanceId && activeInstanceId !== instanceId) callOpener(activeInstanceId, 'admin');
    else onOpenAdminPanel();
  }, [activeInstanceId, instanceId, onOpenAdminPanel]);
  const openSettings = useCallback(() => {
    if (activeInstanceId && activeInstanceId !== instanceId) callOpener(activeInstanceId, 'settings');
    else onOpenSettings();
  }, [activeInstanceId, instanceId, onOpenSettings]);
  return { activeInstanceId, select, openAdmin, openSettings };
}
