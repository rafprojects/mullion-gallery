/**
 * [P81-D] The Layout Builder's dock reads the framework's tokens, which its nested provider paints in the chrome's
 * palette, rather than the `--mullion-builder-*` variables React wrote inline to carry them past Mantine's portal.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildTokenSheet, getThemeEntry } from '@/ui';

const css = readFileSync(join(__dirname, '..', 'builder.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const emitted = new Set(
  [...buildTokenSheet(getThemeEntry('default-dark'), ':host').matchAll(/(--mullion-[a-z0-9-]+)\s*:/g)].map((m) => m[1]),
);

describe('the builder dock', () => {
  it('reads no bridge variable', () => {
    expect(css).not.toMatch(/--mullion-builder-/);
  });

  it('reads only tokens the token sheet emits', () => {
    const read = [...css.matchAll(/var\((--mullion-[a-z0-9-]+)/g)].map((m) => m[1]);
    expect(read.length).toBeGreaterThan(10);
    expect(read.filter((name) => !emitted.has(name))).toEqual([]);
  });

  // P75-E: the dock's outline and drop edge take the theme's stroke, the rung contrast-selected for edges.
  it('draws its accents in primary-stroke', () => {
    expect(css).toContain('--dv-paneview-active-outline-color: var(--mullion-color-primary-stroke);');
    expect(css).toContain('--dv-drag-over-border-color: var(--mullion-color-primary-stroke);');
  });

  it('gives a light theme the fainter scrollbar', () => {
    expect(css).toMatch(/\.dockview-theme-mullion-light \{\s*--dock-scrollbar-strength: 28%;/);
  });
});
