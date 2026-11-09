import type { MediaItem } from '@/types';

/**
 * [P81-E] An image's text alternative: its own alt text, then its caption, then its title. Each is trimmed and an
 * empty one falls through, so `fallback` answers only for an item with no words at all.
 */
export function mediaAlt(item: Pick<MediaItem, 'alt' | 'caption' | 'title'>, fallback = ''): string {
  for (const text of [item.alt, item.caption, item.title]) {
    const trimmed = text?.trim();
    if (trimmed) return trimmed;
  }
  return fallback;
}
