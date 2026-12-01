import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { safeLocalStorage } from '@mullion/shared-utils';
import type { ApiClient } from '@/services/apiClient';
import type { MediaItem } from '@/types';
import { useAllCampaignOptions, useMediaItems } from '@/services/adminQuery';

interface Campaign {
  id: number;
  title: string;
}

interface UseBuilderCampaignMediaResult {
  campaigns: Campaign[];
  media: MediaItem[];
  selectedCampaignId: string | null;
  setSelectedCampaignId: Dispatch<SetStateAction<string | null>>;
  /** Remember the campaign chosen (or none) for the layout just saved, in this browser. */
  rememberSelection: (templateId: string) => void;
}

// A new key: the old one (`mullion_layout_builder_campaign_<id>`) holds choices written without a save.
const storageKey = (templateId: string) => `mullion_builder_media_campaign_${templateId}`;

/**
 * Fetches the campaign list and the chosen campaign's media. The campaign previews the layout's automatic layers and is
 * not part of the layout: [P81-L] it is remembered per layout when the layout is saved (the user, 2026-12-01), and a
 * layout with nothing remembered opens with none. It was written the moment it was chosen, and defaulted to the first.
 */
export function useBuilderCampaignMedia(
  apiClient: ApiClient,
  opened: boolean,
  initialTemplateId: string | undefined,
): UseBuilderCampaignMediaResult {
  const campaignOptions = useAllCampaignOptions(apiClient, 'all', opened);
  const campaigns = useMemo(
    () => campaignOptions.map((campaign) => ({ id: Number(campaign.id), title: campaign.title })),
    [campaignOptions],
  );

  // A layout not yet saved has nothing remembered.
  const campaignSelectionStorageKey = useMemo(() => (initialTemplateId ? storageKey(initialTemplateId) : null), [initialTemplateId]);

  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);
  // The key restored for in this opening: a campaign list that changes while open must not undo the choice made.
  const restoredFor = useRef<string | null>(null);

  useEffect(() => {
    if (!opened) {
      restoredFor.current = null;
      return;
    }
    const key = campaignSelectionStorageKey ?? '';
    if (restoredFor.current === key || campaigns.length === 0) return;
    restoredFor.current = key;
    const saved = key ? safeLocalStorage.getItem(key) : null;
    setSelectedCampaignId(saved && campaigns.some((c) => String(c.id) === saved) ? saved : null);
  }, [opened, campaigns, campaignSelectionStorageKey]);

  const rememberSelection = useCallback((templateId: string) => {
    const key = storageKey(templateId);
    if (selectedCampaignId) safeLocalStorage.setItem(key, selectedCampaignId);
    else safeLocalStorage.removeItem(key);
    // Saving a new layout gives it its id, and the key with it; the choice is already the one remembered there.
    restoredFor.current = key;
  }, [selectedCampaignId]);

  const { mediaItems: campaignMedia } = useMediaItems(apiClient, opened ? (selectedCampaignId ?? '') : '');
  const media = useMemo(() => campaignMedia ?? [], [campaignMedia]);

  return { campaigns, media, selectedCampaignId, setSelectedCampaignId, rememberSelection };
}
