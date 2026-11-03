/**
 * Structural utilities (P79-C): `VisuallyHidden` and `Collapse`, and
 * `ScrollArea` (P81-A).
 *
 * `Collapse` animates with `grid-template-rows` rather than by measuring the
 * content, so there is no ResizeObserver, no layout read and nothing to get
 * wrong when the content changes while open. It reads the duration token, so
 * `prefers-reduced-motion: reduce` zeroes the transition through the token
 * sheet (P79-B) and the content simply appears.
 */

import type { ReactNode } from 'react';
import { ScrollArea as BaseScrollArea } from '@base-ui/react/scroll-area';
import { renderElement, cx, type UiAttributes, type UiElementProps, type UiStyle } from './element';
import { customProperties } from './scale';
import { uiRem } from '../styles/rootScale';

/** A `<span>`'s own attributes too: `id` for a description, `aria-live` for an announcement. */
export interface VisuallyHiddenProps extends UiElementProps, UiAttributes<HTMLSpanElement> {
  children?: ReactNode;
}

/** Present to a screen reader, absent to the eye. Still focusable, unlike `display: none`. */
export function VisuallyHidden({ className, style, render, children, ...rest }: VisuallyHiddenProps) {
  return renderElement(
    'span',
    {
      ...rest,
      className: cx('mullion-visually-hidden', className),
      ...(style ? { style } : {}),
      children,
    },
    render,
  );
}

export interface CollapseProps extends UiElementProps {
  /** Whether the content is shown. Named `in` to match the one call site already written. */
  in?: boolean | undefined;
  /** Milliseconds. Defaults to the theme's base duration token. */
  duration?: number | undefined;
  children?: ReactNode;
}

export function Collapse({ className, style, render, children, in: open, duration, ...rest }: CollapseProps) {
  return renderElement(
    'div',
    {
      ...rest,
      className: cx('mullion-collapse', className),
      'data-open': open ? '' : undefined,
      // Closed content is clipped, not removed, so without `inert` its
      // controls would stay in the tab order behind a zero-height box.
      ...(open ? {} : { 'aria-hidden': 'true', inert: true }),
      style: {
        ...customProperties({
          '--mullion-collapse-duration': duration === undefined ? undefined : `${duration}ms`,
        }),
        ...style,
      },
      children: <div className="mullion-collapse-inner">{children}</div>,
    },
    render,
  );
}

/**
 * `ScrollArea`: a scroller that draws its own thin bars, on Base UI's
 * parts, which do the measuring and the dragging.
 *
 * One component replaces Mantine's two. Mantine's plain `ScrollArea` sized its
 * viewport at `height: 100%`, which a `max-height` on the root cannot resolve,
 * so a list given only a maximum height was clipped instead of scrolled
 * (measured on the builder's history list: 430px of entries in a 300px box,
 * nothing to scroll). Here the root is a flex column and the viewport shrinks
 * into it, so a fixed height, a flex share and a maximum height all scroll, and
 * `ScrollArea.Autosize` is the same component.
 *
 * Every state the sheet draws is a data attribute: `data-type` says when the
 * bars show, and Base UI marks hovering, scrolling and overflow on the parts.
 */

/** When the bars show: on hover, while scrolling, whenever the content overflows, always, or never. */
export type UiScrollbarType = 'hover' | 'scroll' | 'auto' | 'always' | 'never';

export interface ScrollAreaProps extends UiAttributes<HTMLDivElement> {
  className?: string | undefined;
  style?: UiStyle | undefined;
  children?: ReactNode;
  /**
   * `auto` by default: a bar shows whenever there is more, since one shown only under the
   * pointer hid that a list had more (designer, 2026-11-03). Mantine's default was `hover`.
   */
  type?: UiScrollbarType | undefined;
  /** The axes that scroll. An axis left out clips. */
  scrollbars?: 'x' | 'y' | 'xy' | undefined;
  /** Pad the content by the bar's width while it overflows, so a bar never covers it. */
  offsetScrollbars?: boolean | 'x' | 'y' | undefined;
  /** The bar's width, thumb and gutter together. A number is sixteenths of a design rem. */
  scrollbarSize?: number | string | undefined;
}

function Scrollbar({ orientation, keepMounted }: { orientation: 'vertical' | 'horizontal'; keepMounted: boolean }) {
  return (
    <BaseScrollArea.Scrollbar orientation={orientation} keepMounted={keepMounted} className="mullion-scroll-area-scrollbar">
      <BaseScrollArea.Thumb className="mullion-scroll-area-thumb" />
    </BaseScrollArea.Scrollbar>
  );
}

function ScrollAreaRoot({
  className,
  style,
  children,
  type = 'auto',
  scrollbars = 'xy',
  offsetScrollbars,
  scrollbarSize,
  ...rest
}: ScrollAreaProps) {
  const x = scrollbars !== 'y';
  const y = scrollbars !== 'x';
  const offset = offsetScrollbars === true ? 'xy' : offsetScrollbars || undefined;
  const keepMounted = type === 'always';
  const size = typeof scrollbarSize === 'number' ? uiRem(scrollbarSize / 16) : scrollbarSize;
  return (
    <BaseScrollArea.Root
      {...rest}
      className={cx('mullion-scroll-area', className)}
      data-type={type}
      data-scrollbars={scrollbars}
      {...(offset ? { 'data-offset-scrollbars': offset } : {})}
      style={{ ...customProperties({ '--mullion-scrollbar-size': size }), ...style }}
    >
      <BaseScrollArea.Viewport
        className="mullion-scroll-area-viewport"
        // Base UI sets `overflow: scroll` inline; an axis left out must clip rather than scroll.
        {...(x && y ? {} : { style: x ? { overflowY: 'hidden' } : { overflowX: 'hidden' } })}
        // A root the consumer made a tab stop is the area's only one, as on Mantine; Base UI
        // would otherwise make an overflowing viewport a second.
        {...(rest.tabIndex !== undefined ? { tabIndex: -1 } : {})}
      >
        <BaseScrollArea.Content
          className="mullion-scroll-area-content"
          // Base UI sizes the content to fit what it holds. Across an axis that clips, a wide
          // table would be cut off, so the content takes the viewport's width and the table scrolls itself.
          {...(x ? {} : { style: { minWidth: 0 } })}
        >
          {children}
        </BaseScrollArea.Content>
      </BaseScrollArea.Viewport>
      {type !== 'never' && y && <Scrollbar orientation="vertical" keepMounted={keepMounted} />}
      {type !== 'never' && x && <Scrollbar orientation="horizontal" keepMounted={keepMounted} />}
      {type !== 'never' && x && y && <BaseScrollArea.Corner className="mullion-scroll-area-corner" />}
    </BaseScrollArea.Root>
  );
}

/** Mantine's `ScrollArea.Autosize` is the same scroller here: a maximum height scrolls on either. */
export const ScrollArea = Object.assign(ScrollAreaRoot, { Autosize: ScrollAreaRoot });
