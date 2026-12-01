/**
 * The Media panel's campaign (P81-L, the user's decision D1, 2026-12-01): it previews a layout's automatic layers and is
 * not part of the layout, so it is remembered for this browser only when the layout is saved, and a layout with nothing
 * remembered starts with none.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import type { ApiClient } from '@/services/apiClient';

let campaignOptions = [{ id: '1', title: 'First' }, { id: '2', title: 'Second' }];
vi.mock('@/services/adminQuery', () => ({
  useAllCampaignOptions: () => campaignOptions,
  useMediaItems: () => ({ mediaItems: [] }),
}));

import { useBuilderCampaignMedia } from './useBuilderCampaignMedia';

const api = {} as ApiClient;
const KEY = 'mullion_builder_media_campaign_tpl-1';

function open(templateId: string | undefined = 'tpl-1') {
  return renderHook(({ opened }) => useBuilderCampaignMedia(api, opened, templateId), { initialProps: { opened: true } });
}

beforeEach(() => {
  localStorage.clear();
  campaignOptions = [{ id: '1', title: 'First' }, { id: '2', title: 'Second' }];
});

describe('useBuilderCampaignMedia', () => {
  it('starts with no campaign when none is remembered, not the first in the list', () => {
    const { result } = open();
    expect(result.current.selectedCampaignId).toBeNull();
  });

  it('forgets a campaign chosen and not saved, once the builder is reopened', () => {
    const { result, rerender } = open();
    act(() => result.current.setSelectedCampaignId('2'));
    expect(localStorage.getItem(KEY)).toBeNull();
    rerender({ opened: false });
    rerender({ opened: true });
    expect(result.current.selectedCampaignId).toBeNull();
  });

  it('remembers the campaign when the layout is saved, under the saved layout', () => {
    const { result, rerender } = open();
    act(() => result.current.setSelectedCampaignId('2'));
    act(() => result.current.rememberSelection('tpl-1'));
    rerender({ opened: false });
    rerender({ opened: true });
    expect(result.current.selectedCampaignId).toBe('2');
  });

  it('a layout saved with no campaign forgets the one remembered before', () => {
    localStorage.setItem(KEY, '2');
    const { result, rerender } = open();
    expect(result.current.selectedCampaignId).toBe('2');
    act(() => result.current.setSelectedCampaignId(null));
    act(() => result.current.rememberSelection('tpl-1'));
    rerender({ opened: false });
    rerender({ opened: true });
    expect(result.current.selectedCampaignId).toBeNull();
  });

  it('keeps the campaign chosen while the builder is open when the campaign list changes', () => {
    const { result, rerender } = open();
    act(() => result.current.setSelectedCampaignId('2'));
    campaignOptions = [...campaignOptions, { id: '3', title: 'Third' }];
    rerender({ opened: true });
    expect(result.current.selectedCampaignId).toBe('2');
  });

  it('ignores a campaign the builder wrote before it waited for a save', () => {
    localStorage.setItem('mullion_layout_builder_campaign_tpl-1', '2');
    const { result } = open();
    expect(result.current.selectedCampaignId).toBeNull();
  });

  it('a layout not yet saved opens with no campaign', () => {
    localStorage.setItem('mullion_layout_builder_campaign_new', '2');
    const { result } = open(undefined);
    expect(result.current.selectedCampaignId).toBeNull();
  });
});
