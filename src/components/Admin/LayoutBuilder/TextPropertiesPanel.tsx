import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  IconTrash, IconArrowBigDownLine, IconArrowDown, IconArrowUp, IconArrowBigUpLine,
  IconAlignLeft, IconAlignCenter, IconAlignRight,
} from '@tabler/icons-react';
import type { LayoutTextLayer, LayoutTextSemanticTag, LayoutTextAlign, TypographyOverride } from '@/types';
import { TypographyEditor } from '@/components/Common/TypographyEditor';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { uiRem, Accordion, Box, Stack, Group, Text, Button, ActionIcon, SegmentedControl, Slider, NumberInput, TextInput, Textarea, Tooltip, Select } from '@/ui';
import { PropertiesGroupLabel } from './PropertiesGroupLabel';
import { OrderRow } from './OrderRow';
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

  const stackButton = (label: string, name: string, onClick: () => void, icon: React.ReactNode) => (
    // [P81-B] Toolbar icons are neutral, named by their tooltips (designer, 2026-11-04).
    <Tooltip label={label}><ActionIcon size="sm" variant="subtle" tone="default" onClick={onClick} aria-label={name}>{icon}</ActionIcon></Tooltip>
  );

  return (
    // [P81-B] Every group in a section, as on the slot (designer, 2026-11-04): a group after a section row read as part
    // of it, so Position seemed to belong to Glow. Stroke, Shadow and Glow nest in Text at 14px/500.
    <Box padding="xs">
    <Accordion multiple variant="flat" chevronPosition="right" defaultValue={['text', 'layout', 'stacking']}>
      <Accordion.Item value="text">
        <Accordion.Control>{t('lb_text_divider_text', 'Text')}</Accordion.Control>
        <Accordion.Panel>
          <Stack gap="sm">
            <TextInput
              label={t('lb_text_name', 'Name')}
              size="xs"
              value={nameValue}
              onChange={(e) => setNameValue(e.currentTarget.value)}
              onBlur={commitRename}
              onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
              aria-label={t('lb_text_name_aria', 'Text layer name')}
            />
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
            <PropertiesGroupLabel>{t('lb_text_typography', 'Typography')}</PropertiesGroupLabel>
            <TypographyEditor
              value={text.typography}
              onChange={(typo: TypographyOverride) => set({ typography: typo })}
            />
          </Stack>
        </Accordion.Panel>
      </Accordion.Item>

      <Accordion.Item value="layout">
        <Accordion.Control>{t('lb_slot_acc_layout', 'Layout')}</Accordion.Control>
        <Accordion.Panel>
          <Stack gap="sm">
            <PropertiesGroupLabel>{t('lb_gl_position', 'Position')}</PropertiesGroupLabel>
            <Group grow gap="xs">
              <PairField letter="X" name={t('lb_slot_x_name', 'X position')} value={text.x} onChange={(v) => set({ x: Number(v) || 0 })} min={0} max={100} step={0.5} />
              <PairField letter="Y" name={t('lb_slot_y_name', 'Y position')} value={text.y} onChange={(v) => set({ y: Number(v) || 0 })} min={0} max={100} step={0.5} />
            </Group>
            <PropertiesGroupLabel>{t('lb_gl_size', 'Size')}</PropertiesGroupLabel>
            <Group grow gap="xs">
              <PairField letter="W" name={t('lb_slot_width_aria', 'Width %')} value={text.width} onChange={(v) => set({ width: Math.max(1, Number(v) || 1) })} min={1} max={100} step={0.5} />
              <PairField letter="H" name={t('lb_slot_height_aria', 'Height %')} value={text.height} onChange={(v) => set({ height: Math.max(1, Number(v) || 1) })} min={1} max={100} step={0.5} />
            </Group>
            <PropertiesGroupLabel>{t('lb_gl_transform', 'Transform')}</PropertiesGroupLabel>
            {/* A rotation is a value people type, so a number field in degrees, as on the slot (designer, 2026-11-04). */}
            <NumberInput size="xs" labelPosition="start" scrubbable label={t('lb_gl_rotation', 'Rotation')} unit="°"
              value={text.rotation ?? 0} onChange={(v) => set({ rotation: Number(v) || 0 })} min={-180} max={180} step={1} />
            <Text size="xs" weight={500}>{t('lb_gl_opacity', 'Opacity')}</Text>
            <Slider readout value={text.opacity} onChange={(v) => set({ opacity: v })} min={0} max={1} step={0.05} size="xs" label={(v) => `${Math.round(v * 100)}%`} aria-label={t('lb_gl_opacity', 'Opacity')} />
          </Stack>
        </Accordion.Panel>
      </Accordion.Item>

      <Accordion.Item value="stacking">
        <Accordion.Control>{t('lb_gl_stacking', 'Stacking')}</Accordion.Control>
        <Accordion.Panel>
          <Stack gap="sm">
            <OrderRow>
              {stackButton(t('lb_text_send_back', 'Send to Back'), t('lb_slot_send_back_aria', 'Send to back'), () => onSendToBack(text.id), <IconArrowBigDownLine size={16} />)}
              {stackButton(t('lb_text_send_bwd', 'Send Backward'), t('lb_slot_send_bwd_aria', 'Send backward'), () => onSendBackward(text.id), <IconArrowDown size={16} />)}
              {stackButton(t('lb_text_bring_fwd', 'Bring Forward'), t('lb_slot_bring_fwd_aria', 'Bring forward'), () => onBringForward(text.id), <IconArrowUp size={16} />)}
              {stackButton(t('lb_text_bring_front', 'Bring to Front'), t('lb_slot_bring_front_aria', 'Bring to front'), () => onBringToFront(text.id), <IconArrowBigUpLine size={16} />)}
            </OrderRow>
            {/* Rule 22: Undo restores a removed layer, so this is neutral and asks nothing (designer, 2026-11-04). Its
                icon starts on the fields' edge, the hover ground reaching into the gutter. */}
            <Button size="xs" variant="subtle" tone="default" leftSection={<IconTrash size={12} />} onClick={() => onRemove(text.id)} style={{ alignSelf: 'flex-start', marginInlineStart: 'calc(-1px - var(--mullion-control-pad))' }}>
              {t('lb_text_remove_layer', 'Remove text layer')}
            </Button>
          </Stack>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
    </Box>
  );
}

setMullionDebugDisplayName(TextPropertiesPanel, 'LayoutBuilder:TextPropertiesPanel');
