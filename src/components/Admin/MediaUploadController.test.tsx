import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen, fireEvent, waitFor } from '@/test/test-utils';
import { MediaUploadController, GENERAL_LIBRARY_TARGET } from './MediaUploadController';
import type { ApiClient } from '@/services/apiClient';
import { UploadRequestError } from '@mullion/shared-utils';

// Silence notifications (no <Notifications/> provider in the test tree).
vi.mock('@/ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/ui')>()),
  notify: { show: vi.fn(), hide: vi.fn(), update: vi.fn() },
}));

// Campaign uploads route through useXhrUpload.uploadMany — stub it. The hook
// now lives in the shared-utils barrel (P51-B), so spread the real module and
// override just useXhrUpload.
const uploadMany = vi.fn();
const resetProgress = vi.fn();
vi.mock('@mullion/shared-utils', async () => {
  const actual = await vi.importActual<typeof import('@mullion/shared-utils')>('@mullion/shared-utils');
  return {
    ...actual,
    useXhrUpload: () => ({
      upload: vi.fn(),
      uploadMany,
      progress: null,
      batchProgress: null,
      isUploading: false,
      resetProgress,
      abort: vi.fn(),
    }),
  };
});

function makeApiClient(overrides: Partial<ApiClient> = {}): ApiClient {
  return {
    getBaseUrl: () => 'https://wp.test',
    getAuthHeaders: vi.fn().mockResolvedValue({ 'X-WP-Nonce': 'n' }),
    postForm: vi.fn().mockResolvedValue({ id: 'ov1' }),
    post: vi.fn().mockResolvedValue({}),
    addCampaignMediaBatch: vi.fn().mockResolvedValue({ added: [], failed: [], total: 0 }),
    ...overrides,
  } as unknown as ApiClient;
}

function selectFile(name = 'pic.png', type = 'image/png') {
  const input = document.querySelector('input[type="file"]') as HTMLInputElement;
  const file = new File(['x'], name, { type });
  fireEvent.change(input, { target: { files: [file] } });
  return file;
}

const campaigns = [{ id: 1, title: 'Campaign One' }];

describe('MediaUploadController', () => {
  beforeEach(() => {
    uploadMany.mockReset();
    uploadMany.mockResolvedValue({
      results: [{ filename: 'pic.png', success: true, attachmentId: 9, url: 'https://wp.test/pic.png', thumbnail: 'https://wp.test/pic.png' }],
      total: 1,
      succeeded: 1,
      failed: 0,
    });
  });

  // [P81-B] A host keeps one dialog per campaign (user decision, 2026-11-03) and drops it once it holds nothing.
  it('asks to be released once closed with nothing listed, and not while it keeps a list', () => {
    const onRelease = vi.fn();
    const props = { onClose: vi.fn(), onRelease, apiClient: makeApiClient(), campaigns, defaultTarget: '1' };
    const { rerender } = render(<MediaUploadController opened {...props} />);
    selectFile();
    rerender(<MediaUploadController opened={false} {...props} />);
    expect(onRelease).not.toHaveBeenCalled();
    rerender(<MediaUploadController opened {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    rerender(<MediaUploadController opened={false} {...props} />);
    expect(onRelease).toHaveBeenCalled();
  });

  it('shows the "Add to" selector with a general-library option', () => {
    render(
      <MediaUploadController
        opened
        onClose={vi.fn()}
        apiClient={makeApiClient()}
        campaigns={campaigns}
        defaultTarget={GENERAL_LIBRARY_TARGET}
      />,
    );
    expect(screen.getByRole('combobox', { name: 'Add to' })).toBeDefined();
  });

  it('routes a general-library upload to the asset-library endpoint with the universal flag', async () => {
    const apiClient = makeApiClient();
    render(
      <MediaUploadController
        opened
        onClose={vi.fn()}
        apiClient={apiClient}
        campaigns={campaigns}
        defaultTarget={GENERAL_LIBRARY_TARGET}
      />,
    );

    // Opt the asset into universal visibility, then queue a file and upload.
    fireEvent.click(screen.getByRole('checkbox', { name: /Make available to all spaces/i }));
    selectFile();
    fireEvent.click(screen.getByRole('button', { name: /^Upload$/i }));

    await waitFor(() => expect(apiClient.postForm).toHaveBeenCalledTimes(1));
    const [path, formData] = (apiClient.postForm as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(path).toBe('/wp-json/mullion-gallery/v1/admin/asset-library');
    expect((formData as FormData).get('is_universal')).toBe('1');
    expect(uploadMany).not.toHaveBeenCalled();
  });

  it('routes a campaign upload through media/upload then addCampaignMediaBatch', async () => {
    const apiClient = makeApiClient();
    render(
      <MediaUploadController
        opened
        onClose={vi.fn()}
        apiClient={apiClient}
        campaigns={campaigns}
        defaultTarget="1"
      />,
    );

    selectFile();
    fireEvent.click(screen.getByRole('button', { name: /^Upload$/i }));

    await waitFor(() => expect(uploadMany).toHaveBeenCalledTimes(1));
    expect(uploadMany.mock.calls[0][0].url).toContain('/media/upload');
    expect(uploadMany.mock.calls[0][0].extraFields).toEqual({ campaign_id: '1' });
    await waitFor(() => expect(apiClient.addCampaignMediaBatch).toHaveBeenCalledTimes(1));
    expect((apiClient.addCampaignMediaBatch as ReturnType<typeof vi.fn>).mock.calls[0][0]).toBe('1');
    // General-library endpoint must not be touched on the campaign path.
    expect(apiClient.postForm).not.toHaveBeenCalled();
  });

  it('keeps only the files that failed, each with its reason, and clears the bars', async () => {
    // [P81-A] Every file had stayed selected at a full bar, so a retry re-sent the ones that had
    // already arrived, and a failed file looked finished. The other three upload paths keep only the failures.
    uploadMany.mockResolvedValue({
      results: [
        { filename: 'harbour.jpg', success: true, attachmentId: 9, url: 'https://wp.test/harbour.jpg' },
        { filename: 'dusk.tiff', success: false, error: 'File type not allowed' },
      ],
      total: 2,
      succeeded: 1,
      failed: 1,
    });
    render(<MediaUploadController opened onClose={vi.fn()} apiClient={makeApiClient()} campaigns={campaigns} defaultTarget="1" />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, {
      target: { files: [new File(['a'], 'harbour.jpg', { type: 'image/jpeg' }), new File(['b'], 'dusk.tiff', { type: 'image/tiff' })] },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Upload/i }));

    const reason = await screen.findByText('File type not allowed');
    expect(reason.querySelector('svg.mullion-role-glyph')).not.toBeNull();
    expect(screen.getAllByText('dusk.tiff').length).toBeGreaterThan(0);
    expect(screen.queryAllByText('harbour.jpg')).toHaveLength(0);
    expect(resetProgress).toHaveBeenCalled();
  });

  // [P81-B] Designer, 2026-11-03: Retry only where retrying can work. A refused file stays listed for the
  // record and is not sent again; files a dropped connection left are retried; Done once only refusals remain.
  describe('after a failed upload', () => {
    const pick = (...names: string[]) => {
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      const files = names.map((name) => new File([name], name, { type: 'image/jpeg' }));
      fireEvent.change(input, { target: { files } });
      return files;
    };
    const sentNames = (call: number) => (uploadMany.mock.calls[call]![0].files as File[]).map((f) => f.name);

    it('sends a refused file no more, and offers nothing once only refusals remain; Close ends the list', async () => {
      uploadMany.mockResolvedValueOnce({
        results: [
          { filename: 'harbour.jpg', success: true, attachmentId: 9, url: 'https://wp.test/harbour.jpg' },
          { filename: 'dusk.jpg', success: false, error: 'File too large' },
        ],
      });
      const onClose = vi.fn();
      render(<MediaUploadController opened onClose={onClose} apiClient={makeApiClient()} campaigns={campaigns} defaultTarget="1" />);
      pick('harbour.jpg', 'dusk.jpg');
      fireEvent.click(screen.getByRole('button', { name: 'Upload 2 files' }));
      await screen.findByText('File too large');

      // A new choice is uploaded alone, with the refused file still listed beside it.
      pick('pier.jpg');
      fireEvent.click(screen.getByRole('button', { name: 'Upload' }));
      await waitFor(() => expect(uploadMany).toHaveBeenCalledTimes(2));
      expect(sentNames(1)).toEqual(['pier.jpg']);

      await waitFor(() => expect(screen.queryByRole('button', { name: /^(Upload|Retry|Done)/ })).toBeNull());
      fireEvent.click(screen.getAllByRole('button', { name: 'Close' }).find((b) => b.textContent === 'Close')!);
      expect(onClose).toHaveBeenCalled();
    });

    it('keeps every file after a dropped connection and retries them all', async () => {
      uploadMany.mockRejectedValueOnce(new UploadRequestError('Upload failed.', 0));
      render(<MediaUploadController opened onClose={vi.fn()} apiClient={makeApiClient()} campaigns={campaigns} defaultTarget="1" />);
      pick('harbour.jpg', 'dusk.jpg');
      fireEvent.click(screen.getByRole('button', { name: 'Upload 2 files' }));

      fireEvent.click(await screen.findByRole('button', { name: 'Retry 2 files' }));
      expect(screen.getByText('The connection dropped before the upload finished.')).toBeTruthy();
      await waitFor(() => expect(uploadMany).toHaveBeenCalledTimes(2));
      expect(sentNames(1)).toEqual(['harbour.jpg', 'dusk.jpg']);
    });

    it('refuses every file of a request the server refused whole', async () => {
      uploadMany.mockRejectedValueOnce(new UploadRequestError('Permission denied.', 403));
      render(<MediaUploadController opened onClose={vi.fn()} apiClient={makeApiClient()} campaigns={campaigns} defaultTarget="1" />);
      pick('harbour.jpg', 'dusk.jpg');
      fireEvent.click(screen.getByRole('button', { name: 'Upload 2 files' }));
      await waitFor(() => expect(screen.getAllByText('Permission denied.')).toHaveLength(2));
      expect(screen.queryByRole('button', { name: /^(Upload|Retry|Done)/ }), 'nothing to send again').toBeNull();
    });

    it('retries only the general-library files whose request got no answer', async () => {
      const postForm = vi.fn()
        .mockResolvedValueOnce({ id: 'ov1' })
        .mockRejectedValueOnce(new TypeError('Failed to fetch'))
        .mockResolvedValueOnce({ id: 'ov2' });
      render(<MediaUploadController opened onClose={vi.fn()} apiClient={makeApiClient({ postForm })} campaigns={campaigns} />);
      pick('harbour.jpg', 'dusk.jpg');
      fireEvent.click(screen.getByRole('button', { name: 'Upload 2 files' }));
      fireEvent.click(await screen.findByRole('button', { name: 'Retry 1 file' }));
      await waitFor(() => expect(postForm).toHaveBeenCalledTimes(3));
      expect((postForm.mock.calls[2]![1] as FormData).get('file')).toHaveProperty('name', 'dusk.jpg');
    });
  });

  // [P81-B] Designer, 2026-11-03: the line replaces the toast while the dialog is open; a dialog closed mid-upload
  // gets a toast that offers "Open", which brings the list back as it was left.
  describe('where a failure is said', () => {
    const pick = (...names: string[]) => {
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(input, { target: { files: names.map((name) => new File([name], name, { type: 'image/jpeg' })) } });
    };

    it('raises no toast for a dropped connection while the dialog is open', async () => {
      const { notify } = await import('@/ui');
      vi.mocked(notify.show).mockClear();
      uploadMany.mockRejectedValueOnce(new UploadRequestError('Upload failed.', 0));
      render(<MediaUploadController opened onClose={vi.fn()} apiClient={makeApiClient()} campaigns={campaigns} defaultTarget="1" />);
      pick('harbour.jpg');
      fireEvent.click(screen.getByRole('button', { name: 'Upload' }));
      await screen.findByRole('button', { name: 'Retry 1 file' });
      expect(notify.show).not.toHaveBeenCalled();
    });

    it('lets the dialog close mid-upload, keeps the list, and offers Open in the toast', async () => {
      const { notify } = await import('@/ui');
      vi.mocked(notify.show).mockClear();
      let fail: (err: unknown) => void = () => {};
      uploadMany.mockReturnValueOnce(new Promise((_, reject) => { fail = reject; }));
      const onClose = vi.fn();
      const onReopen = vi.fn();
      const props = { onClose, onReopen, apiClient: makeApiClient(), campaigns, defaultTarget: '1' };
      const { rerender } = render(<MediaUploadController opened {...props} />);
      pick('harbour.jpg');
      fireEvent.click(screen.getByRole('button', { name: 'Upload' }));
      fireEvent.click(screen.getAllByRole('button', { name: 'Close' }).find((b) => b.textContent === 'Close')!);
      expect(onClose, 'closing is not blocked by the upload').toHaveBeenCalled();
      rerender(<MediaUploadController opened={false} {...props} />);

      await act(async () => { fail(new UploadRequestError('Upload failed.', 0)); });
      const options = vi.mocked(notify.show).mock.calls.at(-1)![0]!;
      expect(options.action?.label).toBe('Open');
      options.action!.onClick();
      expect(onReopen).toHaveBeenCalledOnce();
      rerender(<MediaUploadController opened {...props} />);
      expect(await screen.findByRole('button', { name: 'Retry 1 file' })).toBeTruthy();
    });
  });
});
