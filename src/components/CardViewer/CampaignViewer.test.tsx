import { useEffect } from 'react';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { fireEvent, render, screen, waitFor } from '../../test/test-utils';

let capturedGalleryConfigEditorZIndex: number | undefined;

vi.mock('./UnifiedGallerySection', () => ({
  UnifiedGallerySection: () => <div data-testid="unified-gallery-section" />,
}));

vi.mock('./PerTypeGallerySection', () => ({
  PerTypeGallerySection: () => <div data-testid="per-type-gallery-section" />,
}));

vi.mock('@/components/Common/GalleryConfigEditorModal', () => ({
  GalleryConfigEditorModal: ({
    opened,
    title,
    saveLabel = 'Save Campaign Gallery Config',
    clearLabel = 'Use Inherited Gallery Settings',
    onSave,
    onChange,
    onClear,
    onClose,
    zIndex,
  }: {
    opened: boolean;
    title: string;
    saveLabel?: string;
    clearLabel?: string;
    onSave: (value: {
      mode: 'unified' | 'per-type';
      breakpoints: Record<string, unknown>;
    } | undefined) => void;
    onChange?: (value: {
      mode: 'unified' | 'per-type';
      breakpoints: Record<string, unknown>;
    } | undefined) => void;
    onClear?: () => void;
    onClose: () => void;
    zIndex?: number;
  }) => {
    capturedGalleryConfigEditorZIndex = zIndex;

    if (!opened) {
      return null;
    }

    return (
      <div role="dialog" aria-label={title}>
        <h2>{title}</h2>
        <button
          type="button"
          onClick={() => onChange?.({
            mode: 'unified',
            breakpoints: {
              desktop: { unified: { adapterId: 'classic' } },
              tablet: { unified: { adapterId: 'classic' } },
              mobile: { unified: { adapterId: 'classic' } },
            },
          })}
        >
          Preview Unified Gallery Config
        </button>
        <button
          type="button"
          onClick={() => onSave({
            mode: 'unified',
            breakpoints: {
              desktop: { unified: { adapterId: 'classic' } },
              tablet: { unified: { adapterId: 'classic' } },
              mobile: { unified: { adapterId: 'classic' } },
            },
          })}
        >
          {saveLabel}
        </button>
        <button type="button" onClick={() => onClear?.()}>{clearLabel}</button>
        <button type="button" onClick={onClose}>Cancel Preview</button>
      </div>
    );
  },
}));

import { CampaignViewer } from './CampaignViewer';
import { CampaignContextProvider, useCampaignContext } from '@/contexts/CampaignContext';
import { DEFAULT_GALLERY_BEHAVIOR_SETTINGS, type Campaign, type Company, type MediaItem } from '@/types';
import type { ApiClient } from '@/services/apiClient';
import { fallbackImageSrc } from '@/utils/fallback';

const company: Company = {
  id: 'acme',
  name: 'Acme',
  logo: '🏷️',
  brandColor: '#123456',
};

const media: MediaItem = {
  id: 'm1',
  type: 'image',
  source: 'upload',
  url: 'https://example.com/image.jpg',
  order: 1,
};

const campaign: Campaign = {
  id: '1',
  companyId: company.id,
  company,
  title: 'Private Campaign',
  description: 'Private description',
  thumbnail: 'https://example.com/thumb.jpg',
  coverImage: 'https://example.com/cover.jpg',
  videos: [],
  images: [media],
  tags: ['test'],
  status: 'active',
  visibility: 'private',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
};

function GalleryConfigTrigger() {
  const { activeCampaign, onEditGalleryConfig } = useCampaignContext();

  if (!activeCampaign || !onEditGalleryConfig) {
    return null;
  }

  return (
    <button type="button" onClick={() => onEditGalleryConfig(activeCampaign)}>
      Open Gallery Config
    </button>
  );
}

function CaptureActiveCampaign({ onActiveCampaign }: { onActiveCampaign: (campaign: Campaign | null) => void }) {
  const { activeCampaign } = useCampaignContext();

  useEffect(() => {
    onActiveCampaign(activeCampaign);
  }, [activeCampaign, onActiveCampaign]);

  return null;
}

describe('CampaignViewer', () => {
  beforeEach(() => {
    capturedGalleryConfigEditorZIndex = undefined;
  });

  it('shows access notice when locked', () => {
    render(
      <CampaignContextProvider>
        <CampaignViewer
          campaign={campaign}
          opened
          hasAccess={false}
          galleryBehaviorSettings={DEFAULT_GALLERY_BEHAVIOR_SETTINGS}
          isAdmin={false}
          onClose={() => undefined}
        />
      </CampaignContextProvider>,
    );

    expect(
      screen.getByText('This campaign is private. Sign in or request access to view media.'),
    ).toBeInTheDocument();
  });

  it('offers an admin the campaign actions from inside the viewer', async () => {
    // [P81-A] The viewer is modal, so the floating Admin menu behind it is out of reach while it is open.
    const user = userEvent.setup();
    const onEditCampaign = vi.fn();
    const onArchiveCampaign = vi.fn();
    const onAddExternalMedia = vi.fn();

    render(
      <CampaignContextProvider
        onEditCampaign={onEditCampaign}
        onArchiveCampaign={onArchiveCampaign}
        onAddExternalMedia={onAddExternalMedia}
      >
        <CampaignViewer
          campaign={campaign}
          opened
          hasAccess
          galleryBehaviorSettings={DEFAULT_GALLERY_BEHAVIOR_SETTINGS}
          isAdmin
          onClose={() => undefined}
        />
      </CampaignContextProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Edit campaign' }));
    expect(onEditCampaign).toHaveBeenCalledWith(expect.objectContaining({ id: campaign.id }));

    const trigger = screen.getByRole('button', { name: `More actions for ${campaign.title}` });
    const more = () => user.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    await more();
    // [P81-A] Designer, 2026-10-27: archiving is undone from the admin panel, so it is neutral.
    // Danger is for what destroys or fails, and the confirm dialog is the friction.
    expect((await screen.findByRole('menuitem', { name: 'Archive' })).getAttribute('data-mullion-tone')).not.toBe('danger');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    await user.click(await screen.findByRole('menuitem', { name: 'Manage media' }));
    expect(onAddExternalMedia).toHaveBeenCalledWith(expect.objectContaining({ id: campaign.id }));
    await more();
    await user.click(await screen.findByRole('menuitem', { name: 'Archive' }));
    expect(onArchiveCampaign).toHaveBeenCalledWith(expect.objectContaining({ id: campaign.id }));
    // The viewer's own gallery editor, with the campaign previewed behind it.
    await more();
    // Named for whose config it is: this campaign's, not the site's.
    await user.click(await screen.findByRole('menuitem', { name: 'Edit campaign gallery' }));
    // By its heading, with hidden included: this stand-in is not a framework dialog, so the viewer hides it.
    expect(await screen.findByRole('heading', { name: 'Campaign Gallery Config', hidden: true })).toBeInTheDocument();
  });

  it('offers a visitor none of them', () => {
    render(
      <CampaignContextProvider onEditCampaign={vi.fn()}>
        <CampaignViewer
          campaign={campaign}
          opened
          hasAccess
          galleryBehaviorSettings={DEFAULT_GALLERY_BEHAVIOR_SETTINGS}
          isAdmin={false}
          onClose={() => undefined}
        />
      </CampaignContextProvider>,
    );
    expect(screen.queryByRole('button', { name: 'Edit campaign' })).toBeNull();
    expect(screen.queryByRole('button', { name: /More actions/ })).toBeNull();
  });

  it('registers the active campaign in context when opened', async () => {
    const onActiveCampaign = vi.fn();

    render(
      <CampaignContextProvider>
        <CampaignViewer
          campaign={campaign}
          opened
          hasAccess
          galleryBehaviorSettings={DEFAULT_GALLERY_BEHAVIOR_SETTINGS}
          isAdmin={false}
          onClose={() => undefined}
        />
        <CaptureActiveCampaign onActiveCampaign={onActiveCampaign} />
      </CampaignContextProvider>,
    );

    await waitFor(() => {
      expect(onActiveCampaign).toHaveBeenLastCalledWith(expect.objectContaining({ id: '1' }));
    });
  });

  it('opens the viewer gallery config editor via CampaignContext and saves overrides through the campaign API', async () => {
    const apiClient = {
      put: vi.fn().mockResolvedValue({ ok: true }),
    } as unknown as ApiClient;
    const onNotify = vi.fn();
    const onCampaignsUpdated = vi.fn().mockResolvedValue(undefined);

    render(
      <CampaignContextProvider>
        <CampaignViewer
          campaign={campaign}
          opened
          hasAccess
          galleryBehaviorSettings={DEFAULT_GALLERY_BEHAVIOR_SETTINGS}
          isAdmin
          apiClient={apiClient}
          onNotify={onNotify}
          onCampaignsUpdated={onCampaignsUpdated}
          onClose={() => undefined}
        />
        <GalleryConfigTrigger />
      </CampaignContextProvider>,
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Open Gallery Config', hidden: true }));

    await screen.findByRole('dialog', { name: 'Campaign Gallery Config' });

    // [P81-A] No literal layer: it shares the modal layer and paints above the viewer by opening later.
    expect(capturedGalleryConfigEditorZIndex).toBeUndefined();

    fireEvent.click(await screen.findByRole('button', { name: 'Save Campaign Gallery Config' }));

    await waitFor(() => {
      expect(apiClient.put).toHaveBeenCalledWith(
        '/wp-json/mullion-gallery/v1/campaigns/1',
        expect.objectContaining({
          galleryOverrides: expect.objectContaining({
            mode: 'unified',
          }),
        }),
      );
    });

    const payload = (apiClient.put as ReturnType<typeof vi.fn>).mock.calls[0]?.[1] as Record<string, unknown>;
    expect(payload).not.toHaveProperty('imageAdapterId');
    expect(payload).not.toHaveProperty('videoAdapterId');

    expect(onCampaignsUpdated).toHaveBeenCalled();
    expect(onNotify).toHaveBeenCalledWith({
      type: 'success',
      text: 'Campaign gallery config updated.',
    });
  });

  it('previews gallery config changes in the viewer and reverts them on cancel', async () => {
    render(
      <CampaignContextProvider>
        <CampaignViewer
          campaign={campaign}
          opened
          hasAccess
          galleryBehaviorSettings={DEFAULT_GALLERY_BEHAVIOR_SETTINGS}
          isAdmin
          onClose={() => undefined}
        />
        <GalleryConfigTrigger />
      </CampaignContextProvider>,
    );

    expect(screen.getByTestId('per-type-gallery-section')).toBeInTheDocument();
    expect(screen.queryByTestId('unified-gallery-section')).not.toBeInTheDocument();

    fireEvent.click(await screen.findByRole('button', { name: 'Open Gallery Config', hidden: true }));
    await screen.findByRole('dialog', { name: 'Campaign Gallery Config' });

    fireEvent.click(screen.getByRole('button', { name: 'Preview Unified Gallery Config' }));

    expect(screen.getByTestId('unified-gallery-section')).toBeInTheDocument();
    expect(screen.queryByTestId('per-type-gallery-section')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel Preview' }));

    await waitFor(() => {
      expect(screen.getByTestId('per-type-gallery-section')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('unified-gallery-section')).not.toBeInTheDocument();
  });

  it('prefers campaign unified mode overrides over global per-type viewer mode', () => {
    render(
      <CampaignContextProvider>
        <CampaignViewer
          campaign={{
            ...campaign,
            galleryOverrides: { mode: 'unified' },
          }}
          opened
          hasAccess
          galleryBehaviorSettings={{
            ...DEFAULT_GALLERY_BEHAVIOR_SETTINGS,
            galleryConfig: {
              mode: 'per-type',
              breakpoints: {},
            },
          }}
          isAdmin={false}
          onClose={() => undefined}
        />
      </CampaignContextProvider>,
    );

    expect(screen.getByTestId('unified-gallery-section')).toBeInTheDocument();
    expect(screen.queryByTestId('per-type-gallery-section')).not.toBeInTheDocument();
  });

  it('prefers campaign per-type mode overrides over global unified viewer mode', () => {
    render(
      <CampaignContextProvider>
        <CampaignViewer
          campaign={{
            ...campaign,
            galleryOverrides: { mode: 'per-type' },
          }}
          opened
          hasAccess
          galleryBehaviorSettings={{
            ...DEFAULT_GALLERY_BEHAVIOR_SETTINGS,
            galleryConfig: {
              mode: 'unified',
              breakpoints: {},
            },
          }}
          isAdmin={false}
          onClose={() => undefined}
        />
      </CampaignContextProvider>,
    );

    expect(screen.getByTestId('per-type-gallery-section')).toBeInTheDocument();
    expect(screen.queryByTestId('unified-gallery-section')).not.toBeInTheDocument();
  });
});

// [P81-B] Designer, 2026-11-05 (`designer-answers-gallery-fallback-2026-11-05.md`): with no cover to show, the viewer
// drops the photo band rather than fill it with a cover-sized placeholder, which reads as the product's mark. The badge,
// the gear and the close move into a plain header row, the close becoming the dialog's ordinary one.
describe('CampaignViewer, with no cover to show', () => {
  function renderViewer(over: Partial<Campaign> = {}) {
    return render(
      <CampaignContextProvider>
        <CampaignViewer
          campaign={{ ...campaign, visibility: 'public', ...over }}
          opened
          hasAccess
          galleryBehaviorSettings={DEFAULT_GALLERY_BEHAVIOR_SETTINGS}
          isAdmin={false}
          onClose={() => undefined}
        />
      </CampaignContextProvider>,
    );
  }
  const coverImg = () => screen.queryByRole('img', { name: 'Private Campaign' });
  const close = () => screen.getByRole('button', { name: 'Close campaign viewer' });

  it('draws the photo band, with the close as a photo control, when the cover loads', () => {
    renderViewer();
    expect(coverImg()).toBeInTheDocument();
    expect(close().closest('[data-cv-header-row]')).toBeNull();
  });

  it('drops the band for a campaign with no cover, the close in a header row with the badge', () => {
    renderViewer({ coverImage: '' });
    expect(coverImg()).toBeNull();
    const row = close().closest('[data-cv-header-row]')!;
    expect(row).not.toBeNull();
    expect(row).toHaveTextContent(company.name);
  });

  it('drops the band for the placeholder, and when the cover file fails', () => {
    const { unmount } = renderViewer({ coverImage: fallbackImageSrc({ surface: '#ffffff', border: '#cccccc' }) });
    expect(coverImg()).toBeNull();
    unmount();
    renderViewer();
    fireEvent.error(coverImg()!);
    expect(coverImg()).toBeNull();
    expect(close().closest('[data-cv-header-row]')).not.toBeNull();
  });
});

// [P81-B] Found on the dev site (2026-11-08): the statistics' visibility tile was a globe or a lock emoji, drawn by the
// platform outside the theme. It is the icon set's glyph, in the value's ink, beside the word that names it.
describe('CampaignViewer, the visibility statistic', () => {
  function renderViewer(visibility: Campaign['visibility']) {
    return render(
      <CampaignContextProvider>
        <CampaignViewer
          campaign={{ ...campaign, company: { ...company, logo: '' }, visibility }}
          opened
          hasAccess
          galleryBehaviorSettings={DEFAULT_GALLERY_BEHAVIOR_SETTINGS}
          // The statistics are an admin's by default.
          isAdmin
          onClose={() => undefined}
        />
      </CampaignContextProvider>,
    );
  }

  it.each([['public', 'Public'], ['private', 'Private']] as const)('draws a %s campaign\'s glyph, not an emoji', (visibility, word) => {
    renderViewer(visibility);
    const tile = screen.getByText(word, { exact: true }).parentElement!;
    expect(tile.textContent).not.toMatch(/[\p{Extended_Pictographic}]|\uFE0F/u);
    const glyph = tile.querySelector('svg');
    expect(glyph).not.toBeNull();
    expect(glyph).toHaveAttribute('aria-hidden', 'true');
    expect(glyph).toHaveAttribute('stroke', 'currentColor');
  });
});
