/**
 * P81-B: every `t('key', 'English')` call agrees with the catalogue.
 *
 * The catalogue's English is what renders, since it loads as the `en` resource
 * and is what translators see; a call's fallback is only read by people. Two
 * calls shared `admin_space_default` with different English, so the Spaces
 * table's "default" badge rendered the other call's "{{name}} (default)".
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import catalogue from './i18n-strings.en.json';

const SRC = path.resolve(__dirname);
// A key, then its fallback in single or double quotes; template-literal fallbacks are left out.
const CALL = /\bt\(\s*(['"])([A-Za-z0-9_.-]+)\1\s*,\s*(['"])((?:\\.|(?!\3).)*)\3/g;

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : sources(full);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

describe('the string catalogue', () => {
  it('has each call\'s English fallback as its own English', () => {
    const strings = catalogue as Record<string, string>;
    const disagreements: string[] = [];
    let calls = 0;
    for (const file of sources(SRC)) {
      for (const match of readFileSync(file, 'utf8').matchAll(CALL)) {
        calls += 1;
        const [, , key, quote, raw] = match as unknown as [string, string, string, string, string];
        const fallback = raw.replace(new RegExp(`\\\\${quote}`, 'g'), quote);
        if (strings[key] !== fallback) {
          disagreements.push(`${path.relative(SRC, file)}: ${key} is "${fallback}" here, "${strings[key]}" in the catalogue`);
        }
      }
    }
    // The pattern still finds the calls, so a pass is not an empty scan.
    expect(calls).toBeGreaterThan(2000);
    expect(disagreements).toEqual([]);
  });
});
