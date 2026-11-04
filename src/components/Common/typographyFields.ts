/**
 * The Typography editor's plain helpers (P81-B), apart from its components so
 * fast refresh can keep them: how many fields an override sets, and what an
 * element shows with none set, read from its computed style.
 */

import { useCallback, useState } from 'react';
import type { TypographyOverride } from '@/types';

/** What an element shows with nothing set, as measured from its theme: each field's placeholder (P81-B). */
export interface InheritedTypography {
  fontFamily: string;
  /** In px, as are the lengths below; a field shows each in the unit its slot shows. */
  fontSize: number;
  fontWeight: string;
  fontStyle: string;
  textTransform: string;
  textDecoration: string;
  lineHeight: string;
  letterSpacing: number;
  wordSpacing: number;
  /** What em and % measure a font size against. */
  parentFontSize: number;
  /** What rem measures against, however deep the element's shadow root. */
  rootFontSize: number;
  color: string;
}

/** The px that one of each unit stands for: `em` (and % of it), and `rem`. */
export interface UnitBasis {
  em: number;
  rem: number;
}

/** How many of an override's fields are set: a section's "N set". */
export function countSet(override: TypographyOverride, keys?: readonly (keyof TypographyOverride)[]): number {
  return (keys ?? (Object.keys(override) as (keyof TypographyOverride)[])).filter((key) => {
    const v = override[key];
    return v !== undefined && v !== '' && v !== null;
  }).length;
}

const round = (n: number, places: number) => Math.round(n * 10 ** places) / 10 ** places;

/**
 * An element's computed style, as its empty fields show it, with its parent's and the root's for the units that
 * measure against them. Without them, both read as the element's own size.
 */
export function readInherited(cs: CSSStyleDeclaration, parent?: CSSStyleDeclaration, root?: CSSStyleDeclaration): InheritedTypography {
  const size = parseFloat(cs.fontSize);
  const lineHeight = parseFloat(cs.lineHeight);
  return {
    fontFamily: (cs.fontFamily.split(',')[0] ?? '').trim().replace(/^["']|["']$/g, ''),
    fontSize: size,
    fontWeight: cs.fontWeight,
    fontStyle: cs.fontStyle,
    textTransform: cs.textTransform,
    textDecoration: cs.textDecorationLine || 'none',
    // A line height is shown as the ratio the field takes, so a theme's 22.4px on 16px reads 1.4.
    lineHeight: Number.isFinite(lineHeight) && size > 0 ? String(round(lineHeight / size, 2)) : cs.lineHeight,
    // "normal" is no value the field takes; the spacing it stands for is 0 (designer, 2026-11-03).
    letterSpacing: parseFloat(cs.letterSpacing) || 0,
    wordSpacing: parseFloat(cs.wordSpacing) || 0,
    parentFontSize: parent ? parseFloat(parent.fontSize) : size,
    rootFontSize: root ? parseFloat(root.fontSize) : size,
    color: cs.color,
  };
}

/** Decimal places a placeholder keeps in each unit; em and rem take three, as 0.03125em reads 0.031. */
const PLACES: Record<string, number> = { px: 2, '%': 1 };

/**
 * A length in px, in the unit a field's slot shows and without it, since the slot says it (designer, 2026-11-03):
 * the badges' 0.24px at 12px reads 0.02 in em. A unit with no basis to measure against gives nothing.
 */
export function inUnit(px: number, unit: string, basis: UnitBasis): string | undefined {
  const per: Record<string, number> = { px: 1, em: basis.em, '%': basis.em / 100, rem: basis.rem };
  const n = px / (per[unit] ?? Number.NaN);
  return Number.isFinite(n) ? String(round(n, PLACES[unit] ?? 3)) : undefined;
}

/** Whether two readings agree, so an unchanged one does not render again; NaN, a length it could not read, agrees. */
export function sameInherited(a: InheritedTypography | undefined, b: InheritedTypography): boolean {
  return a !== undefined && (Object.keys(b) as (keyof InheritedTypography)[]).every((key) => Object.is(a[key], b[key]));
}

/** One element's inherited values, for a host that holds a `TypographyInheritedProbe` (a gear popover). */
export function useInheritedTypography(): [InheritedTypography | undefined, (elementId: string, values: InheritedTypography) => void] {
  const [inherited, setInherited] = useState<InheritedTypography>();
  const onInherited = useCallback((_elementId: string, values: InheritedTypography) => {
    setInherited((prev) => (sameInherited(prev, values) ? prev : values));
  }, []);
  return [inherited, onInherited];
}

