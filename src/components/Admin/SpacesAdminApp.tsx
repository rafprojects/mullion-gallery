import { notify } from '@/ui';
import { ApiClient } from '@/services/apiClient';
import { getWpNonce, setWpNonce, WP_NONCE_PATH } from '@/services/wpNonce';
import { SpaceManagementView } from '@/components/Admin/SpaceManagementView';
import { mountAdminApp } from '@/components/Admin/adminMount';

function notifyMessage(message: { type: 'error' | 'success'; text: string }) {
  notify.show({
    color: message.type === 'error' ? 'red' : 'green',
    message: message.text,
  });
}

/**
 * Standalone mount for the WP-admin "Gallery Spaces" page (#mullion-spaces-admin).
 *
 * Renders only the space-management UI, not the public gallery App. Auth is cookie + REST nonce (read from
 * window.__MULLION_CONFIG__ by the HTTP transport), so no JWT flow is required for a logged-in admin. [P81-H] Mounts in
 * a shadow root of its own, out of reach of WordPress's admin styles (`adminMount.tsx`).
 */
export function mountSpacesAdmin(host: HTMLElement): void {
  const apiClient = new ApiClient({
    baseUrl: window.__MULLION_API_BASE__ ?? window.location.origin,
    getNonce: getWpNonce,
    setNonce: setWpNonce,
    noncePath: WP_NONCE_PATH,
  });
  mountAdminApp(
    host,
    'spaces-admin',
    <SpaceManagementView
      apiClient={apiClient}
      onNotify={notifyMessage}
      onSpacesChanged={() => { /* standalone page: useSpaces refetches itself */ }}
      // P53-A: the WP-admin "Gallery Spaces" page is registered with the
      // manage_options capability, so only a System Admin can load it.
      isSystemAdmin
    />,
  );
}
