import { Trans, useTranslation } from 'react-i18next';
import { Button, Group, Text, resolveRoleGlyph } from '@/ui';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { MediaThumb } from './MediaThumb';

/** What a slot holds, as its Media row shows it. */
export type MediaRowState =
  | { kind: 'file'; name: string; thumbnail: string }
  | { kind: 'missing'; name: string }
  | { kind: 'auto' }
  | { kind: 'none' };

interface MediaRowProps {
  state: MediaRowState;
  /** Opens the Media panel to choose for this slot; the button is where focus comes back to. */
  onChoose: (trigger: HTMLElement) => void;
  'aria-label'?: string | undefined;
}

const WARNING_INK = { color: 'var(--mullion-warning-text)' } as const;

/** The warning glyph that marks a missing file, here and in the Media panel's list. */
export function MissingGlyph() {
  const { t } = useTranslation('mullion');
  return (
    <span role="img" aria-label={t('lb_slot_file_missing', 'File not found')} style={{ display: 'inline-flex', flexShrink: 0, ...WARNING_INK }}>
      {resolveRoleGlyph('warning', undefined)}
    </span>
  );
}

/** "Pier at dusk: not found", the last two words in the warning ink and kept together. */
export function NotFound({ name }: { name: string }) {
  return (
    <Trans
      i18nKey="lb_media_row_missing"
      values={{ name }}
      components={{ warn: <span style={{ ...WARNING_INK, whiteSpace: 'nowrap' }} /> }}
      defaults="{{name}}: <warn>not found</warn>"
    />
  );
}

/**
 * A slot's Media row, at the top of its Image section (P81-B; designer, 2026-11-04, §3): a file as a 24px thumbnail
 * and its name, a missing one as the warning glyph and "not found", or automatic order or "None" in `textMuted`. A
 * slot with a file offers Replace, one without Choose; both open the Media panel.
 */
export function MediaRow({ state, onChoose, 'aria-label': ariaLabel }: MediaRowProps) {
  const { t } = useTranslation('mullion');
  const hasFile = state.kind === 'file' || state.kind === 'missing';
  return (
    <Group role="group" aria-label={ariaLabel} gap="2xs" align="center" wrap="nowrap" style={{ minWidth: 0 }}>
      <Group gap="3xs" align="center" wrap="nowrap" style={{ flex: 1, minWidth: 0 }}>
        {state.kind === 'file' && <MediaThumb src={state.thumbnail} width={24} height={24} radius={3} />}
        {state.kind === 'missing' && <MissingGlyph />}
        {/* A name may be cut; "not found" may not, so that line wraps in a narrow panel. */}
        <Text
          size="xs"
          {...(state.kind === 'missing' ? {} : { truncate: true })}
          {...(hasFile ? {} : { tone: 'muted' as const })}
          style={{ flex: 1, minWidth: 0 }}
        >
          {state.kind === 'file' && state.name}
          {state.kind === 'missing' && <NotFound name={state.name} />}
          {state.kind === 'auto' && t('lb_media_row_auto', 'Automatic: next in order')}
          {state.kind === 'none' && t('lb_media_row_none', 'None')}
        </Text>
      </Group>
      <Button size="xs" variant="default" compact onClick={(e) => onChoose(e.currentTarget)}>
        {hasFile ? t('lb_media_row_replace', 'Replace') : t('lb_media_row_choose', 'Choose')}
      </Button>
    </Group>
  );
}

setMullionDebugDisplayName(MediaRow, 'LayoutBuilder:MediaRow');
