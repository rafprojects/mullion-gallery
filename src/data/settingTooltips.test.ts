/**
 * P81-B: the Settings panel's info-button texts are translated.
 *
 * They lived only in `settingTooltips.ts`, outside the string catalogue, so every locale showed them in English while
 * "Show settings tooltips" is on, which it is by default. Each now has a `set_tip_<key>` entry, as the adapter
 * settings' labels have `set_sg_` ones, and these checks keep the file and the catalogue together.
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi } from 'vitest';
import catalogue from '../i18n-strings.en.json';
import { SETTING_TOOLTIPS, settingTooltipText } from './settingTooltips';

const strings = catalogue as Record<string, string>;
const SRC = path.resolve(__dirname, '..');

/** Every key a setting's label asks for its info button: `tooltipLabel(label, 'key')` or `tt(label, 'key')`. */
function shownKeys(): Set<string> {
  const keys = new Set<string>();
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.tsx$/.test(entry.name) && !/\.test\.tsx$/.test(entry.name)) {
        for (const m of readFileSync(full, 'utf8').matchAll(/\b(?:tooltipLabel|tt)\([^;]*?,\s*'([A-Za-z0-9_]+)'\)/g)) keys.add(m[1]!);
      }
    }
  };
  walk(SRC);
  return keys;
}

describe('the setting tooltips', () => {
  it('each have a catalogue entry with the same English', () => {
    const drift = Object.entries(SETTING_TOOLTIPS)
      .filter(([key, text]) => strings[`set_tip_${key}`] !== text)
      .map(([key]) => key);
    expect(drift).toEqual([]);
  });

  it('are the only set_tip_ entries in the catalogue', () => {
    const stray = Object.keys(strings).filter((k) => k.startsWith('set_tip_') && !(k.slice(8) in SETTING_TOOLTIPS));
    expect(stray).toEqual([]);
  });

  it('are each shown by a setting', () => {
    const shown = shownKeys();
    expect(shown.size, 'the pattern still finds the labels').toBeGreaterThan(50);
    expect(Object.keys(SETTING_TOOLTIPS).filter((key) => !shown.has(key))).toEqual([]);
  });

  it('resolve through the translator, and a setting with no text gets none', () => {
    const t = vi.fn((key: string, fallback: string) => `[${key}] ${fallback}`);
    expect(settingTooltipText('uploadMaxSizeMb', t)).toBe(`[set_tip_uploadMaxSizeMb] ${SETTING_TOOLTIPS.uploadMaxSizeMb}`);
    expect(settingTooltipText('settingsPanelWidth', t)).toBe('');
    expect(t).toHaveBeenCalledTimes(1);
  });
});
