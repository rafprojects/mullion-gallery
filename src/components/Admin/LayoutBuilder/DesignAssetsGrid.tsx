
import { useRef, useState } from 'react';
import { Text, Box, Badge, ActionIcon, Menu, Modal, Tooltip, TagsInput } from '@/ui';
import { useTranslation } from 'react-i18next';
import { IconDots, IconWorld, IconTag, IconTrash } from '@tabler/icons-react';
import photoControl from '@/components/Galleries/Shared/PhotoControl.module.scss';
import styles from './DesignAssetsGrid.module.scss';
import type { AssetLibraryItem } from './BuilderDockContext';
import { getAssetFileType } from '@/utils/assetFileType';
import { CHECKERED_BG } from '@/utils/checkeredBg';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';

/** Custom MIME type for Design Asset drag-and-drop. */
export const ASSET_MIME = 'application/x-mullion-asset-url';

const cx = (...names: Array<string | undefined>) => names.filter(Boolean).join(' ');

export interface DesignAssetsGridProps {
  items: AssetLibraryItem[];
  /** Called when user clicks an asset (e.g. pick as mask or background). */
  onSelect?: ((url: string) => void) | undefined;
  /** Called to delete an asset from the library. */
  onDelete?: ((id: string) => void) | undefined;
  /** P50-I: toggle an asset's universal (all-spaces) visibility. */
  onSetUniversal?: ((id: string, universal: boolean) => void) | undefined;
  /** P50-K: replace an asset's tag list. */
  onSetTags?: ((id: string, tags: string[]) => void) | undefined;
  /** Highlight the currently-active URL (e.g. current mask image). */
  activeUrl?: string | undefined;
  /** Max height of the scrollable container (default: 180). */
  maxHeight?: number | undefined;
  /** Number of grid columns (default: 2). */
  columns?: number | undefined;
}

export function DesignAssetsGrid({
  items,
  onSelect,
  onDelete,
  onSetUniversal,
  onSetTags,
  activeUrl,
  maxHeight = 180,
  columns = 2,
}: DesignAssetsGridProps) {
  const { t } = useTranslation('mullion');
  const pressedOnMenu = useRef(false);
  const [tagsFor, setTagsFor] = useState<AssetLibraryItem | null>(null);
  const hasActions = !!(onDelete || onSetUniversal || onSetTags);
  if (!items.length) {
    return <Text size="xs" tone="muted">{t('lb_dag_empty', 'No design assets in library yet.')}</Text>;
  }

  return (
    <div style={{ maxHeight, overflowY: 'auto', overflowX: 'hidden' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${columns}, 1fr)`,
          gap: 4,
        }}
      >
        {items.map((item) => {
          const isActive = !!activeUrl && item.url === activeUrl;
          const fileType = getAssetFileType(item.url);
          return (
            <Box
              key={item.id}
              data-asset-id={item.id}
              className={styles.tile}
              style={{
                // [P81-B] The active tile takes the checked edge, the rest the theme's border; both were Mantine's.
                border: isActive
                  ? '2px solid var(--mullion-color-primary-stroke)'
                  : '1px solid var(--mullion-color-border)',
                borderRadius: 4,
                overflow: 'hidden',
                cursor: onSelect ? 'pointer' : 'grab',
              }}
              onClick={() => onSelect?.(item.url)}
              // The tile is the drag source; a press on its More actions control is not (designer, 2026-11-05).
              onPointerDown={(e: React.PointerEvent) => {
                pressedOnMenu.current = !!(e.target as Element).closest?.('[data-asset-more]');
              }}
              draggable
              onDragStart={(e: React.DragEvent) => {
                if (pressedOnMenu.current) { e.preventDefault(); return; }
                e.dataTransfer.setData(ASSET_MIME, item.url);
                e.dataTransfer.setData('text/plain', item.name);
                e.dataTransfer.effectAllowed = 'copy';
              }}
            >
              <div
                style={{
                  ...CHECKERED_BG,
                  height: 52,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <img
                  src={item.url}
                  alt={item.name}
                  style={{
                    maxWidth: '100%',
                    maxHeight: '100%',
                    objectFit: 'contain',
                  }}
                  draggable={false}
                />
              </div>

              <span className={styles.badges}>
                <Badge tone="default"
                  size="xs"
                  variant="filled"
                  radius="sm"
                  style={{ opacity: 0.78, pointerEvents: 'none' }}
                  aria-label={t('lb_dag_file_type', 'File type: {{type}}', { type: fileType })}
                >
                  {fileType}
                </Badge>
                {item.isUniversal && (
                  <Tooltip label={t('lb_dag_all_spaces', 'Available in all spaces')}>
                    <span className={styles.state} role="img" aria-label={t('lb_dag_all_spaces', 'Available in all spaces')}>
                      <IconWorld size={10} />
                    </span>
                  </Tooltip>
                )}
              </span>

              {hasActions && (
                // Clicks inside the menu reach the tile through the portal, so they stop here.
                <span onClick={(e) => e.stopPropagation()}>
                  <Menu>
                    <Menu.Trigger
                      render={
                        <ActionIcon
                          size={24}
                          variant="subtle"
                          className={cx(photoControl.control, styles.more)}
                          data-asset-more=""
                          aria-label={t('lb_dag_more', 'More actions for {{name}}', { name: item.name })}
                        />
                      }
                    >
                      <IconDots size={14} />
                    </Menu.Trigger>
                    <Menu.Content side="bottom" align="end">
                      {onSetTags && (
                        <Menu.Item leftSection={<IconTag size={14} />} onClick={() => setTagsFor(item)}>
                          {t('lb_dag_edit_tags_item', 'Edit tags')}
                        </Menu.Item>
                      )}
                      {onSetUniversal && (
                        <Menu.CheckboxItem
                          checked={!!item.isUniversal}
                          onCheckedChange={(next) => onSetUniversal(item.id, next)}
                          closeOnClick
                        >
                          {t('lb_dag_all_spaces', 'Available in all spaces')}
                        </Menu.CheckboxItem>
                      )}
                      {onDelete && (onSetTags || onSetUniversal) && <Menu.Divider />}
                      {onDelete && (
                        <Menu.Item leftSection={<IconTrash size={14} />} tone="danger" onClick={() => onDelete(item.id)}>
                          {t('lb_dag_delete_item', 'Delete…')}
                        </Menu.Item>
                      )}
                    </Menu.Content>
                  </Menu>
                </span>
              )}
            </Box>
          );
        })}
      </div>
      {onSetTags && tagsFor && (
        <Modal
          opened
          onClose={() => setTagsFor(null)}
          title={t('lb_dag_tags_title', 'Tags for {{name}}', { name: tagsFor.name })}
          size="22rem"
        >
          <TagsInput
            size="xs"
            label={t('lb_dag_tags', 'Tags')}
            placeholder={t('lb_dag_add_tag_ph', 'Add a tag…')}
            value={items.find((i) => i.id === tagsFor.id)?.tags ?? []}
            onChange={(tags) => onSetTags(tagsFor.id, tags)}
            clearable
          />
        </Modal>
      )}
    </div>
  );
}

setMullionDebugDisplayName(DesignAssetsGrid, 'LayoutBuilder:DesignAssetsGrid');
