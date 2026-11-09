import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Group, Modal, Stack, Text } from '@/ui';

interface DiscardChangesConfirmProps {
  opened: boolean;
  /** Keep editing, the close, Escape and a click outside all answer this way: nothing is lost. */
  onKeepEditing: () => void;
  onDiscard: () => void;
}

/**
 * [P81-B] The one "Discard changes?" every editor asks (designer, 2026-11-08), so the editors cannot drift apart again:
 * the campaign editor, the media editor and the gallery config editor said "Cancel", the Layout Builder "Keep editing".
 * "Keep editing" is neutral and takes focus, so Enter is the safe answer; "Discard" is danger (rule 22), as a word alone.
 */
export function DiscardChangesConfirm({ opened, onKeepEditing, onDiscard }: DiscardChangesConfirmProps) {
  const { t } = useTranslation('mullion');
  const keepRef = useRef<HTMLButtonElement>(null);
  return (
    <Modal opened={opened} onClose={onKeepEditing} title={t('admin_discard_title', 'Discard changes?')} size="sm" initialFocus={keepRef}>
      <Stack>
        <Text size="sm">{t('admin_discard_msg', 'You have unsaved changes. Are you sure you want to discard them?')}</Text>
        <Group justify="flex-end">
          <Button ref={keepRef} variant="default" onClick={onKeepEditing}>{t('lb_mod_keep_editing', 'Keep editing')}</Button>
          {/* No glyph: the danger tone's cross beside the corner's close, which keeps editing, would be two crosses
              that do opposite things (designer, 2026-11-09). */}
          <Button tone="danger" leftSection={false} onClick={onDiscard}>{t('admin_discard', 'Discard')}</Button>
        </Group>
      </Stack>
    </Modal>
  );
}
