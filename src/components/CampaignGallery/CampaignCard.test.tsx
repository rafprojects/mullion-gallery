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
  it('applies the description, company name, media counts and access badge overrides', () => {
    const settings: GalleryBehaviorSettings = {
      ...DEFAULT_GALLERY_BEHAVIOR_SETTINGS,
      typographyOverrides: {
        cardDescription: { color: red },
        cardCompanyName: { color: red },
        cardMediaCounts: { color: red },
        accessBadgeText: { color: red },
      },
    };
    render(<CampaignCard campaign={campaign} hasAccess onClick={vi.fn()} settings={settings} />);
    const colour = (text: string | RegExp) => getComputedStyle(screen.getByText(text)).color;
    expect(colour('Boats at dusk')).toBe(red);
    expect(colour('Acme')).toBe(red);
    expect(colour(/0 videos/)).toBe(red);
    expect(colour(/0 images/)).toBe(red);
    expect(colour('Access')).toBe(red);
  });
});
