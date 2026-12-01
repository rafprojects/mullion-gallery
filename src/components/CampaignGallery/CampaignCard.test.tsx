import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@/test/test-utils';
import { CampaignCard } from './CampaignCard';
import { DEFAULT_GALLERY_BEHAVIOR_SETTINGS, type Campaign, type GalleryBehaviorSettings } from '@/types';
import type { ApiClient } from '@/services/apiClient';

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

/** The product of every inline opacity from `el` up, which is what a locked card used to fade the form by. */
function inlineOpacity(el: Element | null): number {
  let product = 1;
  for (let n = el as HTMLElement | null; n; n = n.parentElement) {
    if (n.style?.opacity) product *= Number(n.style.opacity);
  }
  return product;
}

// [P81-B] Designer, 2026-11-08 (the last colours): an emoji is drawn by the operating system, a different picture on
// every platform in colours no theme reaches, and sits in a translated string. The counts draw the icon set's glyphs.
describe('CampaignCard media counts', () => {
  it('draws the icon set\'s video and image glyphs in the count\'s own ink, with no emoji in the text', () => {
    render(<CampaignCard campaign={campaign} hasAccess onClick={vi.fn()} settings={DEFAULT_GALLERY_BEHAVIOR_SETTINGS} />);
    for (const [text, icon] of [[/0 videos/, 'tabler-icon-video'], [/0 images/, 'tabler-icon-photo']] as const) {
      const chip = screen.getByText(text);
      expect(chip.textContent).toMatch(/^0 (videos|images)$/);
      const glyph = chip.querySelector('svg');
      expect(glyph).toHaveClass(icon);
      expect(glyph).toHaveAttribute('aria-hidden', 'true');
      expect(glyph).toHaveAttribute('stroke', 'currentColor');
    }
  });
});

// [P81-B] Designer, 2026-11-08: Locked Card Opacity fades the card's content, its photo, title and text, and nothing
// a visitor acts on. The whole card was faded, so the request form measured 2.06:1 on default-light.
describe('CampaignCard locked', () => {
  const settings: GalleryBehaviorSettings = { ...DEFAULT_GALLERY_BEHAVIOR_SETTINGS, cardLockedOpacity: 0.4 };
  const apiClient = { submitAccessRequest: vi.fn() } as unknown as ApiClient;
  const locked: Campaign = { ...campaign, tags: ['harbour'] };

  // Designer, 2026-11-08 (the locked-card answer): opacity is for the imagery and marks only. Text drawn at partial
  // opacity is a composite, and the title measured 3.27:1 on default-light, so the card's words take muted inks.
  it('fades the photo, the company badge and the brand edge, and keeps the form at full strength', () => {
    render(<CampaignCard campaign={locked} hasAccess={false} settings={settings} apiClient={apiClient} />);
    const form = screen.getByRole('button', { name: /request access/i }).closest('form');
    expect(inlineOpacity(form)).toBe(1);
    expect(inlineOpacity(screen.getByRole('img', { name: 'Harbour Walk' }))).toBeCloseTo(0.4);
    expect(inlineOpacity(screen.getByText('Acme'))).toBeCloseTo(0.4);
    const card = screen.getByRole('group', { name: 'Campaign Harbour Walk is locked' }).querySelector<HTMLElement>('.mullion-card')!;
    // jsdom writes the brand's #123456 back as rgb().
    expect(card.getAttribute('style')).toContain('border-left: 4px solid color-mix(in srgb, rgb(18, 52, 86) 40%, transparent)');
  });

  it('draws no text at partial opacity, and gives the words muted inks', () => {
    render(<CampaignCard campaign={locked} hasAccess={false} settings={settings} apiClient={apiClient} />);
    const muted = 'var(--mullion-color-text-muted)';
    const title = screen.getAllByText('Harbour Walk').find((el) => !el.closest('form'))!;
    for (const el of [title, screen.getByText('Boats at dusk'), screen.getByText('#harbour'), screen.getByText(/0 videos/)]) {
      expect(inlineOpacity(el), el.textContent ?? '').toBe(1);
    }
    expect(title.style.color).toBe(muted);
    expect(screen.getByText('#harbour').closest<HTMLElement>('.mullion-badge')!.style.color).toBe(muted);
    expect(screen.getByText(/0 videos/).style.color).toBe(muted);
  });

  it('keeps the muted ink over a colour override on a locked card', () => {
    const red = { ...settings, typographyOverrides: { cardTitle: { color: 'rgb(255, 0, 0)' }, cardDescription: { color: 'rgb(255, 0, 0)' } } };
    render(<CampaignCard campaign={locked} hasAccess={false} settings={red} apiClient={apiClient} />);
    const title = screen.getAllByText('Harbour Walk').find((el) => !el.closest('form'))!;
    expect(title.style.color).toBe('var(--mullion-color-text-muted)');
    expect(screen.getByText('Boats at dusk').style.color).toBe('var(--mullion-color-text-muted)');
  });

  it('does not put the request form inside a button', () => {
    render(<CampaignCard campaign={campaign} hasAccess={false} settings={settings} apiClient={apiClient} />);
    const form = screen.getByRole('button', { name: /request access/i }).closest('form');
    expect(form?.parentElement?.closest('button')).toBeNull();
    expect(screen.getByRole('group', { name: 'Campaign Harbour Walk is locked' })).toContainElement(form);
  });

  it('draws the lock chip opaque, with the floating edge, at full strength', () => {
    const { container } = render(<CampaignCard campaign={campaign} hasAccess={false} settings={settings} />);
    const chip = container.querySelector<HTMLElement>('[data-lock-chip]');
    expect(chip).not.toBeNull();
    expect(chip!.style.background).toBe('var(--mullion-color-surface)');
    expect(chip!.style.border).toBe('1px solid var(--mullion-floating-bd)');
    expect(inlineOpacity(chip)).toBe(1);
  });

  it('still opens an accessible card as a button', () => {
    const onClick = vi.fn();
    render(<CampaignCard campaign={campaign} hasAccess onClick={onClick} settings={settings} />);
    screen.getByRole('button', { name: 'Open campaign Harbour Walk' }).click();
    expect(onClick).toHaveBeenCalledOnce();
  });
});

// [P81-B] Designer, 2026-11-08 (`designer-answers-runbook-2026-11-08.md`): a campaign with no company shows no company
// badge, which read "Unknown", and no brand edge, the colour of a company that does not exist. The card keeps its
// ordinary outline.
describe('CampaignCard with no company', () => {
  const loose: Campaign = { ...campaign, companyId: '', company: { id: '', name: '', logo: '', brandColor: '' } };

  it('shows no company badge', () => {
    render(<CampaignCard campaign={loose} hasAccess onClick={vi.fn()} settings={DEFAULT_GALLERY_BEHAVIOR_SETTINGS} />);
    expect(screen.queryByText('Unknown')).toBeNull();
    // The Access badge stays; there is no other.
    const badges = Array.from(document.querySelectorAll('.mullion-badge')).map((b) => (b.textContent ?? '').trim());
    expect(badges.filter((text) => !/^Access$/i.test(text))).toEqual([]);
  });

  it('draws no brand edge, only the card\'s own outline', () => {
    const { container } = render(<CampaignCard campaign={loose} hasAccess onClick={vi.fn()} settings={DEFAULT_GALLERY_BEHAVIOR_SETTINGS} />);
    const styled = Array.from(container.querySelectorAll<HTMLElement>('[style]')).map((el) => el.getAttribute('style') ?? '');
    expect(styled.filter((s) => /border-left:|border: 2px solid/.test(s))).toEqual([]);
  });

  it('keeps a company\'s badge and edge', () => {
    const { container } = render(<CampaignCard campaign={campaign} hasAccess onClick={vi.fn()} settings={DEFAULT_GALLERY_BEHAVIOR_SETTINGS} />);
    expect(screen.getByText('Acme')).toBeInTheDocument();
    const styled = Array.from(container.querySelectorAll<HTMLElement>('[style]')).map((el) => el.getAttribute('style') ?? '');
    expect(styled.some((s) => /border-left:/.test(s))).toBe(true);
  });
});

// P81-I, I21: a teaser comes without its media, so its locked card counts what the server says it holds.
describe('CampaignCard, a teaser', () => {
  it('shows the counts it was sent, not its empty media', () => {
    const teaser: Campaign = { ...campaign, visibility: 'private', locked: true, imageCount: 2, videoCount: 1 };
    render(<CampaignCard campaign={teaser} hasAccess={false} onClick={vi.fn()} settings={DEFAULT_GALLERY_BEHAVIOR_SETTINGS} />);
    expect(screen.getByText('1 video')).toBeInTheDocument();
    expect(screen.getByText('2 images')).toBeInTheDocument();
  });
});
