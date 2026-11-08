/**
 * [P81-H] The mount the two wp-admin apps share (Gallery Spaces, the Asset Library).
 *
 * The app renders in a shadow root on the page's host, as the front end's gallery does, and its drawers, dialogs and
 * lists in an overlay root, a second shadow root of ours on the body. WordPress's admin rules are unlayered, so in the
 * light DOM they beat every layered rule of the framework whatever their specificity: the Settings drawer took
 * WordPress's heading ink, #1d2327 on its dark ground, and its 1em heading and paragraph margins (WP1, found on the dev
 * site, 2026-11-08). Document CSS does not cross a shadow boundary, so none of it reaches the app; only inherited
 * properties do, which the framework sets for itself. The user chose this over a scoped guard, 2026-11-08.
 */
import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { createAppQueryClient } from '@/services/queryClient';
import { AdminShell } from '@/components/Admin/AdminShell';

/** Mounts a wp-admin app once on its host, in a shadow root of its own. */
export function mountAdminApp(host: HTMLElement, instanceId: string, app: ReactNode): void {
  if (host.hasAttribute('data-mullion-mounted')) return;
  host.setAttribute('data-mullion-mounted', 'true');
  const shadowRoot = host.shadowRoot ?? host.attachShadow({ mode: 'open' });
  const mountPoint = document.createElement('div');
  mountPoint.setAttribute('data-mullion-mount', 'true');
  shadowRoot.appendChild(mountPoint);
  createRoot(mountPoint).render(
    <StrictMode>
      <QueryClientProvider client={createAppQueryClient()}>
        <AdminShell shadowRoot={shadowRoot} instanceId={instanceId}>{app}</AdminShell>
      </QueryClientProvider>
    </StrictMode>,
  );
}
