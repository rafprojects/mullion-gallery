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

/**
 * The builder paints from its own shell palette, which its batch maps these onto; until then it is listed here, and
 * the builder batch's row in PHASE81_REPORT.md holds its sites.
 */
const NOT_YET = [join('components', 'Admin', 'LayoutBuilder') + sep];

const NEUTRAL = /--mantine-color-(body|default-border|default-hover|default|dark-\d|gray-\d)\b/g;

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx?|s?css)$/.test(p) && !/\.(test|stories)\.tsx?$/.test(p) && !p.includes(`${sep}__tests__${sep}`)) out.push(p);
  }
  return out;
}

describe('the ladder', () => {
  it('is the only source of neutral grounds and edges', () => {
    const leaks = walk(SRC)
      .filter((f) => !NOT_YET.some((dir) => f.slice(SRC.length + 1).startsWith(dir)))
      .flatMap((f) =>
        readFileSync(f, 'utf8')
          .split('\n')
          .flatMap((line, i) => [...line.matchAll(NEUTRAL)].map((m) => `${f.slice(SRC.length + 1)}:${i + 1} ${m[0]}`)),
      );
    expect(leaks).toEqual([]);
  });
});
