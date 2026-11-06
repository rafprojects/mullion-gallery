import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@/test/test-utils';
import { SpaceAssetLibrary } from './SpaceAssetLibrary';

const asset = (id: string, name: string) => ({ id, url: `https://example.com/${id}.png`, name, isUniversal: false, tags: [], uploadedAt: '2026-01-01' });

describe('SpaceAssetLibrary', () => {
  // [P81-B] A checked tile is marked as a checked chip is, in the theme's primary stroke, with the checkbox's own
  // fill on its mark; an unchecked one is edged in the theme's border. Mantine's blue and grey were neither.
  it('marks a chosen asset in the theme primary and leaves the rest on the border', () => {
    render(<SpaceAssetLibrary assets={[asset('a', 'Wave'), asset('b', 'Sun')]} associatedIds={['a']} onToggle={vi.fn()} onBulkToggle={vi.fn()} />);
    const on = screen.getByRole('checkbox', { name: 'Wave' });
    const off = screen.getByRole('checkbox', { name: 'Sun' });
    expect(on.getAttribute('style')).toContain('var(--mullion-color-primary-stroke)');
    expect(off.getAttribute('style')).toContain('var(--mullion-color-border)');
    expect(on.outerHTML).not.toContain('--mantine-color');
    expect(on.outerHTML).toContain('var(--mullion-color-primary)');
  });
});
