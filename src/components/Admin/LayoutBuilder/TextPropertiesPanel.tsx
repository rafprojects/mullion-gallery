import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  IconTrash, IconArrowBigDownLine, IconArrowDown, IconArrowUp, IconArrowBigUpLine,
  IconAlignLeft, IconAlignCenter, IconAlignRight,
} from '@tabler/icons-react';
import type { LayoutTextLayer, LayoutTextSemanticTag, LayoutTextAlign, TypographyOverride } from '@/types';
import { TypographyEditor } from '@/components/Common/TypographyEditor';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { uiRem, Stack, Group, Text, Button, ActionIcon, SegmentedControl, Slider, TextInput, Textarea, Tooltip, Select, useDisclosure } from '@/ui';
import { PropertiesGroupLabel } from './PropertiesGroupLabel';
import { PairField } from './PairField';

export interface TextPropertiesPanelProps {
  text: LayoutTextLayer;
  /** 1-based display index used in the fallback label ("Text Layer 2"). */
  textIndex: number;
  onUpdate: (id: string, patch: Partial<LayoutTextLayer>) => void;
  onRename: (id: string, name: string) => void;
  onRemove: (id: string) => void;
  onBringToFront: (id: string) => void;
  onSendToBack: (id: string) => void;
  onBringForward: (id: string) => void;
  onSendBackward: (id: string) => void;
}

const SEMANTIC_TAG_OPTIONS: { value: LayoutTextSemanticTag; label: string }[] = [
  { value: 'heading', label: 'Heading (H2)' },
  { value: 'subheading', label: 'Subheading (H3)' },
  { value: 'paragraph', label: 'Paragraph' },
  { value: 'caption', label: 'Caption' },
];

export function TextPropertiesPanel({
  text, textIndex, onUpdate, onRename, onRemove,
  onBringToFront, onSendToBack, onBringForward, onSendBackward,
}: TextPropertiesPanelProps) {
  const { t } = useTranslation('mullion');
  const semanticTagOptions = SEMANTIC_TAG_OPTIONS.map((o) => ({ value: o.value, label: t(`lb_text_tag_${o.value}`, o.label) }));
  const displayName = text.name || t('lb_text_default_name', 'Text Layer {{index}}', { index: textIndex });
  const [nameValue, setNameValue] = useState(displayName);
  const [contentValue, setContentValue] = useState(text.content);
  const [confirmOpen, { open: openConfirm, close: closeConfirm }] = useDisclosure(false);

  // Keep local fields in sync if the layer changes externally (e.g. inline
  // canvas edit commits new content while this panel is open).
  useEffect(() => { setContentValue(text.content); }, [text.content]);
  useEffect(() => { setNameValue(displayName); }, [displayName]);

  const set = (patch: Partial<LayoutTextLayer>) => onUpdate(text.id, patch);

  function commitRename() {
    const trimmed = nameValue.trim();
    if (trimmed && trimmed !== displayName) onRename(text.id, trimmed);
    else setNameValue(displayName);
  }
  function commitContent() {
    if (contentValue !== text.content) set({ content: contentValue });
  }

  return (
    <Stack gap="sm" padding="xs">
      {/* ── Name ── */}
      <TextInput
        label={t('lb_text_name', 'Name')}
        size="xs"
        value={nameValue}
        onChange={(e) => setNameValue(e.currentTarget.value)}
        onBlur={commitRename}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        aria-label={t('lb_text_name_aria', 'Text layer name')}
      />

      {/* ── Content ── */}
      <Textarea
        label={t('lb_text_text', 'Text')}
        size="xs"
        minRows={2}
        maxRows={6}
        value={contentValue}
        onChange={(e) => setContentValue(e.currentTarget.value)}
        onBlur={commitContent}
        aria-label={t('lb_text_content_aria', 'Text content')}
      />

      {/* ── Role & alignment ── */}
      <PropertiesGroupLabel>{t('lb_text_divider_text', 'Text')}</PropertiesGroupLabel>
      <Select
        label={t('lb_text_style', 'Style')}
        size="xs"
        value={text.semanticTag}
        onChange={(v) => v && set({ semanticTag: v as LayoutTextSemanticTag })}
        data={semanticTagOptions}
      />
      <div>
        <Text size="xs" weight={500} style={{ marginBottom: uiRem(0.25) }}>{t('lb_text_alignment', 'Alignment')}</Text>
        <SegmentedControl
          size="xs"
          fullWidth
          value={text.textAlign}
          onChange={(v) => set({ textAlign: v as LayoutTextAlign })}
          data={[
            { value: 'left', label: <IconAlignLeft size={14} /> },
            { value: 'center', label: <IconAlignCenter size={14} /> },
            { value: 'right', label: <IconAlignRight size={14} /> },
          ]}
          aria-label={t('lb_text_align_aria', 'Text alignment')}
        />
      </div>

      {/* ── Typography (reuses the shared TypographyEditor) ── */}
      <PropertiesGroupLabel>{t('lb_text_typography', 'Typography')}</PropertiesGroupLabel>
      <TypographyEditor
        value={text.typography}
        onChange={(typo: TypographyOverride) => set({ typography: typo })}
      />

      {/* ── Position ── */}
      <PropertiesGroupLabel>{t('lb_gl_position', 'Position')}</PropertiesGroupLabel>
      <Group grow gap="xs">
        <PairField letter="X" name={t('lb_slot_x_name', 'X position')} value={text.x} onChange={(v) => set({ x: Number(v) || 0 })} min={0} max={100} step={0.5} />
        <PairField letter="Y" name={t('lb_slot_y_name', 'Y position')} value={text.y} onChange={(v) => set({ y: Number(v) || 0 })} min={0} max={100} step={0.5} />
      </Group>

      {/* ── Size ── */}
      <PropertiesGroupLabel>{t('lb_gl_size', 'Size')}</PropertiesGroupLabel>
      <Group grow gap="xs">
        <PairField letter="W" name={t('lb_slot_width_aria', 'Width %')} value={text.width} onChange={(v) => set({ width: Math.max(1, Number(v) || 1) })} min={1} max={100} step={0.5} />
        <PairField letter="H" name={t('lb_slot_height_aria', 'Height %')} value={text.height} onChange={(v) => set({ height: Math.max(1, Number(v) || 1) })} min={1} max={100} step={0.5} />
      </Group>

      {/* ── Transform & appearance ── */}
      <PropertiesGroupLabel>{t('lb_gl_transform', 'Transform')}</PropertiesGroupLabel>
      <Text size="xs" weight={500}>{t('lb_gl_rotation', 'Rotation')}</Text>
      <Slider readout value={text.rotation ?? 0} onChange={(v) => set({ rotation: v })} min={-180} max={180} step={1} size="xs" label={(v) => `${v}°`} aria-label={t('lb_gl_rotation', 'Rotation')} />
      <Text size="xs" weight={500}>{t('lb_gl_opacity', 'Opacity')}</Text>
      <Slider readout value={text.opacity} onChange={(v) => set({ opacity: v })} min={0} max={1} step={0.05} size="xs" label={(v) => `${Math.round(v * 100)}%`} aria-label={t('lb_gl_opacity', 'Opacity')} />

      {/* ── Stacking ── */}
      <PropertiesGroupLabel>{t('lb_gl_stacking', 'Stacking')}</PropertiesGroupLabel>
      <Group gap="3xs" justify="center">
        <Tooltip label={t('lb_text_send_back', 'Send to Back')}><ActionIcon size="sm" variant="subtle" onClick={() => onSendToBack(text.id)} aria-label={t('lb_slot_send_back_aria', 'Send to back')}><IconArrowBigDownLine size={16} /></ActionIcon></Tooltip>
        <Tooltip label={t('lb_text_send_bwd', 'Send Backward')}><ActionIcon size="sm" variant="subtle" onClick={() => onSendBackward(text.id)} aria-label={t('lb_slot_send_bwd_aria', 'Send backward')}><IconArrowDown size={16} /></ActionIcon></Tooltip>
        <Tooltip label={t('lb_text_bring_fwd', 'Bring Forward')}><ActionIcon size="sm" variant="subtle" onClick={() => onBringForward(text.id)} aria-label={t('lb_slot_bring_fwd_aria', 'Bring forward')}><IconArrowUp size={16} /></ActionIcon></Tooltip>
        <Tooltip label={t('lb_text_bring_front', 'Bring to Front')}><ActionIcon size="sm" variant="subtle" onClick={() => onBringToFront(text.id)} aria-label={t('lb_slot_bring_front_aria', 'Bring to front')}><IconArrowBigUpLine size={16} /></ActionIcon></Tooltip>
      </Group>

      {/* ── Remove ── */}
      <PropertiesGroupLabel>{t('lb_gl_danger_zone', 'Danger zone')}</PropertiesGroupLabel>
      {confirmOpen ? (
        <Stack gap="3xs">
          <Text size="xs" tone="muted">{t('lb_text_remove_confirm', 'Remove this text layer?')}</Text>
          <Group gap="3xs">
            <Button size="xs" variant="subtle" onClick={closeConfirm} style={{ flex: 1 }}>{t('lb_gl_cancel', 'Cancel')}</Button>
            <Button size="xs" tone="danger" onClick={() => { closeConfirm(); onRemove(text.id); }} leftSection={<IconTrash size={12} />} style={{ flex: 1 }} aria-label={t('lb_gl_confirm_remove', 'Confirm remove')}>{t('lb_gl_remove', 'Remove')}</Button>
          </Group>
        </Stack>
      ) : (
        <Button size="xs" variant="light" tone="danger" fullWidth leftSection={<IconTrash size={12} />} onClick={openConfirm} aria-label={t('lb_text_remove_aria', 'Remove text layer')}>{t('lb_text_remove_layer', 'Remove text layer')}</Button>
      )}
    </Stack>
  );
}

setMullionDebugDisplayName(TextPropertiesPanel, 'LayoutBuilder:TextPropertiesPanel');
