/**
 * The builder header's template name, edited in place, and its unsaved mark (P81-B).
 *
 * Designer, 2026-11-05: the mark follows the name's text, so the field sizes to its content between about the width
 * of "Untitled Layout" and the room the header leaves it, past which the name ends in an ellipsis and its full text is
 * the field's title. The mark sits `xs` after the field, clear of its focus ring, so it shows while the name is typed.
 */

import { useCallback, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Box, Group, Text, TextInput } from '@/ui';

/** The width "Untitled Layout" sets, the shortest a name's field gets. */
const FLOOR_TEXT = 'Untitled Layout';
/** Room for the caret after the last character, so the text does not scroll by a pixel while typing. */
const CARET = 1;

interface Fit {
  width: number;
  min: number;
}

export function TemplateNameField({ value, onChange, onCommit, isDirty }: {
  value: string;
  onChange: (name: string) => void;
  /** The name is accepted (Enter, or focus leaves): the edits so far are one history step. */
  onCommit?: () => void;
  isDirty: boolean;
}) {
  const { t } = useTranslation('mullion');
  const unsavedId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const probeRef = useRef<HTMLSpanElement>(null);
  const [fit, setFit] = useState<Fit | null>(null);

  const measure = useCallback(() => {
    const input = inputRef.current;
    const probe = probeRef.current;
    const control = input?.parentElement;
    if (!input || !probe || !control) return;
    const cs = getComputedStyle(input);
    const row = getComputedStyle(control);
    probe.style.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    probe.style.letterSpacing = cs.letterSpacing;
    const widthOf = (text: string) => {
      probe.textContent = text;
      return probe.getBoundingClientRect().width;
    };
    const text = widthOf(input.value);
    const floor = widthOf(FLOOR_TEXT);
    // jsdom lays nothing out; the field keeps its ordinary width there.
    if (floor === 0) return;
    const lead = parseFloat(cs.paddingLeft) + parseFloat(row.borderLeftWidth);
    const trail = parseFloat(cs.paddingRight) + parseFloat(row.borderRightWidth) + CARET;
    setFit({ width: lead + text + trail, min: lead + floor + trail });
  }, []);

  useLayoutEffect(measure, [measure, value]);
  // A web font that arrives after the first measure changes every width.
  useLayoutEffect(() => {
    let live = true;
    void document.fonts?.ready.then(() => { if (live) measure(); });
    return () => { live = false; };
  }, [measure]);

  const fieldStyle: CSSProperties & Record<`--${string}`, string> = {
    fontWeight: 600,
    // Edited in place, so it keeps the title's type style at an ordinary field's height.
    '--mullion-field-fz': 'var(--mullion-font-size-lg)',
    ...(fit ? { inlineSize: `${fit.width}px`, minInlineSize: `${fit.min}px`, flexShrink: 1 } : {}),
  };

  return (
    <Group gap="xs" wrap="nowrap" align="center" data-lb-name="" style={{ minInlineSize: 0, flexShrink: 1 }}>
      <TextInput
        ref={inputRef}
        value={value}
        onChange={(e) => onChange(e.currentTarget.value)}
        onBlur={() => onCommit?.()}
        onKeyDown={(e) => { if (e.key === 'Enter') onCommit?.(); }}
        variant="bare"
        title={value}
        style={fieldStyle}
        // [P81-L] Named for what the user calls it, and described by "Unsaved", which Tab alone never reached beside it.
        aria-label={t('lb_mod_layout_name', 'Layout name')}
        {...(isDirty ? { 'aria-describedby': unsavedId } : {})}
      />
      <span ref={probeRef} aria-hidden style={{ position: 'absolute', visibility: 'hidden', whiteSpace: 'pre', pointerEvents: 'none' }} />
      {isDirty && (
        // [P81-B] The `warning` text rung, which clears the surfaces where yellow measured 1.56:1 on light, and words as
        // well as colour (designer, 2026-11-03, the builder pass §4.8); the words were only in a tooltip (2026-11-05).
        <Group gap="3xs" wrap="nowrap" align="center" style={{ flexShrink: 0 }}>
          <Box
            aria-hidden
            data-lb-unsaved=""
            style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--mullion-warning-text)', flexShrink: 0 }}
          />
          <Text id={unsavedId} size="sm" weight={500} style={{ color: 'var(--mullion-warning-text)', whiteSpace: 'nowrap' }}>
            {t('lb_mod_unsaved_short', 'Unsaved')}
          </Text>
        </Group>
      )}
    </Group>
  );
}
