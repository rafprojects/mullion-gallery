/**
 * Typography primitives (P79-C): `Text`, `Title`, `Anchor` and `Kbd`.
 *
 * `Text` is the most-used component in the codebase (418 call sites in 92
 * files) and the props here are the ones those sites actually spell: `size`,
 * a colour role, a weight, alignment, truncation and a line clamp. The colour
 * role is a `data-mullion-tone` attribute the sheet resolves to a token, so the 233
 * `c="dimmed"` sites become `tone="muted"` and the value stops being a colour
 * name that only one palette understands.
 *
 * The type scale comes from the theme: P79-C made the engine emit
 * `--mullion-font-size-*` and `--mullion-heading-*`, which every theme JSON
 * has carried since the engine was written and only the Mantine adapter could
 * read.
 */

import type { ReactNode } from 'react';
import { renderElement, cx, focusable, type UiAttributes, type UiElementProps, type UiTone } from './element';
import { customProperties, fontSizeValue, type UiFontSize } from './scale';
import { isRoleTone, resolveRoleGlyph } from './roleGlyph';

type TextAlign = 'left' | 'center' | 'right' | 'justify' | 'start' | 'end';

const SIZE_STEPS: readonly string[] = ['xs', 'sm', 'md', 'lg', 'xl'];

export interface TextProps extends UiElementProps, UiAttributes<HTMLParagraphElement> {
  size?: UiFontSize | undefined;
  tone?: UiTone | undefined;
  /** 400 to 700, or any CSS `font-weight` value. */
  weight?: number | string | undefined;
  align?: TextAlign | undefined;
  transform?: 'uppercase' | 'lowercase' | 'capitalize' | 'none' | undefined;
  /** One line, ellipsised. */
  truncate?: boolean | undefined;
  /** Ellipsise after this many lines. */
  lineClamp?: number | undefined;
  italic?: boolean | undefined;
  /** Read the theme's monospace family instead of its body family. */
  font?: 'body' | 'mono' | undefined;
  /** Render a `<span>` rather than a `<p>`. */
  span?: boolean | undefined;
  /** Lead with the tone's role glyph, for a status said in words (rule 5). Opt-in, so no existing text changes. */
  glyph?: boolean | undefined;
  children?: ReactNode;
}

export function Text({
  className,
  style,
  render,
  children,
  size,
  tone,
  weight,
  align,
  transform,
  truncate,
  lineClamp,
  italic,
  font,
  span,
  glyph,
  ...rest
}: TextProps) {
  const lead = glyph && isRoleTone(tone) ? <span className="mullion-text-glyph">{resolveRoleGlyph(tone, undefined)}</span> : null;
  return renderElement(
    span ? 'span' : 'p',
    {
      ...rest,
      className: cx('mullion-text', className),
      ...(tone ? { 'data-mullion-tone': tone } : {}),
      ...(font === 'mono' ? { 'data-font': 'mono' } : {}),
      ...(italic ? { 'data-italic': '' } : {}),
      ...(truncate ? { 'data-truncate': '' } : {}),
      ...(lineClamp !== undefined ? { 'data-clamp': '' } : {}),
      style: {
        ...customProperties({
          '--mullion-font-size': fontSizeValue(size),
          // [P81-A] A size step brings its own line height, as Mantine's does;
          // any other size leaves it to the nearest ancestor Text, or md.
          '--mullion-line-height': typeof size === 'string' && SIZE_STEPS.includes(size) ? `var(--mullion-line-height-${size})` : undefined,
          '--mullion-font-weight': weight,
          '--mullion-text-align': align,
          '--mullion-text-transform': transform,
          '--mullion-line-clamp': lineClamp,
        }),
        ...style,
      },
      children: lead ? (
        <>
          {lead}
          {children}
        </>
      ) : (
        children
      ),
    },
    render,
  );
}

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface TitleProps extends UiElementProps, UiAttributes<HTMLHeadingElement> {
  /** The heading level, which sets both the tag and the default size. */
  order?: HeadingLevel | undefined;
  /** Paint a different level than the tag, for a heading that must sit lower in the outline than it looks. */
  size?: HeadingLevel | undefined;
  tone?: UiTone | undefined;
  align?: TextAlign | undefined;
  children?: ReactNode;
}

export function Title({
  className,
  style,
  render,
  children,
  order = 1,
  size,
  tone,
  align,
  ...rest
}: TitleProps) {
  const level = size ?? order;
  return renderElement(
    `h${order}`,
    {
      ...rest,
      className: cx('mullion-title', className),
      'data-level': String(level),
      ...(tone ? { 'data-mullion-tone': tone } : {}),
      style: { ...customProperties({ '--mullion-text-align': align }), ...style },
      children,
    },
    render,
  );
}

/** A link's own attributes too: a click handler, a test id (P81-A). */
export interface AnchorProps extends UiElementProps, Omit<UiAttributes<HTMLAnchorElement>, 'href' | 'target' | 'rel'> {
  href?: string | undefined;
  target?: string | undefined;
  rel?: string | undefined;
  size?: UiFontSize | undefined;
  tone?: UiTone | undefined;
  /** Show the underline only on hover and focus. */
  underline?: 'always' | 'hover' | 'never' | undefined;
  children?: ReactNode;
}

export function Anchor({
  className,
  style,
  render,
  children,
  size,
  tone,
  underline = 'hover',
  ...rest
}: AnchorProps) {
  return renderElement(
    'a',
    {
      ...rest,
      ...focusable,
      className: cx('mullion-anchor', className),
      'data-underline': underline,
      ...(tone ? { 'data-mullion-tone': tone } : {}),
      style: { ...customProperties({ '--mullion-font-size': fontSizeValue(size) }), ...style },
      children,
    },
    render,
  );
}

export interface KbdProps extends UiElementProps {
  children?: ReactNode;
}

export function Kbd({ className, style, render, children, ...rest }: KbdProps) {
  return renderElement(
    'kbd',
    { ...rest, className: cx('mullion-kbd', className), ...(style ? { style } : {}), children },
    render,
  );
}
