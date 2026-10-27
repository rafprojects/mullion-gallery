import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Group, Text, uiRem } from '@/ui';
import styles from './KeyboardHintOverlay.module.scss';

const SESSION_KEY = 'lightbox-hint-shown';
const DISMISS_DELAY = 3500;
const FADE_MS = 300;

/** Keys only help where there are keys to press (designer, 2026-10-27). */
const FINE_POINTER = '(hover: hover) and (pointer: fine)';

// P77-D: literal colours on purpose. The lightbox's ground is always
// rgba(0,0,0,0.93), so these are theme-independent by construction; the panel's
// own colours are in the module.
const TEXT_STYLE: CSSProperties = { color: 'rgba(255, 255, 255, 0.82)' };
const KBD_STYLE: CSSProperties = {
  font: '600 12px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace',
  color: '#ffffff',
  background: 'rgba(255, 255, 255, 0.14)',
  border: '1px solid rgba(255, 255, 255, 0.3)',
  borderBottomWidth: 3,
  borderRadius: 4,
  padding: '1px 6px',
};

interface KeyboardHintOverlayProps {
  /** Only show when the lightbox is open */
  visible: boolean;
}

/**
 * Displays a subtle keyboard-shortcut hint the first time the lightbox is
 * opened in a browser session, to a fine pointer that can hover: a phone has
 * no keys to press, and a touchscreen laptop with a keyboard still does.
 * Auto-dismisses after a few seconds or on any user interaction.
 */
export function KeyboardHintOverlay({ visible }: KeyboardHintOverlayProps) {
  const { t } = useTranslation('mullion');
  const [phase, setPhase] = useState<'hidden' | 'shown' | 'leaving'>('hidden');

  const dismiss = useCallback(() => setPhase((p) => (p === 'shown' ? 'leaving' : p)), []);

  useEffect(() => {
    if (!visible) return;
    if (!window.matchMedia?.(FINE_POINTER).matches) return;

    // Already shown this session
    try {
      if (sessionStorage.getItem(SESSION_KEY)) return;
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // sessionStorage unavailable — skip hint
      return;
    }

    setPhase('shown');
    const timer = setTimeout(dismiss, DISMISS_DELAY);
    return () => clearTimeout(timer);
  }, [visible, dismiss]);

  useEffect(() => {
    if (phase !== 'leaving') return;
    const timer = setTimeout(() => setPhase('hidden'), FADE_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  // Dismiss on any keypress or pointer event while hint is showing
  useEffect(() => {
    if (phase !== 'shown') return;
    window.addEventListener('keydown', dismiss, { once: true });
    window.addEventListener('pointerdown', dismiss, { once: true });
    return () => {
      window.removeEventListener('keydown', dismiss);
      window.removeEventListener('pointerdown', dismiss);
    };
  }, [phase, dismiss]);

  if (phase === 'hidden') return null;

  return (
    <div className={styles.hint} aria-hidden="true" data-testid="lightbox-keyboard-hint" {...(phase === 'leaving' ? { 'data-leaving': '' } : {})}>
      <Group gap="xs" wrap="nowrap">
        <kbd style={KBD_STYLE}>{t('kb_arrow_left', '←')}</kbd>
        <kbd style={KBD_STYLE}>{t('kb_arrow_right', '→')}</kbd>
        <Text size="sm" style={TEXT_STYLE}>{t('kb_hint_navigate', 'navigate')}</Text>
        <Text size="sm" style={{ marginInline: uiRem(0.25), ...TEXT_STYLE }}>{t('kb_hint_separator', '·')}</Text>
        <kbd style={KBD_STYLE}>{t('kb_escape', 'Esc')}</kbd>
        <Text size="sm" style={TEXT_STYLE}>{t('kb_hint_close', 'close')}</Text>
      </Group>
    </div>
  );
}

KeyboardHintOverlay.displayName = 'KeyboardHintOverlay';
