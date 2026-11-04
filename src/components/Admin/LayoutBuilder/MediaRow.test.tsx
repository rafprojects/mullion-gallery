/**
 * The slot's Media row (P81-B; designer, 2026-11-04, `designer-answers-builder-properties-2026-11-04.md` §3): what a
 * slot holds, at the top of its Image section, with Replace or Choose.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@/test/test-utils';
import { MediaRow } from './MediaRow';

const row = () => screen.getByRole('group', { name: 'Media' });

describe('MediaRow (P81-B)', () => {
  it('shows a file as a 24px thumbnail and its name, with Replace', () => {
    render(<MediaRow aria-label="Media" state={{ kind: 'file', name: 'Pier at dusk', thumbnail: 'https://example.com/pier-t.jpg' }} onChoose={vi.fn()} />);
    const img = row().querySelector('img')!;
    expect(img.style.getPropertyValue('--mullion-image-width')).toBe('24px');
    expect(within(row()).getByText('Pier at dusk')).toBeInTheDocument();
    expect(within(row()).getByRole('button', { name: 'Replace' })).toBeInTheDocument();
  });

  it('shows a missing file with the warning glyph and "not found" in the warning ink', () => {
    render(<MediaRow aria-label="Media" state={{ kind: 'missing', name: 'Pier at dusk' }} onChoose={vi.fn()} />);
    expect(within(row()).getByRole('img', { name: 'File not found' })).toBeInTheDocument();
    expect(row()).toHaveTextContent('Pier at dusk: not found');
    expect(within(row()).getByText('not found')).toHaveStyle({ color: 'var(--mullion-warning-text)' });
    expect(row().querySelector('img')).toBeNull();
    expect(within(row()).getByRole('button', { name: 'Replace' })).toBeInTheDocument();
  });

  it('shows automatic order in the muted ink, with Choose', () => {
    render(<MediaRow aria-label="Media" state={{ kind: 'auto' }} onChoose={vi.fn()} />);
    expect(within(row()).getByText('Automatic: next in order')).toHaveAttribute('data-mullion-tone', 'muted');
    expect(within(row()).getByRole('button', { name: 'Choose' })).toBeInTheDocument();
  });

  it('shows an empty slot as "None" in the muted ink, with Choose', () => {
    render(<MediaRow aria-label="Media" state={{ kind: 'none' }} onChoose={vi.fn()} />);
    expect(within(row()).getByText('None')).toHaveAttribute('data-mullion-tone', 'muted');
    expect(within(row()).getByRole('button', { name: 'Choose' })).toBeInTheDocument();
  });

  it('hands its button to onChoose, so focus can come back to it', () => {
    const onChoose = vi.fn();
    render(<MediaRow aria-label="Media" state={{ kind: 'auto' }} onChoose={onChoose} />);
    const button = within(row()).getByRole('button', { name: 'Choose' });
    fireEvent.click(button);
    expect(onChoose).toHaveBeenCalledWith(button);
  });

  it('draws its button neutral', () => {
    render(<MediaRow aria-label="Media" state={{ kind: 'none' }} onChoose={vi.fn()} />);
    expect(within(row()).getByRole('button', { name: 'Choose' })).not.toHaveAttribute('data-variant', 'filled');
  });
});
