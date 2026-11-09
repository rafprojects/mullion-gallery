/**
 * P77-B: where overlays go under a shadow mount.
 *
 * `MullionProvider` portals every drawer, dialog, menu and list into the
 * container it is handed, and paints its tokens and the component sheet into
 * whichever tree that container is in. This module only decides where the
 * container lives. Three modes, selected by `window.__MULLION_PORTAL_MODE__`
 * or `?portal=`:
 *
 * - `document`: overlays render under `document.body`, outside the shadow
 *   root, where host-page CSS reaches them.
 * - `shadow`: overlays render in a node inside the gallery's own shadow root.
 *   Host CSS cannot reach them, but they sit inside whatever stacking context
 *   the host page wraps the gallery in.
 * - `overlay-root` (the default): overlays render in a second shadow root of
 *   ours, attached to a host appended to `document.body`. It escapes the host
 *   page's stacking context like `document` does and is isolated from host CSS
 *   like `shadow` is.
 *
 * Light mounts (`?shadow=0`) always use `document`.
 */

import { useEffect, useState } from 'react';

export type PortalMode = 'document' | 'shadow' | 'overlay-root';

/**
 * P77-I: the shipped default is `overlay-root`. Portaled chrome renders in a
 * shadow root of ours attached to `document.body`, so host-page CSS cannot
 * reach it and every theme token does. `document` stays reachable by explicit
 * override for support cases and for the light mount, which ignores the mode.
 */
export function resolvePortalMode(): PortalMode {
  const flag = (window as Window & { __MULLION_PORTAL_MODE__?: string }).__MULLION_PORTAL_MODE__;
  // The env fallback lets a dev server run a whole Playwright suite in one
  // mode without touching the specs; it is unset in production builds.
  const raw = flag
    ?? new URLSearchParams(window.location.search).get('portal')
    ?? (import.meta.env.VITE_MULLION_PORTAL_MODE as string | undefined);
  return raw === 'shadow' || raw === 'document' ? raw : 'overlay-root';
}

export interface PortalTarget {
  mode: PortalMode;
  /** The element overlays portal into. Null means the provider's own container under `document.body`. */
  target: HTMLElement | null;
  /** Present in `overlay-root` mode only: the host of the overlay root, appended to `document.body`. */
  overlay?: {
    host: HTMLElement;
  };
}

function createTarget(rootId: string): HTMLElement {
  const target = document.createElement('div');
  target.setAttribute('data-mullion-portal', rootId);
  return target;
}

/**
 * P79-0: the target is attached to the gallery's shadow root here, at
 * creation, rather than in the effect below. `MullionProvider` reconciles its
 * sheets in a layout effect that runs before this hook's effects (a child's
 * effects run first), and a detached target has no tree to write into, so
 * under `shadow` mode a nested provider's container went without its token
 * sheet. Reusing an existing target keeps StrictMode's double initialiser
 * from leaving an orphan in the tree.
 */
function createShadowTarget(rootId: string, shadowRootEl: ShadowRoot): HTMLElement {
  const existing = Array.from(shadowRootEl.children).find(
    (el): el is HTMLElement => el.getAttribute('data-mullion-portal') === rootId,
  );
  if (existing) return existing;
  const target = createTarget(rootId);
  shadowRootEl.appendChild(target);
  return target;
}

function createPortalTarget(mode: PortalMode, rootId: string, shadowRootEl?: ShadowRoot): PortalTarget {
  if (mode === 'shadow' && shadowRootEl) {
    return { mode, target: createShadowTarget(rootId, shadowRootEl) };
  }
  if (mode === 'overlay-root' && shadowRootEl) {
    const host = document.createElement('div');
    host.setAttribute('data-mullion-overlay-root', rootId);
    // [P81-B] Positioned at the page's top left, so an anchored popup is placed from this box. With no positioned
    // ancestor it was placed from the document's origin, corrected for the root element's offset, so WordPress's
    // admin bar (`html { margin-top: 32px }`) put every menu and list 32px too high (found on the dev site).
    host.style.cssText = 'position: absolute; top: 0; left: 0;';
    const shadow = host.attachShadow({ mode: 'open' });
    const target = createTarget(rootId);
    shadow.append(target);
    return { mode, target, overlay: { host } };
  }
  return { mode: 'document', target: null };
}

/**
 * Creates the portal target once per mount and attaches it to the tree it
 * belongs to. Call above `MullionProvider` and pass `target` as its `portal`.
 */
export function usePortalTarget(mode: PortalMode, rootId: string, shadowRootEl?: ShadowRoot): PortalTarget {
  const [portal] = useState(() => createPortalTarget(mode, rootId, shadowRootEl));

  useEffect(() => {
    if (!portal.target) return undefined;
    if (portal.overlay) {
      document.body.appendChild(portal.overlay.host);
      return () => portal.overlay?.host.remove();
    }
    // Already attached at creation; re-attach after StrictMode's simulated unmount.
    if (!portal.target.isConnected) shadowRootEl?.appendChild(portal.target);
    return () => portal.target?.remove();
  }, [portal, shadowRootEl]);

  return portal;
}
