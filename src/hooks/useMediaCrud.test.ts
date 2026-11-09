/**
 * Tests for useMediaCrud — covers the uncovered branch at line 89
 * (rescan returns no updates) and other key paths.
 */
import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useMediaCrud } from './useMediaCrud';
import type { ApiClient } from '@/services/apiClient';
import type { MediaItem } from '@/types';
import type { QueryClient } from '@tanstack/react-query';

vi.mock('@/ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/ui')>()),
  notify: { show: vi.fn(), hide: vi.fn(), update: vi.fn() },
}));

function makeItem(id = 'm1'): MediaItem {
  return { id, type: 'image', source: 'upload', url: `/${id}.jpg`, order: 1 };
}

function makeHook(apiOverrides: Partial<ApiClient> = {}) {
  const setMedia = vi.fn();
  const mutateMedia = vi.fn().mockResolvedValue(undefined);
  const queryClient = { setQueryData: vi.fn() } as unknown as QueryClient;
  const apiClient = {
    delete: vi.fn().mockResolvedValue({}),
    patch: vi.fn().mockResolvedValue(makeItem()),
    post: vi.fn().mockResolvedValue({ updated: 0, total: 5, message: 'ok' }),
    getBaseUrl: () => 'https://test',
    ...apiOverrides,
  } as unknown as ApiClient;
  const { result } = renderHook(() =>
    useMediaCrud({ apiClient, campaignId: 'c1', setMedia, queryClient, mutateMedia }),
  );
  return { result, apiClient, setMedia, mutateMedia };
}

describe('useMediaCrud — handleRescanTypes', () => {
  it('shows "all correct" message when no items were updated (line 89 else branch)', async () => {
    const { notify } = await import('@/ui');
    const { result } = makeHook({ post: vi.fn().mockResolvedValue({ updated: 0, total: 5, message: 'ok' }) });
    await act(async () => result.current.handleRescanTypes());
    expect(notify.show).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'All media types are correct.' }),
    );
    expect(result.current.rescanning).toBe(false);
  });

  it('shows update count and calls mutateMedia when items were updated', async () => {
    const { notify } = await import('@/ui');
    const mutateMedia = vi.fn().mockResolvedValue(undefined);
    const setMedia = vi.fn();
    const apiClient = {
      post: vi.fn().mockResolvedValue({ updated: 3, total: 10, message: 'ok' }),
      getBaseUrl: () => 'https://test',
    } as unknown as ApiClient;
    const { result } = renderHook(() =>
      useMediaCrud({ apiClient, campaignId: 'c1', setMedia, queryClient: { setQueryData: vi.fn() } as unknown as QueryClient, mutateMedia }),
    );
    await act(async () => result.current.handleRescanTypes());
    expect(mutateMedia).toHaveBeenCalled();
    expect(notify.show).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining('3 of 10') }),
    );
  });

  it('shows error notification when rescan throws', async () => {
    const { notify } = await import('@/ui');
    const { result } = makeHook({ post: vi.fn().mockRejectedValue(new Error('rescan failed')) });
    await act(async () => result.current.handleRescanTypes());
    expect(notify.show).toHaveBeenCalledWith(expect.objectContaining({ title: 'Rescan failed' }));
    expect(result.current.rescanning).toBe(false);
  });
});

describe('useMediaCrud — handleDelete and confirmDelete', () => {
  it('confirmDelete is a no-op when deleteItem is null', async () => {
    const { result, apiClient } = makeHook();
    await act(async () => result.current.confirmDelete());
    expect(apiClient.delete).not.toHaveBeenCalled();
  });

  it('handleDelete sets the deleteItem', async () => {
    const { result } = makeHook();
    const item = makeItem();
    await act(async () => result.current.handleDelete(item));
    expect(result.current.deleteItem).toEqual(item);
  });
});

// [P81-E] The editor carries the image's own alt text, and an emptied title clears it rather than being left out.
describe('useMediaCrud: the media editor', () => {
  it('opens with the item\'s alt text and saves alt, caption and an emptied title', async () => {
    const item: MediaItem = { ...makeItem(), title: 'Heron', caption: 'Dawn', alt: 'A heron on a post' };
    const updated: MediaItem = { ...item, title: '', alt: 'A grey heron on a post' };
    const put = vi.fn().mockResolvedValue(updated);
    const { result, setMedia } = makeHook({ put } as Partial<ApiClient>);

    act(() => result.current.openEdit(item));
    expect(result.current.editingAlt).toBe('A heron on a post');

    act(() => {
      result.current.setEditingAlt('A grey heron on a post');
      result.current.setEditingTitle('');
    });
    await act(async () => { await result.current.saveEdit(); });

    expect(put).toHaveBeenCalledWith('/wp-json/mullion-gallery/v1/campaigns/c1/media/m1', {
      title: '', caption: 'Dawn', alt: 'A grey heron on a post', thumbnail: undefined,
    });
    // The server answers with the updated item, which replaces the old one in the list.
    const replace = setMedia.mock.calls.at(-1)![0] as (m: MediaItem[]) => MediaItem[];
    expect(replace([item])).toEqual([updated]);
  });
});
