import { describe, it, expect, vi, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useExternalMediaModal } from './useExternalMediaModal';
import type { ApiClient } from '@/services/apiClient';
import type { Campaign } from '@/types';
import { UploadRequestError } from '@mullion/shared-utils';

// ── Module mocks ─────────────────────────────────────────────────────────────

const mockUploadMany = vi.fn();
const mockResetProgress = vi.fn();

// useXhrUpload now lives in the shared-utils barrel (P51-B): spread the real
// module and override just the hook.
vi.mock('@mullion/shared-utils', async () => {
  const actual = await vi.importActual<typeof import('@mullion/shared-utils')>('@mullion/shared-utils');
  return {
    ...actual,
    useXhrUpload: () => ({
      uploadMany: mockUploadMany,
      isUploading: false,
      batchProgress: null,
      resetProgress: mockResetProgress,
    }),
  };
});

vi.mock('@/services/settingsQuery', () => ({
  useGetSettings: vi.fn(() => ({ data: { maxBatchUploadSize: 20 } })),
}));

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeApiClient(overrides: Partial<ApiClient> = {}): ApiClient {
  return {
    get: vi.fn(),
    post: vi.fn().mockResolvedValue(undefined),
    getBaseUrl: () => 'https://example.test',
    getAuthHeaders: vi.fn().mockResolvedValue({ Authorization: 'Bearer token' }),
    addCampaignMediaBatch: vi.fn().mockResolvedValue({ success: [], failed: [] }),
    ...overrides,
  } as unknown as ApiClient;
}

function makeCampaign(overrides: Partial<Campaign> = {}): Campaign {
  return { id: 'camp-1', videos: [], images: [], ...overrides } as unknown as Campaign;
}

function makeImageFile(name: string): File {
  return new File(['content'], name, { type: 'image/jpeg' });
}

const baseOptions = {
  campaign: makeCampaign(),
  opened: true,
  onClose: vi.fn(),
  onReopen: vi.fn(),
  onMutate: vi.fn().mockResolvedValue(undefined),
  onNotify: vi.fn(),
};

afterEach(() => {
  vi.clearAllMocks();
});

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('useExternalMediaModal', () => {
  describe('handleSelectFiles (setSelectedFiles)', () => {
    it('filters out non-image/video files and notifies', () => {
      const onNotify = vi.fn();
      const { result } = renderHook(() =>
        useExternalMediaModal({ apiClient: makeApiClient(), ...baseOptions, onNotify }),
      );

      const imageFile = makeImageFile('photo.jpg');
      const docFile = new File(['doc'], 'document.pdf', { type: 'application/pdf' });

      act(() => {
        result.current.setSelectedFiles([imageFile, docFile]);
      });

      expect(result.current.selectedFiles).toHaveLength(1);
      expect(result.current.selectedFiles[0]).toBe(imageFile);
      expect(onNotify).toHaveBeenCalledWith({
        type: 'error',
        text: 'Only image and video files can be uploaded.',
      });
    });

    it('enforces maxBatchUploadSize and notifies', () => {
      const onNotify = vi.fn();
      const { result } = renderHook(() =>
        useExternalMediaModal({ apiClient: makeApiClient(), ...baseOptions, onNotify }),
      );

      const files = Array.from({ length: 21 }, (_, i) => makeImageFile(`file${i}.jpg`));

      act(() => {
        result.current.setSelectedFiles(files);
      });

      expect(result.current.selectedFiles).toHaveLength(20);
      expect(onNotify).toHaveBeenCalledWith({
        type: 'error',
        text: 'Only the first 20 files were kept.',
      });
    });
  });

  describe('fetchExternalPreview', () => {
    it('rejects http:// URLs and sets externalMediaError', async () => {
      const { result } = renderHook(() =>
        useExternalMediaModal({ apiClient: makeApiClient(), ...baseOptions }),
      );

      act(() => {
        result.current.setExternalMediaUrl('http://example.com/video.mp4');
      });

      await act(async () => {
        await result.current.fetchExternalPreview();
      });

      expect(result.current.externalMediaError).toBe('Please enter a valid https URL.');
    });

    it('fetches oEmbed for https:// URLs and updates preview state', async () => {
      const oEmbedResponse = {
        type: 'video',
        title: 'Test Video',
        provider_name: 'YouTube',
        thumbnail_url: 'https://thumb.example.com/img.jpg',
      };
      const apiClient = makeApiClient({
        get: vi.fn().mockResolvedValue(oEmbedResponse),
      });

      const { result } = renderHook(() =>
        useExternalMediaModal({ apiClient, ...baseOptions }),
      );

      act(() => {
        result.current.setExternalMediaUrl('https://youtube.com/watch?v=abc');
      });

      await act(async () => {
        await result.current.fetchExternalPreview();
      });

      expect(apiClient.get).toHaveBeenCalledWith(
        expect.stringContaining('/oembed?url='),
      );
      expect(result.current.externalMediaPreview).toEqual(oEmbedResponse);
      expect(result.current.externalMediaError).toBeNull();
    });
  });

  describe('confirmAddExternalMedia', () => {
    it('rejects http:// URL, sets error and notifies', async () => {
      const onNotify = vi.fn();
      const { result } = renderHook(() =>
        useExternalMediaModal({ apiClient: makeApiClient(), ...baseOptions, onNotify }),
      );

      act(() => {
        result.current.setExternalMediaUrl('http://example.com/video.mp4');
      });

      await act(async () => {
        await result.current.confirmAddExternalMedia();
      });

      expect(result.current.externalMediaError).toBe('Please enter a valid https URL.');
      expect(onNotify).toHaveBeenCalledWith({
        type: 'error',
        text: 'Please enter a valid https URL.',
      });
    });
  });

  describe('confirmUploadMedia', () => {
    it('leaves failed files in selectedFiles with their errors on partial upload failure', async () => {
      const file1 = makeImageFile('success.jpg');
      const file2 = makeImageFile('fail.jpg');

      mockUploadMany.mockResolvedValue({
        results: [
          { success: true, attachmentId: 1, url: 'https://example.com/success.jpg', thumbnail: null },
          { success: false, error: 'File too large.' },
        ],
      });

      const apiClient = makeApiClient({
        getAuthHeaders: vi.fn().mockResolvedValue({ Authorization: 'Bearer token' }),
        addCampaignMediaBatch: vi.fn().mockResolvedValue({ success: [{ id: 1 }], failed: [] }),
      });

      const { result } = renderHook(() =>
        useExternalMediaModal({ apiClient, ...baseOptions }),
      );

      act(() => {
        result.current.setSelectedFiles([file1, file2]);
      });

      await act(async () => {
        await result.current.confirmUploadMedia();
      });

      // Failed file stays in modal; succeeded file was added to campaign
      expect(result.current.selectedFiles).toHaveLength(1);
      expect(result.current.selectedFiles[0]).toBe(file2);
      expect(result.current.uploadErrors).toEqual(['File too large.']);
    });
  });

  // [P81-B] Designer, 2026-11-03, the same rules as every upload dialog: a choice adds to the list, a refused
  // file stays for the record with a way to remove it, a dropped connection is retried, and Done ends it.
  describe('after a failed upload', () => {
    function opened(apiClient = makeApiClient()) {
      return renderHook(() => useExternalMediaModal({ apiClient, ...baseOptions }));
    }

    it('adds a later choice to the list, beside a refused file, and sends only the new one', async () => {
      mockUploadMany.mockResolvedValueOnce({ results: [{ success: false, error: 'File too large.' }] });
      const { result } = opened();
      act(() => result.current.setSelectedFiles([makeImageFile('big.jpg')]));
      await act(async () => { await result.current.confirmUploadMedia(); });

      mockUploadMany.mockResolvedValueOnce({ results: [{ success: true, attachmentId: 2, url: 'https://example.com/pier.jpg' }] });
      act(() => result.current.setSelectedFiles([makeImageFile('pier.jpg')]));
      expect(result.current.selectedFiles.map((f) => f.name)).toEqual(['big.jpg', 'pier.jpg']);
      await act(async () => { await result.current.confirmUploadMedia(); });
      expect((mockUploadMany.mock.calls[1]![0].files as File[]).map((f) => f.name)).toEqual(['pier.jpg']);
      expect(baseOptions.onClose, 'the refusal keeps the dialog open').not.toHaveBeenCalled();

      act(() => result.current.removeSelectedFile(0));
      expect(result.current.selectedFiles).toEqual([]);
    });

    it('keeps the files after a dropped connection and offers to retry them', async () => {
      mockUploadMany.mockRejectedValueOnce(new UploadRequestError('Upload failed.', 0));
      const { result } = opened();
      act(() => result.current.setSelectedFiles([makeImageFile('a.jpg'), makeImageFile('b.jpg')]));
      await act(async () => { await result.current.confirmUploadMedia(); });
      expect(result.current.uploadErrors).toEqual([null, null]);
      expect(result.current.interruption).toBe('The connection dropped before the upload finished.');
    });
  });

  // [P81-B] Designer, 2026-11-03: the line replaces the notice while the dialog is open; a dialog closed mid-upload
  // gets a toast that offers "Open", which brings the list back as it was left.
  describe('where a failure is said', () => {
    it('says nothing outside the dialog about a dropped connection while it is open', async () => {
      const onNotify = vi.fn();
      mockUploadMany.mockRejectedValueOnce(new UploadRequestError('Upload failed.', 0));
      const { result } = renderHook(() => useExternalMediaModal({ apiClient: makeApiClient(), ...baseOptions, onNotify }));
      act(() => result.current.setSelectedFiles([makeImageFile('a.jpg')]));
      await act(async () => { await result.current.confirmUploadMedia(); });
      expect(result.current.interruption).toBe('The connection dropped before the upload finished.');
      expect(onNotify).not.toHaveBeenCalled();
    });

    it('keeps the list when closed mid-upload, and its toast reopens it', async () => {
      const { notify } = await import('@/ui');
      const show = vi.spyOn(notify, 'show');
      let fail: (err: unknown) => void = () => {};
      mockUploadMany.mockReturnValueOnce(new Promise((_, reject) => { fail = reject; }));
      const { result, rerender } = renderHook((props: { opened: boolean }) =>
        useExternalMediaModal({ apiClient: makeApiClient(), ...baseOptions, ...props }), { initialProps: { opened: true } });
      act(() => result.current.setSelectedFiles([makeImageFile('a.jpg')]));
      let pending: Promise<void> = Promise.resolve();
      act(() => { pending = result.current.confirmUploadMedia(); });
      act(() => result.current.closeExternalMediaModal());
      expect(baseOptions.onClose).toHaveBeenCalled();
      rerender({ opened: false });
      expect(result.current.holding, 'a request under way is kept').toBe(true);

      await act(async () => { fail(new UploadRequestError('Upload failed.', 0)); await pending; });
      const options = show.mock.calls.at(-1)![0]!;
      expect(options.action?.label).toBe('Open');
      act(() => options.action!.onClick());
      expect(baseOptions.onReopen).toHaveBeenCalled();
      expect(result.current.selectedFiles.map((f) => f.name)).toEqual(['a.jpg']);
      expect(result.current.holding).toBe(true);
      show.mockRestore();
    });
  });

  describe('where a finish is said', () => {
    // P81-I, I24: the page's message line sits behind the campaign viewer this dialog opens from, so a finish
    // reached after the dialog closed is said in a toast, as the other upload dialogs say it.
    it('says in a toast how many arrived when the dialog was closed mid-upload', async () => {
      const { notify } = await import('@/ui');
      const show = vi.spyOn(notify, 'show');
      const onNotify = vi.fn();
      let finish: (value: unknown) => void = () => {};
      mockUploadMany.mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
      const apiClient = makeApiClient({ addCampaignMediaBatch: vi.fn().mockResolvedValue({ success: [{ id: 1 }], failed: [] }) });
      const { result, rerender } = renderHook((props: { opened: boolean }) =>
        useExternalMediaModal({ apiClient, ...baseOptions, onNotify, ...props }), { initialProps: { opened: true } });
      act(() => result.current.setSelectedFiles([makeImageFile('a.jpg')]));
      let pending: Promise<void> = Promise.resolve();
      act(() => { pending = result.current.confirmUploadMedia(); });
      act(() => result.current.closeExternalMediaModal());
      rerender({ opened: false });

      await act(async () => {
        finish({ results: [{ success: true, attachmentId: 1, url: 'https://example.com/a.jpg', thumbnail: null }] });
        await pending;
      });
      expect(onNotify, 'not the page line behind the viewer').not.toHaveBeenCalled();
      const options = show.mock.calls.at(-1)?.[0];
      expect(options?.message).toBe('1 of 1 file uploaded successfully.');
      expect(options?.color).toBe('green');
      expect(options?.action, 'nothing is left to open').toBeUndefined();
      show.mockRestore();
    });

    it('still says it on the page line while the dialog is open', async () => {
      const onNotify = vi.fn();
      mockUploadMany.mockResolvedValueOnce({ results: [{ success: true, attachmentId: 1, url: 'https://example.com/a.jpg', thumbnail: null }] });
      const apiClient = makeApiClient({ addCampaignMediaBatch: vi.fn().mockResolvedValue({ success: [{ id: 1 }], failed: [] }) });
      const { result } = renderHook(() => useExternalMediaModal({ apiClient, ...baseOptions, onNotify }));
      act(() => result.current.setSelectedFiles([makeImageFile('a.jpg')]));
      await act(async () => { await result.current.confirmUploadMedia(); });
      expect(onNotify).toHaveBeenCalledWith({ type: 'success', text: '1 of 1 file uploaded successfully.' });
    });
  });

  describe('closeExternalMediaModal', () => {
    it('resets all state', () => {
      const { result } = renderHook(() =>
        useExternalMediaModal({ apiClient: makeApiClient(), ...baseOptions }),
      );

      act(() => {
        result.current.setSelectedFiles([makeImageFile('test.jpg')]);
        result.current.setExternalMediaUrl('https://example.com');
      });

      expect(result.current.selectedFiles).toHaveLength(1);
      expect(result.current.externalMediaUrl).toBe('https://example.com');

      act(() => {
        result.current.closeExternalMediaModal();
      });

      expect(baseOptions.onClose).toHaveBeenCalled();
      expect(result.current.holding, 'nothing left to keep').toBe(false);
      expect(result.current.selectedFiles).toHaveLength(0);
      expect(result.current.externalMediaUrl).toBe('');
      expect(result.current.externalMediaError).toBeNull();
      expect(result.current.externalMediaPreview).toBeNull();
    });
  });
});
