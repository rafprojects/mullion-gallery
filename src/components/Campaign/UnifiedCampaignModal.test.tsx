import { beforeEach, describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within, pickOption, shownOption } from '../../test/test-utils';
import { Modal as UiModal } from '@/ui';
import { UnifiedCampaignModal } from './UnifiedCampaignModal';
import type { UnifiedCampaignModalHandle } from '@/hooks/useUnifiedCampaignModal';
import { getAdapterSelectOptions } from '@/components/Galleries/Adapters/adapterRegistry';
import { DEFAULT_GALLERY_BEHAVIOR_SETTINGS, type GalleryBehaviorSettings, type LayoutTemplate } from '@/types';

let capturedGalleryConfigEditorZIndex: number | undefined;

// Synchronous mock – avoids the async factory pattern which can block vitest
// worker threads under heavy parallel load.  Native <select> elements in jsdom
// maintain their own .value so no React useState is needed.
vi.mock('@/components/Common/GalleryConfigEditorModal', () => ({
  GalleryConfigEditorModal: (props: {
    opened: boolean;
    title: string;
    contextSummary?: string;
    clearLabel?: string;
    saveLabel?: string;
    value?: {
      mode?: 'unified' | 'per-type';
      breakpoints?: {
        desktop?: {
          unified?: {
            adapterId?: string;
          };
        };
      };
    };
    onClear?: () => void;
    onSave: (value: {
      mode: 'unified' | 'per-type';
      breakpoints: Record<string, unknown>;
    }) => void;
    zIndex?: number;
  }) => {
    capturedGalleryConfigEditorZIndex = props.zIndex;

    if (!props.opened) {
      return null;
    }

    const initialMode = props.value?.mode ?? 'per-type';
    const initialAdapterId = props.value?.breakpoints?.desktop?.unified?.adapterId ?? '';

    // [P81-A] A framework dialog, as the real editor is, so it stacks over the campaign modal
    // rather than being hidden behind it with the rest of the page.
    return (
      <UiModal opened onClose={() => {}} aria-label={props.title} withCloseButton={false}>
        <h2>{props.title}</h2>
        {props.contextSummary ? <p>{props.contextSummary}</p> : null}
        <div>Shared Section Spacing</div>
        <div>Adapter Content Padding (px)</div>
        <label>
          Gallery Mode
          <select aria-label="Gallery Mode" defaultValue={initialMode}>
            <option value="per-type">Per-Type</option>
            <option value="unified">Unified</option>
          </select>
        </label>
        <label>
          Unified Gallery Adapter
          <select aria-label="Unified Gallery Adapter" defaultValue={initialAdapterId}>
            <option value="">Default</option>
            <option value="classic">Classic</option>
          </select>
        </label>
        <button type="button" onClick={() => props.onClear?.()}>
          {props.clearLabel ?? 'Clear Campaign Overrides'}
        </button>
        <button
          type="button"
          onClick={() => {
            const container = document.querySelector(`[aria-label="${props.title}"]`);
            const mode = (container?.querySelector<HTMLSelectElement>('[aria-label="Gallery Mode"]')?.value ?? 'per-type') as 'unified' | 'per-type';
            const adapterId = container?.querySelector<HTMLSelectElement>('[aria-label="Unified Gallery Adapter"]')?.value ?? '';
            props.onSave({
              mode,
              breakpoints: mode === 'unified'
                ? {
                  desktop: { unified: { adapterId: adapterId || 'classic' } },
                  tablet: { unified: { adapterId: adapterId || 'classic' } },
                  mobile: { unified: { adapterId: adapterId || 'classic' } },
                }
                : {},
            });
          }}
        >
          {props.saveLabel ?? 'Apply Campaign Gallery Config'}
        </button>
      </UiModal>
    );
  },
}));

// Stub MediaLibraryPicker to avoid its heavy data fetching
vi.mock('@/components/Campaign/MediaLibraryPicker', () => ({
  MediaLibraryPicker: () => <div data-testid="media-library-picker" />,
}));

function makeMockModal(overrides: Partial<UnifiedCampaignModalHandle> = {}): UnifiedCampaignModalHandle {
  return {
    opened: true,
    mode: 'edit',
    editingCampaignId: 'c1',
    formState: {
      title: 'Test Campaign',
      description: 'A test campaign',
      company: 'acme',
      coverImage: '',
      status: 'active',
      visibility: 'private',
      hidden: false,
      tags: ['tag1', 'tag2'],
      publishAt: '',
      unpublishAt: '',
      layoutTemplateId: '',
      categories: [],
    },
    updateForm: vi.fn(),
    isSaving: false,
    coverImageUploading: false,
    handleSelectCoverImage: vi.fn(),
    handleUploadCoverImage: vi.fn(),
    activeTab: 'details',
    setActiveTab: vi.fn(),
    mediaItems: [],
    mediaLoading: false,
    handleRemoveMedia: vi.fn(),
    handleAddFromLibrary: vi.fn(),
    handleUploadMedia: vi.fn(),
    handleAddExternalMedia: vi.fn(),
    uploadFiles: [],
    uploadErrors: [],
    uploadInterruption: null,
    uploadAction: { kind: 'none', count: 0 },
    handleRetryUpload: vi.fn(),
    handleRemoveUpload: vi.fn(),
    handleClearUploads: vi.fn(),
    uploadProgresses: null,
    uploadLoading: false,
    addMediaUrl: '',
    setAddMediaUrl: vi.fn(),
    addMediaType: 'video',
    setAddMediaType: vi.fn(),
    addMediaCaption: '',
    setAddMediaCaption: vi.fn(),
    addMediaLoading: false,
    libraryMedia: [],
    libraryLoading: false,
    librarySearch: '',
    setLibrarySearch: vi.fn(),
    loadLibraryMedia: vi.fn(),
    companies: [{ id: 1, name: 'Acme Corp', slug: 'acme', campaignCount: 1, activeCampaigns: 1, archivedCampaigns: 0, accessGrantCount: 0, campaigns: [] }],
    companiesLoading: false,
    openForEdit: vi.fn(),
    openForCreate: vi.fn(),
    close: vi.fn(),
    save: vi.fn(),
    ...overrides,
  };
}

async function openCampaignResponsiveConfigDialog() {
  fireEvent.click(screen.getByRole('button', { name: 'Edit Responsive Config' }));

  await screen.findByText('Campaign Responsive Gallery Config', {}, { timeout: 10000 });

  // [P81-A] A dialog opened over another hides the lower one from assistive tech, so the editor is
  // the one dialog a role query sees, and the parent is still there behind it.
  return await waitFor(() => {
    expect(screen.getAllByRole('dialog', { hidden: true }).length).toBeGreaterThan(1);
    const dialog = screen.getByRole('dialog', { name: 'Campaign Responsive Gallery Config' });
    expect(within(dialog).getByText('Campaign Responsive Gallery Config')).toBeInTheDocument();
    return dialog as HTMLElement;
  });
}

describe('UnifiedCampaignModal', () => {
  beforeEach(() => {
    capturedGalleryConfigEditorZIndex = undefined;
  });

  it('does not render when opened is false', () => {
    const modal = makeMockModal({ opened: false });
    render(<UnifiedCampaignModal modal={modal} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  // [P81-B] Found by the upload dialogs batch: it was announced "Edit Campaign Cancel Save Changes", because its
  // buttons were inside the heading that names it.
  it('is named by its title alone, with Cancel and Save beside it', () => {
    render(<UnifiedCampaignModal modal={makeMockModal()} />);
    const dialog = screen.getByRole('dialog', { name: 'Edit Campaign' });
    expect(within(dialog).getByRole('button', { name: 'Save Changes' })).toBeInTheDocument();
  });

  it('renders Details tab with title, description, and company inputs', () => {
    const modal = makeMockModal();
    render(<UnifiedCampaignModal modal={modal} />);
    expect(screen.getByDisplayValue('Test Campaign')).toBeInTheDocument();
    expect(screen.getByDisplayValue('A test campaign')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Company' })).toHaveValue('Acme Corp');
  });

  it('fires updateForm when title changes', () => {
    const updateForm = vi.fn();
    const modal = makeMockModal({ updateForm });
    render(<UnifiedCampaignModal modal={modal} />);
    fireEvent.change(screen.getByDisplayValue('Test Campaign'), {
      target: { value: 'New Title' },
    });
    expect(updateForm).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'New Title' }),
    );
  });

  it('fires updateForm when description changes', () => {
    const updateForm = vi.fn();
    const modal = makeMockModal({ updateForm });
    render(<UnifiedCampaignModal modal={modal} />);
    fireEvent.change(screen.getByDisplayValue('A test campaign'), {
      target: { value: 'Updated Desc' },
    });
    expect(updateForm).toHaveBeenCalledWith(
      expect.objectContaining({ description: 'Updated Desc' }),
    );
  });

  it('calls save when Save Changes is clicked', () => {
    const save = vi.fn();
    const modal = makeMockModal({ save });
    render(<UnifiedCampaignModal modal={modal} />);
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    expect(save).toHaveBeenCalled();
  });

  it('calls close (via guardedClose) when Cancel is clicked on clean form', async () => {
    const close = vi.fn();
    const modal = makeMockModal({ close });
    render(<UnifiedCampaignModal modal={modal} />);
    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    await waitFor(() => {
      expect(close).toHaveBeenCalled();
    });
  });

  it('shows "New Campaign" title in create mode', () => {
    const modal = makeMockModal({ mode: 'create', editingCampaignId: null });
    render(<UnifiedCampaignModal modal={modal} />);
    expect(screen.getByText('New Campaign')).toBeInTheDocument();
  });

  it('hides Media tab in create mode', () => {
    const modal = makeMockModal({ mode: 'create', editingCampaignId: null });
    render(<UnifiedCampaignModal modal={modal} />);
    expect(screen.queryByRole('tab', { name: /media/i })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /details/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /settings/i })).toBeInTheDocument();
  });

  it('shows Media tab in edit mode', () => {
    const modal = makeMockModal({ mode: 'edit' });
    render(<UnifiedCampaignModal modal={modal} />);
    expect(screen.getByRole('tab', { name: /media/i })).toBeInTheDocument();
  });

  // P81-I, I6: first focus on a header button left NVDA in browse mode, which read the whole dialog; in the form, it
  // switches to focus mode and says the field.
  it('puts the first focus in the form, on Title, when it opens on Details', async () => {
    const modal = makeMockModal({ activeTab: 'details' });
    render(<UnifiedCampaignModal modal={modal} />);
    await waitFor(() => expect(screen.getByRole('textbox', { name: /^Title/ })).toHaveFocus());
  });

  it('renders Settings tab with status and visibility', () => {
    const modal = makeMockModal({ activeTab: 'settings' });
    render(<UnifiedCampaignModal modal={modal} />);
    expect(screen.getByText('Status')).toBeInTheDocument();
    expect(screen.getByText('Visibility')).toBeInTheDocument();
    expect(screen.getByText('Gallery Mode Override')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit Responsive Config' })).toBeInTheDocument();
    expect(screen.getByText('Inheriting global gallery settings')).toBeInTheDocument();
    expect(screen.getByText('Tags')).toBeInTheDocument();
    expect(screen.getByText('Categories')).toBeInTheDocument();
  });

  // P81-I, I21: a private campaign shows everyone its locked card unless it is hidden (the user, 2026-11-30).
  it('offers to hide a private campaign from people without access', () => {
    const modal = makeMockModal({ activeTab: 'settings' });
    render(<UnifiedCampaignModal modal={modal} />);
    const hide = screen.getByRole('switch', { name: 'Hide from people without access' });
    expect(hide).not.toBeChecked();
    expect(hide).toHaveAccessibleDescription(/everyone sees it as a locked card/);
    fireEvent.click(hide);
    expect(modal.updateForm).toHaveBeenCalledWith(expect.objectContaining({ hidden: true }));
  });

  it('offers no Hide for a public campaign', () => {
    const base = makeMockModal({ activeTab: 'settings' });
    const modal = makeMockModal({ activeTab: 'settings', formState: { ...base.formState, visibility: 'public' } });
    render(<UnifiedCampaignModal modal={modal} />);
    expect(screen.queryByRole('switch', { name: 'Hide from people without access' })).toBeNull();
  });

  it('opens the campaign responsive config editor above the parent campaign modal', async () => {
    const modal = makeMockModal({ activeTab: 'settings' });
    render(<UnifiedCampaignModal modal={modal} />);

    await openCampaignResponsiveConfigDialog();

    // [P81-A] No literal layer: it shares the modal layer and paints above the parent by opening later.
    expect(capturedGalleryConfigEditorZIndex).toBeUndefined();
    expect(screen.getByRole('dialog', { name: 'Campaign Responsive Gallery Config' })).toBeInTheDocument();
  });

  it('renders the current nested gallery mode override on the settings tab', () => {
    const modal = makeMockModal({
      activeTab: 'settings',
      formState: {
        title: 'Test Campaign',
        description: 'A test campaign',
        company: 'acme',
        coverImage: '',
        status: 'active',
        visibility: 'private',
        tags: ['tag1', 'tag2'],
        publishAt: '',
        unpublishAt: '',
        layoutTemplateId: '',
        galleryOverrides: { mode: 'unified' },
        categories: [],
      },
    });
    render(<UnifiedCampaignModal modal={modal} />);

    expect(shownOption('Gallery Mode Override')).toBe('Unified');
    expect(screen.getByRole('combobox', { name: 'Desktop Unified Gallery Adapter' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Tablet Unified Gallery Adapter' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Mobile Unified Gallery Adapter' })).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Desktop Image Gallery Adapter' })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Desktop Video Gallery Adapter' })).not.toBeInTheDocument();
  });

  // ── B-6: contextual layout-template picker ──────────────────────────────────

  const layoutBuilderOverrides = {
    mode: 'unified' as const,
    breakpoints: { desktop: { unified: { adapterId: 'layout-builder' } } },
  };
  const sampleTemplates = [
    { id: 't1', name: 'Hero', schemaVersion: 2, slots: [{}, {}], overlays: [], tags: [], canvasAspectRatio: 1.78, canvasMinWidth: 320, canvasMaxWidth: 0, backgroundColor: '#000', createdAt: '', updatedAt: '' },
  ] as unknown as LayoutTemplate[];

  it('warns when Layout Builder is the chosen adapter but no template is assigned (B-6)', () => {
    const modal = makeMockModal({
      activeTab: 'settings',
      formState: {
        title: 'Test Campaign', description: '', company: 'acme', coverImage: '',
        status: 'active', visibility: 'private', tags: [], publishAt: '', unpublishAt: '',
        layoutTemplateId: '', galleryOverrides: layoutBuilderOverrides, categories: [],
      },
    });
    render(<UnifiedCampaignModal modal={modal} layoutTemplates={sampleTemplates} />);

    expect(screen.getByText(/no template is assigned/i)).toBeInTheDocument();
    // Description is the LB-contextual variant.
    expect(screen.getByText(/Layout Builder is your selected gallery adapter/i)).toBeInTheDocument();
  });

  it('does not warn when a template is assigned (B-6)', () => {
    const modal = makeMockModal({
      activeTab: 'settings',
      formState: {
        title: 'Test Campaign', description: '', company: 'acme', coverImage: '',
        status: 'active', visibility: 'private', tags: [], publishAt: '', unpublishAt: '',
        layoutTemplateId: 't1', galleryOverrides: layoutBuilderOverrides, categories: [],
      },
    });
    render(<UnifiedCampaignModal modal={modal} layoutTemplates={sampleTemplates} />);

    expect(screen.queryByText(/no template is assigned/i)).not.toBeInTheDocument();
  });

  it('uses the effective global unified mode to choose the quick override controls when no explicit campaign mode override exists', () => {
    const galleryBehaviorSettings: GalleryBehaviorSettings = {
      ...DEFAULT_GALLERY_BEHAVIOR_SETTINGS,
      galleryConfig: {
        ...DEFAULT_GALLERY_BEHAVIOR_SETTINGS.galleryConfig,
        mode: 'unified',
      },
    };

    const modal = makeMockModal({
      activeTab: 'settings',
      formState: {
        title: 'Test Campaign',
        description: 'A test campaign',
        company: 'acme',
        coverImage: '',
        status: 'active',
        visibility: 'private',
        tags: ['tag1', 'tag2'],
        publishAt: '',
        unpublishAt: '',
        layoutTemplateId: '',
        galleryOverrides: undefined,
        categories: [],
      },
    });

    render(<UnifiedCampaignModal modal={modal} galleryBehaviorSettings={galleryBehaviorSettings} />);

    expect(screen.getByRole('combobox', { name: 'Desktop Unified Gallery Adapter' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Tablet Unified Gallery Adapter' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Mobile Unified Gallery Adapter' })).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Desktop Image Gallery Adapter' })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Desktop Video Gallery Adapter' })).not.toBeInTheDocument();
  });

  it('updates a breakpoint-specific unified gallery override from the settings tab', async () => {
    const updateForm = vi.fn();
    const modal = makeMockModal({
      activeTab: 'settings',
      updateForm,
      formState: {
        title: 'Test Campaign',
        description: 'A test campaign',
        company: 'acme',
        coverImage: '',
        status: 'active',
        visibility: 'private',
        tags: ['tag1', 'tag2'],
        publishAt: '',
        unpublishAt: '',
        layoutTemplateId: '',
        galleryOverrides: { mode: 'unified' },
        categories: [],
      },
    });
    const unifiedAdapterLabel = getAdapterSelectOptions({ context: 'unified-gallery', breakpoint: 'tablet' })
      .find((option) => option.value === 'classic')?.label;

    render(<UnifiedCampaignModal modal={modal} />);

    await pickOption('Tablet Unified Gallery Adapter', unifiedAdapterLabel ?? 'Classic');

    expect(updateForm).toHaveBeenCalledWith(expect.objectContaining({
      galleryOverrides: expect.objectContaining({
        mode: 'unified',
        breakpoints: expect.objectContaining({
          tablet: expect.objectContaining({
            unified: expect.objectContaining({ adapterId: 'classic' }),
          }),
        }),
      }),
    }));
  });

  it('renders per-type breakpoint adapter grids when the campaign mode is per-type', () => {
    const modal = makeMockModal({
      activeTab: 'settings',
      formState: {
        title: 'Test Campaign',
        description: 'A test campaign',
        company: 'acme',
        coverImage: '',
        status: 'active',
        visibility: 'private',
        tags: ['tag1', 'tag2'],
        publishAt: '',
        unpublishAt: '',
        layoutTemplateId: '',
        galleryOverrides: {
          mode: 'per-type',
          breakpoints: {
            desktop: {
              image: { adapterId: 'classic' },
              video: { adapterId: 'classic' },
            },
            tablet: {
              image: { adapterId: 'compact-grid' },
              video: { adapterId: 'classic' },
            },
            mobile: {
              image: { adapterId: 'classic' },
              video: { adapterId: 'classic' },
            },
          },
        },
        categories: [],
      },
    });

    render(<UnifiedCampaignModal modal={modal} />);

    expect(screen.getByRole('combobox', { name: 'Desktop Image Gallery Adapter' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Desktop Video Gallery Adapter' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Mobile Image Gallery Adapter' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Mobile Video Gallery Adapter' })).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Desktop Unified Gallery Adapter' })).not.toBeInTheDocument();
  });

  it('updates a breakpoint-specific per-type gallery override from the settings tab', async () => {
    const updateForm = vi.fn();
    const perTypeAdapterLabel = getAdapterSelectOptions({ context: 'campaign-override', breakpoint: 'mobile' })
      .find((option) => option.value === 'masonry')?.label;
    const modal = makeMockModal({
      activeTab: 'settings',
      updateForm,
      formState: {
        title: 'Test Campaign',
        description: 'A test campaign',
        company: 'acme',
        coverImage: '',
        status: 'active',
        visibility: 'private',
        tags: ['tag1', 'tag2'],
        publishAt: '',
        unpublishAt: '',
        layoutTemplateId: '',
        galleryOverrides: {
          mode: 'per-type',
        },
        categories: [],
      },
    });

    render(<UnifiedCampaignModal modal={modal} />);

    await pickOption('Mobile Image Gallery Adapter', perTypeAdapterLabel ?? 'Masonry');

    expect(updateForm).toHaveBeenCalledWith(expect.objectContaining({
      galleryOverrides: expect.objectContaining({
        mode: 'per-type',
        breakpoints: expect.objectContaining({
          mobile: expect.objectContaining({
            image: expect.objectContaining({ adapterId: 'masonry' }),
          }),
        }),
      }),
    }));
  });

  it('opens the shared responsive editor from campaign settings', async () => {
    const modal = makeMockModal({ activeTab: 'settings' });
    render(<UnifiedCampaignModal modal={modal} />);

    const dialog = await openCampaignResponsiveConfigDialog();

    expect(within(dialog).getByText('Shared Section Spacing')).toBeInTheDocument();
    expect(within(dialog).getByText('Adapter Content Padding (px)')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Clear Campaign Overrides' })).toBeInTheDocument();
    expect(within(dialog).getByText(/currently inheriting global gallery settings/i)).toBeInTheDocument();
  });

  it('shows overridden-state messaging when campaign gallery overrides exist', async () => {
    const modal = makeMockModal({
      activeTab: 'settings',
      formState: {
        title: 'Test Campaign',
        description: 'A test campaign',
        company: 'acme',
        coverImage: '',
        status: 'active',
        visibility: 'private',
        tags: ['tag1', 'tag2'],
        publishAt: '',
        unpublishAt: '',
        layoutTemplateId: '',
        galleryOverrides: {
          mode: 'per-type',
          breakpoints: {
            desktop: {
              image: { adapterId: 'masonry' },
            },
          },
        },
        categories: [],
      },
    });
    render(<UnifiedCampaignModal modal={modal} />);

    const dialog = await openCampaignResponsiveConfigDialog();

    expect(within(dialog).getByText(/currently stores custom gallery overrides/i)).toBeInTheDocument();
  });

  it('shows live campaign override summaries and supports inline reset to inherited settings', () => {
    const updateForm = vi.fn();
    const modal = makeMockModal({
      activeTab: 'settings',
      updateForm,
      formState: {
        title: 'Test Campaign',
        description: 'A test campaign',
        company: 'acme',
        coverImage: '',
        status: 'active',
        visibility: 'private',
        tags: ['tag1', 'tag2'],
        publishAt: '',
        unpublishAt: '',
        layoutTemplateId: '',
        galleryOverrides: {
          mode: 'per-type',
          breakpoints: {
            desktop: {
              image: {
                common: {
                  sectionPadding: 24,
                },
              },
              video: {
                adapterId: 'diamond',
              },
            },
          },
        },
        categories: [],
      },
    });

    render(<UnifiedCampaignModal modal={modal} />);

    expect(screen.getByText('Custom gallery overrides')).toBeInTheDocument();
    expect(screen.getByText('Responsive settings: customized')).toBeInTheDocument();
    expect(screen.getByText('Video: breakpoint-specific override')).toBeInTheDocument();
    expect(screen.getByText('Mode: per-type')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Use Inherited Gallery Settings' }));

    expect(updateForm).toHaveBeenCalledWith(expect.objectContaining({
      galleryOverrides: undefined,
    }));
  });

  it('saves unified adapter overrides from the shared responsive editor', async () => {
    const updateForm = vi.fn();
    const modal = makeMockModal({ activeTab: 'settings', updateForm });

    render(<UnifiedCampaignModal modal={modal} />);

    const dialog = await openCampaignResponsiveConfigDialog();

    fireEvent.change(within(dialog).getByLabelText('Gallery Mode'), { target: { value: 'unified' } });

    expect(within(dialog).getByLabelText('Unified Gallery Adapter')).toBeInTheDocument();

    fireEvent.change(within(dialog).getByLabelText('Unified Gallery Adapter'), { target: { value: 'classic' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Apply Campaign Gallery Config' }));

    await waitFor(() => {
      expect(updateForm).toHaveBeenCalledWith(expect.objectContaining({
        galleryOverrides: expect.objectContaining({
          mode: 'unified',
          breakpoints: expect.objectContaining({
            desktop: expect.objectContaining({
              unified: expect.objectContaining({ adapterId: 'classic' }),
            }),
            tablet: expect.objectContaining({
              unified: expect.objectContaining({ adapterId: 'classic' }),
            }),
            mobile: expect.objectContaining({
              unified: expect.objectContaining({ adapterId: 'classic' }),
            }),
          }),
        }),
      }));
    });
  });

  it('renders media grid with items on media tab', () => {
    const mediaItem = {
      id: 'm1',
      type: 'image' as const,
      source: 'upload' as const,
      url: 'https://example.com/img.jpg',
      thumbnail: 'https://example.com/img.jpg',
      caption: 'Test Image',
      order: 1,
    };
    const handleRemoveMedia = vi.fn();
    const modal = makeMockModal({
      activeTab: 'media',
      mediaItems: [mediaItem],
      handleRemoveMedia,
    });
    render(<UnifiedCampaignModal modal={modal} />);
    const removeBtn = screen.getByRole('button', { name: /remove from campaign/i });
    fireEvent.click(removeBtn);
    expect(handleRemoveMedia).toHaveBeenCalledWith(mediaItem);
  });

  describe('P52-C: TagsInput multi-select', () => {
    it('renders existing tags as removable pills on the settings tab', () => {
      const modal = makeMockModal({ activeTab: 'settings', formState: { ...makeMockModal().formState, tags: ['alpha', 'beta'] } });
      render(<UnifiedCampaignModal modal={modal} />);
      expect(screen.getByText('alpha')).toBeInTheDocument();
      expect(screen.getByText('beta')).toBeInTheDocument();
    });

    it('calls updateForm when the TagsInput onChange fires', () => {
      const updateForm = vi.fn();
      const modal = makeMockModal({ activeTab: 'settings', updateForm });
      render(<UnifiedCampaignModal modal={modal} />);
      const input = screen.getByPlaceholderText('Add tags…');
      fireEvent.change(input, { target: { value: 'newtag' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(updateForm).toHaveBeenCalled();
    });

    it('renders empty tags input when no tags are set', () => {
      const modal = makeMockModal({ activeTab: 'settings', formState: { ...makeMockModal().formState, tags: [] } });
      render(<UnifiedCampaignModal modal={modal} />);
      expect(screen.getByPlaceholderText('Add tags…')).toBeInTheDocument();
    });
  });
});

// [P81-B] Designer, 2026-11-03: the editor's upload list says what its button does. Retry after a dropped
// connection, with the reason; Done once only refusals remain; a refused file can be removed.
describe('UnifiedCampaignModal — the upload list after a failure', () => {
  const harbour = new File(['a'], 'harbour.jpg', { type: 'image/jpeg' });
  const dusk = new File(['b'], 'dusk.jpg', { type: 'image/jpeg' });

  it('offers to retry what a dropped connection left, and says why', () => {
    const handleRetryUpload = vi.fn();
    const modal = makeMockModal({
      activeTab: 'media',
      uploadFiles: [harbour, dusk],
      uploadErrors: [null, null],
      uploadInterruption: 'The connection dropped before the upload finished.',
      uploadAction: { kind: 'retry', count: 2 },
      handleRetryUpload,
    });
    render(<UnifiedCampaignModal modal={modal} />);
    expect(screen.getByText('The connection dropped before the upload finished.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry 2 files' }));
    expect(handleRetryUpload).toHaveBeenCalledOnce();
  });

  // [P81-B] Designer, 2026-11-03: the editor has no footer of its own, so its "Done" became "Clear all", the same
  // subtle neutral text button the Add Media dialog uses: same job, same name.
  it('lists a refused file with its reason and a remove button, and Clear all clears the list', () => {
    const handleRemoveUpload = vi.fn();
    const handleClearUploads = vi.fn();
    const modal = makeMockModal({
      activeTab: 'media',
      uploadFiles: [dusk],
      uploadErrors: ['Too large'],
      uploadAction: { kind: 'done', count: 0 },
      handleRemoveUpload,
      handleClearUploads,
    });
    render(<UnifiedCampaignModal modal={modal} />);
    expect(screen.getByText('Too large')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Remove dusk.jpg' }));
    expect(handleRemoveUpload).toHaveBeenCalledWith(0);
    expect(screen.queryByRole('button', { name: 'Done' })).toBeNull();
    const clear = screen.getByRole('button', { name: 'Clear all' });
    expect(clear).toHaveAttribute('data-mullion-tone', 'default');
    expect(clear).toHaveAttribute('data-variant', 'subtle');
    fireEvent.click(clear);
    expect(handleClearUploads).toHaveBeenCalledOnce();
  });
});

// [P81-B] Designer, 2026-11-05 (`designer-answers-gallery-fallback-2026-11-05.md`): visitors get the quiet version of a
// missing cover, and admins are told. As with a slot's Media row, the cover field marks a cover whose file has gone.
describe('UnifiedCampaignModal, a cover whose file is missing', () => {
  const withCover = (coverImage: string) => {
    const modal = makeMockModal();
    return makeMockModal({ formState: { ...modal.formState, coverImage } });
  };
  const preview = () => screen.getByRole('img', { name: 'Campaign thumbnail preview' });

  it('says so with the warning glyph and "not found", with Replace in place of Upload', () => {
    const modal = withCover('https://example.com/gone.jpg');
    render(<UnifiedCampaignModal modal={modal} />);
    expect(screen.queryByText(/not found/)).toBeNull();
    fireEvent.error(preview());
    expect(screen.getByRole('img', { name: 'File not found' })).toBeInTheDocument();
    expect(screen.getByText(/Thumbnail:/).closest('p, div')).toHaveTextContent('Thumbnail: not found');
    expect(screen.getByRole('button', { name: 'Replace' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Upload Custom Thumbnail' })).toBeNull();
  });

  it('says nothing for a cover that loads, or none at all', () => {
    const { unmount } = render(<UnifiedCampaignModal modal={withCover('https://example.com/cover.jpg')} />);
    fireEvent.load(preview());
    expect(screen.queryByRole('img', { name: 'File not found' })).toBeNull();
    unmount();
    render(<UnifiedCampaignModal modal={withCover('')} />);
    expect(screen.queryByRole('img', { name: 'File not found' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Upload Custom Thumbnail' })).toBeInTheDocument();
  });
});
