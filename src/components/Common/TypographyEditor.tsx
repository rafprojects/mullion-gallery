import { useCallback, useMemo } from 'react';
import { Group, Stack, Text, Alert, Button, NumberInput, ColorInput, Select, Accordion, VisuallyHidden } from '@/ui';
import { useTranslation } from 'react-i18next';
import { CssValueInput } from '@/components/Common/CssValueInput';
import type { TypographyOverride } from '@/types';
import { countSet, inUnit, type InheritedTypography } from './typographyFields';
import {
  loadGoogleFont,
  getFailedFonts,
  CSS_SPACING_UNITS,
  CSS_TRACKING_UNITS,
} from '@mullion/shared-utils';
import { useRecentFonts } from '@mullion/shared-utils';
import { FONT_FALLBACK_MAP, getTerminalFamily } from '@/data/fontFallbackMap';
import { GOOGLE_FONT_NAMES } from '@/data/googleFontNames';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import styles from './TypographyEditor.module.scss';

export interface CustomFontEntry {
  /** Display name, e.g. "BrandSans" */
  name: string;
  /** CSS font-family value, e.g. "BrandSans, sans-serif" */
  family: string;
}

interface TypographyEditorProps {
  value: TypographyOverride;
  onChange: (updated: TypographyOverride) => void;
  /** Custom-uploaded fonts available on this site (populated by L-6). */
  customFonts?: CustomFontEntry[];
  /** The element's theme values, shown in its empty fields; without them an empty field says "Default". */
  inherited?: InheritedTypography | undefined;
  /** A Reset row above the fields; off for a host that puts the reset in its own header row. */
  withReset?: boolean | undefined;
  /**
   * A heading the fields fold under, as a flat section that starts closed, with the count and the Reset on its row
   * (designer, 2026-11-03): a gear popover is mostly visited for its text and toggles.
   */
  title?: string | undefined;
  /** Under Color, where the element's colour does not reach somewhere a rule fixes the ground. */
  colorNote?: string | undefined;
}

const STROKE_KEYS = ['textStrokeWidth', 'textStrokeColor'] as const;
const SHADOW_KEYS = ['textShadowOffsetX', 'textShadowOffsetY', 'textShadowBlur', 'textShadowColor'] as const;
const GLOW_KEYS = ['textGlowColor', 'textGlowBlur'] as const;

// GOOGLE_FONT_NAMES lives in `@/data/googleFontNames` (extracted in P62-G so the layer
// renderers and public viewers can use it without importing this authoring component).

/* ── System fonts — always available, no CDN dependency ──────────────── */
const SYSTEM_FONT_OPTIONS = [
  { value: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', label: 'System UI' },
  { value: 'Arial, Helvetica, sans-serif', label: 'Arial' },
  { value: 'Helvetica, Arial, sans-serif', label: 'Helvetica' },
  { value: 'Verdana, Geneva, sans-serif', label: 'Verdana' },
  { value: 'Tahoma, Geneva, sans-serif', label: 'Tahoma' },
  { value: 'Trebuchet MS, sans-serif', label: 'Trebuchet MS' },
  { value: 'Georgia, serif', label: 'Georgia' },
  { value: 'Times New Roman, Times, serif', label: 'Times New Roman' },
  { value: 'Courier New, Courier, monospace', label: 'Courier New' },
  { value: 'monospace', label: 'Monospace' },
];

/* ── Google Fonts — require CDN load ─────────────────────────────────── */
const GOOGLE_FONT_OPTIONS = [
  // Sans-serif
  { value: 'Inter, sans-serif', label: 'Inter' },
  { value: 'Roboto, sans-serif', label: 'Roboto' },
  { value: 'Open Sans, sans-serif', label: 'Open Sans' },
  { value: 'Lato, sans-serif', label: 'Lato' },
  { value: 'Montserrat, sans-serif', label: 'Montserrat' },
  { value: 'Poppins, sans-serif', label: 'Poppins' },
  { value: 'Oswald, sans-serif', label: 'Oswald' },
  { value: 'Raleway, sans-serif', label: 'Raleway' },
  { value: 'Nunito, sans-serif', label: 'Nunito' },
  { value: 'Source Sans 3, sans-serif', label: 'Source Sans 3' },
  { value: 'PT Sans, sans-serif', label: 'PT Sans' },
  { value: 'Noto Sans, sans-serif', label: 'Noto Sans' },
  { value: 'Work Sans, sans-serif', label: 'Work Sans' },
  { value: 'Quicksand, sans-serif', label: 'Quicksand' },
  { value: 'Barlow, sans-serif', label: 'Barlow' },
  { value: 'Cabin, sans-serif', label: 'Cabin' },
  { value: 'DM Sans, sans-serif', label: 'DM Sans' },
  { value: 'Fira Sans, sans-serif', label: 'Fira Sans' },
  { value: 'Karla, sans-serif', label: 'Karla' },
  { value: 'Mulish, sans-serif', label: 'Mulish' },
  { value: 'Rubik, sans-serif', label: 'Rubik' },
  { value: 'Ubuntu, sans-serif', label: 'Ubuntu' },
  { value: 'Josefin Sans, sans-serif', label: 'Josefin Sans' },
  { value: 'Manrope, sans-serif', label: 'Manrope' },
  { value: 'Plus Jakarta Sans, sans-serif', label: 'Plus Jakarta Sans' },
  { value: 'Outfit, sans-serif', label: 'Outfit' },
  // Serif
  { value: 'Playfair Display, serif', label: 'Playfair Display' },
  { value: 'Merriweather, serif', label: 'Merriweather' },
  { value: 'Libre Baskerville, serif', label: 'Libre Baskerville' },
  { value: 'Crimson Text, serif', label: 'Crimson Text' },
  { value: 'EB Garamond, serif', label: 'EB Garamond' },
  { value: 'Bitter, serif', label: 'Bitter' },
  { value: 'Cormorant Garamond, serif', label: 'Cormorant Garamond' },
  { value: 'Lora, serif', label: 'Lora' },
  { value: 'PT Serif, serif', label: 'PT Serif' },
  { value: 'Noto Serif, serif', label: 'Noto Serif' },
  // Display / Handwriting
  { value: 'Dancing Script, cursive', label: 'Dancing Script' },
  { value: 'Pacifico, cursive', label: 'Pacifico' },
  { value: 'Lobster, cursive', label: 'Lobster' },
  { value: 'Caveat, cursive', label: 'Caveat' },
  { value: 'Satisfy, cursive', label: 'Satisfy' },
  // Monospace
  { value: 'Fira Code, monospace', label: 'Fira Code' },
  { value: 'JetBrains Mono, monospace', label: 'JetBrains Mono' },
  { value: 'Source Code Pro, monospace', label: 'Source Code Pro' },
];

/* ── Font names available as fallbacks (proper nouns — not translated) ── */
const FALLBACK_FONT_NAMES = [
  'Arial', 'Helvetica', 'Verdana', 'Tahoma', 'Trebuchet MS',
  'Georgia', 'Times New Roman', 'Courier New',
];

/** Remove undefined/empty-string values so the stored object stays lean. */
function clean(override: TypographyOverride): TypographyOverride {
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(override)) {
    if (v !== undefined && v !== '' && v !== null) result[k] = v;
  }
  return result as TypographyOverride;
}

export function TypographyEditor({ value, onChange, customFonts, inherited, withReset = true, title, colorNote }: TypographyEditorProps) {
  const { t } = useTranslation('mullion');
  const { recentFonts, addRecentFont } = useRecentFonts();

  // Option lists with translatable descriptors. Font names stay as proper nouns;
  // only the UI descriptors ((none)/(default)/weight/style words) are localised.
  // Memoised on `t` (stable per locale) so the arrays and their ~30 translation
  // lookups are not rebuilt on every keystroke-driven re-render — mirrors the
  // adjacent `fontFamilyData` memo.
  // [P81-B] No "(default)" option: an empty field shows what it inherits as its placeholder (designer, 2026-11-03).
  const { fallbackFontOptions, fontWeights, fontStyles, textTransforms, textDecorations } = useMemo(() => {
    const noneOpt = t('typo_opt_none_paren', '(none)');
    return {
      fallbackFontOptions: [
        { value: '', label: noneOpt },
        ...FALLBACK_FONT_NAMES.map((n) => ({ value: n, label: n })),
      ],
      fontWeights: [
        { value: '100', label: `100 — ${t('typo_w_thin', 'Thin')}` },
        { value: '200', label: `200 — ${t('typo_w_extralight', 'Extra Light')}` },
        { value: '300', label: `300 — ${t('typo_w_light', 'Light')}` },
        { value: '400', label: `400 — ${t('typo_w_normal', 'Normal')}` },
        { value: '500', label: `500 — ${t('typo_w_medium', 'Medium')}` },
        { value: '600', label: `600 — ${t('typo_w_semibold', 'Semi Bold')}` },
        { value: '700', label: `700 — ${t('typo_w_bold', 'Bold')}` },
        { value: '800', label: `800 — ${t('typo_w_extrabold', 'Extra Bold')}` },
        { value: '900', label: `900 — ${t('typo_w_black', 'Black')}` },
      ],
      fontStyles: [
        { value: 'normal', label: t('typo_style_normal', 'Normal') },
        { value: 'italic', label: t('typo_style_italic', 'Italic') },
        { value: 'oblique', label: t('typo_style_oblique', 'Oblique') },
      ],
      // UPPERCASE / lowercase / Capitalize labels demonstrate the CSS transform
      // itself (locale-invariant illustration), so only the neutral options localise.
      textTransforms: [
        { value: 'none', label: t('typo_opt_none', 'None') },
        { value: 'uppercase', label: 'UPPERCASE' },
        { value: 'lowercase', label: 'lowercase' },
        { value: 'capitalize', label: 'Capitalize' },
      ],
      textDecorations: [
        { value: 'none', label: t('typo_opt_none', 'None') },
        { value: 'underline', label: t('typo_td_underline', 'Underline') },
        { value: 'overline', label: t('typo_td_overline', 'Overline') },
        { value: 'line-through', label: t('typo_td_linethrough', 'Line-through') },
      ],
    };
  }, [t]);

  const set = useCallback(
    <K extends keyof TypographyOverride>(key: K, v: TypographyOverride[K] | '' | undefined) => {
      const next = { ...value, [key]: v === '' ? undefined : v };
      onChange(clean(next));
    },
    [value, onChange],
  );

  const fontFamilyData = useMemo(() => {
    const groups: { group: string; items: { value: string; label: string }[] }[] = [];
    const usedValues = new Set<string>();

    if (recentFonts.length > 0) {
      // Build recent options from all pools
      const allOptions = [...SYSTEM_FONT_OPTIONS, ...GOOGLE_FONT_OPTIONS,
      ...(customFonts ?? []).map((f) => ({ value: f.family, label: f.name })),
      ];
      const recentItems = recentFonts
        .map((name) => allOptions.find((o) => o.label === name))
        .filter((o): o is { value: string; label: string } => !!o);
      if (recentItems.length > 0) {
        groups.push({ group: t('typo_group_recent', 'Recently Used'), items: recentItems });
        for (const item of recentItems) usedValues.add(item.value);
      }
    }

    if (customFonts && customFonts.length > 0) {
      const items = customFonts.map((f) => ({ value: f.family, label: f.name })).filter((o) => !usedValues.has(o.value));
      if (items.length > 0) groups.push({ group: t('typo_group_custom', 'Custom Fonts'), items });
    }

    groups.push({ group: t('typo_group_system', 'System Fonts'), items: SYSTEM_FONT_OPTIONS.filter((o) => !usedValues.has(o.value)) });
    groups.push({ group: t('typo_group_google', 'Google Fonts'), items: GOOGLE_FONT_OPTIONS.filter((o) => !usedValues.has(o.value)) });

    return groups;
  }, [recentFonts, customFonts, t]);

  // ── Fallback chain derived state ──
  const primaryLabel = (value.fontFamily ?? '').split(',')[0]!.trim();
  const suggestedFb1 = FONT_FALLBACK_MAP[primaryLabel]?.[0] ?? '';
  const terminalFamily = primaryLabel ? getTerminalFamily(primaryLabel) : '';
  const isFailed = primaryLabel ? getFailedFonts().has(primaryLabel) : false;

  const isEmpty = Object.keys(value).length === 0;

  // [P81-B] An empty field means "use the theme", so it shows the theme's value and says so (designer, 2026-11-03).
  const inheritedText = (v: string | undefined) =>
    v ? t('typo_inherited', '{{value}} · theme', { value: v }) : t('typo_default', 'Default');
  // A length reads in the unit its slot shows, without repeating it, and converts with it (designer, 2026-11-03).
  // `em` measures a size against its parent's and a spacing against the element's own size.
  const inheritedIn = (px: number | undefined, em: number | undefined) => (unit: string) =>
    inheritedText(inherited && px !== undefined && em !== undefined ? inUnit(px, unit, { em, rem: inherited.rootFontSize }) : undefined);
  const optionLabel = (options: { value: string; label: string }[], v: string | undefined) =>
    options.find((o) => o.value === v)?.label ?? v;
  const strokeSet = countSet(value, STROKE_KEYS);
  const shadowSet = countSet(value, SHADOW_KEYS);
  const glowSet = countSet(value, GLOW_KEYS);
  // A count describes its section, so it sits beside the name at every level; a row's right end is for its Reset
  // (designer, 2026-11-04).
  const setCount = (count: number) => count > 0 && (
    <Text render={<span />} size="xs" tone="muted" style={{ marginInlineStart: 'var(--mullion-spacing-xs)' }}>
      {/* The name and the count ran together for a reader, "Gallery Title2 set" (P81-I, I2). */}
      <VisuallyHidden>, </VisuallyHidden>
      {t('typo_n_set', '{{count}} set', { count })}
    </Text>
  );

  const fields = (
    <>
      {/* ── Core Typography ── */}
      <Select
        label={t('typo_font_family', 'Font Family')}
        value={value.fontFamily ?? null}
        placeholder={inheritedText(inherited?.fontFamily)}
        onChange={(v) => {
          if (v) {
            const name = v.split(',')[0]!.trim();
            if (GOOGLE_FONT_NAMES.has(name)) loadGoogleFont(name);
            addRecentFont(name);
            // Auto-populate fallback 1 from the suggestion map
            const suggestions = FONT_FALLBACK_MAP[name];
            const autoFb1 = (!value.fontFallback1 && suggestions?.[0]) ? suggestions[0] : value.fontFallback1;
            if (!value.fontFallback1 && suggestions?.[0]) {
              console.debug(`[Mullion] Auto-selected fallback "${suggestions[0]}" for font "${name}"`);
            }
            onChange(clean({ ...value, fontFamily: v, fontFallback1: autoFb1 }));
          } else {
            // Cleared primary — clear fallbacks too
            onChange(clean({ ...value, fontFamily: undefined, fontFallback1: undefined, fontFallback2: undefined }));
          }
        }}
        data={fontFamilyData}
        searchable
        clearable
        size="xs"
      />

      {/* ── Fallback Chain (shown when a primary font is selected) ── */}
      {primaryLabel && GOOGLE_FONT_NAMES.has(primaryLabel) && (
        <Stack gap="3xs">
          {isFailed && (
            // [P81-B] A message in the warning role, with its glyph, polite since it reports rather than interrupts.
            <Alert tone="warning" variant="light" padding="xs" role="status">
              {t('typo_font_failed', 'Font failed to load — first available fallback will be used')}
            </Alert>
          )}
          <Group grow gap="sm">
            <Select
              label={t('typo_fallback1', 'Fallback 1')}
              description={suggestedFb1 && !value.fontFallback1 ? t('typo_suggested', 'Suggested: {{font}}', { font: suggestedFb1 }) : undefined}
              value={value.fontFallback1 ?? ''}
              onChange={(v) => set('fontFallback1', v || undefined)}
              data={fallbackFontOptions}
              size="xs"
              clearable
            />
            <Select
              label={t('typo_fallback2', 'Fallback 2')}
              value={value.fontFallback2 ?? ''}
              onChange={(v) => set('fontFallback2', v || undefined)}
              data={fallbackFontOptions}
              size="xs"
              clearable
            />
          </Group>
          <Text size="xs" tone="muted">
            {t('typo_terminal', 'Terminal: {{family}}', { family: terminalFamily })}
          </Text>
        </Stack>
      )}

      {/* Rows follow how type is specified (designer, 2026-11-03): size and weight, style and case, colour and decoration, spacing. */}
      <Group grow gap="sm">
        <CssValueInput
          scrubbable
          size="xs"
          label={t('typo_font_size', 'Font Size')}
          value={value.fontSize}
          onChange={(v) => set('fontSize', v)}
          allowedUnits={CSS_SPACING_UNITS}
          max={500}
          placeholder={inheritedIn(inherited?.fontSize, inherited?.parentFontSize)}
        />
        <Select
          label={t('typo_font_weight', 'Font Weight')}
          value={value.fontWeight != null ? String(value.fontWeight) : null}
          placeholder={inheritedText(inherited?.fontWeight)}
          onChange={(v) => set('fontWeight', v ? Number(v) : undefined)}
          data={fontWeights}
          clearable
          size="xs"
        />
      </Group>

      <Group grow gap="sm">
        <Select
          label={t('typo_font_style', 'Font Style')}
          value={value.fontStyle ?? null}
          placeholder={inheritedText(optionLabel(fontStyles, inherited?.fontStyle))}
          onChange={(v) => set('fontStyle', (v as TypographyOverride['fontStyle']) || undefined)}
          data={fontStyles}
          clearable
          size="xs"
        />
        <Select
          label={t('typo_transform', 'Transform')}
          value={value.textTransform ?? null}
          placeholder={inheritedText(optionLabel(textTransforms, inherited?.textTransform))}
          onChange={(v) => set('textTransform', (v as TypographyOverride['textTransform']) || undefined)}
          data={textTransforms}
          clearable
          size="xs"
        />
      </Group>

      {/* A note under Color stands between its label and its field (descriptions come before the control), so the
          row lines its fields up at the bottom. */}
      <Group grow gap="sm" {...(colorNote !== undefined ? { align: 'flex-end' as const } : {})}>
        <ColorInput
          label={t('typo_color', 'Color')}
          value={value.color ?? ''}
          onChange={(v) => set('color', v || undefined)}
          placeholder={inherited ? t('typo_theme_text', 'Theme text') : t('typo_default', 'Default')}
          {...(inherited?.color ? { placeholderColor: inherited.color } : {})}
          {...(colorNote !== undefined ? { description: colorNote } : {})}
          size="xs"
        />
        <Select
          label={t('typo_decoration', 'Decoration')}
          value={value.textDecoration ?? null}
          placeholder={inheritedText(optionLabel(textDecorations, inherited?.textDecoration))}
          onChange={(v) => set('textDecoration', (v as TypographyOverride['textDecoration']) || undefined)}
          data={textDecorations}
          clearable
          size="xs"
        />
      </Group>

      <Group grow gap="sm">
        <NumberInput
          label={t('typo_line_height', 'Line Height')}
          placeholder={inheritedText(inherited?.lineHeight)}
          value={value.lineHeight ?? null}
          onChange={(v) => set('lineHeight', v ?? undefined)}
          min={0.5}
          max={5}
          step={0.1}
          decimalScale={2}
          size="xs"
          scrubbable
        />
        {/* Spacing starts in em, which scales with the size it is set against (designer, 2026-11-03). */}
        <CssValueInput
          scrubbable
          size="xs"
          label={t('typo_letter_spacing', 'Letter Spacing')}
          value={value.letterSpacing}
          onChange={(v) => set('letterSpacing', v)}
          allowedUnits={CSS_TRACKING_UNITS}
          defaultUnit="em"
          allowNegative
          step={0.01}
          max={20}
          placeholder={inheritedIn(inherited?.letterSpacing, inherited?.fontSize)}
        />
        <CssValueInput
          scrubbable
          size="xs"
          label={t('typo_word_spacing', 'Word Spacing')}
          value={value.wordSpacing}
          onChange={(v) => set('wordSpacing', v)}
          allowedUnits={CSS_TRACKING_UNITS}
          defaultUnit="em"
          allowNegative
          step={0.01}
          max={50}
          placeholder={inheritedIn(inherited?.wordSpacing, inherited?.fontSize)}
        />
      </Group>

      {/* ── Effects: the builder's flat sections, not cards inside the element's card (rule 13's ceiling) ── */}
      <Accordion variant="flat" chevronPosition="left">
        {/* Stroke */}
        <Accordion.Item value="stroke">
          <Accordion.Control>{t('typo_stroke', 'Stroke')}{setCount(strokeSet)}</Accordion.Control>
          <Accordion.Panel>
            <Group grow gap="sm">
              <CssValueInput
          scrubbable
                size="xs"
                label={t('typo_width', 'Width')}
                value={value.textStrokeWidth}
                onChange={(v) => set('textStrokeWidth', v)}
                allowedUnits={CSS_TRACKING_UNITS}
                step={0.5}
                max={20}
              />
              <ColorInput
                label={t('typo_color', 'Color')}
                value={value.textStrokeColor ?? ''}
                onChange={(v) => set('textStrokeColor', v || undefined)}
                size="xs"
              />
            </Group>
          </Accordion.Panel>
        </Accordion.Item>

        {/* Shadow */}
        <Accordion.Item value="shadow">
          <Accordion.Control>{t('typo_shadow', 'Shadow')}{setCount(shadowSet)}</Accordion.Control>
          <Accordion.Panel>
            <Stack gap="sm">
              <Group grow gap="sm">
                <CssValueInput
          scrubbable
                  size="xs"
                  label={t('typo_offset_x', 'Offset X')}
                  value={value.textShadowOffsetX}
                  onChange={(v) => set('textShadowOffsetX', v)}
                  allowedUnits={CSS_TRACKING_UNITS}
                  allowNegative
                  max={50}
                />
                <CssValueInput
          scrubbable
                  size="xs"
                  label={t('typo_offset_y', 'Offset Y')}
                  value={value.textShadowOffsetY}
                  onChange={(v) => set('textShadowOffsetY', v)}
                  allowedUnits={CSS_TRACKING_UNITS}
                  allowNegative
                  max={50}
                />
              </Group>
              <Group grow gap="sm">
                <CssValueInput
          scrubbable
                  size="xs"
                  label={t('typo_blur', 'Blur')}
                  value={value.textShadowBlur}
                  onChange={(v) => set('textShadowBlur', v)}
                  allowedUnits={CSS_TRACKING_UNITS}
                  max={100}
                />
                <ColorInput
                  label={t('typo_color', 'Color')}
                  format="hexa"
                  value={value.textShadowColor ?? ''}
                  onChange={(v) => set('textShadowColor', v || undefined)}
                  size="xs"
                />
              </Group>
            </Stack>
          </Accordion.Panel>
        </Accordion.Item>

        {/* Glow */}
        <Accordion.Item value="glow">
          <Accordion.Control>{t('typo_glow', 'Glow')}{setCount(glowSet)}</Accordion.Control>
          <Accordion.Panel>
            <Group grow gap="sm">
              <ColorInput
                label={t('typo_glow_color', 'Glow Color')}
                format="hexa"
                value={value.textGlowColor ?? ''}
                onChange={(v) => set('textGlowColor', v || undefined)}
                size="xs"
              />
              <CssValueInput
          scrubbable
                size="xs"
                label={t('typo_glow_blur', 'Glow Blur')}
                value={value.textGlowBlur}
                onChange={(v) => set('textGlowBlur', v)}
                allowedUnits={CSS_TRACKING_UNITS}
                max={100}
              />
            </Group>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    </>
  );

  if (title === undefined) {
    return (
      <Stack gap="sm" className={styles.editor ?? ''}>
        {/* [P81-B] Neutral (rule 22: nothing is saved until Save), and always in its row, so nothing moves when it is
            enabled (designer, 2026-11-03). */}
        {withReset && (
          <Group justify="flex-end" wrap="nowrap">
            <Button variant="subtle" tone="default" size="xs" disabled={isEmpty} onClick={() => onChange({})}>
              {t('typo_reset_btn', 'Reset')}
            </Button>
          </Group>
        )}
        {fields}
      </Stack>
    );
  }

  // Titled, the fields fold under the title as an element's do in Settings, so the row says what a closed section
  // holds and resets it. It follows other fields in its host, so it starts a group.
  const count = countSet(value);
  return (
    <Accordion variant="flat" chevronPosition="left" className={styles.section ?? ''} style={{ marginTop: 'var(--mullion-spacing-xs)' }}>
      <Accordion.Item value="typography">
        <Accordion.Control
          actions={withReset && count > 0 ? (
            <Button
              variant="subtle"
              tone="default"
              size="xs"
              aria-label={t('set_typo_reset_element', 'Reset {{element}}', { element: title })}
              onClick={() => onChange({})}
            >
              {t('typo_reset_btn', 'Reset')}
            </Button>
          ) : undefined}
        >
          {title}
          {setCount(count)}
        </Accordion.Control>
        <Accordion.Panel>
          <Stack gap="sm" className={styles.editor ?? ''}>{fields}</Stack>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  );
}

setMullionDebugDisplayName(TypographyEditor, 'TypographyEditor');