/**
 * MediaPickerSidebar — campaign media list for assigning images to layout slots.
 *
 * Supports:
 * - Click-to-assign: select a slot first, then click a media item to assign it
 * - Drag-to-slot: drag a media item from the sidebar onto a canvas slot
 * - Auto-assign all: fill all slots in order from campaign media
 * - Visual feedback: badge showing which slot a media item is assigned to
 */

import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  IconWand,
  IconX,
  IconSearch,
  IconLayoutList,
  IconLayoutGrid,
  IconChevronDown,
  IconArrowsRandom,
  IconArrowRight,
  IconArrowLeft,
  IconTrash,
} from '@tabler/icons-react';
import type { LayoutSlot, LayoutTemplate, MediaItem } from '@/types';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { uiRem, Stack, Group, Text, Badge, Button, UnstyledButton, TextInput, Menu, Tooltip, Image, ScrollArea, SegmentedControl, Box } from '@/ui';
import { BrandPlaceholder } from './CanvasChrome';

// ── Props ────────────────────────────────────────────────────

export interface MediaPickerSidebarProps {
  media: MediaItem[];
  template: LayoutTemplate;
  selectedSlotIds: Set<string>;
  /** Called to assign a media item to a specific slot (with cross-campaign metadata). */
  onAssignMedia: (slotId: string, mediaId: string, meta?: { attachmentId?: number; url?: string }) => void;
  /** Called to clear a slot's fixed media assignment. */
  onClearMedia: (slotId: string) => void;
  /** Called to auto-assign all media in order. */
  onAutoAssign: () => void;
}

// ── Helpers ──────────────────────────────────────────────────

/** Build a reverse map: mediaId → slotIndex[] (1-based) for badge display.
 *  A single media item can be assigned to multiple slots. */
function buildMediaSlotMap(
  slots: LayoutSlot[],
): Map<string, number[]> {
  const map = new Map<string, number[]>();
  slots.forEach((slot, idx) => {
    if (slot.mediaId) {
      const existing = map.get(slot.mediaId) ?? [];
      existing.push(idx + 1);
      map.set(slot.mediaId, existing);
    }
  });
  return map;
}

/**
 * A media thumbnail. One whose file fails, or that has none, shows the brand placeholder rather than the browser's
 * broken image (P81-B; designer, 2026-11-03, the builder pass §4.9).
 */
function MediaThumb({ src, width, height, radius }: { src: string; width: number | string; height: number; radius?: number }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!src || failedSrc === src) {
    return (
      <Box style={{ width, height, flexShrink: 0, borderRadius: radius ?? 0, overflow: 'hidden' }}>
        <BrandPlaceholder size="thumb" />
      </Box>
    );
  }
  return (
    <Image src={src} alt="" width={width} height={height} radius={radius ?? 0} fit="cover" style={{ flexShrink: 0 }}
      onError={() => setFailedSrc(src)} />
  );
}

// ── Component ────────────────────────────────────────────────

export function MediaPickerSidebar({
  media,
  template,
  selectedSlotIds,
  onAssignMedia,
  onClearMedia,
  onAutoAssign,
}: MediaPickerSidebarProps) {
  const { t } = useTranslation('mullion');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  // Which media items are assigned to which slots
  const mediaSlotMap = useMemo(
    () => buildMediaSlotMap(template.slots),
    [template.slots],
  );

  // The single selected slot (for click-to-assign)
  const singleSelectedSlotId = useMemo(() => {
    if (selectedSlotIds.size !== 1) return undefined;
    return Array.from(selectedSlotIds)[0];
  }, [selectedSlotIds]);

  const filteredMedia = useMemo(
    () =>
      media.filter(
        (m) =>
          !searchQuery ||
          m.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (m as { caption?: string }).caption?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          m.type?.toLowerCase().includes(searchQuery.toLowerCase()),
      ),
    [media, searchQuery],
  );

  // Auto-fill reverse: slots in reverse order, media in forward order
  const handleAutoAssignReverse = useCallback(() => {
    const slots = [...template.slots].reverse();
    slots.forEach((slot, idx) => {
      const item = media[idx];
      if (!item) return;
      onAssignMedia(slot.id, item.id, {
        ...(item.attachmentId !== undefined ? { attachmentId: item.attachmentId } : {}),
        url: item.url,
      });
    });
  }, [template.slots, media, onAssignMedia]);

  // Shuffle & fill: Fisher-Yates shuffle then assign in slot order
  const handleShuffleAssign = useCallback(() => {
    const shuffled = [...media];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
    }
    template.slots.forEach((slot, idx) => {
      if (idx < shuffled.length) {
        const item = shuffled[idx]!;
        onAssignMedia(slot.id, item.id, {
          ...(item.attachmentId !== undefined ? { attachmentId: item.attachmentId } : {}),
          url: item.url,
        });
      }
    });
  }, [template.slots, media, onAssignMedia]);

  // Clear all slot assignments
  const handleClearAll = useCallback(() => {
    template.slots.forEach((slot) => {
      if (slot.mediaId) onClearMedia(slot.id);
    });
  }, [template.slots, onClearMedia]);

  // Handle click on a media item: assign to selected slot
  const handleMediaClick = useCallback(
    (mediaItem: MediaItem) => {
      if (!singleSelectedSlotId) return;
      onAssignMedia(singleSelectedSlotId, mediaItem.id, {
        ...(mediaItem.attachmentId !== undefined ? { attachmentId: mediaItem.attachmentId } : {}),
        url: mediaItem.url,
      });
    },
    [singleSelectedSlotId, onAssignMedia],
  );

  // [P81-B] One translated sentence: it was English template text around the name.
  const itemName = useCallback(
    (item: MediaItem, slots: number[] | undefined) => {
      const name = item.title || t('lb_mps_media_n', 'Media #{{n}}', { n: item.order + 1 });
      return slots && slots.length > 0
        ? t('lb_mps_item_assigned', '{{name}}, assigned to {{slots}}', {
          name,
          slots: slots.map((n) => t('lb_mps_slot_n', 'Slot {{n}}', { n })).join(', '),
        })
        : t('lb_mps_item_unassigned', '{{name}}, unassigned', { name });
    },
    [t],
  );

  // Handle drag start: store mediaId + metadata in dataTransfer
  const handleDragStart = useCallback(
    (e: React.DragEvent<HTMLButtonElement>, mediaItem: MediaItem) => {
      e.dataTransfer.setData('application/x-mullion-media-id', mediaItem.id);
      e.dataTransfer.setData('application/x-mullion-media-meta', JSON.stringify({
        attachmentId: mediaItem.attachmentId,
        url: mediaItem.url,
      }));
      e.dataTransfer.effectAllowed = 'copy';
    },
    [],
  );

  // Clear assignment for a slot
  const handleClearSlotMedia = useCallback(
    (slotId: string) => {
      onClearMedia(slotId);
    },
    [onClearMedia],
  );

  return (
    <Stack gap="sm" style={{ height: '100%' }}>
      <Group justify="space-between" wrap="nowrap">
        <Text size="sm" weight={600}>
          {t('lb_mps_media_count', 'Media ({{count}})', { count: media.length })}
        </Text>
        <Menu>
          <Menu.Trigger render={<Button size="xs"
              variant="light"
              leftSection={<IconWand size={14} />}
              rightSection={<IconChevronDown size={12} />}
              disabled={media.length === 0 || template.slots.length === 0} />}>
              {t('lb_mps_auto', 'Auto')}
            </Menu.Trigger>
          <Menu.Content width={190}>
            <Menu.Item leftSection={<IconArrowRight size={13} />} onClick={onAutoAssign}>
              {t('lb_mps_autofill_fwd', 'Auto-fill (forward)')}
            </Menu.Item>
            <Menu.Item leftSection={<IconArrowLeft size={13} />} onClick={handleAutoAssignReverse}>
              {t('lb_mps_autofill_rev', 'Auto-fill (reverse)')}
            </Menu.Item>
            <Menu.Item leftSection={<IconArrowsRandom size={13} />} onClick={handleShuffleAssign}>
              {t('lb_mps_shuffle', 'Shuffle & fill')}
            </Menu.Item>
            <Menu.Divider />
            {/* [P81-B] Neutral by rule 22: Undo restores the assignments. */}
            <Menu.Item
              leftSection={<IconTrash size={13} />}
              onClick={handleClearAll}
              disabled={!template.slots.some((s) => s.mediaId)}
            >
              {t('lb_mps_clear_all', 'Clear all assigns')}
            </Menu.Item>
          </Menu.Content>
        </Menu>
      </Group>

      {/* Search + view toggle */}
      <Group gap="3xs" wrap="nowrap">
        <TextInput
          placeholder={t('lb_mps_search_ph', 'Search media…')}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.currentTarget.value)}
          leftSection={<IconSearch size={13} />}
          size="xs"
          style={{ flex: 1 }}
          aria-label={t('lb_mps_search_aria', 'Search media')}
        />
        {/* [P81-B] A two-way choice is a segmented control, at icon size (designer, 2026-11-03, the builder pass §4.9). */}
        <SegmentedControl
          size="xs"
          aria-label={t('lb_mps_view', 'View')}
          value={viewMode}
          onChange={(v) => setViewMode(v === 'grid' ? 'grid' : 'list')}
          data={[
            { value: 'list', label: <IconLayoutList size={14} />, 'aria-label': t('lb_mps_list_view', 'List view') },
            { value: 'grid', label: <IconLayoutGrid size={14} />, 'aria-label': t('lb_mps_grid_view', 'Grid view') },
          ]}
        />
      </Group>

      {singleSelectedSlotId ? (
        <Text size="xs" tone="muted">
          {t('lb_mps_hint_selected', 'Click or drag a media item to assign it to the selected slot.')}
        </Text>
      ) : (
        <Text size="xs" tone="muted">
          {t('lb_mps_hint_none', 'Select a slot first, then choose media to assign.')}
        </Text>
      )}

      {/* Assigned media per slot — quick overview */}
      {template.slots.some((s) => s.mediaId) && (
        <>
          <Text size="xs" weight={500} style={{ marginTop: 'var(--mullion-spacing-xs)' }}>
            {t('lb_mps_assignments', 'Assignments')}
          </Text>
          <Stack gap="4xs">
            {template.slots.map((slot, idx) => {
              if (!slot.mediaId) return null;
              const mediaItem = media.find((m) => m.id === slot.mediaId);
              return (
                <Group key={slot.id} gap="3xs" wrap="nowrap">
                  <Badge tone="default" size="xs" variant="light" style={{ width: uiRem(3.125), flexShrink: 0 }}>
                    {t('lb_mps_slot_n', 'Slot {{n}}', { n: idx + 1 })}
                  </Badge>
                  <Text size="xs" truncate style={{ flex: 1 }}>
                    {mediaItem?.title || slot.mediaId}
                  </Text>
                  <Tooltip label={t('lb_mps_unassign', 'Unassign')}>
                    <UnstyledButton
                      onClick={() => handleClearSlotMedia(slot.id)}
                      style={{ lineHeight: 0 }}
                      aria-label={t('lb_mps_unassign_aria', 'Unassign media from slot {{n}}', { n: idx + 1 })}
                    >
                      <IconX size={12} />
                    </UnstyledButton>
                  </Tooltip>
                </Group>
              );
            })}
          </Stack>
        </>
      )}

      {/* Media items scroll area */}
      <ScrollArea style={{ flex: 1 }} offsetScrollbars>
        {viewMode === 'list' ? (
          <Stack gap="3xs">
            {filteredMedia.map((item) => {
              const assignedToSlots = mediaSlotMap.get(item.id);
              return (
                <UnstyledButton
                  key={item.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, item)}
                  onClick={() => handleMediaClick(item)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '4px 6px',
                    borderRadius: 4,
                    cursor: singleSelectedSlotId ? 'pointer' : 'grab',
                    border: '1px solid transparent',
                    transition: 'background 0.1s',
                  }}
                  aria-label={itemName(item, assignedToSlots)}
                >
                  <MediaThumb src={item.thumbnail || item.url} width={40} height={40} radius={4} />
                  <Stack gap={0} style={{ flex: 1, overflow: 'hidden' }}>
                    <Text size="xs" truncate>
                      {item.title || t('lb_mps_media_n', 'Media #{{n}}', { n: item.order + 1 })}
                    </Text>
                    <Text size="xs" tone="muted" truncate>
                      {item.type}
                      {item.width && item.height ? ` · ${item.width}×${item.height}` : ''}
                    </Text>
                  </Stack>
                  {assignedToSlots && assignedToSlots.length > 0 && (
                    <Badge tone="default" size="xs" variant="filled" style={assignedToSlots.length > 1 ? { borderRadius: 8, minWidth: 'auto', paddingInline: 6 } : undefined}>
                      {assignedToSlots.join(',')}
                    </Badge>
                  )}
                </UnstyledButton>
              );
            })}

            {filteredMedia.length === 0 && (
              <Text size="xs" tone="muted" align="center" style={{ paddingBlock: 'var(--mullion-spacing-lg)' }}>
                {searchQuery ? t('lb_mps_no_results', 'No results.') : t('lb_mps_no_media', 'No media items available.')}
              </Text>
            )}
          </Stack>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))',
              gap: 4,
            }}
          >
            {filteredMedia.map((item) => {
              const assignedToSlots = mediaSlotMap.get(item.id);
              return (
                <UnstyledButton
                  key={item.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, item)}
                  onClick={() => handleMediaClick(item)}
                  style={{
                    position: 'relative',
                    borderRadius: 4,
                    overflow: 'hidden',
                    cursor: singleSelectedSlotId ? 'pointer' : 'grab',
                    // [P81-B] An assigned tile takes the checked edge; it was Mantine's blue.
                    border: assignedToSlots?.length
                      ? '2px solid var(--mullion-color-primary-stroke)'
                      : '2px solid transparent',
                  }}
                  aria-label={itemName(item, assignedToSlots)}
                >
                  <MediaThumb src={item.thumbnail || item.url} width="100%" height={80} />
                  <div
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      left: 0,
                      right: 0,
                      // White text over an arbitrary thumbnail: the scrim reaches 0.60 black at the
                      // caption line, which holds AA (5.74:1) over the worst image, a white one.
                      background: 'linear-gradient(transparent, rgba(0,0,0,0.6) 0.375rem, rgba(0,0,0,0.7))',
                      padding: '0.375rem 4px 3px',
                    }}
                  >
                    <Text size="xs" truncate style={{ color: '#fff' }}>
                      {item.title || `#${item.order + 1}`}
                    </Text>
                  </div>
                  {assignedToSlots && assignedToSlots.length > 0 && (
                    <Badge tone="default"
                      size="xs"
                      variant="filled"
                      style={{ position: 'absolute', top: 3, right: 3, minWidth: 'auto', paddingInline: 4 }}
                    >
                      {assignedToSlots.join(',')}
                    </Badge>
                  )}
                </UnstyledButton>
              );
            })}

            {filteredMedia.length === 0 && (
              <Text size="xs" tone="muted" align="center" style={{ paddingBlock: 'var(--mullion-spacing-lg)', gridColumn: '1 / -1' }}>
                {searchQuery ? t('lb_mps_no_results', 'No results.') : t('lb_mps_no_media', 'No media items available.')}
              </Text>
            )}
          </div>
        )}
      </ScrollArea>
    </Stack>
  );
}

setMullionDebugDisplayName(MediaPickerSidebar, 'LayoutBuilder:MediaPickerSidebar');