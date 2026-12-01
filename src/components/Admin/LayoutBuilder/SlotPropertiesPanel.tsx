import { cloneElement, isValidElement, useMemo, useRef, useState } from 'react';
import { ShapePreview } from './slotShapes';
import { useTranslation } from 'react-i18next';
import { BuilderColorInput as ColorInput } from './BuilderColorInput';
import {
  IconArrowBigUpLine,
  IconArrowBigDownLine,
  IconArrowUp,
  IconArrowDown,
  IconInfoCircle,
  IconLink,
  IconUnlink,
  IconRefresh,
  IconPlayerPlay,
} from '@tabler/icons-react';
import type {
  LayoutSlot,
  LayoutSlotShape,
  SlotFilterEffects,
  SlotShadow,
  SlotTiltEffect,
  SlotBlendMode,
  SlotOverlayEffect,
  SlotEntranceAnimation,
  SlotEntranceType,
  SlotEntranceDirection,
} from '@/types';
import { buildSlotEntranceCss, REVEAL_CLASS } from '@/utils/slotEntrance';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { uiRem, Accordion, Alert, Stack, Group, Text, Box, ActionIcon, Button, SegmentedControl, Slider, NumberInput, TextInput, Popover, Tooltip, Select, Switch, UI_HOOKS, type UiRenderOption } from '@/ui';
import { PropertiesGroupLabel } from './PropertiesGroupLabel';
import { PairField } from './PairField';
import { FocusGrid } from './FocusGrid';

// A switch that heads a group sits where a group's label would, 16px above whatever gap its stack keeps.
const GROUP_TOP = 'calc(var(--mullion-spacing-md) - var(--mullion-gap, var(--mullion-spacing-md)))';
// A single number field's label at the start of its row, as PropRow's is, and dragging (designer, 2026-11-03).
const startLabel = { labelPosition: 'start', scrubbable: true, size: 'xs' } as const;

// ── Props ────────────────────────────────────────────────────

export interface SlotPropertiesPanelProps {
  slot: LayoutSlot;
  onUpdate: (updates: Partial<LayoutSlot>) => void;
  /** Z-index reorder callbacks (P15-G). */
  onBringToFront?: () => void;
  onSendToBack?: () => void;
  onBringForward?: () => void;
  onSendBackward?: () => void;
  /** P37-LB: When true, hide image-level controls and show listing-mode warning. */
  listingMode?: boolean;
  /** [P81-B] The slot's Media row, first in its Image section (designer, 2026-11-04, §3). */
  mediaRow?: React.ReactNode;
}

// ── Options ──────────────────────────────────────────────────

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

const FIT_OPTIONS = [
  { value: 'cover', label: 'Cover' },
  { value: 'contain', label: 'Contain' },
  { value: 'fill', label: 'Fill' },
];

const CLICK_OPTIONS = [
  { value: 'lightbox', label: 'Lightbox' },
  { value: 'none', label: 'None' },
];

const HOVER_OPTIONS = [
  { label: 'Pop', value: 'pop' },
  { label: 'Glow', value: 'glow' },
  { label: 'None', value: 'none' },
];

const BLEND_MODE_OPTIONS: Array<{ value: SlotBlendMode; label: string }> = [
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

// ── Focal point presets (3×3 grid) ───────────────────────────

const FOCAL_PRESETS: Array<{ pos: string; label: string; dotX: string; dotY: string }> = [
  { pos: '0% 0%',   label: 'Top left',     dotX: '20%',  dotY: '20%'  },
  { pos: '50% 0%',  label: 'Top center',   dotX: '50%',  dotY: '20%'  },
  { pos: '100% 0%', label: 'Top right',    dotX: '80%',  dotY: '20%'  },
  { pos: '0% 50%',  label: 'Left center',  dotX: '20%',  dotY: '50%'  },
  { pos: '50% 50%', label: 'Center',       dotX: '50%',  dotY: '50%'  },
  { pos: '100% 50%',label: 'Right center', dotX: '80%',  dotY: '50%'  },
  { pos: '0% 100%', label: 'Bottom left',  dotX: '20%',  dotY: '80%'  },
  { pos: '50% 100%',label: 'Bottom center',dotX: '50%',  dotY: '80%'  },
  { pos: '100% 100%',label:'Bottom right', dotX: '80%',  dotY: '80%'  },
];

// ── Inline property row ──────────────────────────────────────

function PropRow({ label, children, tooltip }: { label: string; children: React.ReactNode; tooltip?: string }) {
  const { t } = useTranslation('mullion');
  return (
    // Shrinks with its row, as the field inside it does, so a 320px panel holds it (P81-A).
    <Group gap="2xs" align="center" wrap="nowrap" style={{ minHeight: 28, minWidth: 0 }}>
      <Group gap="4xs" align="center" wrap="nowrap" style={{ width: 70, flexShrink: 0 }}>
        {/* [P81-B] A field label is `text`, 12px/500 (rule 19); it was muted (designer, 2026-11-03). */}
        <Text size="xs" weight={500} style={{ whiteSpace: 'nowrap' }}>{label}</Text>
        {tooltip && (
          // An explanation behind a focusable icon opens on click, since a tooltip gives assistive tech nothing (P81-A).
          <Popover>
            <Popover.Trigger render={<ActionIcon size={14} variant="transparent" tone="muted" aria-label={t('lb_slot_prop_info', '{{label}} info', { label })} />}>
              <IconInfoCircle size={12} />
            </Popover.Trigger>
            <Popover.Content side="left" width={240}>
              <Text size="xs">{tooltip}</Text>
            </Popover.Content>
          </Popover>
        )}
      </Group>
      {/* [P81-B] The label names its field: it was text beside it and nothing more, so the slot's Name field was unnamed. */}
      <Box style={{ flex: 1, minWidth: 0 }}>{named(children, label)}</Box>
    </Group>
  );
}

setMullionDebugDisplayName(PropRow, 'LayoutBuilder:SlotPropertiesPanel:PropRow');

/** The field with the row's label as its name, unless it already has one. */
function named(child: React.ReactNode, label: string): React.ReactNode {
  if (!isValidElement<{ 'aria-label'?: string; 'aria-labelledby'?: string }>(child)) return child;
  if (child.props['aria-label'] !== undefined || child.props['aria-labelledby'] !== undefined) return child;
  return cloneElement(child, { 'aria-label': label });
}

function SectionHeader({ label }: { label: string }) {
  return <PropertiesGroupLabel>{label}</PropertiesGroupLabel>;
}

// ── Effects sub-sections ─────────────────────────────────────

type EffectSectionProps = Pick<SlotPropertiesPanelProps, 'slot' | 'onUpdate'>;

function FilterEffectsSection({ slot, onUpdate }: EffectSectionProps) {
  const { t } = useTranslation('mullion');
  const fe: SlotFilterEffects = slot.filterEffects ?? {};
  const setFe = (patch: Partial<SlotFilterEffects>) =>
    onUpdate({ filterEffects: { ...fe, ...patch } });
  return (
    <Stack gap="3xs">
      <PropRow label={t('lb_slot_bright', 'Bright')}>
        <Slider readout value={fe.brightness ?? 100} onChange={(v) => setFe({ brightness: v })}
          min={0} max={200} step={1} size="xs" label={(v) => `${v}%`} />
      </PropRow>
      <PropRow label={t('lb_slot_contrast', 'Contrast')}>
        <Slider readout value={fe.contrast ?? 100} onChange={(v) => setFe({ contrast: v })}
          min={0} max={200} step={1} size="xs" label={(v) => `${v}%`} />
      </PropRow>
      <PropRow label={t('lb_slot_saturate', 'Saturate')}>
        <Slider readout value={fe.saturate ?? 100} onChange={(v) => setFe({ saturate: v })}
          min={0} max={200} step={1} size="xs" label={(v) => `${v}%`} />
      </PropRow>
      <PropRow label={t('lb_slot_blur', 'Blur')}>
        <Slider readout value={fe.blur ?? 0} onChange={(v) => setFe({ blur: v })}
          min={0} max={20} step={0.5} size="xs" label={(v) => `${v}px`} />
      </PropRow>
      <PropRow label={t('lb_slot_gray', 'Gray')}>
        <Slider readout value={fe.grayscale ?? 0} onChange={(v) => setFe({ grayscale: v })}
          min={0} max={100} step={1} size="xs" label={(v) => `${v}%`} />
      </PropRow>
      <PropRow label={t('lb_slot_sepia', 'Sepia')}>
        <Slider readout value={fe.sepia ?? 0} onChange={(v) => setFe({ sepia: v })}
          min={0} max={100} step={1} size="xs" label={(v) => `${v}%`} />
      </PropRow>
      <PropRow label={t('lb_slot_hue', 'Hue')}>
        <Slider readout value={fe.hueRotate ?? 0} onChange={(v) => setFe({ hueRotate: v })}
          min={0} max={360} step={1} size="xs" label={(v) => `${v}°`} />
      </PropRow>
      <PropRow label={t('lb_slot_invert', 'Invert')}>
        <Slider readout value={fe.invert ?? 0} onChange={(v) => setFe({ invert: v })}
          min={0} max={100} step={1} size="xs" label={(v) => `${v}%`} />
      </PropRow>
    </Stack>
  );
}

function ShadowSection({ slot, onUpdate }: EffectSectionProps) {
  const { t } = useTranslation('mullion');
  const sh: SlotShadow = slot.shadow ?? { offsetX: 0, offsetY: 4, blur: 8, color: 'rgba(0,0,0,0.5)' };
  const hasShadow = Boolean(slot.shadow);
  const setSh = (patch: Partial<SlotShadow>) =>
    onUpdate({ shadow: { ...sh, ...patch } });
  return (
    <Stack gap="3xs">
      {/* [P81-B] A yes or no is a switch, which heads its group; its fields show under it when on (designer, 2026-11-03). */}
      <Switch
        size="xs"
        label={t('lb_slot_sh_shadow', 'Shadow')}
        checked={hasShadow}
        onChange={(on) => (on ? onUpdate({ shadow: sh }) : onUpdate({ shadow: undefined }))}
        style={{ marginTop: GROUP_TOP }}
      />
      {hasShadow && (
        <>
          <Group grow gap="2xs">
            <PairField letter="X" name={t('lb_slot_offx_name', 'X offset')} unit="px" value={sh.offsetX}
              onChange={(v) => setSh({ offsetX: Number(v) || 0 })} min={-50} max={50} />
            <PairField letter="Y" name={t('lb_slot_offy_name', 'Y offset')} unit="px" value={sh.offsetY}
              onChange={(v) => setSh({ offsetY: Number(v) || 0 })} min={-50} max={50} />
          </Group>
          <PropRow label={t('lb_slot_blur', 'Blur')}>
            <Slider readout value={sh.blur} onChange={(v) => setSh({ blur: v })}
              min={0} max={50} step={1} size="xs" label={(v) => `${v}px`} />
          </PropRow>
          <PropRow label={t('lb_slot_color', 'Color')}>
            <ColorInput value={sh.color} onChange={(v) => setSh({ color: v })}
              size="xs" format="rgba" />
          </PropRow>
        </>
      )}
    </Stack>
  );
}

function OverlayEffectSection({ slot, onUpdate }: EffectSectionProps) {
  const { t } = useTranslation('mullion');
  const ov: SlotOverlayEffect = slot.overlayEffect ?? { mode: 'none', intensity: 30, onHoverOnly: false };
  const setOv = (patch: Partial<SlotOverlayEffect>) =>
    onUpdate({ overlayEffect: { ...ov, ...patch } });
  return (
    <Stack gap="3xs">
      <PropRow label={t('lb_slot_mode', 'Mode')}>
        <SegmentedControl
          size="xs" fullWidth
          data={[
            { label: t('lb_slot_none', 'None'), value: 'none' },
            { label: t('lb_slot_darken', 'Darken'), value: 'darken' },
            { label: t('lb_slot_lighten', 'Lighten'), value: 'lighten' },
          ]}
          value={ov.mode}
          onChange={(v) => setOv({ mode: v as SlotOverlayEffect['mode'] })}
        />
      </PropRow>
      {ov.mode !== 'none' && (
        <>
          <PropRow label={t('lb_slot_intensity', 'Intensity')}>
            <Slider readout value={ov.intensity} onChange={(v) => setOv({ intensity: v })}
              min={0} max={100} step={1} size="xs" label={(v) => `${v}%`} />
          </PropRow>
          <PropRow label={t('lb_slot_hover_only', 'Hover only')}>
            <SegmentedControl
              size="xs" fullWidth
              data={[{ label: t('lb_slot_always', 'Always'), value: 'always' }, { label: t('lb_slot_hover_opt', 'Hover'), value: 'hover' }]}
              value={ov.onHoverOnly ? 'hover' : 'always'}
              onChange={(v) => setOv({ onHoverOnly: v === 'hover' })}
            />
          </PropRow>
        </>
      )}
    </Stack>
  );
}

function TiltEffectSection({ slot, onUpdate }: EffectSectionProps) {
  const { t } = useTranslation('mullion');
  const tilt: SlotTiltEffect = slot.tilt ?? { enabled: false, maxAngle: 15, perspective: 1000, resetSpeed: 300 };
  const setTilt = (patch: Partial<SlotTiltEffect>) =>
    onUpdate({ tilt: { ...tilt, ...patch } });
  return (
    <Stack gap="3xs">
      <Switch size="xs" label={t('lb_slot_sh_tilt', '3D tilt')} checked={tilt.enabled}
        onChange={(on) => setTilt({ enabled: on })} style={{ marginTop: GROUP_TOP }} />
      {tilt.enabled && (
        <>
          <PropRow label={t('lb_slot_max_angle', 'Max °')}>
            <Slider readout value={tilt.maxAngle} onChange={(v) => setTilt({ maxAngle: v })}
              min={1} max={45} step={1} size="xs" label={(v) => `${v}°`} />
          </PropRow>
          <NumberInput {...startLabel} label={t('lb_slot_persp', 'Persp.')} value={tilt.perspective}
            onChange={(v) => setTilt({ perspective: Number(v) || 1000 })} min={200} max={5000} step={50} unit="px" />
          <NumberInput {...startLabel} label={t('lb_slot_reset', 'Reset')} value={tilt.resetSpeed}
            onChange={(v) => setTilt({ resetSpeed: Number(v) || 300 })} min={50} max={2000} step={50} unit="ms" />
        </>
      )}
    </Stack>
  );
}

function EntranceSection({ slot, onUpdate }: EffectSectionProps) {
  const { t } = useTranslation('mullion');
  // P58-E: scroll-reveal entrance animation, previewed in-panel (the live builder
  // canvas uses LayoutSlotComponent; entrance only runs in the rendered gallery).
  const anim = slot.entranceAnimation;
  const [playNonce, setPlayNonce] = useState(0);
  const previewClass = 'mullion-entrance-preview-box';

  const setAnim = (patch: Partial<SlotEntranceAnimation>) => {
    if (!anim) return;
    onUpdate({ entranceAnimation: { ...anim, ...patch } });
  };

  const previewCss = anim
    ? buildSlotEntranceCss({ className: previewClass, keyframeName: 'mullionEntrancePreviewKf', anim, rotationDeg: 0 })
    : '';
  // Re-mount the preview box (replaying the CSS animation) on any setting change or Play click.
  const previewKey = anim
    ? `${playNonce}-${anim.type}-${anim.direction ?? ''}-${anim.durationMs ?? ''}-${anim.delayMs ?? ''}`
    : `${playNonce}`;

  return (
    <Stack gap="3xs">
      <PropRow label={t('lb_slot_type', 'Type')}>
        <Select
          data={[
            { value: 'none', label: t('lb_slot_ent_none', 'None') },
            { value: 'fade', label: t('lb_slot_ent_fade', 'Fade') },
            { value: 'slide', label: t('lb_slot_ent_slide', 'Slide') },
            { value: 'zoom', label: t('lb_slot_ent_zoom', 'Zoom') },
          ]}
          value={anim?.type ?? 'none'}
          onChange={(val) => {
            if (!val || val === 'none') { onUpdate({ entranceAnimation: undefined }); return; }
            onUpdate({ entranceAnimation: { ...(anim ?? {}), type: val as SlotEntranceType } });
          }}
          size="xs"
          aria-label={t('lb_slot_ent_type_aria', 'Entrance animation type')}
        />
      </PropRow>

      {anim && (
        <>
          {anim.type === 'slide' && (
            <PropRow label={t('lb_slot_direction', 'Direction')}>
              <Select
                data={[
                  { value: 'up', label: t('lb_slot_dir_up', 'Up') },
                  { value: 'down', label: t('lb_slot_dir_down', 'Down') },
                  { value: 'left', label: t('lb_slot_dir_left', 'Left') },
                  { value: 'right', label: t('lb_slot_dir_right', 'Right') },
                ]}
                value={anim.direction ?? 'up'}
                onChange={(val) => val && setAnim({ direction: val as SlotEntranceDirection })}
                size="xs"
                aria-label={t('lb_slot_slide_dir_aria', 'Slide direction')}
              />
            </PropRow>
          )}
          <NumberInput {...startLabel} label={t('lb_slot_duration', 'Duration')}
            value={anim.durationMs ?? 600} onChange={(v) => setAnim({ durationMs: typeof v === 'number' ? v : 600 })}
            min={50} max={5000} step={50} unit="ms" aria-label={t('lb_slot_ent_dur_aria', 'Entrance duration')} />
          <NumberInput {...startLabel} label={t('lb_slot_delay', 'Delay')}
            value={anim.delayMs ?? 0} onChange={(v) => setAnim({ delayMs: typeof v === 'number' ? v : 0 })}
            min={0} max={5000} step={50} unit="ms" aria-label={t('lb_slot_ent_delay_aria', 'Entrance delay')} />
          <Group gap="xs" align="center" style={{ marginTop: uiRem(0.125) }}>
            <Box
              style={{
                width: 64, height: 40, position: 'relative', overflow: 'hidden',
                borderRadius: 4, background: 'var(--mullion-color-surface2)',
                border: '1px solid var(--mullion-color-border)', flexShrink: 0,
              }}
            >
              <style>{previewCss}</style>
              <div
                key={previewKey}
                className={`${previewClass} ${REVEAL_CLASS}`}
                style={{ position: 'absolute', inset: 8, background: 'var(--mullion-color-primary)', borderRadius: 2 }}
              />
            </Box>
            <Button
              size="xs" compact
              variant="light"
              leftSection={<IconPlayerPlay size={12} />}
              onClick={() => setPlayNonce((n) => n + 1)}
            >
              {t('lb_slot_play_preview', 'Play preview')}
            </Button>
          </Group>
        </>
      )}
    </Stack>
  );
}
setMullionDebugDisplayName(EntranceSection, 'LayoutBuilder:SlotPropertiesPanel:EntranceSection');

// ── Component ────────────────────────────────────────────────

export function SlotPropertiesPanel({
  slot,
  onUpdate,
  onBringToFront,
  onSendToBack,
  onBringForward,
  onSendBackward,
  listingMode = false,
  mediaRow,
}: SlotPropertiesPanelProps) {
  const { t } = useTranslation('mullion');
  const shapeOptions = SHAPE_OPTIONS.map((o) => ({ value: o.value, label: t(`lb_slot_shape_${o.value}`, o.label) }));
  const fitOptions = FIT_OPTIONS.map((o) => ({ value: o.value, label: t(`lb_slot_fit_${o.value}`, o.label) }));
  const clickOptions = CLICK_OPTIONS.map((o) => ({ value: o.value, label: t(`lb_slot_click_${o.value}`, o.label) }));
  const hoverOptions = HOVER_OPTIONS.map((o) => ({ value: o.value, label: t(`lb_slot_hover_${o.value}`, o.label) }));
  const blendOptions = BLEND_MODE_OPTIONS.map((o) => ({ value: o.value, label: t(`lb_slot_blend_${o.value}`, o.label) }));
  const lockSizeRatio = slot.lockAspectRatio ?? false;
  const rotScrubRef = useRef<{ startX: number; startRot: number } | null>(null);
  const aspectRatio = useMemo(() => {
    const safeWidth = slot.width > 0 ? slot.width : 1;
    const safeHeight = slot.height > 0 ? slot.height : 1;
    return safeHeight / safeWidth;
  }, [slot.width, slot.height]);

  const clampPct = (value: number) => Math.max(1, Math.min(100, value));

  return (
    <>
      {listingMode && (
        // [P81-B] The warning role's light Alert, where it was Mantine's yellow (the builder brief's fixed colours).
        <Alert tone="warning" variant="light" style={{ marginBottom: uiRem(0.375) }}>
          <Text size="xs">
            {t('lb_slot_listing_note', 'Listing mode: container effects (tilt, border, overlay, blend) apply to the card wrapper. Image-specific controls are hidden.')}
          </Text>
        </Alert>
      )}
    {/* [P81-B] The flat sections (designer, 2026-11-03, the builder pass §4.2): 14px/600 rows in `text`, a rule
        above each but the first, the neutral hover and the inset ring. */}
    <Accordion multiple variant="flat" chevronPosition="right" defaultValue={['layout', 'image', 'effects', 'stacking']}>
      {/* ── Layout ─────────────────────────────────────────── */}
      <Accordion.Item value="layout">
        <Accordion.Control>
          {t('lb_slot_acc_layout', 'Layout')}
        </Accordion.Control>
        <Accordion.Panel>
          <Stack gap="3xs">
            <PropRow label={t('lb_slot_name', 'Name')}>
              <TextInput
                value={slot.name ?? ''}
                onChange={(e) => onUpdate({ name: e.currentTarget.value || undefined })}
                placeholder={t('lb_slot_name_ph', 'Layer')}
                size="xs"
                // Where Add Slot sends focus (P81-B).
                data-slot-name=""
              />
            </PropRow>

            <SectionHeader label={t('lb_slot_sh_position', 'Position')} />
            {/* [P81-B] Every pair in one form: the letter inside, then value, unit and steppers (designer, 2026-11-03). */}
            <Group grow gap="2xs">
              <PairField letter="X" name={t('lb_slot_x_name', 'X position')} value={slot.x}
                onChange={(val) => onUpdate({ x: Number(val) || 0 })} min={0} max={100} step={0.5} decimalScale={2} />
              <PairField letter="Y" name={t('lb_slot_y_name', 'Y position')} value={slot.y}
                onChange={(val) => onUpdate({ y: Number(val) || 0 })} min={0} max={100} step={0.5} decimalScale={2} />
            </Group>

            <SectionHeader label={t('lb_slot_sh_size', 'Size')} />
            <Group gap="3xs" align="center" wrap="nowrap">
              <Box style={{ flex: 1, minWidth: 0 }}>
                <PairField
                  letter="W"
                  name={t('lb_slot_width_aria', 'Width %')}
                  value={slot.width}
                  onChange={(val) => {
                    const width = clampPct(Number(val) || 1);
                    if (!lockSizeRatio) { onUpdate({ width }); return; }
                    const height = clampPct(Number((width * aspectRatio).toFixed(2)));
                    onUpdate({ width, height });
                  }}
                  min={1} max={100} step={0.5} decimalScale={2}
                />
              </Box>
              <Tooltip label={lockSizeRatio ? t('lb_slot_unlock', 'Unlock aspect ratio') : t('lb_slot_lock', 'Lock aspect ratio')} side="top">
                <ActionIcon
                  size="sm"
                  variant={lockSizeRatio ? 'filled' : 'subtle'}
                  tone={lockSizeRatio ? 'primary' : 'default'}
                  onClick={() => onUpdate({ lockAspectRatio: !lockSizeRatio })}
                  aria-label={lockSizeRatio ? t('lb_slot_unlock', 'Unlock aspect ratio') : t('lb_slot_lock', 'Lock aspect ratio')}
                  style={{ flexShrink: 0 }}
                >
                  {lockSizeRatio ? <IconLink size={14} /> : <IconUnlink size={14} />}
                </ActionIcon>
              </Tooltip>
              <Box style={{ flex: 1, minWidth: 0 }}>
                <PairField
                  letter="H"
                  name={t('lb_slot_height_aria', 'Height %')}
                  value={slot.height}
                  onChange={(val) => {
                    const height = clampPct(Number(val) || 1);
                    if (!lockSizeRatio) { onUpdate({ height }); return; }
                    const width = clampPct(Number((height / aspectRatio).toFixed(2)));
                    onUpdate({ width, height });
                  }}
                  min={1} max={100} step={0.5} decimalScale={2}
                />
              </Box>
            </Group>

            {/* Rotation's group label drags left and right to scrub the angle (pointer capture for reliability). */}
            <PropertiesGroupLabel
              style={{ cursor: 'ew-resize', userSelect: 'none', touchAction: 'none' }}
              onPointerDown={(e) => {
                e.preventDefault();
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                rotScrubRef.current = { startX: e.clientX, startRot: slot.rotation ?? 0 };
              }}
              onPointerMove={(e) => {
                if (!rotScrubRef.current || !(e.buttons & 1)) return;
                const delta = e.clientX - rotScrubRef.current.startX;
                const next = ((Math.round(rotScrubRef.current.startRot + delta) % 360) + 360) % 360;
                onUpdate({ rotation: next === 0 ? undefined : next });
              }}
              onPointerUp={() => { rotScrubRef.current = null; }}
              onPointerCancel={() => { rotScrubRef.current = null; }}
            >
              {t('lb_slot_rotation', 'Rotation')}
            </PropertiesGroupLabel>
            <Group gap="2xs" align="center" wrap="nowrap">
              <NumberInput
                value={slot.rotation ?? 0}
                onChange={(val) => {
                  const deg = ((Math.round(Number(val)) % 360) + 360) % 360;
                  onUpdate({ rotation: deg === 0 ? undefined : deg });
                }}
                min={0} max={359} step={1} size="xs" unit="°"
                aria-label={t('lb_slot_rot_aria', 'Rotation degrees')}
                style={{ flex: 1 }}
              />
              {(slot.rotation ?? 0) !== 0 && (
                <Tooltip label={t('lb_slot_reset_rot', 'Reset rotation')}>
                  <ActionIcon size="sm" variant="subtle" onClick={() => onUpdate({ rotation: undefined })} aria-label={t('lb_slot_reset_rot', 'Reset rotation')}>
                    <IconRefresh size={14} />
                  </ActionIcon>
                </Tooltip>
              )}
            </Group>

            <SectionHeader label={t('lb_slot_sh_opacity', 'Opacity')} />
            <Slider readout
              value={slot.opacity ?? 1}
              onChange={(v) => onUpdate({ opacity: v >= 1 ? undefined : v })}
              min={0}
              max={1}
              step={0.05}
              size="xs"
              label={(v) => `${Math.round(v * 100)}%`}
              aria-label={t('lb_slot_opacity_aria', 'Layer opacity')}
            />

            <SectionHeader label={t('lb_slot_sh_shape', 'Shape')} />
            <PropRow label={t('lb_slot_preset', 'Preset')}>
              <Select
                data={shapeOptions}
                renderOption={renderShapeOption}
                value={slot.shape}
                onChange={(val) => val && onUpdate({ shape: val as LayoutSlotShape })}
                size="xs"
              />
            </PropRow>
            {slot.shape === 'custom' && (
              <PropRow label={t('lb_slot_clippath', 'Clip-path')}>
                <TextInput
                  value={slot.clipPath ?? ''}
                  onChange={(e) => onUpdate({ clipPath: e.currentTarget.value })}
                  placeholder={t('lb_slot_clippath_ph', 'polygon(50% 0%, 100% 50%, …)')}
                  size="xs"
                />
              </PropRow>
            )}
          </Stack>
        </Accordion.Panel>
      </Accordion.Item>

      {/* ── Image ──────────────────────────────────────────── */}
      {listingMode ? (
        <Box
          style={{
            padding: '8px 4px',
            fontSize: uiRem(0.8125),
            color: 'var(--mullion-color-text-muted)',
            borderTop: '1px solid var(--mullion-color-border)',
            display: 'flex',
            gap: 6,
            alignItems: 'flex-start',
          }}
        >
          <IconInfoCircle size={13} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{t('lb_slot_listing_image_note', 'Image fit and focal point settings do not apply in listing mode — layers act as positioned containers for campaign cards.')}</span>
        </Box>
      ) : (
      <Accordion.Item value="image">
        <Accordion.Control>
          {t('lb_slot_acc_image', 'Image')}
        </Accordion.Control>
        <Accordion.Panel>
          <Stack gap="3xs">
            {mediaRow && <PropRow label={t('lb_slot_media', 'Media')}>{mediaRow}</PropRow>}
            <PropRow label={t('lb_slot_fit', 'Fit')}>
              <Select
                data={fitOptions}
                value={slot.objectFit}
                onChange={(val) =>
                  val && onUpdate({ objectFit: val as LayoutSlot['objectFit'] })
                }
                size="xs"
              />
            </PropRow>

            <PropRow label={t('lb_slot_focus', 'Focus')}>
              <FocusGrid
                label={t('lb_slot_focus', 'Focus')}
                value={slot.objectPosition}
                onChange={(pos) => onUpdate({ objectPosition: pos })}
                cells={FOCAL_PRESETS.map(({ pos, label, dotX, dotY }) => ({
                  pos, dotX, dotY, name: t(`lb_slot_focal_${pos.replace(/[^0-9]+/g, '_').replace(/^_|_$/g, '')}`, label),
                }))}
              />
            </PropRow>
            <PropRow label={t('lb_slot_custom', 'Custom')}>
              <TextInput
                value={slot.objectPosition}
                onChange={(e) => onUpdate({ objectPosition: e.currentTarget.value })}
                placeholder={t('lb_slot_custom_ph', '50% 50%')}
                size="xs"
              />
            </PropRow>

            <SectionHeader label={t('lb_slot_sh_border', 'Border')} />
            {/* [P81-B] At most two fields a row: Radius and Width as numbers, Color on its own (designer, 2026-11-03). */}
            <Group grow gap="2xs" style={{ [UI_HOOKS.fieldLabelInlineSize]: 'auto' } as React.CSSProperties}>
              {slot.shape === 'rectangle' && (
                <NumberInput {...startLabel} label={t('lb_slot_radius', 'Radius')} value={slot.borderRadius}
                  onChange={(val) => onUpdate({ borderRadius: Number(val) || 0 })} min={0} max={200} unit="px" />
              )}
              <NumberInput {...startLabel} label={t('lb_slot_bwidth', 'Width')} aria-label={t('lb_slot_bwidth_name', 'Border width')}
                value={slot.borderWidth} onChange={(val) => onUpdate({ borderWidth: Number(val) || 0 })} min={0} max={20} unit="px" />
            </Group>
            <PropRow label={t('lb_slot_color', 'Color')}>
              <ColorInput
                aria-label={t('lb_slot_bcolor_name', 'Border color')}
                value={slot.borderColor}
                onChange={(val) => onUpdate({ borderColor: val })}
                size="xs" format="hex"
              />
            </PropRow>
          </Stack>
        </Accordion.Panel>
      </Accordion.Item>
      )}

      {/* ── Effects ────────────────────────────────────────── */}
      <Accordion.Item value="effects">
        <Accordion.Control>
          {t('lb_slot_acc_effects', 'Effects')}
        </Accordion.Control>
        <Accordion.Panel>
          <Stack gap="3xs">
            <SectionHeader label={t('lb_slot_sh_filters', 'Filters')} />
            <FilterEffectsSection slot={slot} onUpdate={onUpdate} />

            <ShadowSection slot={slot} onUpdate={onUpdate} />

            <SectionHeader label={t('lb_slot_sh_blend', 'Blend')} />
            <PropRow label={t('lb_slot_mode', 'Mode')}>
              <Select
                size="xs"
                data={blendOptions}
                value={slot.blendMode ?? 'normal'}
                onChange={(v) => onUpdate({ blendMode: (v ?? 'normal') as SlotBlendMode })}
              />
            </PropRow>

            <SectionHeader label={t('lb_slot_sh_overlay', 'Overlay')} />
            <OverlayEffectSection slot={slot} onUpdate={onUpdate} />

            <TiltEffectSection slot={slot} onUpdate={onUpdate} />

            <SectionHeader label={t('lb_slot_sh_entrance', 'Entrance')} />
            <EntranceSection slot={slot} onUpdate={onUpdate} />
          </Stack>
        </Accordion.Panel>
      </Accordion.Item>

      {/* ── Stacking & Interaction ─────────────────────────── */}
      <Accordion.Item value="stacking">
        <Accordion.Control>
          {t('lb_slot_acc_stacking', 'Stacking & interaction')}
        </Accordion.Control>
        <Accordion.Panel>
          <Stack gap="3xs">
            <SectionHeader label={t('lb_slot_sh_stacking', 'Stacking')} />
            <Group gap="2xs" align="center" wrap="nowrap">
              <NumberInput {...startLabel} label={t('lb_slot_zindex', 'Z-Index')} value={slot.zIndex}
                onChange={(val) => onUpdate({ zIndex: Number(val) || 0 })} min={0} max={100} style={{ flex: 1, minWidth: 0 }} />
              <Group gap="4xs" style={{ flexShrink: 0 }}>
                <Tooltip label={t('lb_slot_send_back_tt', 'Send to Back (Shift+[)')}>
                  <ActionIcon aria-keyshortcuts="Shift+[" size="xs" variant="subtle" tone="default" onClick={onSendToBack} aria-label={t('lb_slot_send_back_aria', 'Send to back')}>
                    <IconArrowBigDownLine size={14} />
                  </ActionIcon>
                </Tooltip>
                <Tooltip label={t('lb_slot_send_bwd_tt', 'Send Backward ([)')}>
                  <ActionIcon aria-keyshortcuts="[" size="xs" variant="subtle" tone="default" onClick={onSendBackward} aria-label={t('lb_slot_send_bwd_aria', 'Send backward')}>
                    <IconArrowDown size={14} />
                  </ActionIcon>
                </Tooltip>
                <Tooltip label={t('lb_slot_bring_fwd_tt', 'Bring Forward (])')}>
                  <ActionIcon aria-keyshortcuts="]" size="xs" variant="subtle" tone="default" onClick={onBringForward} aria-label={t('lb_slot_bring_fwd_aria', 'Bring forward')}>
                    <IconArrowUp size={14} />
                  </ActionIcon>
                </Tooltip>
                <Tooltip label={t('lb_slot_bring_front_tt', 'Bring to Front (Shift+])')}>
                  <ActionIcon aria-keyshortcuts="Shift+]" size="xs" variant="subtle" tone="default" onClick={onBringToFront} aria-label={t('lb_slot_bring_front_aria', 'Bring to front')}>
                    <IconArrowBigUpLine size={14} />
                  </ActionIcon>
                </Tooltip>
              </Group>
            </Group>

            <SectionHeader label={t('lb_slot_sh_interaction', 'Interaction')} />
            {listingMode ? (
              <Box
                style={{
                  padding: '4px 0',
                  fontSize: uiRem(0.8125),
                  color: 'var(--mullion-color-text-muted)',
                  display: 'flex',
                  gap: 6,
                  alignItems: 'flex-start',
                }}
              >
                <IconInfoCircle size={13} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{t('lb_slot_listing_click_note', 'Card click is controlled by the campaign card component.')}</span>
              </Box>
            ) : (
              <PropRow label={t('lb_slot_click', 'Click')}>
                <SegmentedControl
                  data={clickOptions}
                  value={slot.clickAction}
                  onChange={(val) =>
                    onUpdate({ clickAction: val as LayoutSlot['clickAction'] })
                  }
                  size="xs"
                  fullWidth
                />
              </PropRow>
            )}
            <PropRow label={t('lb_slot_hover', 'Hover')}>
              <SegmentedControl
                data={hoverOptions}
                value={slot.hoverEffect}
                onChange={(val) =>
                  onUpdate({ hoverEffect: val as LayoutSlot['hoverEffect'] })
                }
                size="xs"
                fullWidth
              />
            </PropRow>
            {slot.hoverEffect === 'glow' && (
              <>
                <PropRow label={t('lb_slot_glow', 'Glow')}>
                  <ColorInput
                    value={slot.glowColor || '#1ad1c4'}
                    onChange={(v) => onUpdate({ glowColor: v })}
                    size="xs" format="hex"
                  />
                </PropRow>
                <PropRow label={t('lb_slot_spread', 'Spread')}>
                  <Slider readout
                    value={slot.glowSpread ?? 12}
                    onChange={(v) => onUpdate({ glowSpread: v })}
                    min={2} max={60} step={1} size="xs" label={(v) => `${v}px`}
                  />
                </PropRow>
              </>
            )}
          </Stack>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
    </>
  );
}

setMullionDebugDisplayName(SlotPropertiesPanel, 'LayoutBuilder:SlotPropertiesPanel');
