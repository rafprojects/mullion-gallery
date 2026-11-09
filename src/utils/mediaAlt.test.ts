/**
 * [P81-E] The user's decision, 2026-11-08: an image has alt text of its own, read before its caption and title.
 */
import { describe, expect, it } from 'vitest';
import { mediaAlt } from './mediaAlt';

describe('mediaAlt', () => {
  it('reads the alt text first, then the caption, then the title', () => {
    expect(mediaAlt({ alt: 'A heron on a post', caption: 'Dawn', title: 'IMG_0412' })).toBe('A heron on a post');
    expect(mediaAlt({ caption: 'Dawn', title: 'IMG_0412' })).toBe('Dawn');
    expect(mediaAlt({ title: 'IMG_0412' })).toBe('IMG_0412');
  });

  it('passes over an empty or blank field, and answers the fallback only for an item with no words', () => {
    expect(mediaAlt({ alt: '   ', caption: '', title: 'Harbour' })).toBe('Harbour');
    expect(mediaAlt({ alt: '  A heron  ' })).toBe('A heron');
    expect(mediaAlt({}, 'Campaign image')).toBe('Campaign image');
    expect(mediaAlt({})).toBe('');
  });
});
