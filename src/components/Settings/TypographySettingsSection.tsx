import { useCallback, useState } from 'react';
import { Stack, Text, Button, Group, Accordion, useMullionTheme, VisuallyHidden } from '@/ui';
import { useTranslation } from 'react-i18next';
import { usePersistentAccordion } from '@/hooks/usePersistentAccordion';

import { TypographyEditor, type CustomFontEntry } from '@/components/Common/TypographyEditor';
import { countSet, sameInherited, type InheritedTypography } from '@/components/Common/typographyFields';
import { FontLibraryManager } from '@/components/Admin/FontLibraryManager';
import type { ApiClient } from '@/services/apiClient';
import type { TypographyOverride } from '@/types';
import type { FontLibraryEntry } from '@mullion/shared-utils';
import { TYPOGRAPHY_ELEMENTS, type SpecimenTexts } from './typographyElements';
import { TypographySpecimen } from './TypographySpecimen';

interface TypographySettingsSectionProps {
  apiClient: ApiClient;
  customFonts: CustomFontEntry[];
  typographyOverrides: Record<string, TypographyOverride>;
  onFontsChange: (fonts: CustomFontEntry[]) => void;
  onResetAll: () => void;
  onOverrideChange: (elementId: string, override: TypographyOverride) => void;
  /** P53-A: gates the font-delete action (system-admin only). */
  isSystemAdmin?: boolean;
  /** The gallery's theme, which each element's specimen is drawn in; the theme showing now when none is saved. */
  themeId?: string | undefined;
  /** The gallery's own text for the elements that have it, in place of sample text. */
  texts?: SpecimenTexts | undefined;
}

export function TypographySettingsSection({
  apiClient,
  customFonts,
  typographyOverrides,
  onFontsChange,
  onResetAll,
  onOverrideChange,
  isSystemAdmin = false,
  themeId,
  texts = {},
}: TypographySettingsSectionProps) {
  const { t } = useTranslation('mullion');
  const { themeId: activeThemeId } = useMullionTheme();
  const specimenThemeId = themeId ?? activeThemeId;
  const { value: accordionValue, onChange: onAccordionChange } = usePersistentAccordion('typography', null);
  // The theme's values for each open element, read from its specimen and shown in its empty fields.
  const [inherited, setInherited] = useState<Record<string, InheritedTypography>>({});
  const handleInherited = useCallback((elementId: string, values: InheritedTypography) => {
    setInherited((prev) => (sameInherited(prev[elementId], values) ? prev : { ...prev, [elementId]: values }));
  }, []);
  const anySet = Object.values(typographyOverrides).some((override) => countSet(override) > 0);
  // [P81-B] A colour override applies only on the gallery's own theme (designer, 2026-11-03), so an element drawn
  // somewhere its ground is fixed says so under Color: the lightbox's black scrim, and the badges' own fills.
  const colorNote = (elementId: string) => {
    if (elementId === 'mediaCaption') return { colorNote: t('set_typo_caption_color_note', 'Not applied in the lightbox, which keeps white on black.') };
    if (elementId === 'cardCompanyName' || elementId === 'accessBadgeText') {
      return { colorNote: t('set_typo_badge_color_note', 'Not applied on the badge\'s own color.') };
    }
    return {};
  };

  return (
    <Stack gap="md">
      <Text size="sm" tone="muted">
        {t('set_typo_intro', 'Customize fonts, sizes, colors, and effects for individual text elements. Empty fields use theme defaults.')}
      </Text>
      <FontLibraryManager
        apiClient={apiClient}
        isSystemAdmin={isSystemAdmin}
        onFontsChange={(fonts: FontLibraryEntry[]) => onFontsChange(fonts.map((font) => ({
          name: font.name,
          family: `'${font.name}', sans-serif`,
        })))}
      />

      {/* [P81-B] Reset all in the heading row, neutral by rule 22, shown while anything is set (designer, 2026-11-03). */}
      <Group justify="space-between" wrap="nowrap" style={{ minBlockSize: 'var(--mullion-control-height-xs)' }}>
        <Text size="sm" weight={600}>{t('set_typo_element_overrides', 'Element Overrides')}</Text>
        {anySet && (
          <Button variant="subtle" tone="default" size="xs" onClick={onResetAll}>
            {t('set_typo_reset_all_short', 'Reset all')}
          </Button>
        )}
      </Group>

      <Accordion variant="separated" chevronPosition="left" value={accordionValue} onChange={(open) => onAccordionChange(open[0] ?? null)}>
        {TYPOGRAPHY_ELEMENTS.map((element) => {
          const override = typographyOverrides[element.id] ?? {};
          const count = countSet(override);
          const name = t(`set_typo_${element.id}`, element.label);
          return (
            <Accordion.Item key={element.id} value={element.id}>
              {/* The count beside the name says a closed element has overrides; its Reset sits in the row it already has. */}
              <Accordion.Control
                actions={count > 0 ? (
                  <Button
                    variant="subtle"
                    tone="default"
                    size="xs"
                    aria-label={t('set_typo_reset_element', 'Reset {{element}}', { element: name })}
                    onClick={() => onOverrideChange(element.id, {})}
                  >
                    {t('typo_reset_btn', 'Reset')}
                  </Button>
                ) : undefined}
              >
                {name}
                {count > 0 && (
                  <Text render={<span />} size="xs" tone="muted" style={{ marginInlineStart: 'var(--mullion-spacing-xs)' }}>
                    {/* The name and the count ran together for a reader, "Gallery Title2 set" (P81-I, I2). */}
                    <VisuallyHidden>, </VisuallyHidden>
                    {t('typo_n_set', '{{count}} set', { count })}
                  </Text>
                )}
              </Accordion.Control>
              <Accordion.Panel>
                <Stack gap="sm">
                  <TypographySpecimen
                    elementId={element.id}
                    override={override}
                    themeId={specimenThemeId}
                    texts={texts}
                    onInherited={handleInherited}
                  />
                  <TypographyEditor
                    value={override}
                    customFonts={customFonts}
                    onChange={(value) => onOverrideChange(element.id, value)}
                    withReset={false}
                    inherited={inherited[element.id]}
                    {...colorNote(element.id)}
                  />
                </Stack>
              </Accordion.Panel>
            </Accordion.Item>
          );
        })}
      </Accordion>
    </Stack>
  );
}
