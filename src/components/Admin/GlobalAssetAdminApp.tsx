import { notify } from '@/ui';
import { ApiClient } from '@/services/apiClient';
import { getWpNonce, setWpNonce, WP_NONCE_PATH } from '@/services/wpNonce';
import { GlobalAssetManager } from '@/components/Admin/GlobalAssetManager';
import { mountAdminApp } from '@/components/Admin/adminMount';

function notifyMessage(message: { type: 'error' | 'success'; text: string }) {
  notify.show({
    color: message.type === 'error' ? 'red' : 'green',
    message: message.text,
  });
}

/**
 * P52-B — Standalone mount for the WP-admin "Asset Library" page
 * (#mullion-assets-admin).
 *
 * Renders only the GlobalAssetManager, not the full gallery App. Auth is cookie + REST nonce (read from
 * window.__MULLION_CONFIG__ by the HTTP transport). [P81-H] Mounts in a shadow root of its own, out of reach of
 * WordPress's admin styles (`adminMount.tsx`).
 */
export function mountGlobalAssets(host: HTMLElement): void {
  const apiClient = new ApiClient({
    baseUrl: window.__MULLION_API_BASE__ ?? window.location.origin,
    getNonce: getWpNonce,
    setNonce: setWpNonce,
    noncePath: WP_NONCE_PATH,
  });
  mountAdminApp(host, 'assets-admin', <GlobalAssetManager apiClient={apiClient} onNotify={notifyMessage} />);
}
