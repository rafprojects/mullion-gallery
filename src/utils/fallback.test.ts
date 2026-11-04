/**
 * The gallery's "no image" fallback (P81-B; the carried row "The gallery's fallback image"). It was a grey gradient with
 * "Mullion" in Arial, the same on every theme, and printed the product's name on the site owner's page. It is now the
 * brand placeholder the designer delivered (`mullion-brand-assets`, `placeholder/`, 2026-10-02), in each theme's
 * `border` on `surface`, with no name (designer, 2026-11-04).
 */
import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { MullionProvider, getThemeEntry } from '@/ui';
import { fallbackImageSrc, isFallbackImageSrc, useFallbackImageSrc, withFallbackImages } from './fallback';
import type { Campaign } from '@/types';

const decode = (src: string) => decodeURIComponent(src.replace(/^data:image\/svg\+xml;utf8,/, ''));

describe('fallbackImageSrc', () => {
  it('draws the brand placeholder in the colours given, and no name', () => {
    const svg = decode(fallbackImageSrc({ surface: '#f7fafb', border: '#cddadb' }));
    expect(svg).toContain('viewBox="0 0 400 300"');
    expect(svg).toContain('<rect width="400" height="300" fill="#f7fafb"/>');
    expect(svg).toContain('translate(152,102) scale(0.375)');
    expect(svg.match(/<rect /g)).toHaveLength(4);
    expect(svg).toContain('fill="#cddadb"');
    // No drawn text at all: the old one printed "Mullion". The marker attribute is not drawn.
    expect(svg).not.toMatch(/<text|>[^<]*mullion/i);
  });
});

describe('useFallbackImageSrc', () => {
  it('takes the colours of the theme it is drawn in', () => {
    const wrapper = (theme: string) => ({ children }: { children: ReactNode }) =>
      createElement(MullionProvider, { theme, scope: 'document' } as never, children);
    for (const theme of ['default-light', 'default-dark']) {
      const { result } = renderHook(() => useFallbackImageSrc(), { wrapper: wrapper(theme) });
      const { surface, border } = getThemeEntry(theme).resolved;
      const svg = decode(result.current);
      expect(svg, theme).toContain(`fill="${surface}"`);
      expect(svg, theme).toContain(`fill="${border}"`);
    }
  });
});

describe('isFallbackImageSrc', () => {
  // The campaign editor must not save the placeholder as a real cover, whatever theme drew it.
  it('knows the placeholder in any theme, and nothing else', () => {
    expect(isFallbackImageSrc(fallbackImageSrc({ surface: '#000000', border: '#333333' }))).toBe(true);
    expect(isFallbackImageSrc(fallbackImageSrc(getThemeEntry('default-light').resolved))).toBe(true);
    expect(isFallbackImageSrc('https://example.com/cover.jpg')).toBe(false);
    expect(isFallbackImageSrc('data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22x%22%3E%3C%2Fsvg%3E')).toBe(false);
    expect(isFallbackImageSrc('')).toBe(false);
    expect(isFallbackImageSrc(undefined)).toBe(false);
  });
});

describe('withFallbackImages', () => {
  const src = fallbackImageSrc({ surface: '#111111', border: '#222222' });
  const campaign = (over: Partial<Campaign>) => ({
    id: '1', title: 'Harbour', thumbnail: '', coverImage: '', images: [], videos: [], ...over,
  }) as unknown as Campaign;

  it('fills a campaign with no image, and its videos with no thumbnail', () => {
    const filled = withFallbackImages(campaign({ videos: [{ id: 'v', type: 'video', url: 'v.mp4', thumbnail: '' } as never] }), src);
    expect(filled.thumbnail).toBe(src);
    expect(filled.coverImage).toBe(src);
    expect(filled.videos[0]!.thumbnail).toBe(src);
  });

  it('keeps every image it has, and the campaign itself when nothing is missing', () => {
    const whole = campaign({ thumbnail: 't.jpg', coverImage: 'c.jpg', images: [{ id: 'i', type: 'image', url: 'i.jpg', thumbnail: 'i-t.jpg' } as never] });
    expect(withFallbackImages(whole, src)).toBe(whole);
  });
});
