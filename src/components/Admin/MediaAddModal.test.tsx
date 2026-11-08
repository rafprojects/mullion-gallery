import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@/test/test-utils';
import { MediaAddModal } from './MediaAddModal';
import photoControl from '@/components/Galleries/Shared/PhotoControl.module.scss';

const defaults = {
  opened: true,
  onClose: vi.fn(),
  dropRef: { current: null } as React.RefObject<HTMLDivElement | null>,
  selectedFiles: [] as File[],
  onSelectFiles: vi.fn(),
  previewUrl: null,
  uploadTitle: '',
  onUploadTitleChange: vi.fn(),
  uploadCaption: '',
  onUploadCaptionChange: vi.fn(),
  uploadProgresses: null,
  uploading: false,
  onUpload: vi.fn(),
  externalUrl: '',
  onExternalUrlChange: vi.fn(),
  externalError: null,
  onFetchOEmbed: vi.fn(),
  externalLoading: false,
  onAddExternal: vi.fn(),
  externalPreview: null,
};

/** Returns a mutable ref that React will populate with the Paper element after render. */
function makeMutableDropRef() {
  return { current: null as HTMLDivElement | null };
}

describe('MediaAddModal', () => {
  it('keeps the media modal inside the active render tree', () => {
    render(<MediaAddModal {...defaults} />);
    const content = screen.getByText('Add External URL');
    // [P81-A] Dialogs portal into their provider's overlay root (P80-F), which carries its tokens,
    // so the guarantee is a provider scope above the dialog rather than the render container.
    expect(content.closest('[data-mullion-scope]')).not.toBeNull();
  });

  it('shows default hint text when not dragging', () => {
    render(<MediaAddModal {...defaults} />);
    expect(screen.getByText(/or drag & drop files here/i)).toBeInTheDocument();
  });

  it('shows drag-over hint on dragenter', async () => {
    const dropRef = makeMutableDropRef();
    render(<MediaAddModal {...defaults} dropRef={dropRef} />);
    // After render, dropRef.current is the Paper element (set by the ref prop).
    const el = dropRef.current!;

    await act(async () => { fireEvent.dragEnter(el); });

    expect(screen.getByText('Drop files here')).toBeInTheDocument();
  });

  // [P81-B] The theme's primary marks a file over the zone, as the rest of the product's targets, not Mantine's blue.
  it('marks a file over the drop zone in the theme primary', async () => {
    const dropRef = makeMutableDropRef();
    render(<MediaAddModal {...defaults} dropRef={dropRef} />);
    const el = dropRef.current!;
    expect(el.getAttribute('style')).toContain('2px dashed var(--mullion-color-border-strong)');
    await act(async () => { fireEvent.dragEnter(el); });
    expect(el.getAttribute('style')).toContain('var(--mullion-color-primary-stroke)');
    expect(el.getAttribute('style')).toContain('color-mix(in srgb, var(--mullion-color-primary) 14%, var(--mullion-color-surface))');
    expect(el.getAttribute('style')).not.toContain('--mantine-color');
  });

  // [P81-B] Designer, 2026-11-08: a drop zone is a place on the page, not an object that floats, so it is on the
  // dialog's ground, and its dashes are the 3:1 neutral because they are what marks it as a target.
  it('draws the drop zone on the dialog ground, not raised', () => {
    const dropRef = makeMutableDropRef();
    render(<MediaAddModal {...defaults} dropRef={dropRef} />);
    const el = dropRef.current!;
    expect(el).not.toHaveAttribute('data-raised');
    expect(el).not.toHaveAttribute('data-elevated');
  });

  it('restores default hint after dragleave', async () => {
    const dropRef = makeMutableDropRef();
    render(<MediaAddModal {...defaults} dropRef={dropRef} />);
    const el = dropRef.current!;

    await act(async () => { fireEvent.dragEnter(el); });
    expect(screen.getByText('Drop files here')).toBeInTheDocument();

    await act(async () => { fireEvent.dragLeave(el); });
    expect(screen.getByText(/or drag & drop files here/i)).toBeInTheDocument();
  });

  it('restores default hint after drop', async () => {
    const dropRef = makeMutableDropRef();
    render(<MediaAddModal {...defaults} dropRef={dropRef} />);
    const el = dropRef.current!;

    await act(async () => { fireEvent.dragEnter(el); });
    expect(screen.getByText('Drop files here')).toBeInTheDocument();

    await act(async () => { fireEvent.drop(el); });
    expect(screen.getByText(/or drag & drop files here/i)).toBeInTheDocument();
  });

  it('calls onSelectFiles with dropped files', async () => {
    const onSelectFiles = vi.fn();
    const dropRef = makeMutableDropRef();
    render(<MediaAddModal {...defaults} dropRef={dropRef} onSelectFiles={onSelectFiles} />);
    const el = dropRef.current!;

    const file = new File([''], 'photo.jpg', { type: 'image/jpeg' });
    await act(async () => {
      fireEvent.drop(el, { dataTransfer: { files: [file] } });
    });

    expect(onSelectFiles).toHaveBeenCalledWith([file]);
  });

  it('hides the "Add to" selector when no targetOptions are provided', () => {
    render(<MediaAddModal {...defaults} />);
    expect(screen.queryByRole('combobox', { name: 'Add to' })).toBeNull();
  });

  it('shows the "Add to" selector when targetOptions are provided', () => {
    render(
      <MediaAddModal
        {...defaults}
        targetOptions={[{ value: '__general__', label: 'General library' }, { value: '1', label: 'Campaign One' }]}
        targetValue="__general__"
        onTargetChange={vi.fn()}
      />,
    );
    expect(screen.getByRole('combobox', { name: 'Add to' })).toBeInTheDocument();
  });

  it('does not register listeners when modal is closed', async () => {
    const onSelectFiles = vi.fn();
    const dropRef = makeMutableDropRef();
    render(<MediaAddModal {...defaults} opened={false} dropRef={dropRef} onSelectFiles={onSelectFiles} />);
    // dropRef.current may be null since Modal doesn't render children when closed
    const el = dropRef.current;
    if (el) {
      await act(async () => { fireEvent.drop(el, { dataTransfer: { files: [new File([''], 'x.jpg')] } }); });
      expect(onSelectFiles).not.toHaveBeenCalled();
    }
    // If el is null (modal not rendered), the test passes implicitly — listeners cannot attach
    expect(el).toBeNull();
  });

  it('says a failed upload in words with the danger glyph, and names each bar by its file', () => {
    // [P81-A] Designer, 2026-11-03: a failure is not left to the colour red (rule 5).
    const files = [new File(['a'], 'harbour.jpg', { type: 'image/jpeg' }), new File(['b'], 'dusk.jpg', { type: 'image/jpeg' })];
    render(
      <MediaAddModal {...defaults} selectedFiles={files} uploadProgresses={[40, 100]} uploadErrors={[null, 'File too large']} />,
    );
    const failure = screen.getByText('File too large');
    expect(failure.querySelector('svg.mullion-role-glyph')).not.toBeNull();
    expect(screen.getByRole('progressbar', { name: 'harbour.jpg' }).getAttribute('aria-valuenow')).toBe('40');
  });

  // [P81-B] Designer, 2026-11-03: the button names what pressing it does, and Retry is offered only
  // where retrying can work. A refused file stays listed for the record and is not sent again.
  describe('after a failed upload', () => {
    const harbour = new File(['a'], 'harbour.jpg', { type: 'image/jpeg' });
    const dusk = new File(['b'], 'dusk.jpg', { type: 'image/jpeg' });

    // [P81-B] Designer, 2026-11-03: the line replaces the toast while the dialog is open, so it is announced, once.
    it('offers to retry the files a dropped connection left, and says why, as an alert', () => {
      render(<MediaAddModal {...defaults} selectedFiles={[harbour, dusk]} interruption="The connection dropped before the upload finished." />);
      expect(screen.getByRole('button', { name: 'Retry 2 files' })).toBeTruthy();
      const why = screen.getByRole('alert');
      expect(why).toHaveTextContent('The connection dropped before the upload finished.');
      expect(why.querySelector('svg.mullion-role-glyph')).not.toBeNull();
    });

    // [P81-B] Designer, 2026-11-03: nothing in the section can be sent, so it offers nothing; the footer's Close is
    // the one way out, and an upload commits when it finishes, so there is nothing to cancel.
    it('offers nothing to press when only refused files remain, and its footer says Close', () => {
      const onClose = vi.fn();
      render(<MediaAddModal {...defaults} selectedFiles={[dusk]} uploadErrors={['File too large']} onClose={onClose} />);
      expect(screen.queryByRole('button', { name: /^(Upload|Retry|Done)/ })).toBeNull();
      expect(screen.getByText('File too large')).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull();
      // The footer's, beside the header's ×, which is named the same and does the same.
      fireEvent.click(screen.getAllByRole('button', { name: 'Close' }).find((b) => b.textContent === 'Close')!);
      expect(onClose).toHaveBeenCalled();
    });

    it('counts the queue once, as the list\'s heading, and names a single file at the top', () => {
      const { unmount } = render(<MediaAddModal {...defaults} selectedFiles={[harbour, dusk]} />);
      expect(screen.getAllByText('2 files queued')).toHaveLength(1);
      unmount();
      render(<MediaAddModal {...defaults} selectedFiles={[harbour]} />);
      expect(screen.getAllByText('harbour.jpg').length).toBeGreaterThan(1);
    });

    it('counts and uploads only the queued files, beside a refused one', () => {
      render(<MediaAddModal {...defaults} selectedFiles={[harbour, dusk]} uploadErrors={[null, 'File too large']} />);
      expect(screen.getByRole('button', { name: 'Upload' })).toBeTruthy();
      expect(screen.getAllByText('1 file queued').length).toBeGreaterThan(0);
      // One file goes, so the single file's title and caption apply to it.
      expect(screen.getByRole('textbox', { name: 'Title' })).toBeTruthy();
    });

    // [P81-B] Designer, 2026-11-03: a control on a photo is the photo-control family (rules 21 and 24).
    it('gives a refused file a remove button, neutral by rule 22 and drawn as a photo control', () => {
      const onRemoveFile = vi.fn();
      render(<MediaAddModal {...defaults} selectedFiles={[harbour, dusk]} uploadErrors={[null, 'File too large']} onRemoveFile={onRemoveFile} onClearFiles={vi.fn()} />);
      const remove = screen.getByRole('button', { name: 'Remove dusk.jpg' });
      expect(remove).not.toHaveAttribute('data-mullion-tone', 'danger');
      expect(remove.className).toContain(photoControl.control);
      expect(screen.getByRole('button', { name: 'Clear all' })).not.toHaveAttribute('data-mullion-tone', 'danger');
      fireEvent.click(remove);
      expect(onRemoveFile).toHaveBeenCalledWith(1);
    });

    // [P81-B] A thumbnail waits on a well and is edged in the theme's border; a refused one in the danger draw colour.
    it('frames each thumbnail on the ladder, and a refused one in danger', () => {
      render(<MediaAddModal {...defaults} selectedFiles={[harbour, dusk]} uploadErrors={[null, 'File too large']} />);
      const frame = (name: string) => screen.getAllByAltText(name)[0]!.parentElement!.getAttribute('style') ?? '';
      expect(frame('harbour.jpg')).toContain('var(--mullion-color-border)');
      expect(frame('harbour.jpg')).toContain('var(--mullion-color-surface2)');
      expect(frame('dusk.jpg')).toContain('var(--mullion-error-text)');
    });

    it('draws a bar only for a file being sent, matched to its own progress', () => {
      render(<MediaAddModal {...defaults} uploading selectedFiles={[dusk, harbour]} uploadErrors={['File too large', null]} uploadProgresses={[60]} />);
      expect(screen.getAllByRole('progressbar')).toHaveLength(1);
      expect(screen.getByRole('progressbar', { name: 'harbour.jpg' }).getAttribute('aria-valuenow')).toBe('60');
    });
  });
});
