/**
 * [P81-B] Every surface on the theme's ladder (COLOR-SPEC rules 13 and 20). Mantine's neutral surface tokens are not
 * on it: our adapter sets none of them, so Mantine fills them from its own palette, white and `gray-4` on a light
 * theme and an interpolation between `background` and `surface` on a dark one (measured on six themes, 2026-11-05).
 * A source check, so a new ground or edge is held to the ladder too.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(__dirname, '../..');

const NEUTRAL = /--mantine-color-(body|default-border|default-hover|default|dark-\d|gray-\d)\b/g;

/** Any of Mantine's colours: its palette, its role names and its primary. None is a theme colour. */
const ANY_COLOUR = /--mantine-(color|primary-color)[\w-]*/g;

/** The theme adapter, which sets Mantine's variables until P81-D deletes it, is the one place allowed to name them. */
const INFRASTRUCTURE = [join('themes', 'adapter.ts'), join('themes', 'chromeTheme.ts'), join('styles', 'chrome-portable.scss')];

/** Any of Mantine's variables: its spacing, type, radius and scale as well as its colours. */
const ANY_VARIABLE = /--mantine-[\w-]+/g;

/**
 * [P81-B] Sites whose colour has no role to move to, with the designer since 2026-11-08
 * (`last-colours-questions-2026-11-08.md`). Each leaves this list with its answer.
 */
const WITH_THE_DESIGNER = [
  join('components', 'Admin', 'AnalyticsDashboard.tsx'),
  join('components', 'Admin', 'TemplatePickerModal.tsx'),
  join('components', 'Admin', 'SettingsPanel.tsx'),
];

function leaksOf(pattern: RegExp, skip: string[]): string[] {
  return walk(SRC)
    .filter((f) => !skip.includes(f.slice(SRC.length + 1)))
    .flatMap((f) =>
      readFileSync(f, 'utf8')
        .split('\n')
        .flatMap((line, i) => [...line.matchAll(pattern)].map((m) => `${f.slice(SRC.length + 1)}:${i + 1} ${m[0]}`)),
    );
}

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx?|s?css)$/.test(p) && !/\.(test|stories)\.tsx?$/.test(p) && !p.includes(`${sep}__tests__${sep}`)) out.push(p);
  }
  return out;
}

describe('the ladder', () => {
  it('is the only source of neutral grounds and edges, the builder included', () => {
    expect(leaksOf(NEUTRAL, INFRASTRUCTURE)).toEqual([]);
  });

  // [P81-B] The inks and role colours row: text and marks drawn in Mantine's colours miss the theme's audited rungs.
  it('leaves no consumer drawing with any of Mantine\'s colours', () => {
    expect(leaksOf(ANY_COLOUR, [...INFRASTRUCTURE, ...WITH_THE_DESIGNER])).toEqual([]);
  });

  // [P81-B] P81-A's pass 1 wrote `var(--mullion-x, var(--mantine-x))` for the wp-admin apps, which had no
  // `--mullion-*` tokens then; they run in `MullionProvider` now, so a consumer reads the framework's variable alone.
  it('leaves no consumer reading any of Mantine\'s variables', () => {
    const colourSitesOnly = leaksOf(ANY_VARIABLE, INFRASTRUCTURE).filter(
      (leak) => !(WITH_THE_DESIGNER.some((f) => leak.startsWith(`${f}:`)) && /--mantine-(color|primary-color)/.test(leak)),
    );
    expect(colourSitesOnly).toEqual([]);
  });
});
