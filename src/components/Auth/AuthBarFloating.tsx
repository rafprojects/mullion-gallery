import { useState, useCallback, useRef, useEffect, useId, type CSSProperties, type SyntheticEvent } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { IconMenu2, IconGripVertical, IconLogin } from '@tabler/icons-react';
import { safeLocalStorage } from '@mullion/shared-utils';
import { uiLayer, useMullionPortal, ActionIcon, Anchor, Menu, VisuallyHidden } from '@/ui';
import { type SpaceSwitcherSpace } from './SpaceSwitcher';
import { AuthMenuItems } from './AuthMenuItems';
import { useSpaceTarget } from './useSpaceTarget';
import { focusFloatingAdmin, registerFloatingAdminButton, useFloatingAdminOwner } from './floatingAdmin';
import styles from './AuthBarFloating.module.scss';

const STORAGE_KEY = 'mullion-authbar-pos';
const ICON_SIZE = 44;

interface AuthBarFloatingProps {
  email: string;
  isAdmin: boolean;
  isAuthenticated?: boolean | undefined;
  draggable?: boolean | undefined;
  dragMargin?: number | undefined;
  onOpenAdminPanel: () => void;
  onOpenSettings: () => void;
  onOpenSignIn?: (() => void) | undefined;
  onLogout: () => void;
  instanceId?: string | undefined;
  /** Page spaces for the SpaceSwitcher (injected by the host). */
  pageSpaces?: SpaceSwitcherSpace[] | undefined;
}

/** Stops Base UI's own handler for this event, which runs after ours (`mergeProps`). */
function suppressBaseUi(event: SyntheticEvent) {
  (event as SyntheticEvent & { preventBaseUIHandler?: () => void }).preventBaseUIHandler?.();
}

function readSavedPos(): { x: number; y: number } | null {
  const raw = safeLocalStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && 'x' in parsed && 'y' in parsed) {
      const p = parsed as { x: number; y: number };
      if (typeof p.x === 'number' && typeof p.y === 'number') return p;
    }
  } catch { /* ignore */ }
  return null;
}

/** An admin's way past the gallery to the button at the end of the page. */
function SkipToAdminMenu() {
  const { t } = useTranslation('mullion');
  return (
    <div className={styles.skipAnchor}>
      <Anchor
        href="#admin-menu"
        className={styles.skip}
        onClick={(event) => {
          event.preventDefault();
          focusFloatingAdmin();
        }}
      >
        {t('auth_skip_to_admin_menu', 'Skip to admin menu')}
      </Anchor>
    </div>
  );
}

export function AuthBarFloating({
  email,
  isAdmin,
  isAuthenticated = true,
  draggable = false,
  dragMargin = 16,
  onOpenAdminPanel,
  onOpenSettings,
  onOpenSignIn,
  onLogout,
  instanceId,
  pageSpaces,
}: AuthBarFloatingProps) {
  const { t } = useTranslation('mullion');
  const margin = dragMargin;
  const portal = useMullionPortal();
  const owner = useFloatingAdminOwner();
  const target = useSpaceTarget(instanceId, onOpenAdminPanel, onOpenSettings);
  const descriptionId = useId();
  const buttonDescriptionId = useId();

  // Read saved position (works in SSR — just returns null)
  const saved = readSavedPos();

  // Start with saved position or null (default computed in useEffect after mount)
  const [pos, setPos] = useState<{ x: number; y: number } | null>(
    !draggable ? { x: 0, y: 0 } : saved,
  );

  const [menuOpen, setMenuOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const didDragRef = useRef(false);
  const posRef = useRef(pos); // always-current position for save

  const clamp = useCallback(
    (x: number, y: number) => ({
      x: Math.max(margin, Math.min(window.innerWidth - ICON_SIZE - margin, x)),
      y: Math.max(margin, Math.min(window.innerHeight - ICON_SIZE - margin, y)),
    }),
    [margin],
  );

  // Compute default position in browser after mount (reliable window dimensions)
  useEffect(() => {
    if (!draggable || pos !== null) return;
    const defaultPos = {
      x: Math.max(margin, window.innerWidth - ICON_SIZE - margin),
      y: Math.max(margin, window.innerHeight - ICON_SIZE - margin),
    };
    setPos(defaultPos);
    posRef.current = defaultPos;
    // Save immediately so next load reads a valid position
    safeLocalStorage.setItem(STORAGE_KEY, JSON.stringify(defaultPos));
  }, [draggable, margin, pos]);

  // Re-clamp position on window resize (prevent icon going off-screen)
  useEffect(() => {
    if (!draggable) return;
    const handleResize = () => {
      setPos((prev) => {
        if (!prev) return prev;
        const clamped = clamp(prev.x, prev.y);
        if (clamped.x !== prev.x || clamped.y !== prev.y) {
          posRef.current = clamped;
          safeLocalStorage.setItem(STORAGE_KEY, JSON.stringify(clamped));
          return clamped;
        }
        return prev;
      });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [draggable, clamp]);

  // [P81-B] A menu opens on the press, which is also how a drag starts. So a draggable button keeps Base
  // UI from seeing the press and opens on the click instead, and the click that ends a drag is dropped.
  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (!draggable || !posRef.current) return;
      suppressBaseUi(e);
      setDragging(true);
      didDragRef.current = false;
      dragStartRef.current = { x: e.clientX - posRef.current.x, y: e.clientY - posRef.current.y };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    },
    [draggable],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!dragging) return;
      didDragRef.current = true;
      const next = clamp(e.clientX - dragStartRef.current.x, e.clientY - dragStartRef.current.y);
      posRef.current = next;
      requestAnimationFrame(() => setPos(next));
    },
    [dragging, clamp],
  );

  const onPointerUp = useCallback(() => {
    if (!dragging) return;
    setDragging(false);
    safeLocalStorage.setItem(STORAGE_KEY, JSON.stringify(posRef.current));
  }, [dragging]);

  const onClick = useCallback((e: React.MouseEvent) => {
    if (!didDragRef.current) return;
    didDragRef.current = false;
    suppressBaseUi(e);
  }, []);

  // [P81-A] Above the page, below any dialog: over an open one it is inert, so it must not paint above the backdrop.
  const buttonStyle: CSSProperties = {
    position: 'fixed',
    zIndex: uiLayer('overlay'),
    ...(draggable
      ? { left: pos?.x ?? 0, top: pos?.y ?? 0, cursor: dragging ? 'grabbing' : 'grab', touchAction: 'none' }
      : { right: 24, bottom: 24 }),
  };

  const skipLink = isAuthenticated && isAdmin ? <SkipToAdminMenu /> : null;

  // One button per page: the other galleries draw only their skip link to it.
  // Don't render until position is computed (prevents flash at wrong location)
  if (!owner || (draggable && pos === null)) return skipLink;

  // [P81-B] In the provider's container, beside the dialogs, so a host's transform or sticky header
  // cannot reach the button or its menu; the menu still portals into its trigger's root.
  return (
    <>
      {skipLink}
      {createPortal(
        <Menu opened={menuOpen} onChange={setMenuOpen}>
          <Menu.Trigger
            ref={registerFloatingAdminButton}
            render={
              <ActionIcon
                className={styles.trigger}
                size={ICON_SIZE}
                radius="xl"
                variant="filled"
                aria-label={t('auth_admin_menu_label', 'Admin menu')}
                aria-describedby={buttonDescriptionId}
                {...(draggable
                  ? { onPointerDown, onPointerMove, onPointerUp, onMouseDown: suppressBaseUi, onClick }
                  : {})}
                style={buttonStyle}
              />
            }
          >
            {draggable ? <IconGripVertical size={22} /> : <IconMenu2 size={22} />}
          </Menu.Trigger>
          {/* [P81-I] I1: NVDA never speaks a menu's description, so the button carries the line too, heard on reaching it. */}
          <VisuallyHidden id={buttonDescriptionId}>
            {isAuthenticated ? t('auth_signed_in_as', 'Signed in as {{email}}', { email }) : t('auth_sign_in_prompt', 'Sign in to access private campaigns.')}
          </VisuallyHidden>
          {/* [P81-B] The minimal bar's menu (designer, 2026-11-03), led by the line the minimal bar shows beside it. */}
          <Menu.Content side="top" align="end" width={220} aria-describedby={descriptionId}>
            {isAuthenticated ? (
              <>
                <Menu.Label id={descriptionId} className={`${styles.line} ${styles.identity}`}>
                  {t('auth_signed_in_as', 'Signed in as {{email}}', { email })}
                </Menu.Label>
                <AuthMenuItems isAdmin={isAdmin} instanceId={instanceId} pageSpaces={pageSpaces} target={target} onLogout={onLogout} />
              </>
            ) : (
              <>
                <Menu.Label id={descriptionId} className={styles.line}>
                  {t('auth_sign_in_prompt', 'Sign in to access private campaigns.')}
                </Menu.Label>
                <Menu.Item leftSection={<IconLogin size={14} />} onClick={() => onOpenSignIn?.()}>
                  {t('auth_sign_in', 'Sign in')}
                </Menu.Item>
              </>
            )}
          </Menu.Content>
        </Menu>,
        portal,
      )}
    </>
  );
}

AuthBarFloating.displayName = 'AuthBarFloating';
