import { cloneElement, isValidElement, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BuilderColorInput as ColorInput } from './BuilderColorInput';
import { IconArrowDown, IconArrowDownRight, IconArrowRight, IconArrowUpRight, IconTrash, type TablerIcon } from '@tabler/icons-react';
import type {
  GradientStop,
  GradientDirection,
  BackgroundMode,
  GradientType,
  RadialShape,
  RadialSize,
} from '@/types';
import { buildGradientCss, templateToGradientOpts, DEFAULT_GRADIENT_STOPS } from '@mullion/shared-utils';
import { useBuilderDock } from './BuilderDockContext';
import { AssetUploader } from './AssetUploader';
import { DesignAssetsGrid } from './DesignAssetsGrid';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { uiRem, Stack, Group, Text, Box, Button, ActionIcon, Slider, SegmentedControl, NumberInput, Tooltip, Select, UI_HOOKS } from '@/ui';
import { PropertiesGroupLabel } from './PropertiesGroupLabel';

// ── Helpers ──────────────────────────────────────────────────

function GRow({ label, children }: { label: string; children: React.ReactNode }) {
  // [P81-B] The label names its field, which had no name of its own.
  const field = isValidElement<{ 'aria-label'?: string }>(children) && children.props['aria-label'] === undefined
    ? cloneElement(children, { 'aria-label': label })
    : children;
  return (
    <Group gap="2xs" align="center" wrap="nowrap">
      <Text size="xs" weight={500} style={{ width: 40, flexShrink: 0 }}>{label}</Text>
      {field}
    </Group>
  );
}

// An angle's label at the start of its row, as GRow's, and dragging, as every number label in the panel does.
const ANGLE_FIELD = {
  size: 'xs', labelPosition: 'start', scrubbable: true,
  style: { [UI_HOOKS.fieldLabelInlineSize]: '40px' } as React.CSSProperties,
} as const;
setMullionDebugDisplayName(GRow, 'LayoutBuilder:GRow');

function SectionHeader({ label }: { label: string }) {
  return <PropertiesGroupLabel>{label}</PropertiesGroupLabel>;
}
setMullionDebugDisplayName(SectionHeader, 'LayoutBuilder:SectionHeader');

// [P81-B] The icon set's arrows, where characters were: two of them are drawn by some platforms as emoji.
const GRADIENT_DIRECTIONS: Array<{ value: GradientDirection; icon: TablerIcon; label: string }> = [
  { value: 'horizontal', icon: IconArrowRight, label: 'Horizontal (90°)' },
  { value: 'vertical', icon: IconArrowDown, label: 'Vertical (180°)' },
  { value: 'diagonal-right', icon: IconArrowUpRight, label: '45° right' },
  { value: 'diagonal-left', icon: IconArrowDownRight, label: '135° left' },
];

const RADIAL_SIZES: Array<{ value: RadialSize; label: string }> = [
  { value: 'farthest-corner', label: 'Farthest corner' },
  { value: 'farthest-side', label: 'Farthest side' },
  { value: 'closest-corner', label: 'Closest corner' },
  { value: 'closest-side', label: 'Closest side' },
];

// ── Component ────────────────────────────────────────────────

export function BackgroundPropertiesPanel() {
  const { t } = useTranslation('mullion');
  const {
    builder,
    assetLibrary,
    isUploadingBg,
    handleUploadBgImage,
  } = useBuilderDock();

  const mode = builder.template.backgroundMode ?? 'color';

  return (
    <Stack gap="3xs" padding={4}>
      {/* ── Mode selector ── */}
      <SegmentedControl
        size="xs"
        fullWidth
        data={[
          { label: t('lb_bg_mode_none', 'None'), value: 'none' },
          { label: t('lb_bg_mode_color', 'Color'), value: 'color' },
          { label: t('lb_bg_mode_gradient', 'Gradient'), value: 'gradient' },
          { label: t('lb_bg_mode_image', 'Image'), value: 'image' },
        ]}
        value={mode}
        onChange={(val) => {
          builder.setTemplateField('backgroundMode', val as BackgroundMode);
          if (val === 'gradient' && (!builder.template.backgroundGradientStops || builder.template.backgroundGradientStops.length < 2)) {
            builder.setTemplateField('backgroundGradientStops', [...DEFAULT_GRADIENT_STOPS]);
          }
        }}
      />

      {/* ── Mode-specific controls ── */}
      <BackgroundModeControls
        builder={builder}
        handleUploadBgImage={handleUploadBgImage}
        isUploadingBg={isUploadingBg}
      />

      {/* ── Asset Library for background image ── */}
      {mode === 'image' && (assetLibrary ?? []).length > 0 && (
        <>
          <SectionHeader label={t('lb_bg_asset_library', 'Asset Library')} />
          <DesignAssetsGrid
            items={assetLibrary ?? []}
            onSelect={(url) => builder.setBackgroundImage(url)}
            activeUrl={builder.template.backgroundImage ?? undefined}
            maxHeight={160}
          />
        </>
      )}
    </Stack>
  );
}

setMullionDebugDisplayName(BackgroundPropertiesPanel, 'LayoutBuilder:BackgroundPropertiesPanel');

// ── Background mode controls ─────────────────────────────────

function BackgroundModeControls({
  builder,
  handleUploadBgImage,
  isUploadingBg,
}: {
  builder: ReturnType<typeof useBuilderDock>['builder'];
  handleUploadBgImage: (file: File) => void;
  isUploadingBg: boolean;
}) {
  const { t } = useTranslation('mullion');
  const mode = builder.template.backgroundMode ?? 'color';
  const [stopCount, setStopCount] = useState<2 | 3>(
    (builder.template.backgroundGradientStops?.length ?? 2) > 2 ? 3 : 2,
  );

  if (mode === 'none') {
    return <Text size="xs" tone="muted" style={{ marginTop: uiRem(0.25) }}>{t('lb_bg_transparent', 'Transparent background — no fill applied.')}</Text>;
  }

  if (mode === 'color') {
    return (
      <Stack gap="2xs">
        <GRow label={t('lb_slot_color', 'Color')}>
          <ColorInput
            size="xs"
            value={builder.template.backgroundColor}
            onChange={(color) => builder.setTemplateField('backgroundColor', color)}
            format="hexa"
            swatches={['#102530', '#0d1117', '#000000', '#ffffff', '#16213e', 'transparent']}
            style={{ flex: 1 }}
          />
        </GRow>
      </Stack>
    );
  }

  if (mode === 'gradient') {
    const stops: GradientStop[] = builder.template.backgroundGradientStops?.length
      ? builder.template.backgroundGradientStops
      : DEFAULT_GRADIENT_STOPS;
    const dir = builder.template.backgroundGradientDirection ?? 'horizontal';
    const gradType: GradientType = builder.template.backgroundGradientType ?? 'linear';

    const updateStop = (index: number, patch: Partial<GradientStop>) => {
      const next = [...stops];
      next[index] = { ...next[index]!, ...patch } as GradientStop;
      builder.setTemplateField('backgroundGradientStops', next);
    };

    const handleStopCountChange = (count: 2 | 3) => {
      setStopCount(count);
      if (count === 3 && stops.length < 3) {
        builder.setTemplateField('backgroundGradientStops', [
          ...stops,
          { color: 'rgba(128,128,128,1)', position: 50 },
        ]);
      } else if (count === 2 && stops.length > 2) {
        builder.setTemplateField('backgroundGradientStops', stops.slice(0, 2));
      }
    };

    const previewCss = buildGradientCss(templateToGradientOpts(builder.template)) ?? 'transparent';

    return (
      <Stack gap="2xs">
        <Box style={{ height: 28, borderRadius: 4, background: previewCss, border: '1px solid var(--mullion-color-border-strong)' }} />

        <GRow label={t('lb_slot_type', 'Type')}>
          <SegmentedControl
            size="xs"
            data={[
              { label: t('lb_bg_linear', 'Linear'), value: 'linear' },
              { label: t('lb_bg_radial', 'Radial'), value: 'radial' },
              { label: t('lb_bg_conic', 'Conic'), value: 'conic' },
            ]}
            value={gradType}
            onChange={(v) => {
              builder.setTemplateField('backgroundGradientType', v as GradientType);
              if (v === 'radial') {
                builder.setTemplateField('backgroundGradientDirection', undefined as unknown as GradientDirection);
              }
            }}
            style={{ flex: 1 }}
          />
        </GRow>

        {gradType === 'linear' && (
          <>
            <GRow label={t('lb_bg_dir', 'Dir')}>
              <Group gap="3xs">
                {GRADIENT_DIRECTIONS.map((d) => (
                  <Tooltip key={d.value} label={t(`lb_bg_dir_${d.value}`, d.label)} side="top">
                    <ActionIcon
                      size="sm"
                      variant={dir === d.value && builder.template.backgroundGradientAngle == null ? 'filled' : 'subtle'}
                      tone={dir === d.value && builder.template.backgroundGradientAngle == null ? 'primary' : 'default'}
                      onClick={() => { builder.setTemplateField('backgroundGradientDirection', d.value); builder.setTemplateField('backgroundGradientAngle', undefined); }}
                      aria-label={t(`lb_bg_dir_${d.value}`, d.label)}
                    >
                      <d.icon size={14} aria-hidden="true" />
                    </ActionIcon>
                  </Tooltip>
                ))}
              </Group>
            </GRow>
            <NumberInput
              {...ANGLE_FIELD}
              label={t('lb_bg_angle', 'Angle')}
              value={builder.template.backgroundGradientAngle ?? null}
              onChange={(val) => { builder.setTemplateField('backgroundGradientAngle', val ?? undefined); }}
              placeholder={t('lb_bg_auto', 'auto')} min={0} max={360} step={5} unit="°"
            />
          </>
        )}

        {gradType === 'radial' && (
          <>
            <GRow label={t('lb_bg_shape', 'Shape')}>
              <SegmentedControl
                size="xs"
                data={[{ label: t('lb_bg_ellipse', 'Ellipse'), value: 'ellipse' }, { label: t('lb_bg_circle', 'Circle'), value: 'circle' }]}
                value={builder.template.backgroundRadialShape ?? 'ellipse'}
                onChange={(v) => builder.setTemplateField('backgroundRadialShape', v as RadialShape)}
                style={{ flex: 1 }}
              />
            </GRow>
            <GRow label={t('lb_gl_size', 'Size')}>
              <Select
                size="xs"
                data={RADIAL_SIZES.map((s) => ({ value: s.value, label: t(`lb_bg_radial_${s.value}`, s.label) }))}
                value={builder.template.backgroundRadialSize ?? 'farthest-corner'}
                onChange={(v) => builder.setTemplateField('backgroundRadialSize', (v ?? 'farthest-corner') as RadialSize)}
                style={{ flex: 1 }}
              />
            </GRow>
            <GRow label={t('lb_bg_ctr_x', 'Ctr X')}>
              <Slider readout size="xs" value={builder.template.backgroundGradientCenterX ?? 50} onChange={(v) => builder.setTemplateField('backgroundGradientCenterX', v)} min={0} max={100} step={1} label={(v) => `${v}%`} style={{ flex: 1 }} />
            </GRow>
            <GRow label={t('lb_bg_ctr_y', 'Ctr Y')}>
              <Slider readout size="xs" value={builder.template.backgroundGradientCenterY ?? 50} onChange={(v) => builder.setTemplateField('backgroundGradientCenterY', v)} min={0} max={100} step={1} label={(v) => `${v}%`} style={{ flex: 1 }} />
            </GRow>
          </>
        )}

        {gradType === 'conic' && (
          <>
            <NumberInput {...ANGLE_FIELD} label={t('lb_bg_angle', 'Angle')} value={builder.template.backgroundGradientAngle ?? 0} onChange={(val) => builder.setTemplateField('backgroundGradientAngle', val ?? 0)} min={0} max={360} step={5} unit="°" />
            <GRow label={t('lb_bg_ctr_x', 'Ctr X')}>
              <Slider readout size="xs" value={builder.template.backgroundGradientCenterX ?? 50} onChange={(v) => builder.setTemplateField('backgroundGradientCenterX', v)} min={0} max={100} step={1} label={(v) => `${v}%`} style={{ flex: 1 }} />
            </GRow>
            <GRow label={t('lb_bg_ctr_y', 'Ctr Y')}>
              <Slider readout size="xs" value={builder.template.backgroundGradientCenterY ?? 50} onChange={(v) => builder.setTemplateField('backgroundGradientCenterY', v)} min={0} max={100} step={1} label={(v) => `${v}%`} style={{ flex: 1 }} />
            </GRow>
          </>
        )}

        <GRow label={t('lb_bg_stops', 'Stops')}>
          <SegmentedControl size="xs" data={[{ label: '2', value: '2' }, { label: '3', value: '3' }]} value={String(stopCount)} onChange={(v) => handleStopCountChange(Number(v) as 2 | 3)} />
        </GRow>

        {stops.map((stop, i) => {
          const stopLabel = i === 0 ? t('lb_bg_start', 'Start') : i === stops.length - 1 ? t('lb_bg_end', 'End') : t('lb_bg_mid', 'Mid');
          return (
            <Stack key={i} gap="3xs">
              <GRow label={stopLabel}>
                <ColorInput size="xs" value={stop.color} onChange={(val) => updateStop(i, { color: val })} format="rgba" style={{ flex: 1 }} />
              </GRow>
              <GRow label={t('lb_bg_pos', 'Pos')}>
                <Slider readout size="xs" value={stop.position ?? (i === 0 ? 0 : i === stops.length - 1 ? 100 : 50)} onChange={(val) => updateStop(i, { position: val })} min={0} max={100} step={1} label={(v) => `${v}%`} style={{ flex: 1 }} />
              </GRow>
            </Stack>
          );
        })}
      </Stack>
    );
  }

  // mode === 'image'
  return (
    <Stack gap="2xs">
      {builder.template.backgroundImage ? (
        <Box>
          <div style={{ background: 'var(--mullion-color-surface2)', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 4, overflow: 'hidden', marginBottom: 4 }}>
            <img src={builder.template.backgroundImage} alt={t('lb_bg_preview_alt', 'Background preview')} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
          </div>
          <Button size="xs" tone="danger" variant="light" fullWidth leftSection={<IconTrash size={12} />} onClick={() => builder.setBackgroundImage('')} style={{ marginBottom: uiRem(0.125) }}>
            {t('lb_bg_remove_image', 'Remove image')}
          </Button>
        </Box>
      ) : (
        <Text size="xs" tone="muted">{t('lb_bg_no_image', 'No background image set.')}</Text>
      )}

      <AssetUploader
        onFileSelect={handleUploadBgImage}
        isUploading={isUploadingBg}
        accept="image/*"
        uploadLabel={t('lb_bg_upload_image', 'Upload image')}
        uploadAriaLabel={t('lb_bg_upload_aria', 'Upload background image')}
      />

      {builder.template.backgroundImage && (
        <>
          <Group gap="2xs" align="center" wrap="nowrap">
            <Text size="xs" weight={500} style={{ width: 40, flexShrink: 0 }}>{t('lb_slot_fit', 'Fit')}</Text>
            <Select
              size="xs"
              value={builder.template.backgroundImageFit ?? 'cover'}
              onChange={(val) => builder.setTemplateField('backgroundImageFit', (val ?? 'cover') as 'cover' | 'contain' | 'fill')}
              data={[{ value: 'cover', label: t('lb_slot_fit_cover', 'Cover') }, { value: 'contain', label: t('lb_slot_fit_contain', 'Contain') }, { value: 'fill', label: t('lb_slot_fit_fill', 'Fill') }]}
              style={{ flex: 1 }}
            />
          </Group>
          <Group gap="2xs" align="center" wrap="nowrap">
            <Text size="xs" weight={500} style={{ width: 40, flexShrink: 0 }}>{t('lb_bg_alpha', 'Alpha')}</Text>
            <Box style={{ flex: 1 }}>
              <Slider readout value={builder.template.backgroundImageOpacity ?? 1} onChange={(val) => builder.setTemplateField('backgroundImageOpacity', val)} min={0} max={1} step={0.05} size="xs" label={(v) => `${Math.round(v * 100)}%`} />
            </Box>
          </Group>
        </>
      )}
    </Stack>
  );
}

setMullionDebugDisplayName(BackgroundModeControls, 'LayoutBuilder:BackgroundModeControls');