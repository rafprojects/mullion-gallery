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
  fontSize: string;
  fontWeight: string;
  fontStyle: string;
  textTransform: string;
  textDecoration: string;
  lineHeight: string;
  letterSpacing: string;
  wordSpacing: string;
  color: string;
}

/** How many of an override's fields are set: a section's "N set". */
export function countSet(override: TypographyOverride, keys?: readonly (keyof TypographyOverride)[]): number {
  return (keys ?? (Object.keys(override) as (keyof TypographyOverride)[])).filter((key) => {
    const v = override[key];
    return v !== undefined && v !== '' && v !== null;
  }).length;
}

const round = (n: number, places: number) => Math.round(n * 10 ** places) / 10 ** places;
/** A length in px, or a bare 0, whose unit says nothing and would contradict the field's own. */
const length = (n: number, places: number) => (round(n, places) === 0 ? '0' : `${round(n, places)}px`);

/** An element's computed style, as its empty fields show it. */
export function readInherited(cs: CSSStyleDeclaration): InheritedTypography {
  const size = parseFloat(cs.fontSize);
  const lineHeight = parseFloat(cs.lineHeight);
  return {
    fontFamily: (cs.fontFamily.split(',')[0] ?? '').trim().replace(/^["']|["']$/g, ''),
    fontSize: Number.isFinite(size) ? `${round(size, 1)}px` : cs.fontSize,
    fontWeight: cs.fontWeight,
    fontStyle: cs.fontStyle,
    textTransform: cs.textTransform,
    textDecoration: cs.textDecorationLine || 'none',
    // A line height is shown as the ratio the field takes, so a theme's 22.4px on 16px reads 1.4.
    lineHeight: Number.isFinite(lineHeight) && size > 0 ? String(round(lineHeight / size, 2)) : cs.lineHeight,
    // "normal" is no value the field takes; the spacing it stands for is 0 (designer, 2026-11-03).
    letterSpacing: length(parseFloat(cs.letterSpacing) || 0, 2),
    wordSpacing: length(parseFloat(cs.wordSpacing) || 0, 2),
    color: cs.color,
  };
}

/** Whether two readings agree, so an unchanged one does not render again. */
export function sameInherited(a: InheritedTypography | undefined, b: InheritedTypography): boolean {
  return a !== undefined && (Object.keys(b) as (keyof InheritedTypography)[]).every((key) => a[key] === b[key]);
}

/** One element's inherited values, for a host that holds a `TypographyInheritedProbe` (a gear popover). */
export function useInheritedTypography(): [InheritedTypography | undefined, (elementId: string, values: InheritedTypography) => void] {
  const [inherited, setInherited] = useState<InheritedTypography>();
  const onInherited = useCallback((_elementId: string, values: InheritedTypography) => {
    setInherited((prev) => (sameInherited(prev, values) ? prev : values));
  }, []);
  return [inherited, onInherited];
}

