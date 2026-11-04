/**
 * A gallery tile whose file fails shows the brand placeholder in the gallery's theme (P81-B; the carried row "The
 * gallery's fallback image"). It was a grey gradient with "Mullion" in Arial on every theme.
 */
import { describe, it, expect } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import { MullionProvider, getThemeEntry } from '@/ui';
import { fallbackImageSrc } from '@/utils/fallback';
import { LazyImage } from './LazyImage';

describe('LazyImage', () => {
  it('falls back to the brand placeholder in the theme it is drawn in', () => {
    const { container } = render(
      <MullionProvider theme="default-dark" scope="document">
        <LazyImage src="https://example.com/gone.jpg" alt="Pier" />
      </MullionProvider>,
    );
    const img = container.querySelector('img')!;
    fireEvent.error(img);
    expect(img.getAttribute('src')).toBe(fallbackImageSrc(getThemeEntry('default-dark').resolved));
    expect(img).toHaveAttribute('alt', 'Pier');
  });
});
