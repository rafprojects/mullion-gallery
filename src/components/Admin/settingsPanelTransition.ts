import type { UiDialogTransition } from '@/ui';
import type { GalleryBehaviorSettings } from '@/types';

/**
 * P57-A: Map the `settingsPanelAnimation` setting to the drawer's transition.
 * `none` keeps a kind but zeroes the duration so the panel opens instantly
 * without a flash. Unknown/legacy values fall back to the slide. "Scale" grows
 * the panel out of the floating admin menu's corner (P81-A: the framework's
 * `scale-corner`, where it was a hand-built Mantine transition).
 */
const SETTINGS_PANEL_TRANSITIONS: Record<
  GalleryBehaviorSettings['settingsPanelAnimation'],
  { transition: UiDialogTransition; duration: number }
> = {
  'slide-left': { transition: 'slide', duration: 200 },
  fade: { transition: 'fade', duration: 200 },
  scale: { transition: 'scale-corner', duration: 200 },
  none: { transition: 'fade', duration: 0 },
};

export function resolveSettingsPanelTransition(animation: string | undefined) {
  return (
    SETTINGS_PANEL_TRANSITIONS[animation as GalleryBehaviorSettings['settingsPanelAnimation']]
    ?? SETTINGS_PANEL_TRANSITIONS['slide-left']
  );
}
