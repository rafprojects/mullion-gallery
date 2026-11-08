/**
 * P17-D — GraphicLayerPropertiesPanel
 *
 * Right-panel properties editor shown when a graphic layer (LayoutGraphicLayer)
 * is selected in the Layer Panel. Mirrors the design language of
 * SlotPropertiesPanel but is scoped to graphic layer–specific properties.
 *
 * P50-J — asset-layer parity: adds a curated subset of slot-grade properties
 * (transform/rotation/flip, shape + custom clip-path, mask, border, and CSS
 * filter / drop-shadow / blend-mode effects). Rendering parity is handled by
 * the shared GraphicLayerContent component.
 */
import { ShapePreview } from './slotShapes';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Group,
  Stack,
  Text,
  Box,
  ActionIcon,
  Button,
  SegmentedControl,
  Slider,
  Switch,
  NumberInput,
  TextInput,
  Tooltip,
  Select,
  Accordion,
  type UiRenderOption,
} from '@/ui';
import { PropertiesGroupLabel } from './PropertiesGroupLabel';
import { OrderRow } from './OrderRow';
import { PairField } from './PairField';
import {
  IconArrowBigDownLine,
  IconArrowBigUpLine,
  IconArrowDown,
  IconArrowUp,
  IconFlipHorizontal,
  IconFlipVertical,
  IconTrash,
} from '@tabler/icons-react';
import { BuilderColorInput as ColorInput } from './BuilderColorInput';
import type {
  LayoutGraphicLayer,
  LayoutSlotShape,
  SlotBlendMode,
  SlotFilterEffects,
  SlotShadow,
} from '@/types';
import { DEFAULT_MASK_LAYER } from '@/types';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';

// ── Options ──────────────────────────────────────────────────────────────────

/** [P81-B] Each shape drawn before its name (designer, 2026-11-08). */
const renderShapeOption: UiRenderOption = ({ option }) => (
  <Group gap="xs" wrap="nowrap">
    <ShapePreview shape={option.value as LayoutSlotShape} />
    {option.label}
  </Group>
);

const SHAPE_OPTIONS: { value: LayoutSlotShape; label: string }[] = [
  { value: 'rectangle', label: 'Rectangle' },
  { value: 'circle', label: 'Circle' },
  { value: 'ellipse', label: 'Ellipse' },
  { value: 'hexagon', label: 'Hexagon' },
  { value: 'diamond', label: 'Diamond' },
  { value: 'parallelogram-left', label: 'Parallelogram, left' },
  { value: 'parallelogram-right', label: 'Parallelogram, right' },
  { value: 'chevron', label: 'Chevron' },
  { value: 'arrow', label: 'Arrow' },
  { value: 'trapezoid', label: 'Trapezoid' },
  { value: 'custom', label: 'Custom' },
];

const BLEND_MODE_OPTIONS: { value: SlotBlendMode; label: string }[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'multiply', label: 'Multiply' },
  { value: 'screen', label: 'Screen' },
  { value: 'overlay', label: 'Overlay' },
  { value: 'darken', label: 'Darken' },
  { value: 'lighten', label: 'Lighten' },
  { value: 'color-dodge', label: 'Color Dodge' },
  { value: 'color-burn', label: 'Color Burn' },
  { value: 'hard-light', label: 'Hard Light' },
  { value: 'soft-light', label: 'Soft Light' },
  { value: 'difference', label: 'Difference' },
  { value: 'exclusion', label: 'Exclusion' },
  { value: 'hue', label: 'Hue' },
  { value: 'saturation', label: 'Saturation' },
  { value: 'color', label: 'Color' },
  { value: 'luminosity', label: 'Luminosity' },
];

// ── Props ────────────────────────────────────────────────────────────────────

export interface GraphicLayerPropertiesPanelProps {
  overlay: LayoutGraphicLayer;
  /** 1-based display index used in the fallback label ("Graphic Layer 2"). */
  overlayIndex: number;
  onUpdate: (id: string, patch: Partial<LayoutGraphicLayer>) => void;
  onRename: (id: string, name: string) => void;
  onRemove: (id: string) => void;
  onBringToFront: (id: string) => void;
  onSendToBack: (id: string) => void;
  onBringForward: (id: string) => void;
  onSendBackward: (id: string) => void;
}

// ── Effect sub-sections (operate directly on the layer via `set`) ─────────────

function FilterEffectsControls({
  effects,
  set,
}: {
  effects: SlotFilterEffects;
  set: (patch: Partial<SlotFilterEffects>) => void;
}) {
  const { t } = useTranslation('mullion');
  return (
    <Stack gap="3xs">
      <Text size="xs" weight={500}>{t('lb_gl_brightness', 'Brightness')}</Text>
      <Slider readout value={effects.brightness ?? 100} onChange={(v) => set({ brightness: v })}
        min={0} max={200} step={1} size="xs" label={(v) => `${v}%`} aria-label={t('lb_gl_brightness', 'Brightness')} />
      <Text size="xs" weight={500}>{t('lb_gl_contrast', 'Contrast')}</Text>
      <Slider readout value={effects.contrast ?? 100} onChange={(v) => set({ contrast: v })}
        min={0} max={200} step={1} size="xs" label={(v) => `${v}%`} aria-label={t('lb_gl_contrast', 'Contrast')} />
      <Text size="xs" weight={500}>{t('lb_gl_saturate', 'Saturate')}</Text>
      <Slider readout value={effects.saturate ?? 100} onChange={(v) => set({ saturate: v })}
        min={0} max={200} step={1} size="xs" label={(v) => `${v}%`} aria-label={t('lb_gl_saturate', 'Saturate')} />
      <Text size="xs" weight={500}>{t('lb_gl_blur', 'Blur')}</Text>
      <Slider readout value={effects.blur ?? 0} onChange={(v) => set({ blur: v })}
        min={0} max={20} step={0.5} size="xs" label={(v) => `${v}px`} aria-label={t('lb_gl_blur', 'Blur')} />
      <Text size="xs" weight={500}>{t('lb_gl_grayscale', 'Grayscale')}</Text>
      <Slider readout value={effects.grayscale ?? 0} onChange={(v) => set({ grayscale: v })}
        min={0} max={100} step={1} size="xs" label={(v) => `${v}%`} aria-label={t('lb_gl_grayscale', 'Grayscale')} />
      <Text size="xs" weight={500}>{t('lb_gl_hue_rotate', 'Hue rotate')}</Text>
      <Slider readout value={effects.hueRotate ?? 0} onChange={(v) => set({ hueRotate: v })}
        min={0} max={360} step={1} size="xs" label={(v) => `${v}°`} aria-label={t('lb_gl_hue_rotate', 'Hue rotate')} />
    </Stack>
  );
}

function ShadowControls({
  shadow,
  onToggle,
  set,
}: {
  shadow: SlotShadow | undefined;
  onToggle: (on: boolean) => void;
  set: (patch: Partial<SlotShadow>) => void;
}) {
  const { t } = useTranslation('mullion');
  const sh = shadow ?? { offsetX: 0, offsetY: 4, blur: 8, color: 'rgba(0,0,0,0.5)' };
  const enabled = Boolean(shadow);
  return (
    <Stack gap="3xs">
      {/* [P81-B] A yes or no is a switch, heading its group; its fields show under it when on (designer, 2026-11-03). */}
      <Switch
        size="xs"
        label={t('lb_gl_drop_shadow', 'Drop shadow')}
        checked={enabled}
        onChange={(on) => onToggle(on)}
        style={{ marginTop: 'calc(var(--mullion-spacing-md) - var(--mullion-gap, var(--mullion-spacing-md)))' }}
      />
      {enabled && (
        <>
          <Group grow gap="2xs">
            <PairField letter="X" name={t('lb_slot_offx_name', 'X offset')} unit="px" value={sh.offsetX}
              onChange={(v) => set({ offsetX: Number(v) || 0 })} min={-50} max={50} />
            <PairField letter="Y" name={t('lb_slot_offy_name', 'Y offset')} unit="px" value={sh.offsetY}
              onChange={(v) => set({ offsetY: Number(v) || 0 })} min={-50} max={50} />
          </Group>
          <Text size="xs" weight={500}>{t('lb_gl_blur', 'Blur')}</Text>
          <Slider readout value={sh.blur} onChange={(v) => set({ blur: v })}
            min={0} max={50} step={1} size="xs" label={(v) => `${v}px`} aria-label={t('lb_gl_shadow_blur', 'Shadow blur')} />
          <ColorInput label={t('lb_slot_color', 'Color')} value={sh.color} onChange={(v) => set({ color: v })}
            size="xs" format="rgba" />
        </>
      )}
    </Stack>
  );
}

// ── Component ────────────────────────────────────────────────────────────────

export function GraphicLayerPropertiesPanel({
  overlay,
  overlayIndex,
  onUpdate,
  onRename,
  onRemove,
  onBringToFront,
  onSendToBack,
  onBringForward,
  onSendBackward,
}: GraphicLayerPropertiesPanelProps) {
  const { t } = useTranslation('mullion');
  const shapeOptions = SHAPE_OPTIONS.map((o) => ({ value: o.value, label: t(`lb_slot_shape_${o.value}`, o.label) }));
  const blendOptions = BLEND_MODE_OPTIONS.map((o) => ({ value: o.value, label: t(`lb_slot_blend_${o.value}`, o.label) }));
  const displayName = overlay.name || t('lb_gl_default_name', 'Graphic Layer {{index}}', { index: overlayIndex });
  const [nameValue, setNameValue] = useState(displayName);

  // Inline confirm state for the destructive Remove action

  const set = (patch: Partial<LayoutGraphicLayer>) => onUpdate(overlay.id, patch);

  function commitRename() {
    const trimmed = nameValue.trim();
    if (trimmed && trimmed !== displayName) {
      onRename(overlay.id, trimmed);
    } else {
      // Reset to current display name on blur if unchanged or empty
      setNameValue(displayName);
    }
  }

  const shape = overlay.shape ?? 'rectangle';
  const mask = overlay.maskLayer;

  return (
    // [P81-B] Every group in a section, as on the slot and the text layer (designer, 2026-11-04).
    <Box padding="xs">
    <Accordion multiple variant="flat" chevronPosition="right" defaultValue={['image', 'layout', 'appearance', 'stacking']}>
      <Accordion.Item value="image">
        <Accordion.Control>{t('lb_gl_image', 'Image')}</Accordion.Control>
        <Accordion.Panel>
          <Stack gap="sm">

      {/* ── Name ── */}
      <TextInput
        label={t('lb_gl_name', 'Name')}
        size="xs"
        value={nameValue}
        onChange={(e) => setNameValue(e.currentTarget.value)}
        onBlur={commitRename}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
        }}
        aria-label={t('lb_gl_name_aria', 'Graphic layer name')}
      />

      {/* ── Preview ── */}
      {overlay.imageUrl && (
        <Box
          style={{
            background: 'var(--mullion-color-surface2)',
            borderRadius: 4,
            padding: 4,
            textAlign: 'center',
          }}
        >
          <img
            src={overlay.imageUrl}
            alt={t('lb_gl_preview_alt', 'Graphic layer preview')}
            style={{ maxHeight: 64, maxWidth: '100%', objectFit: 'contain' }}
          />
        </Box>
      )}

          </Stack>
        </Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item value="layout">
        <Accordion.Control>{t('lb_slot_acc_layout', 'Layout')}</Accordion.Control>
        <Accordion.Panel>
          <Stack gap="sm">
      {/* ── Position ── */}
      <PropertiesGroupLabel>{t('lb_gl_position', 'Position')}</PropertiesGroupLabel>
      <Group grow gap="xs">
        <PairField letter="X" name={t('lb_slot_x_name', 'X position')} value={overlay.x}
          onChange={(val) => set({ x: Number(val) || 0 })} min={0} max={100} step={0.5} />
        <PairField letter="Y" name={t('lb_slot_y_name', 'Y position')} value={overlay.y}
          onChange={(val) => set({ y: Number(val) || 0 })} min={0} max={100} step={0.5} />
      </Group>

      {/* ── Size ── */}
      <PropertiesGroupLabel>{t('lb_gl_size', 'Size')}</PropertiesGroupLabel>
      <Group grow gap="xs">
        <PairField letter="W" name={t('lb_slot_width_aria', 'Width %')} value={overlay.width}
          onChange={(val) => set({ width: Math.max(1, Number(val) || 1) })} min={1} max={100} step={0.5} />
        <PairField letter="H" name={t('lb_slot_height_aria', 'Height %')} value={overlay.height}
          onChange={(val) => set({ height: Math.max(1, Number(val) || 1) })} min={1} max={100} step={0.5} />
      </Group>

      <Button
        size="xs"
        variant="subtle"
        fullWidth
        onClick={() => set({ x: 0, y: 0, width: 100, height: 100 })}
      >
        {t('lb_gl_fill_canvas', 'Fill canvas')}
      </Button>

      {/* ── Transform ── */}
      <PropertiesGroupLabel>{t('lb_gl_transform', 'Transform')}</PropertiesGroupLabel>
      {/* A rotation is a value people type, so a number field in degrees, as on the slot (designer, 2026-11-04). */}
      <NumberInput size="xs" labelPosition="start" scrubbable label={t('lb_gl_rotation', 'Rotation')} unit="°"
        value={overlay.rotation ?? 0} onChange={(val) => set({ rotation: Number(val) || 0 })} min={-180} max={180} step={1} />
      <Group gap="xs" grow>
        <Button
          size="xs"
          variant={overlay.flipH ? 'filled' : 'light'}
          leftSection={<IconFlipHorizontal size={14} />}
          onClick={() => set({ flipH: !overlay.flipH })}
          aria-label={t('lb_gl_flip_h_aria', 'Flip horizontal')}
        >
          {t('lb_gl_flip_h', 'Flip H')}
        </Button>
        <Button
          size="xs"
          variant={overlay.flipV ? 'filled' : 'light'}
          leftSection={<IconFlipVertical size={14} />}
          onClick={() => set({ flipV: !overlay.flipV })}
          aria-label={t('lb_gl_flip_v_aria', 'Flip vertical')}
        >
          {t('lb_gl_flip_v', 'Flip V')}
        </Button>
      </Group>

          </Stack>
        </Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item value="appearance">
        <Accordion.Control>{t('lb_gl_appearance', 'Appearance')}</Accordion.Control>
        <Accordion.Panel>
          <Stack gap="sm">
      {/* ── Opacity ── */}
      <Text size="xs" weight={500}>{t('lb_gl_opacity', 'Opacity')}</Text>
      <Slider readout
        value={overlay.opacity}
        onChange={(val) => set({ opacity: val })}
        min={0}
        max={1}
        step={0.05}
        size="xs"
        label={(v) => `${Math.round(v * 100)}%`}
        aria-label={t('lb_gl_opacity_aria', 'Graphic layer opacity')}
      />

      <Switch
        size="xs"
        label={t('lb_gl_click_through', 'Click-through')}
        description={t('lb_gl_click_through_desc', 'Pointer events pass through to layers below')}
        checked={!overlay.pointerEvents}
        onChange={(checked) => set({ pointerEvents: !checked })}
      />

          </Stack>
        </Accordion.Panel>
      </Accordion.Item>
      {/* ── Shape / Border / Mask / Effects: sections of the panel, closed until wanted ── */}
        <Accordion.Item value="shape">
          <Accordion.Control>
            {t('lb_gl_shape_border', 'Shape & border')}
          </Accordion.Control>
          <Accordion.Panel>
            <Stack gap="xs">
              <Select
                label={t('lb_gl_shape', 'Shape')}
                size="xs"
                data={shapeOptions}
                renderOption={renderShapeOption}
                value={shape}
                onChange={(val) => set({ shape: (val as LayoutSlotShape) ?? 'rectangle' })}
              />
              {shape === 'custom' && (
                <TextInput
                  label={t('lb_gl_custom_clip', 'Custom clip-path')}
                  size="xs"
                  placeholder={t('lb_gl_custom_clip_ph', 'polygon(50% 0%, 100% 100%, 0% 100%)')}
                  value={overlay.clipPath ?? ''}
                  onChange={(e) => set({ clipPath: e.currentTarget.value })}
                />
              )}
              <Group grow gap="xs">
                {shape === 'rectangle' && (
                  <NumberInput
                    label={t('lb_gl_radius', 'Radius')}
                    scrubbable
                    size="xs"
                    value={overlay.borderRadius ?? 0}
                    onChange={(v) => set({ borderRadius: Number(v) || 0 })}
                    min={0}
                    max={500}
                    unit="px"
                  />
                )}
                <NumberInput
                  label={t('lb_gl_border', 'Border')}
                  scrubbable
                  size="xs"
                  value={overlay.borderWidth ?? 0}
                  onChange={(v) => set({ borderWidth: Math.max(0, Number(v) || 0) })}
                  min={0}
                  max={50}
                  unit="px"
                />
              </Group>
              {(overlay.borderWidth ?? 0) > 0 && (
                <ColorInput
                  label={t('lb_gl_border_color', 'Border color')}
                  size="xs"
                  format="rgba"
                  value={overlay.borderColor ?? '#ffffff'}
                  onChange={(v) => set({ borderColor: v })}
                />
              )}
            </Stack>
          </Accordion.Panel>
        </Accordion.Item>

        <Accordion.Item value="mask">
          <Accordion.Control>
            {t('lb_gl_mask', 'Mask')}
          </Accordion.Control>
          <Accordion.Panel>
            <Stack gap="xs">
              <TextInput
                label={t('lb_gl_mask_url', 'Mask image URL')}
                size="xs"
                placeholder={t('lb_gl_mask_url_ph', 'https://… (SVG/PNG)')}
                value={mask?.url ?? ''}
                onChange={(e) => {
                  const url = e.currentTarget.value;
                  if (!url) {
                    set({ maskLayer: undefined });
                  } else {
                    set({ maskLayer: { ...DEFAULT_MASK_LAYER, ...(mask ?? {}), url } });
                  }
                }}
              />
              {mask?.url && (
                <>
                  <SegmentedControl
                    size="xs"
                    fullWidth
                    data={[
                      { label: t('lb_gl_luminance', 'Luminance'), value: 'luminance' },
                      { label: t('lb_gl_alpha', 'Alpha'), value: 'alpha' },
                    ]}
                    value={mask.mode}
                    onChange={(v) =>
                      set({ maskLayer: { ...mask, mode: v as 'luminance' | 'alpha' } })
                    }
                    aria-label={t('lb_gl_mask_mode', 'Mask mode')}
                  />
                  <Group grow gap="xs">
                    <PairField letter="X" name={t('lb_gl_mask_x_name', 'Mask X position')} value={mask.x}
                      onChange={(v) => set({ maskLayer: { ...mask, x: Number(v) || 0 } })} />
                    <PairField letter="Y" name={t('lb_gl_mask_y_name', 'Mask Y position')} value={mask.y}
                      onChange={(v) => set({ maskLayer: { ...mask, y: Number(v) || 0 } })} />
                  </Group>
                  <Group grow gap="xs">
                    <PairField letter="W" name={t('lb_gl_mask_w_name', 'Mask width %')} value={mask.width} min={1}
                      onChange={(v) => set({ maskLayer: { ...mask, width: Math.max(1, Number(v) || 1) } })} />
                    <PairField letter="H" name={t('lb_gl_mask_h_name', 'Mask height %')} value={mask.height} min={1}
                      onChange={(v) => set({ maskLayer: { ...mask, height: Math.max(1, Number(v) || 1) } })} />
                  </Group>
                  <Text size="xs" weight={500}>{t('lb_gl_feather', 'Feather')}</Text>
                  <Slider readout value={mask.feather} onChange={(v) => set({ maskLayer: { ...mask, feather: v } })}
                    min={0} max={50} step={1} size="xs" label={(v) => `${v}px`} aria-label={t('lb_gl_mask_feather', 'Mask feather')} />
                  <Button size="xs" variant="subtle" tone="danger" onClick={() => set({ maskLayer: undefined })}>
                    {t('lb_gl_clear_mask', 'Clear mask')}
                  </Button>
                </>
              )}
            </Stack>
          </Accordion.Panel>
        </Accordion.Item>

        <Accordion.Item value="effects">
          <Accordion.Control>
            {t('lb_gl_effects', 'Effects')}
          </Accordion.Control>
          <Accordion.Panel>
            <Stack gap="sm">
              <Select
                label={t('lb_gl_blend_mode', 'Blend mode')}
                size="xs"
                data={blendOptions}
                value={overlay.blendMode ?? 'normal'}
                onChange={(val) => set({ blendMode: (val as SlotBlendMode) ?? 'normal' })}
              />
              <PropertiesGroupLabel>{t('lb_gl_filters', 'Filters')}</PropertiesGroupLabel>
              <FilterEffectsControls
                effects={overlay.filterEffects ?? {}}
                set={(patch) => set({ filterEffects: { ...(overlay.filterEffects ?? {}), ...patch } })}
              />
              <ShadowControls
                shadow={overlay.shadow}
                onToggle={(on) =>
                  set({ shadow: on ? (overlay.shadow ?? { offsetX: 0, offsetY: 4, blur: 8, color: 'rgba(0,0,0,0.5)' }) : undefined })
                }
                set={(patch) =>
                  set({ shadow: { ...(overlay.shadow ?? { offsetX: 0, offsetY: 4, blur: 8, color: 'rgba(0,0,0,0.5)' }), ...patch } })
                }
              />
            </Stack>
          </Accordion.Panel>
        </Accordion.Item>
      <Accordion.Item value="stacking">
        <Accordion.Control>{t('lb_gl_stacking', 'Stacking')}</Accordion.Control>
        <Accordion.Panel>
          <Stack gap="sm">
      <OrderRow>
        <Tooltip label={t('lb_slot_send_back_tt', 'Send to Back (Shift+[)')}>
          <ActionIcon aria-keyshortcuts="Shift+["
            size="sm"
            variant="subtle"
            tone="default"
            onClick={() => onSendToBack(overlay.id)}
            aria-label={t('lb_slot_send_back_aria', 'Send to back')}
          >
            <IconArrowBigDownLine size={16} />
          </ActionIcon>
        </Tooltip>
        <Tooltip label={t('lb_slot_send_bwd_tt', 'Send Backward ([)')}>
          <ActionIcon aria-keyshortcuts="["
            size="sm"
            variant="subtle"
            tone="default"
            onClick={() => onSendBackward(overlay.id)}
            aria-label={t('lb_slot_send_bwd_aria', 'Send backward')}
          >
            <IconArrowDown size={16} />
          </ActionIcon>
        </Tooltip>
        <Tooltip label={t('lb_slot_bring_fwd_tt', 'Bring Forward (])')}>
          <ActionIcon aria-keyshortcuts="]"
            size="sm"
            variant="subtle"
            tone="default"
            onClick={() => onBringForward(overlay.id)}
            aria-label={t('lb_slot_bring_fwd_aria', 'Bring forward')}
          >
            <IconArrowUp size={16} />
          </ActionIcon>
        </Tooltip>
        <Tooltip label={t('lb_slot_bring_front_tt', 'Bring to Front (Shift+])')}>
          <ActionIcon aria-keyshortcuts="Shift+]"
            size="sm"
            variant="subtle"
            tone="default"
            onClick={() => onBringToFront(overlay.id)}
            aria-label={t('lb_slot_bring_front_aria', 'Bring to front')}
          >
            <IconArrowBigUpLine size={16} />
          </ActionIcon>
        </Tooltip>
      </OrderRow>

      {/* Rule 22: Undo restores a removed layer, so this is neutral and asks nothing (designer, 2026-11-04). Its icon
          starts on the fields' edge, the hover ground reaching into the gutter. */}
      <Button size="xs" variant="subtle" tone="default" leftSection={<IconTrash size={12} />} onClick={() => onRemove(overlay.id)} style={{ alignSelf: 'flex-start', marginInlineStart: 'calc(-1px - var(--mullion-control-pad))' }}>
        {t('lb_gl_remove_layer', 'Remove layer')}
      </Button>
          </Stack>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
    </Box>
  );
}

setMullionDebugDisplayName(GraphicLayerPropertiesPanel, 'LayoutBuilder:GraphicLayerPropertiesPanel');
