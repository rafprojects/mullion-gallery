/**
 * The breakpoints (P81-A). They are constants because a media query cannot
 * read a custom property, so these tests hold the three places that spell
 * them to one set: the module, the grid sheet and the theme definitions.
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { UI_BREAKPOINTS, uiBreakpointPx } from '../styles/breakpoints';

const ROOT = path.resolve(__dirname, '../../..');
const DEFINITIONS = path.join(ROOT, 'packages/theme-engine/src/definitions');

describe('the breakpoints', () => {
  it('are the ones every bundled theme declares, and none overrides', () => {
    const base = JSON.parse(readFileSync(path.join(DEFINITIONS, '_base.json'), 'utf8'));
    expect(UI_BREAKPOINTS).toEqual(base.breakpoints);
    const overriding = readdirSync(DEFINITIONS)
      .filter((file) => file.endsWith('.json') && file !== '_base.json')
      .filter((file) => 'breakpoints' in JSON.parse(readFileSync(path.join(DEFINITIONS, file), 'utf8')));
    expect(overriding).toEqual([]);
  });

  it('are the widths the grid sheet switches at', () => {
    const sheet = readFileSync(path.join(ROOT, 'src/ui/components/layout.css'), 'utf8');
    const widths = [...sheet.matchAll(/@media \(min-width: ([\d.]+em)\)/g)].map((m) => m[1]);
    expect(widths).toEqual(Object.values(UI_BREAKPOINTS));
  });

  it('read in pixels at the 16px an em is in a media query', () => {
    expect(uiBreakpointPx('sm')).toBe(768);
    expect(uiBreakpointPx('lg')).toBe(1200);
  });
});
