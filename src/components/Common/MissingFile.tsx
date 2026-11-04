import { Trans, useTranslation } from 'react-i18next';
import { resolveRoleGlyph } from '@/ui';

// [P81-B] A file that has gone missing: the builder's Media row and Media panel, and the campaign editor's cover field.
const WARNING_INK = { color: 'var(--mullion-warning-text)' } as const;

/** The warning glyph that marks a missing file. */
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

