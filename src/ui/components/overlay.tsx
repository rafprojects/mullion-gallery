/**
 * The overlays (P80-A): `Modal`, `Drawer`, `Popover`, `Tooltip` and `Menu`.
 *
 * These are the first framework components with interaction behaviour, and
 * none of that behaviour is ours. Base UI (P78-B) owns the focus trap, the
 * scroll lock, the dismissal rules, the roving focus in a menu and the
 * anchor positioning; this module supplies the portal container, the class
 * names, the focus attribute and the token-reading sheet, and nothing else.
 * That limit is the study's principle 6: the moment a wrapper starts writing
 * its own focus trap it inherits the class of defect this codebase has
 * already shipped twice.
 *
 * The rule that makes these correct where Mantine's are not: every overlay
 * portals into a container that carries the tokens it reads, so nothing has to
 * be mirrored inline across a boundary the way `adminChromeStyles()` does
 * today. Which container depends on the overlay. The modal and drawer go to
 * `useMullionPortal()`, the container the nearest provider created and painted
 * (P79-A), because they must escape a hostile host. The menu, popover and
 * tooltip go to their trigger's own root (`./anchor`, P80-F), because their
 * ARIA and their Tab order are references to the trigger, and those do not
 * resolve across a shadow boundary.
 */

import { Dialog } from '@base-ui/react/dialog';
import { Popover as BasePopover } from '@base-ui/react/popover';
import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import { Menu as BaseMenu } from '@base-ui/react/menu';
import { Separator as BaseSeparator } from '@base-ui/react/separator';
import {
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type MouseEventHandler,
  type ReactElement,
  type KeyboardEventHandler,
  type ReactNode,
  type RefObject,
  type Ref,
} from 'react';
import { useAnchorContainer, type AnchorContainer } from './anchor';
import { registerModal } from './modalStack';
import { cx, focusableInset, type UiElementProps } from './element';
import { CloseButton } from './control';
import { customProperties, radiusValue, spacingValue, type UiRadius, type UiSpacing } from './scale';
import { uiLayer, type UiLayer } from '../styles/layers';
import { useMullionPortal } from '../provider/hooks';

/**
 * `className` and `style`, without the polymorphic `render`.
 *
 * Our `UiRender` (P79-C) allows a function whose `style` may carry
 * `--mullion-*` custom properties; Base UI's `render` types that argument as
 * a plain `CSSProperties`, so the function forms are not interchangeable.
 * The overlays forward `render` straight to the primitive rather than through
 * `renderElement`, so they take the element form, which both accept and which
 * is what composition actually uses: `render={<Button />}`.
 */
type OverlayStyleProps = Omit<UiElementProps, 'render'>;

/** The side of the anchor a positioned overlay sits on. */
export type UiSide = 'top' | 'bottom' | 'left' | 'right';
/** Alignment along that side. */
export type UiAlign = 'start' | 'center' | 'end';
/** Which edge a drawer slides in from. */
export type UiDrawerSide = 'left' | 'right' | 'top' | 'bottom';

/**
 * Where an overlay portals to. Callers pass nothing: a dialog goes to the
 * provider's container and an anchored popup to its trigger's root. The prop
 * exists for the test harness and for a host that has to place a popup
 * somewhere specific, and it is the only way any of these components can leave
 * the tokens it reads behind.
 */
interface PortalProps {
  container?: HTMLElement | null | undefined;
}

/**
 * Resolve a dialog's container once. `useMullionPortal` throws outside a
 * provider, which is the right failure: an overlay with no token-carrying
 * container paints unthemed, and doing that silently is the defect this whole
 * phase exists to remove.
 */
function usePortalContainer(override: HTMLElement | null | undefined): HTMLElement | null {
  const provided = useMullionPortal();
  return override !== undefined ? override : provided;
}

/**
 * The trigger's root, handed from a compound overlay's root part to its
 * trigger (which resolves it) and its content (which portals into it).
 */
const AnchorContext = createContext<AnchorContainer | null>(null);

/**
 * Own the anchor for a compound overlay. It still asks for the provider's
 * container, for the throw outside a provider, and the context value is
 * memoised so a re-render of the root does not re-render every part.
 */
function useAnchorScope(override: HTMLElement | null | undefined): AnchorContainer {
  useMullionPortal();
  const { container, anchorId, anchorRef } = useAnchorContainer(override);
  return useMemo(() => ({ container, anchorId, anchorRef }), [container, anchorId, anchorRef]);
}

/** Where a compound overlay's content portals: its own override, else the trigger's root. */
function useAnchorTarget(override: HTMLElement | null | undefined): HTMLElement | ShadowRoot | null {
  const anchor = useContext(AnchorContext);
  if (override !== undefined) return override;
  return anchor ? anchor.container : null;
}

/**
 * A popover's name. Base UI names its dialog only from a `Title` part, which
 * this API does not have, so every popover was an unnamed dialog (axe
 * `aria-dialog-name`, P80-F). It is named by its trigger unless the caller
 * names it, the way a menu already is.
 */
function usePopoverName(props: Record<string, unknown>) {
  const anchor = useContext(AnchorContext);
  if (props['aria-label'] !== undefined || props['aria-labelledby'] !== undefined) return {};
  return anchor?.anchorId ? { 'aria-labelledby': anchor.anchorId } : {};
}

/**
 * The z-index for a step, as an inline custom property the sheet reads. Chrome
 * never writes a literal (P79-C): the token is
 * `calc(var(--mullion-layer-host-offset, 0) + N)`, so the WordPress admin bar
 * can push every overlay down by raising one variable.
 */
function layerStyle(step: UiLayer, zIndex: string | number | undefined) {
  return customProperties({ '--mullion-overlay-layer': zIndex ?? uiLayer(step) });
}

// ---------------------------------------------------------------------------
// Modal and Drawer
// ---------------------------------------------------------------------------

interface DialogCommonProps extends OverlayStyleProps, PortalProps {
  /** Controlled open state. Named as the 26 Mantine call sites spell it. */
  opened: boolean;
  onClose: () => void;
  title?: ReactNode | undefined;
  /**
   * Controls for the header row, such as Save, drawn between the title and the close button. They sit outside
   * the heading, which names the dialog, so a screen reader does not read them as part of its name.
   */
  headerActions?: ReactNode | undefined;
  /** Rendered instead of a visible title, for a dialog whose heading is graphical. */
  'aria-label'?: string | undefined;
  padding?: UiSpacing | undefined;
  radius?: UiRadius | undefined;
  withCloseButton?: boolean | undefined;
  closeButtonLabel?: string | undefined;
  closeOnEscape?: boolean | undefined;
  closeOnClickOutside?: boolean | undefined;
/**
   * Base UI's three modes, passed through rather than remapped.
   *
   * `true` (the default) traps focus, locks scroll and hides the rest of the
   * page from assistive technology. `'trap-focus'` keeps the focus trap and
   * the `aria-hidden`, but leaves outside pointer interaction and page scroll
   * alone. `false` does none of it, so the page stays fully reachable and the
   * dialog can be tabbed out of; that is a deliberate choice a caller has to
   * make, not a default. An earlier draft mapped `false` onto `'trap-focus'`
   * and documented it as "leaves the page interactive", which was wrong in
   * the way that matters: `'trap-focus'` still hides the page from a screen
   * reader.
   */
  modal?: boolean | 'trap-focus' | undefined;
  /**
   * Pixels of backdrop blur. The Settings drawer and the gallery config
   * editor both drive this from a saved user setting, so it is a prop rather
   * than a constant. The scrim's colour and opacity are the `backdrop`
   * token and are the theme's.
   */
  overlayBlur?: number | undefined;
  zIndex?: string | number | undefined;
  /**
   * How the dialog enters and leaves (P81-A). Users choose the Settings panel's
   * and the campaign viewer's today, so a dialog takes a kind and a duration
   * rather than one fixed motion. Omitted, each dialog keeps its own.
   */
  transition?: UiDialogTransition | undefined;
  /** Milliseconds; 0 opens and closes at once. */
  transitionDuration?: number | undefined;
  /** Called once the dialog has finished closing, as Mantine's was. */
  onExitTransitionEnd?: (() => void) | undefined;
  /**
   * `false` for content that manages its own scrolling, such as a panel with a
   * fixed bar above a scrolled region: the body becomes a column that clips
   * rather than a scroll container.
   */
  scrollBody?: boolean | undefined;
  /**
   * `false` for a dialog that paints its own ground over the page, such as the
   * visitor lightbox's opaque black, which the designer keeps apart from the
   * shared backdrop. The dialog is still modal.
   */
  withBackdrop?: boolean | undefined;
  /**
   * What takes focus on open. Base UI's default is the first tabbable element. `'title'` focuses the heading, which
   * is not a tab stop: for a dialog of reading matter, where NVDA reads the dialog and then a focused header button
   * again (P81-L).
   */
  initialFocus?: RefObject<HTMLElement | null> | 'title' | undefined;
  /**
   * Keys pressed anywhere inside the dialog. A dialog stops the keys it handles
   * before they reach `window`, so a caller that moves on the arrows listens here.
   */
  onKeyDown?: KeyboardEventHandler<HTMLDivElement> | undefined;
  children?: ReactNode;
}

/** The motions the product's two animation settings name, plus a drawer's slide from its edge. */
export type UiDialogTransition = 'pop' | 'fade' | 'slide-up' | 'slide' | 'scale-corner';

const DIALOG_STEPS: readonly string[] = ['xs', 'sm', 'md', 'lg', 'xl'];

/**
 * A dialog's width: a named step is one of Mantine's dialog widths (320 to
 * 780px, set in `overlay.css`), not a spacing step, which made `size="md"` a
 * 16px dialog. A number or any other length passes through.
 */
const dialogSize = (size: UiSpacing | undefined): string | undefined =>
  typeof size === 'string' && DIALOG_STEPS.includes(size) ? `var(--mullion-dialog-${size})` : spacingValue(size);

export interface ModalProps extends DialogCommonProps {
  /** A scale step, a number of pixels, or any CSS length. */
  size?: UiSpacing | undefined;
  centered?: boolean | undefined;
  fullScreen?: boolean | undefined;
}

/**
 * [P81-B] Whether a dialog header's one row fits (designer, 2026-11-08): the title at its natural width, the actions,
 * the close and the gaps, measured against the room the header has, not a breakpoint, so a long translated title
 * breaks the row too. When they do not fit, the header takes two rows (`data-wrapped`, `overlay.css`). The sum is the
 * one-row layout's in either layout, so the answer cannot flip back and forth.
 */
function useHeaderRows(): [(header: HTMLDivElement | null) => void, boolean] {
  const [wrapped, setWrapped] = useState(false);
  const cleanup = useRef<(() => void) | null>(null);
  // The divider beside the close, which the two-row layout drops: read in one row, kept for the sum in two.
  const divider = useRef(0);
  const ref = useCallback((header: HTMLDivElement | null) => {
    cleanup.current?.();
    cleanup.current = null;
    if (!header) return;
    const measure = () => {
      const title = header.querySelector<HTMLElement>(':scope > .mullion-overlay-title');
      const actions = header.querySelector<HTMLElement>(':scope > .mullion-overlay-actions');
      if (!title || !actions) {
        setWrapped(false);
        return;
      }
      const close = header.querySelector<HTMLElement>(':scope > .mullion-close-button');
      const cs = getComputedStyle(header);
      const room = header.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const gap = parseFloat(cs.columnGap) || 0;
      // The title at its natural width, set for a moment and put back before anything paints.
      const before = title.style.cssText;
      title.style.cssText = `${before};flex:none;inline-size:max-content;max-inline-size:none`;
      const titleWidth = title.getBoundingClientRect().width;
      title.style.cssText = before;
      const as = getComputedStyle(actions);
      if (!header.hasAttribute('data-wrapped')) {
        divider.current = parseFloat(as.paddingRight) + parseFloat(as.borderRightWidth) + parseFloat(as.marginRight);
      }
      const actionsWidth = actions.getBoundingClientRect().width - parseFloat(as.paddingRight) - parseFloat(as.borderRightWidth);
      const need = titleWidth + actionsWidth + divider.current + (close ? close.getBoundingClientRect().width + gap : 0) + gap;
      setWrapped(need > room + 0.5);
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(header);
    const actions = header.querySelector(':scope > .mullion-overlay-actions');
    if (actions) resize.observe(actions);
    // A title whose words change (a space's name arriving) changes its width without resizing the header.
    const mutation = new MutationObserver(measure);
    const title = header.querySelector(':scope > .mullion-overlay-title');
    if (title) mutation.observe(title, { childList: true, subtree: true, characterData: true });
    cleanup.current = () => { resize.disconnect(); mutation.disconnect(); };
  }, []);
  return [ref, wrapped];
}

/**
 * The shared body of both dialogs. Modal and Drawer differ by their class and
 * their sizing custom property, so the parts, the dismissal wiring and the
 * heading composition are written once.
 */
function DialogShell({
  opened,
  onClose,
  title,
  headerActions,
  padding,
  radius,
  withCloseButton = true,
  closeButtonLabel,
  closeOnEscape = true,
  closeOnClickOutside = true,
  modal = true,
  overlayBlur,
  zIndex,
  transition,
  transitionDuration,
  onExitTransitionEnd,
  scrollBody = true,
  withBackdrop = true,
  initialFocus,
  container,
  className,
  style,
  children,
  popupClassName,
  layer,
  sizeVars,
  dataAttrs,
  ...rest
}: DialogCommonProps & {
  popupClassName: string;
  layer: UiLayer;
  sizeVars: Record<string, string | number | undefined>;
  dataAttrs?: Record<string, string | boolean | undefined>;
}) {
  const target = usePortalContainer(container);
  const [scrolled, setScrolled] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const focusTarget = initialFocus === 'title' ? titleRef : initialFocus;
  const [headerRef, headerWrapped] = useHeaderRows();
  const duration = customProperties({
    '--mullion-dialog-duration': transitionDuration !== undefined ? `${transitionDuration}ms` : undefined,
  });
  const vars = customProperties({
    ...sizeVars,
    '--mullion-pad': spacingValue(padding),
    '--mullion-radius': radiusValue(radius),
  });

  /*
   * A modal registers its portal node so the page behind it is hidden inside a
   * shadow root too, where Base UI's own walk cannot reach (`./modalStack`).
   * The callback is stable on purpose: a new one would unregister and
   * re-register, and move a lower modal to the top.
   */
  const stackRef = useCallback(
    (popup: HTMLElement | null) => {
      const portalNode = popup?.closest('[data-base-ui-portal]');
      if (!portalNode || modal === false) return undefined;
      return registerModal(portalNode);
    },
    [modal],
  );

  return (
    <Dialog.Root
      open={opened}
      onOpenChange={(next, details) => {
        if (next) return;
        if (!closeOnEscape && details.reason === 'escape-key') return;
        if (!closeOnClickOutside && details.reason === 'outside-press') return;
        onClose();
      }}
      modal={modal}
      {...(onExitTransitionEnd ? { onOpenChangeComplete: (open: boolean) => { if (!open) onExitTransitionEnd(); } } : {})}
    >
      <Dialog.Portal container={target}>
        {withBackdrop && (
          // Forced when nested, so a dialog opened inside another dims it as one opened beside it does.
          <Dialog.Backdrop
            forceRender
            className="mullion-overlay-backdrop"
            style={{
              ...layerStyle(layer, zIndex),
              ...customProperties({
                '--mullion-overlay-blur': overlayBlur !== undefined ? `${overlayBlur}px` : undefined,
              }),
              ...duration,
            }}
          />
        )}
        <Dialog.Popup
          ref={stackRef}
          {...(focusTarget ? { initialFocus: focusTarget } : {})}
          className={cx('mullion-overlay-popup', popupClassName, className)}
          style={{ ...layerStyle(layer, zIndex), ...vars, ...duration, ...style }}
          {...(transition ? { 'data-transition': transition } : {})}
          {...dataAttrs}
          {...rest}
        >
          {(title !== undefined || headerActions !== undefined || withCloseButton) && (
            // A div, not a <header>: outside a sectioning element that is a banner
            // landmark, and a screen reader announced one inside every dialog (P80-D).
            <div
              ref={headerRef}
              className="mullion-overlay-header"
              {...(scrolled ? { 'data-scrolled': '' } : {})}
              {...(headerWrapped ? { 'data-wrapped': '' } : {})}
            >
              {title !== undefined ? (
                <Dialog.Title
                  ref={titleRef}
                  className="mullion-overlay-title"
                  {...(initialFocus === 'title' ? { tabIndex: -1 } : {})}
                >
                  {title}
                </Dialog.Title>
              ) : (
                <span />
              )}
              {headerActions !== undefined && (
                <div className="mullion-overlay-actions" {...(withCloseButton ? { 'data-with-close': '' } : {})}>
                  {headerActions}
                </div>
              )}
              {withCloseButton && (
                <Dialog.Close
                  render={
                    <CloseButton
                      variant="subtle"
                      tone="default"
                      {...(closeButtonLabel !== undefined ? { 'aria-label': closeButtonLabel } : {})}
                    />
                  }
                />
              )}
            </div>
          )}
          <div
            className="mullion-overlay-body"
            {...(scrollBody ? {} : { 'data-static': '' })}
            onScroll={(event) => setScrolled(event.currentTarget.scrollTop > 0)}
          >
            {children}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/**
 * A centred dialog. Focus is trapped, Escape and an outside press dismiss it,
 * and focus returns to the trigger on close even when the trigger is inside
 * the gallery shadow root, which is the defect the product has today.
 */
/* Not centred by default, as Mantine's was: 18 of the 26 product modals sit 5dvh from the top. */
export function Modal({ size, centered = false, fullScreen, ...rest }: ModalProps) {
  return (
    <DialogShell
      popupClassName="mullion-modal"
      layer="modal"
      sizeVars={{ '--mullion-modal-size': dialogSize(size) }}
      dataAttrs={{
        ...(centered ? { 'data-centered': true } : {}),
        ...(fullScreen ? { 'data-full-screen': true } : {}),
      }}
      {...rest}
    />
  );
}

export interface DrawerProps extends DialogCommonProps {
  /** Which edge the panel slides in from. */
  position?: UiDrawerSide | undefined;
  /** The panel's thickness along its sliding axis. */
  size?: UiSpacing | undefined;
}

/**
 * A panel anchored to one edge. It is Base UI's `Dialog` with a different
 * resting position rather than its `Drawer`, which is a swipe-dismissible
 * mobile sheet: the bake-off measured this shape (P78-B) and the product's
 * two drawers are settings panels, not sheets.
 */
export function Drawer({ position = 'right', size, ...rest }: DrawerProps) {
  return (
    <DialogShell
      popupClassName="mullion-drawer"
      layer="modal"
      sizeVars={{ '--mullion-drawer-size': dialogSize(size) }}
      dataAttrs={{ 'data-position': position }}
      {...rest}
    />
  );
}

// ---------------------------------------------------------------------------
// Tooltip
// ---------------------------------------------------------------------------

export interface TooltipProps extends OverlayStyleProps, PortalProps {
  /** The tooltip text. Every one of the 115 call sites passes this. */
  label: ReactNode;
  children: ReactNode;
  side?: UiSide | undefined;
  align?: UiAlign | undefined;
  offset?: number | undefined;
  openDelay?: number | undefined;
  closeDelay?: number | undefined;
  disabled?: boolean | undefined;
  zIndex?: string | number | undefined;
}

/**
 * A hover and focus label on its child.
 *
 * **Visual only, by decision (P80-F item 10).** The popup has no role and the
 * child gets no `aria-describedby`, which is Base UI's design, so a tooltip
 * must never carry information the control's own name or visible text does
 * not. A shortcut belongs in `aria-keyshortcuts`, an explanation in a
 * `Popover`, and an icon-only control needs its own `aria-label`. Exposing the
 * label as a description was weighed and rejected: on 90 of the product's 115
 * tooltips it would repeat the control's name, and it reaches none of the
 * disabled or non-focusable children where most of the rest sit.
 *
 * Base UI 1.8.0 puts `delay` on `TooltipProvider` and not on the root, so a
 * per-tooltip delay means a provider per tooltip. That is a context value and
 * nothing more, and it keeps `openDelay` meaning what it means at the 16 call
 * sites that set one. `Tooltip.Group` is the shared-delay form for a toolbar
 * where the second tooltip should appear instantly.
 */
export function Tooltip({
  label,
  children,
  side = 'top',
  align = 'center',
  offset = 5,
  openDelay,
  closeDelay,
  disabled,
  container,
  zIndex,
  className,
  style,
  ...rest
}: TooltipProps) {
  useMullionPortal();
  const { container: target, anchorRef } = useAnchorContainer(container);

  const body = (
    <BaseTooltip.Root {...(disabled ? { disabled: true } : {})}>
        {/*
          * The child is the trigger when it is one element, as Mantine's was
          * (P81-A): the 115 call sites wrap a control that is already focusable
          * and takes a ref, and a wrapping box changed the layout of a
          * full-width or absolutely positioned child and anchored the tooltip
          * to the wrong place. Anything else is wrapped in a span, never a
          * button, since a button around a button is invalid.
          */}
        {isValidElement(children) ? (
          <BaseTooltip.Trigger ref={anchorRef} render={children} />
        ) : (
          <BaseTooltip.Trigger ref={anchorRef} render={<span className="mullion-tooltip-trigger" />}>
            {children}
          </BaseTooltip.Trigger>
        )}
        <BaseTooltip.Portal container={target}>
          <BaseTooltip.Positioner
            className="mullion-overlay-positioner"
            side={side}
            align={align}
            sideOffset={offset}
            style={layerStyle('tooltip', zIndex)}
          >
            <BaseTooltip.Popup className={cx('mullion-tooltip', className)} style={style} {...rest}>
              {label}
            </BaseTooltip.Popup>
          </BaseTooltip.Positioner>
        </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );

  /*
   * Only wrap when this tooltip sets a delay of its own. Wrapping every
   * tooltip in a provider would silently override an ancestor `Tooltip.Group`,
   * which is the only reason that component exists: a provider with no `delay`
   * resets to Base UI's default rather than inheriting the group's.
   */
  if (openDelay === undefined && closeDelay === undefined) return body;
  return (
    <BaseTooltip.Provider
      {...(openDelay !== undefined ? { delay: openDelay } : {})}
      {...(closeDelay !== undefined ? { closeDelay } : {})}
    >
      {body}
    </BaseTooltip.Provider>
  );
}

export interface TooltipGroupProps {
  children?: ReactNode;
  delay?: number | undefined;
  closeDelay?: number | undefined;
}

/** A shared delay for a run of tooltips: once one has opened, its neighbours open instantly. */
function TooltipGroup({ children, delay, closeDelay }: TooltipGroupProps) {
  return (
    <BaseTooltip.Provider
      {...(delay !== undefined ? { delay } : {})}
      {...(closeDelay !== undefined ? { closeDelay } : {})}
    >
      {children}
    </BaseTooltip.Provider>
  );
}

Tooltip.Group = TooltipGroup;

// ---------------------------------------------------------------------------
// Popover
// ---------------------------------------------------------------------------

export interface PopoverProps extends PortalProps {
  children?: ReactNode;
  /** Keep the content in the DOM while closed, hidden, as Mantine's `keepMounted` did. */
  keepMounted?: boolean | undefined;
  opened?: boolean | undefined;
  defaultOpened?: boolean | undefined;
  onChange?: ((opened: boolean) => void) | undefined;
  /** `true` locks scroll and makes the page inert, as a dialog does. */
  modal?: boolean | undefined;
}

export interface PopoverContentProps extends OverlayStyleProps, PortalProps {
  render?: ReactElement | undefined;
  /** A click inside the popover, which a call site may keep from reaching its trigger's ancestors. */
  onClick?: MouseEventHandler<HTMLDivElement> | undefined;
  children?: ReactNode;
  side?: UiSide | undefined;
  align?: UiAlign | undefined;
  offset?: number | undefined;
  /** The dropdown's width: a scale step, pixels, or any CSS length. */
  width?: UiSpacing | undefined;
  padding?: UiSpacing | undefined;
  radius?: UiRadius | undefined;
  zIndex?: string | number | undefined;
}

/**
 * An anchored panel. Compound because both call-site shapes in the product
 * already are: a trigger and a dropdown that have to be addressed separately.
 * The parts take our names rather than Mantine's, per the boundary's rule
 * that a vendor's vocabulary does not become the framework's.
 */
/** Whether the popover's content stays in the DOM while closed, as Mantine's `keepMounted` did. */
const KeepMountedContext = createContext(false);

export function Popover({ children, opened, defaultOpened, onChange, modal, container, keepMounted = false }: PopoverProps) {
  const anchor = useAnchorScope(container);
  return (
    <KeepMountedContext.Provider value={keepMounted}>
    <AnchorContext.Provider value={anchor}>
      <BasePopover.Root
        {...(opened !== undefined ? { open: opened } : {})}
        {...(defaultOpened !== undefined ? { defaultOpen: defaultOpened } : {})}
        {...(onChange ? { onOpenChange: (next: boolean) => onChange(next) } : {})}
        {...(modal !== undefined ? { modal } : {})}
      >
        {children}
      </BasePopover.Root>
    </AnchorContext.Provider>
    </KeepMountedContext.Provider>
  );
}

/**
 * What a trigger takes beyond its own props: the handlers and ref a wrapper
 * such as a tooltip puts on it, which a trigger that dropped them left dead
 * (P81-A), and Base UI's `nativeButton={false}` for a trigger that is not a button.
 */
type TriggerProps = {
  children?: ReactNode;
  render?: ReactElement | undefined;
  nativeButton?: boolean | undefined;
  ref?: Ref<HTMLElement> | undefined;
} & Omit<HTMLAttributes<HTMLElement>, 'children'>;

/** The anchor's ref and a wrapper's, both told about the trigger element. */
function useTriggerRef(anchorRef: ((el: HTMLElement | null) => void) | undefined, ref: Ref<HTMLElement> | undefined) {
  // Filling a wrapper's object ref is the one way to hand it the element, which this rule cannot tell apart.
  // eslint-disable-next-line react-hooks/immutability
  return useCallback(
    (el: HTMLElement | null) => {
      anchorRef?.(el);
      if (typeof ref === 'function') ref(el);
      // eslint-disable-next-line react-hooks/immutability -- as above
      else if (ref) (ref as { current: HTMLElement | null }).current = el;
    },
    [anchorRef, ref],
  );
}

/**
 * The element the panel anchors to.
 *
 * With no `render` this is a native `<button>`, which is Base UI's default and
 * the only form that is announced as a button without extra ARIA. An earlier
 * draft rendered a `<span>` here and Base UI, still assuming a native button,
 * stamped `type="button"` on it with no `role`: invalid markup and an
 * unannounced control. Compose with `render={<Button />}` instead.
 */
function PopoverTrigger({ children, render, ref, ...rest }: TriggerProps) {
  const anchor = useContext(AnchorContext);
  const triggerRef = useTriggerRef(anchor?.anchorRef, ref);
  return (
    <BasePopover.Trigger
      {...rest}
      ref={triggerRef}
      className="mullion-popover-trigger"
      {...(render ? { render } : {})}
    >
      {children}
    </BasePopover.Trigger>
  );
}

function PopoverContent({
  children,
  side = 'bottom',
  align = 'center',
  offset = 8,
  width,
  padding,
  radius,
  container,
  zIndex,
  className,
  style,
  render,
  ...rest
}: PopoverContentProps) {
  const target = useAnchorTarget(container);
  const keepMounted = useContext(KeepMountedContext);
  const name = usePopoverName(rest);
  const vars = customProperties({
    '--mullion-popover-width': spacingValue(width),
    '--mullion-pad': spacingValue(padding),
    '--mullion-radius': radiusValue(radius),
  });

  return (
    <BasePopover.Portal container={target} keepMounted={keepMounted}>
      <BasePopover.Positioner
        className="mullion-overlay-positioner"
        side={side}
        align={align}
        sideOffset={offset}
        style={layerStyle('popover', zIndex)}
      >
        <BasePopover.Popup
          className={cx('mullion-popover', className)}
          style={{ ...vars, ...style }}
          {...(render ? { render } : {})}
          {...name}
          {...rest}
        >
          {children}
        </BasePopover.Popup>
      </BasePopover.Positioner>
    </BasePopover.Portal>
  );
}

Popover.Trigger = PopoverTrigger;
Popover.Content = PopoverContent;

// ---------------------------------------------------------------------------
// Menu
// ---------------------------------------------------------------------------

export interface MenuProps extends PortalProps {
  children?: ReactNode;
  opened?: boolean | undefined;
  defaultOpened?: boolean | undefined;
  onChange?: ((opened: boolean) => void) | undefined;
  /** Arrow keys wrap from the last item to the first. */
  loop?: boolean | undefined;
  modal?: boolean | undefined;
}

export interface MenuContentProps extends OverlayStyleProps, PortalProps {
  children?: ReactNode;
  side?: UiSide | undefined;
  align?: UiAlign | undefined;
  offset?: number | undefined;
  width?: UiSpacing | undefined;
  radius?: UiRadius | undefined;
  zIndex?: string | number | undefined;
  /** The id of a line in the menu that describes it, such as who is signed in; items alone are announced. */
  'aria-describedby'?: string | undefined;
  /**
   * Where focus goes when the menu closes: its button by default. An item that opens a field in place, such as Rename,
   * hands focus to that field instead (P81-B).
   */
  finalFocus?: (() => HTMLElement | boolean | null) | undefined;
}

export interface MenuItemProps extends OverlayStyleProps {
  render?: ReactElement | undefined;
  children?: ReactNode;
  onClick?: (() => void) | undefined;
  disabled?: boolean | undefined;
  /** Content before the label: an icon, a swatch. */
  leftSection?: ReactNode | undefined;
  /** Content after the label: a shortcut hint, a chevron. */
  rightSection?: ReactNode | undefined;
  /** The tone the item paints, for a destructive action. */
  tone?: 'default' | 'danger' | undefined;
  /** Keep the menu open after a press, for a toggle. */
  closeOnClick?: boolean | undefined;
  /** The id of a `Menu.Note` that says why the item is disabled, read with it. */
  'aria-describedby'?: string | undefined;
}

/**
 * A dropdown of commands. Base UI owns the roving focus, the typeahead and the
 * Home and End keys; the sheet owns what `data-highlighted` looks like.
 */
export function Menu({ children, opened, defaultOpened, onChange, loop, modal, container }: MenuProps) {
  const anchor = useAnchorScope(container);
  return (
    <AnchorContext.Provider value={anchor}>
      <BaseMenu.Root
        {...(opened !== undefined ? { open: opened } : {})}
        {...(defaultOpened !== undefined ? { defaultOpen: defaultOpened } : {})}
        {...(onChange ? { onOpenChange: (next: boolean) => onChange(next) } : {})}
        {...(loop !== undefined ? { loopFocus: loop } : {})}
        {...(modal !== undefined ? { modal } : {})}
      >
        {children}
      </BaseMenu.Root>
    </AnchorContext.Provider>
  );
}

/** The control that opens the menu. A native `<button>` unless `render` says otherwise. */
function MenuTrigger({ children, render, ref, ...rest }: TriggerProps) {
  const anchor = useContext(AnchorContext);
  const triggerRef = useTriggerRef(anchor?.anchorRef, ref);
  return (
    <BaseMenu.Trigger {...rest} ref={triggerRef} className="mullion-menu-trigger" {...(render ? { render } : {})}>
      {children}
    </BaseMenu.Trigger>
  );
}

function MenuContent({ side = 'bottom', ...rest }: MenuContentProps) {
  return <MenuPopup side={side} {...rest} />;
}

/** The popup of a menu or a submenu; a submenu's opens at the inline end, which follows the reading direction. */
function MenuPopup({
  children,
  side,
  align = 'start',
  offset = 8,
  width,
  radius,
  container,
  zIndex,
  className,
  style,
  ...rest
}: Omit<MenuContentProps, 'side'> & { side: UiSide | 'inline-end' }) {
  const target = useAnchorTarget(container);
  const vars = customProperties({
    '--mullion-menu-width': spacingValue(width),
    '--mullion-radius': radiusValue(radius),
  });

  return (
    <BaseMenu.Portal container={target}>
      <BaseMenu.Positioner
        className="mullion-overlay-positioner"
        side={side}
        align={align}
        sideOffset={offset}
        // Above `modal`, as popovers are: a menu opened inside a dialog must paint over it (P81-A).
        style={layerStyle('popover', zIndex)}
      >
        <BaseMenu.Popup
          className={cx('mullion-menu', className)}
          style={{ ...vars, ...style }}
          {...rest}
        >
          {children}
        </BaseMenu.Popup>
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  );
}

/**
 * One command. It carries the focus attribute because Base UI moves real DOM
 * focus through the list, so arrowing to an item is a keyboard focus change
 * and WCAG 2.4.7 asks for an indicator; that is also what the product does
 * today, where `.mantine-focus-auto:focus-visible` reaches every menu item.
 *
 * The INSET variant, because a row is flush with the menu's content edge and
 * the menu is `overflow: auto`: the outset ring reaches 6px and the row has
 * 1px, so 5px of it was cut on each inline edge. A row's ground is `menu-bg`,
 * a neutral, so the inset pair is in bounds (rule 8).
 */
function MenuItem({
  children,
  onClick,
  disabled,
  leftSection,
  rightSection,
  tone,
  closeOnClick,
  className,
  style,
  render,
  ...rest
}: MenuItemProps) {
  return (
    <BaseMenu.Item
      className={cx('mullion-menu-item', className)}
      {...(style ? { style } : {})}
      {...(disabled ? { disabled: true } : {})}
      {...(onClick ? { onClick: () => onClick() } : {})}
      {...(closeOnClick !== undefined ? { closeOnClick } : {})}
      {...(tone ? { 'data-mullion-tone': tone } : {})}
      {...(render ? { render } : {})}
      {...focusableInset}
      {...rest}
    >
      {leftSection !== undefined && <span className="mullion-menu-item-section">{leftSection}</span>}
      <span className="mullion-menu-item-label">{children}</span>
      {rightSection !== undefined && <span className="mullion-menu-item-section">{rightSection}</span>}
    </BaseMenu.Item>
  );
}

/**
 * A non-interactive heading over a run of items.
 *
 * A plain element rather than Base UI's `GroupLabel`, which throws unless it
 * is inside a `Menu.Group`; the four `Menu.Label` call sites in the product
 * are bare headings with no group around them, and a component that throws at
 * its existing call sites is not a migration path. The accessible form, where
 * the heading actually names the items it heads, is `Menu.Group label=...`.
 */
function MenuLabel({ children, className, style, ...rest }: OverlayStyleProps & { children?: ReactNode; id?: string | undefined }) {
  return (
    <div className={cx('mullion-menu-label', className)} {...(style ? { style } : {})} {...rest}>
      {children}
    </div>
  );
}

/**
 * A rule between runs of items. Base UI's menu has no separator part, so this
 * is the standalone `Separator` primitive, which is what carries the
 * `role="separator"` a menu's grouping needs.
 */
function MenuDivider({ className, style, ...rest }: OverlayStyleProps) {
  return (
    <BaseSeparator className={cx('mullion-menu-divider', className)} {...(style ? { style } : {})} {...rest} />
  );
}

export interface MenuGroupProps extends OverlayStyleProps {
  children?: ReactNode;
  /** The heading for this group. Rendered as the group's accessible name. */
  label?: ReactNode | undefined;
}

/**
 * Groups a run of items under one heading, so a screen reader announces the
 * heading as the group's name rather than reading it as a stray line. This is
 * the form that carries the `aria-labelledby` wiring; `Menu.Label` on its own
 * is only a visual heading.
 */
function MenuGroup({ children, label, className, style, ...rest }: MenuGroupProps) {
  return (
    <BaseMenu.Group className={cx('mullion-menu-group', className)} {...(style ? { style } : {})} {...rest}>
      {label !== undefined && (
        <BaseMenu.GroupLabel className="mullion-menu-label">{label}</BaseMenu.GroupLabel>
      )}
      {children}
    </BaseMenu.Group>
  );
}

export interface MenuRadioGroupProps extends OverlayStyleProps {
  children?: ReactNode;
  /** The heading for this group. Rendered as the group's accessible name. */
  label?: ReactNode | undefined;
  /** The checked item's value. */
  value?: string | undefined;
  onChange?: ((value: string) => void) | undefined;
}

/**
 * One choice out of several, heard as such (P81-B). Each item is a
 * `menuitemradio` carrying `aria-checked`; the space switcher's first form, a
 * plain item with a check drawn in it, reported nothing about which was chosen.
 * Base UI's radio group provides the group context, so its label names it.
 */
function MenuRadioGroup({ children, label, value, onChange, className, style, ...rest }: MenuRadioGroupProps) {
  return (
    <BaseMenu.RadioGroup
      className={cx('mullion-menu-group', className)}
      {...(style ? { style } : {})}
      {...(value !== undefined ? { value } : {})}
      {...(onChange ? { onValueChange: (next: unknown) => onChange(String(next)) } : {})}
      {...rest}
    >
      {label !== undefined && (
        <BaseMenu.GroupLabel className="mullion-menu-label">{label}</BaseMenu.GroupLabel>
      )}
      {children}
    </BaseMenu.RadioGroup>
  );
}

export interface MenuRadioItemProps extends OverlayStyleProps {
  value: string;
  children?: ReactNode;
  disabled?: boolean | undefined;
  /** Close the menu once chosen. Base UI's default is to stay open, so the check is seen to move. */
  closeOnClick?: boolean | undefined;
}

/** The checked mark, the select's own: a shape, so the choice does not rest on colour. */
function MenuCheckIcon() {
  return (
    <svg className="mullion-menu-check" viewBox="0 0 16 16" aria-hidden focusable="false">
      <path
        d="M3 8.5 L6.5 12 L13 4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** One option in a radio group. The mark's slot keeps its width when empty, so the labels align. */
function MenuRadioItem({ value, children, disabled, closeOnClick, className, style, ...rest }: MenuRadioItemProps) {
  return (
    <BaseMenu.RadioItem
      value={value}
      className={cx('mullion-menu-item', className)}
      {...(style ? { style } : {})}
      {...(disabled ? { disabled: true } : {})}
      {...(closeOnClick !== undefined ? { closeOnClick } : {})}
      {...focusableInset}
      {...rest}
    >
      <span className="mullion-menu-item-section mullion-menu-radio-mark">
        <BaseMenu.RadioItemIndicator>
          <MenuCheckIcon />
        </BaseMenu.RadioItemIndicator>
      </span>
      <span className="mullion-menu-item-label">{children}</span>
    </BaseMenu.RadioItem>
  );
}

export interface MenuCheckboxItemProps extends OverlayStyleProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  children?: ReactNode;
  disabled?: boolean | undefined;
  /** Close the menu once toggled. Base UI's default is to stay open, so the check is seen to change. */
  closeOnClick?: boolean | undefined;
}

/**
 * A setting that is on or off, reported to assistive tech as checked (P81-B). The mark and its slot are the radio
 * item's, so a menu mixing the two keeps its labels aligned.
 */
function MenuCheckboxItem({ checked, onCheckedChange, children, disabled, closeOnClick, className, style, ...rest }: MenuCheckboxItemProps) {
  return (
    <BaseMenu.CheckboxItem
      checked={checked}
      onCheckedChange={(next) => onCheckedChange(next)}
      className={cx('mullion-menu-item', className)}
      {...(style ? { style } : {})}
      {...(disabled ? { disabled: true } : {})}
      {...(closeOnClick !== undefined ? { closeOnClick } : {})}
      {...focusableInset}
      {...rest}
    >
      <span className="mullion-menu-item-section mullion-menu-radio-mark">
        <BaseMenu.CheckboxItemIndicator>
          <MenuCheckIcon />
        </BaseMenu.CheckboxItemIndicator>
      </span>
      <span className="mullion-menu-item-label">{children}</span>
    </BaseMenu.CheckboxItem>
  );
}

/**
 * A line of muted text in a menu that items point at with `aria-describedby` (P81-B): why they are disabled, said
 * where everyone can read it. A tooltip on a disabled item reaches neither the keyboard nor touch.
 */
function MenuNote({ children, id, className, style }: OverlayStyleProps & { children?: ReactNode; id: string }) {
  return (
    <div id={id} className={cx('mullion-menu-note', className)} {...(style ? { style } : {})}>
      {children}
    </div>
  );
}

export interface MenuSubmenuProps extends OverlayStyleProps {
  /** The item that opens the submenu. */
  label: ReactNode;
  children?: ReactNode;
  disabled?: boolean | undefined;
  /** Content before the label, as on an item. */
  leftSection?: ReactNode | undefined;
  width?: UiSpacing | undefined;
}

/** The chevron that marks an item as opening a submenu, pointing the way it opens; `aria-haspopup` says it to assistive tech. */
function MenuSubmenuChevron() {
  return (
    <svg className="mullion-menu-chevron" viewBox="0 0 16 16" aria-hidden focusable="false">
      <path d="M6 3.5 L10.5 8 L6 12.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * An item that opens a menu of its own (P81-B): the arrow key toward it, Enter or a hover opens it, and the arrow key
 * back or Escape returns. Base UI's submenu owns that; the trigger takes an item's look and focus ring.
 */
function MenuSubmenu({ label, children, disabled, leftSection, width, className, style }: MenuSubmenuProps) {
  return (
    <BaseMenu.SubmenuRoot>
      <BaseMenu.SubmenuTrigger
        className={cx('mullion-menu-item', className)}
        {...(style ? { style } : {})}
        {...(disabled ? { disabled: true } : {})}
        {...focusableInset}
      >
        {leftSection !== undefined && <span className="mullion-menu-item-section">{leftSection}</span>}
        <span className="mullion-menu-item-label">{label}</span>
        <span className="mullion-menu-item-section">
          <MenuSubmenuChevron />
        </span>
      </BaseMenu.SubmenuTrigger>
      <MenuPopup side="inline-end" offset={0} {...(width !== undefined ? { width } : {})}>
        {children}
      </MenuPopup>
    </BaseMenu.SubmenuRoot>
  );
}

Menu.Trigger = MenuTrigger;
Menu.Content = MenuContent;
Menu.Item = MenuItem;
Menu.Label = MenuLabel;
Menu.Divider = MenuDivider;
Menu.Group = MenuGroup;
Menu.RadioGroup = MenuRadioGroup;
Menu.RadioItem = MenuRadioItem;
Menu.CheckboxItem = MenuCheckboxItem;
Menu.Note = MenuNote;
Menu.Submenu = MenuSubmenu;
