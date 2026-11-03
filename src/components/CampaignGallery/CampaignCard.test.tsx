import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@/test/test-utils';
import { CampaignCard } from './CampaignCard';
import { DEFAULT_GALLERY_BEHAVIOR_SETTINGS, type Campaign, type GalleryBehaviorSettings } from '@/types';

const campaign: Campaign = {
  id: '1',
  companyId: 'acme',
  company: { id: 'acme', name: 'Acme', logo: 'AC', brandColor: '#123456' },
  title: 'Harbour Walk',
  description: 'Boats at dusk',
  thumbnail: 'https://example.com/thumb.jpg',
  coverImage: 'https://example.com/cover.jpg',
  videos: [],
  images: [],
  tags: [],
  status: 'active',
  visibility: 'public',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
};

const red = 'rgb(255, 0, 0)';

// [P81-B] Four of the card's elements were offered in Settings > Typography since P21-I and never applied: a
// user could set them and see nothing change (found in the Settings follow-up, 2026-11-03).
describe('CampaignCard typography', () => {
  it('applies the description and media counts overrides', () => {
    const settings: GalleryBehaviorSettings = {
      ...DEFAULT_GALLERY_BEHAVIOR_SETTINGS,
      typographyOverrides: { cardDescription: { color: red }, cardMediaCounts: { color: red } },
    };
    render(<CampaignCard campaign={campaign} hasAccess onClick={vi.fn()} settings={settings} />);
    const colour = (text: string | RegExp) => getComputedStyle(screen.getByText(text)).color;
    expect(colour('Boats at dusk')).toBe(red);
    expect(colour(/0 videos/)).toBe(red);
    expect(colour(/0 images/)).toBe(red);
  });

  // [P81-B] Designer, 2026-11-03: a colour override applies only on the gallery's own theme. The badges' ink is
  // chosen for their own fill (the brand colour's computed ink, the success role's pairing), so it stays.
  it('keeps each badge\'s own ink, and applies the rest of its override', () => {
    const settings: GalleryBehaviorSettings = {
      ...DEFAULT_GALLERY_BEHAVIOR_SETTINGS,
      typographyOverrides: {
        cardCompanyName: { color: red, fontWeight: 300 },
        accessBadgeText: { color: red, fontWeight: 300 },
      },
    };
    render(<CampaignCard campaign={campaign} hasAccess onClick={vi.fn()} settings={settings} />);
    for (const text of ['Acme', 'Access']) {
      const style = getComputedStyle(screen.getByText(text));
      expect(style.color, text).not.toBe(red);
      expect(style.fontWeight, text).toBe('300');
    }
  });
});
