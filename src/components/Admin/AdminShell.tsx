/**
 * [P81-H] The provider stack of a wp-admin app mounted in a shadow root (see `adminMount.tsx`): the framework's
 * provider scoped to that root, an overlay root for its drawers, dialogs and lists, and the managers' hosts.
 */
import type { ReactNode } from 'react';
import { Box, Confirmations, MullionProvider, Notifications } from '@/ui';
import i18n from '@/i18n';
import { frameworkLabels } from '@/frameworkLabels';
import { usePortalTarget } from '@/portalTarget';

export function AdminShell({ shadowRoot, instanceId, children }: { shadowRoot: ShadowRoot; instanceId: string; children: ReactNode }) {
  const portal = usePortalTarget('overlay-root', instanceId, shadowRoot);
  return (
    // The light default matches the theme this page has always rendered in.
    <MullionProvider
      theme="default-light"
      scope={shadowRoot}
      portal={portal.target ?? undefined}
      instanceId={instanceId}
      labels={frameworkLabels()}
    >
      <Notifications label={i18n.t('common_notifications', 'Notifications')} closeButtonLabel={i18n.t('common_close', 'Close')} />
      <Confirmations />
      {/* [P81-D] The app paints the theme's own ground, edge to edge, so every pair inside it is one the colour spec
          audits; wp-admin's grey is not one of them (designer, 2026-11-09). */}
      <Box data-mullion-admin-ground="" style={{ backgroundColor: 'var(--mullion-color-background)' }}>{children}</Box>
    </MullionProvider>
  );
}
