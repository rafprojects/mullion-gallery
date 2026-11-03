import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '../../../test/test-utils';
import { Lightbox } from './Lightbox';
import photoControl from './PhotoControl.module.scss';
import styles from './Lightbox.module.scss';
import type { MediaItem } from '@/types';

const image = (id: string, caption?: string): MediaItem => ({
  id,
  url: `https://example.com/${id}.jpg`,
  type: 'image',
  caption,
  width: 800,
  height: 600,
});

const video = (id: string): MediaItem => ({
  id,
  url: `https://example.com/${id}.mp4`,
  type: 'video',
  caption: 'A video',
  width: 1280,
  height: 720,
});

const videoEmbed = (id: string): MediaItem => ({
  id,
  url: `https://example.com/${id}.mp4`,
  embedUrl: `https://www.youtube.com/embed/${id}`,
  type: 'video',
  caption: 'Embedded video',
  width: 1280,
  height: 720,
});

const MEDIA = [image('a', 'Image A'), image('b', 'Image B'), image('c', 'Image C')];

const open = (extra = {}) =>
  render(
    <Lightbox
      isOpen={true}
      media={MEDIA}
      currentIndex={0}
      onPrev={vi.fn()}
      onNext={vi.fn()}
      onClose={vi.fn()}
      {...extra}
    />,
  );

describe('Lightbox', () => {
  it('renders nothing when isOpen=false', () => {
    render(
      <Lightbox
        isOpen={false}
        media={MEDIA}
        currentIndex={0}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('renders dialog when isOpen=true', async () => {
    open();
    await waitFor(() => expect(screen.getByRole('dialog')).toBeInTheDocument());
  });

  it('shows the current image alt text', async () => {
    open({ currentIndex: 1 });
    await waitFor(() => expect(screen.getByAltText('Image B')).toBeInTheDocument());
  });

  it('shows counter text', async () => {
    open();
    await waitFor(() => expect(screen.getByText('1 / 3')).toBeInTheDocument());
  });

  it('shows caption when present', async () => {
    open({ currentIndex: 0 });
    await waitFor(() => expect(screen.getByText('Image A')).toBeInTheDocument());
  });

  // [P81-B] "Media Caption" was offered in Settings > Typography since P21-I and never applied.
  it('styles the caption with the Media Caption override', async () => {
    open({ currentIndex: 0, captionStyle: { color: 'rgb(255, 0, 0)' } });
    await waitFor(() => expect(getComputedStyle(screen.getByText('Image A')).color).toBe('rgb(255, 0, 0)'));
  });

  it('calls onClose when the space beside the image is clicked', async () => {
    const onClose = vi.fn();
    open({ onClose });
    await waitFor(() => screen.getByRole('dialog'));
    // P81-B: the dialog fills the screen, so the "backdrop" is its stage around the media.
    fireEvent.click(screen.getByRole('img').parentElement!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does not close when the image itself is clicked', async () => {
    const onClose = vi.fn();
    open({ onClose });
    fireEvent.click(await screen.findByRole('img'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('calls onClose when close button is clicked', async () => {
    const onClose = vi.fn();
    open({ onClose });
    await waitFor(() => screen.getByLabelText('Close lightbox'));
    fireEvent.click(screen.getByLabelText('Close lightbox'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose on Escape key', async () => {
    const onClose = vi.fn();
    open({ onClose });
    await waitFor(() => screen.getByRole('dialog'));
    // P81-B: Escape is the dialog's, which closes only the top dialog.
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onPrev on ArrowLeft key', async () => {
    const onPrev = vi.fn();
    open({ onPrev, currentIndex: 1 });
    // P81-B: on the dialog, where a key pressed inside it arrives; a dialog stops it before `window`.
    fireEvent.keyDown(await screen.findByLabelText('Close lightbox'), { key: 'ArrowLeft' });
    expect(onPrev).toHaveBeenCalledTimes(1);
  });

  it('calls onNext on ArrowRight key', async () => {
    const onNext = vi.fn();
    open({ onNext });
    fireEvent.keyDown(await screen.findByLabelText('Close lightbox'), { key: 'ArrowRight' });
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it('shows prev/next arrows for multi-item media', async () => {
    open({ currentIndex: 1 });
    await waitFor(() => screen.getByRole('dialog'));
    expect(screen.getByLabelText('Previous image (lightbox)')).toBeInTheDocument();
    expect(screen.getByLabelText('Next image (lightbox)')).toBeInTheDocument();
  });

  it('prev arrow calls onPrev', async () => {
    const onPrev = vi.fn();
    open({ onPrev, currentIndex: 1 });
    await waitFor(() => screen.getByLabelText('Previous image (lightbox)'));
    fireEvent.click(screen.getByLabelText('Previous image (lightbox)'));
    expect(onPrev).toHaveBeenCalledTimes(1);
  });

  it('next arrow calls onNext', async () => {
    const onNext = vi.fn();
    open({ onNext });
    await waitFor(() => screen.getByLabelText('Next image (lightbox)'));
    fireEvent.click(screen.getByLabelText('Next image (lightbox)'));
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it('renders video element for video items without embedUrl', async () => {
    render(
      <Lightbox
        isOpen={true}
        media={[video('v1')]}
        currentIndex={0}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    await waitFor(() => expect(document.querySelector('video')).toBeInTheDocument());
  });

  it('renders iframe for embedded videos', async () => {
    render(
      <Lightbox
        isOpen={true}
        media={[videoEmbed('yt1')]}
        currentIndex={0}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    await waitFor(() => expect(document.querySelector('iframe')).toBeInTheDocument());
  });

  // ── Lightbox sizing settings ────────────────────────────────────────────

  it('applies custom videoMaxWidth to embedded video iframe', async () => {
    render(
      <Lightbox
        isOpen={true}
        media={[videoEmbed('yt2')]}
        currentIndex={0}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        onClose={vi.fn()}
        videoMaxWidth={800}
        videoMaxWidthUnit="px"
      />,
    );
    await waitFor(() => {
      const iframe = document.querySelector('iframe') as HTMLIFrameElement;
      expect(iframe).toBeInTheDocument();
      expect(iframe.style.maxWidth).toBe('800px');
    });
  });

  it('applies custom videoHeight to embedded video iframe', async () => {
    render(
      <Lightbox
        isOpen={true}
        media={[videoEmbed('yt3')]}
        currentIndex={0}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        onClose={vi.fn()}
        videoHeight={60}
        videoHeightUnit="vh"
      />,
    );
    await waitFor(() => {
      const iframe = document.querySelector('iframe') as HTMLIFrameElement;
      expect(iframe).toBeInTheDocument();
      expect(iframe.style.height).toBe('60vh');
    });
  });

  it('applies custom videoMaxWidth to native video element', async () => {
    render(
      <Lightbox
        isOpen={true}
        media={[video('v2')]}
        currentIndex={0}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        onClose={vi.fn()}
        videoMaxWidth={700}
        videoMaxWidthUnit="px"
      />,
    );
    await waitFor(() => {
      const vid = document.querySelector('video') as HTMLVideoElement;
      expect(vid).toBeInTheDocument();
      expect(vid.style.maxWidth).toBe('700px');
    });
  });

  it('applies custom mediaMaxHeight to image', async () => {
    render(
      <Lightbox
        isOpen={true}
        media={MEDIA}
        currentIndex={0}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        onClose={vi.fn()}
        mediaMaxHeight="75vh"
      />,
    );
    // [P81-A] The cap reaches the media's rule as a property, where it meets the row's 100%.
    await waitFor(() => expect(document.querySelector('img')).toBeInTheDocument());
    const stage = document.querySelector('img')!.parentElement!.parentElement!;
    expect(stage.style.getPropertyValue('--lightbox-media-max')).toBe('75vh');
  });

  // ── Focus management (P45-A12) ─────────────────────────────────────────────

  it('moves focus to the close button when opened', async () => {
    open();
    const closeBtn = await screen.findByLabelText('Close lightbox');
    // The dialog moves initial focus a frame after it opens.
    await waitFor(() => expect(document.activeElement).toBe(closeBtn));
  });

  it('is modal: the page behind it leaves the accessibility tree while it is open', async () => {
    // P81-B: the framework dialog contains focus with guards rather than a Tab handler,
    // and hides the rest of the page from assistive technology (e2e/lightbox.spec.ts walks Tab).
    render(
      <>
        <button type="button">Behind the lightbox</button>
        <Lightbox isOpen media={MEDIA} currentIndex={0} onPrev={vi.fn()} onNext={vi.fn()} onClose={vi.fn()} />
      </>,
    );
    await screen.findByRole('dialog');
    expect(screen.queryByRole('button', { name: 'Behind the lightbox' })).toBeNull();
  });

  // ── The designer's pass (2026-10-27) ──────────────────────────────────────

  it('paints an opaque black, so nothing under it shows through (designer, 2026-11-03)', async () => {
    // At 0.93 the viewer's own close cross and caption showed through, at ΔE00 3.1 and 2.9.
    open();
    expect((await screen.findByRole('dialog')).style.background).toBe('rgb(0, 0, 0)');
  });

  it('draws its three controls as the viewer close button\'s family', async () => {
    // White on black 0.60 over the photo, 0.75 on hover; they were a fixed teal pair.
    open();
    for (const name of ['Close lightbox', 'Previous image (lightbox)', 'Next image (lightbox)']) {
      const control = await screen.findByRole('button', { name });
      expect(control.className, name).toContain(photoControl.control);
      expect(control.getAttribute('data-variant'), name).toBe('subtle');
    }
  });

  it('announces a photo change once, politely, as its caption and position', async () => {
    const { rerender } = open();
    const dialog = await screen.findByRole('dialog');
    const live = dialog.querySelectorAll('[aria-live]');
    expect(live).toHaveLength(1);
    expect(live[0]!.getAttribute('aria-live')).toBe('polite');
    expect(live[0]!.getAttribute('aria-atomic')).toBe('true');
    expect(live[0]!.textContent).toBe('Image A, 1 of 3');
    rerender(<Lightbox isOpen media={MEDIA} currentIndex={1} onPrev={vi.fn()} onNext={vi.fn()} onClose={vi.fn()} />);
    expect(dialog.querySelector('[aria-live]')!.textContent).toBe('Image B, 2 of 3');
  });

  it('announces the position alone when a photo has no caption', async () => {
    open({ media: [image('a'), image('b')], currentIndex: 1 });
    const dialog = await screen.findByRole('dialog');
    expect(dialog.querySelector('[aria-live]')!.textContent).toBe('2 of 2');
  });

  it('keeps the caption in the stage\'s flow, in the row under the photo', async () => {
    open();
    const caption = await screen.findByText('Image A');
    const stage = document.querySelector(`.${styles.stage}`)!;
    const rows = [...stage.children].map((el) => el.className);
    const media = rows.findIndex((c) => c.includes(styles.media!));
    const captionRow = rows.findIndex((c) => c.includes(styles.caption!));
    expect(media).toBeGreaterThanOrEqual(0);
    expect(captionRow).toBeGreaterThan(media);
    expect(stage.children[captionRow]!.contains(caption)).toBe(true);
  });

  describe('the keyboard hint', () => {
    const pointer = (fine: boolean) =>
      vi.spyOn(window, 'matchMedia').mockImplementation(
        (query: string) =>
          ({ matches: fine && query === '(hover: hover) and (pointer: fine)', media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }) as unknown as MediaQueryList,
      );

    it('shows to a fine pointer, inside the caption block so it sits above the caption', async () => {
      sessionStorage.clear();
      const spy = pointer(true);
      open();
      const hint = await screen.findByTestId('lightbox-keyboard-hint');
      expect(hint.parentElement!.className).toContain(styles.caption);
      spy.mockRestore();
    });

    it('stays away from a coarse pointer, which has no keys to press', async () => {
      sessionStorage.clear();
      const spy = pointer(false);
      open();
      await screen.findByRole('dialog');
      expect(screen.queryByTestId('lightbox-keyboard-hint')).toBeNull();
      expect(sessionStorage.getItem('lightbox-hint-shown')).toBeNull();
      spy.mockRestore();
    });
  });

  it('uses hardcoded defaults when no sizing props provided', async () => {
    render(
      <Lightbox
        isOpen={true}
        media={[videoEmbed('yt4')]}
        currentIndex={0}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    await waitFor(() => {
      const iframe = document.querySelector('iframe') as HTMLIFrameElement;
      expect(iframe).toBeInTheDocument();
      expect(iframe.style.maxWidth).toBe('1100px');
      expect(iframe.style.height).toBe('70dvh');
    });
  });
});
