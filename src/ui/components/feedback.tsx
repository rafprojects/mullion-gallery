/**
 * Feedback primitives (P79-C): `Alert`, `Badge`, `Loader` and `Skeleton`, and
 * `Progress` (P81-A).
 *
 * All of them take a `tone` rather than a colour name. The 52 `Badge color="blue"`
 * and the `Alert color="red"` sites in the codebase name a Mantine palette
 * entry, which is a colour a theme cannot redirect; a tone resolves through
 * the theme's semantic tokens instead, so a theme that wants a different red
 * for errors gets one everywhere at once.
 */

import type { ReactNode } from 'react';
import { Progress as BaseProgress } from '@base-ui/react/progress';
import { renderElement, cx, type UiAttributes, type UiElementProps, type UiStyle, type UiTone } from './element';
// A cycle with ./control (which imports Loader from here), safe because both
// are read only at render time, never while the modules evaluate.
import { CloseButton } from './control';
import { resolveRoleGlyph } from './roleGlyph';
import { uiRem } from '../styles/rootScale';
import {
  customProperties,
  splitPadding,
  radiusValue,
  type UiPaddingProps,
  type UiRadius,
  type UiScaleStep,
} from './scale';

export type UiSurfaceVariant = 'filled' | 'light' | 'outline';

export interface AlertProps extends UiElementProps, UiPaddingProps, Omit<UiAttributes<HTMLDivElement>, 'title'> {
  title?: ReactNode;
  /**
   * The leading icon. Omitted, a status tone supplies its role glyph; pass
   * `false` to decline it. See `./roleGlyph.tsx` for why the default is the
   * signal rather than an option.
   */
  icon?: ReactNode | false;
  tone?: UiTone | undefined;
  variant?: UiSurfaceVariant | undefined;
  /** Shows a close button that calls this. Mantine's `onClose`, which one call site uses. */
  onClose?: (() => void) | undefined;
  /** The close button's accessible name; the framework has no strings of its own, so pass a translated one. */
  closeLabel?: string | undefined;
  children?: ReactNode;
}

export function Alert({
  className,
  style,
  render,
  children,
  title,
  icon,
  tone = 'info',
  variant = 'light',
  onClose,
  closeLabel,
  ...props
}: AlertProps) {
  const [pad, rest] = splitPadding(props);
  const glyph = resolveRoleGlyph(tone, icon);
  return renderElement(
    'div',
    {
      // [P81-A] A default, not an override: an alert that asks for `status`
      // is a polite announcement and must stay one.
      role: 'alert',
      ...rest,
      className: cx('mullion-alert', className),
      'data-mullion-tone': tone,
      'data-variant': variant,
      style: { ...customProperties(pad), ...style },
      children: (
        <>
          {glyph ? <span className="mullion-alert-icon">{glyph}</span> : null}
          <div className="mullion-alert-body">
            {title ? <div className="mullion-alert-title">{title}</div> : null}
            {children}
          </div>
          {onClose ? (
            <CloseButton className="mullion-alert-close" variant="subtle" size="sm" aria-label={closeLabel} onClick={onClose} />
          ) : null}
        </>
      ),
    },
    render,
  );
}

export interface BadgeProps extends UiElementProps, UiAttributes<HTMLSpanElement> {
  size?: UiScaleStep | undefined;
  /**
   * The leading icon. Omitted, a status tone supplies its role glyph; pass
   * `false` to decline it.
   *
   * The slot is new in P80-A and it is the point of the change: a `Badge`
   * had no icon at all, which is why `tone="success"` reading "Tier 2" was a
   * legal call conveying its meaning by colour alone. On the light palette
   * under protanopia that badge is the same colour as a warning one.
   */
  icon?: ReactNode | false;
  tone?: UiTone | undefined;
  variant?: UiSurfaceVariant | undefined;
  radius?: UiRadius | undefined;
  children?: ReactNode;
}

export function Badge({
  className,
  style,
  render,
  children,
  size = 'sm',
  icon,
  tone = 'primary',
  variant = 'light',
  radius,
  ...rest
}: BadgeProps) {
  const glyph = resolveRoleGlyph(tone, icon);
  return renderElement(
    'span',
    {
      ...rest,
      className: cx('mullion-badge', className),
      'data-mullion-tone': tone,
      'data-variant': variant,
      'data-size': size,
      style: { ...customProperties({ '--mullion-radius': radiusValue(radius) }), ...style },
      children: glyph ? (
        <>
          <span className="mullion-badge-icon">{glyph}</span>
          {children}
        </>
      ) : (
        children
      ),
    },
    render,
  );
}

export interface LoaderProps extends UiElementProps, UiAttributes<HTMLSpanElement> {
  size?: UiScaleStep | number | string | undefined;
  tone?: UiTone | undefined;
  /** The accessible name. Omit it only where a visible label already says the same thing. */
  label?: string | undefined;
}

/**
 * A spinner drawn with a border and one keyframe, so nothing loads an SVG and
 * nothing measures. Under `prefers-reduced-motion: reduce` it turns more
 * slowly rather than stopping, since a still loader reads as frozen.
 */
export function Loader({ className, style, render, size = 'md', tone, label, ...rest }: LoaderProps) {
  const diameter = typeof size === 'number' ? `${size}px` : undefined;
  return renderElement(
    'span',
    {
      ...rest,
      className: cx('mullion-loader', className),
      role: 'status',
      ...(label ? { 'aria-label': label } : {}),
      ...(tone ? { 'data-mullion-tone': tone } : {}),
      ...(diameter === undefined && typeof size === 'string' ? { 'data-size': size } : {}),
      style: { ...customProperties({ '--mullion-loader-size': diameter }), ...style },
    },
    render,
  );
}

export interface ProgressProps extends Omit<UiAttributes<HTMLDivElement>, 'aria-valuenow'> {
  className?: string | undefined;
  style?: UiStyle | undefined;
  /** Percent, 0 to 100. */
  value: number;
  size?: UiScaleStep | number | string | undefined;
  tone?: UiTone | undefined;
  radius?: UiRadius | undefined;
  /** Diagonal stripes across the filled part. */
  striped?: boolean | undefined;
  /** Moves the stripes while work is under way; implies `striped`. */
  animated?: boolean | undefined;
  /** The accessible name, where nothing on screen names the bar through `aria-labelledby`. */
  label?: string | undefined;
}

/**
 * A determinate bar on Base UI's `Progress`, which reports the value as a
 * `progressbar`, with its percentage written beside it: on default-dark the
 * fill's end is 2.69:1 against its track, so the number carries the value. The
 * stripes move on the duration token, so reduced motion stops them; the
 * filled part still grows, which is the progress itself.
 */
export function Progress({
  className,
  style,
  value,
  size = 'md',
  tone,
  radius,
  striped,
  animated,
  label,
  ...rest
}: ProgressProps) {
  const height = typeof size === 'number' ? uiRem(size / 16) : undefined;
  return (
    <BaseProgress.Root
      {...rest}
      value={value}
      className={cx('mullion-progress', className)}
      {...(label ? { 'aria-label': label } : {})}
      {...(tone ? { 'data-mullion-tone': tone } : {})}
      {...(height === undefined ? { 'data-size': size } : {})}
      {...(striped || animated ? { 'data-striped': '' } : {})}
      {...(animated ? { 'data-animated': '' } : {})}
      style={{
        ...customProperties({ '--mullion-progress-size': height, '--mullion-radius': radiusValue(radius) }),
        ...style,
      }}
    >
      <BaseProgress.Track className="mullion-progress-track">
        <BaseProgress.Indicator className="mullion-progress-indicator" />
      </BaseProgress.Track>
      {/* The number is the value; the fill is its picture (designer, 2026-11-03). The bar reports it already. */}
      <BaseProgress.Value className="mullion-progress-value" aria-hidden />
    </BaseProgress.Root>
  );
}

export interface SkeletonProps extends UiElementProps, UiAttributes<HTMLDivElement> {
  width?: number | string | undefined;
  height?: number | string | undefined;
  radius?: UiRadius | undefined;
  circle?: boolean | undefined;
  /** When false the skeleton renders its children instead of the placeholder. */
  visible?: boolean | undefined;
  children?: ReactNode;
}

const length = (value: number | string | undefined): string | undefined =>
  typeof value === 'number' ? `${value}px` : value;

export function Skeleton({
  className,
  style,
  render,
  children,
  width,
  height,
  radius,
  circle,
  visible = true,
  ...rest
}: SkeletonProps) {
  if (!visible) return <>{children}</>;
  return renderElement(
    'div',
    {
      ...rest,
      className: cx('mullion-skeleton', className),
      'aria-hidden': 'true',
      ...(circle ? { 'data-circle': '' } : {}),
      style: {
        ...customProperties({
          '--mullion-skeleton-width': length(width),
          '--mullion-skeleton-height': length(height),
          '--mullion-radius': radiusValue(radius),
        }),
        ...style,
      },
      children,
    },
    render,
  );
}
