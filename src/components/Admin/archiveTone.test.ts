/**
 * [P81-A] Archive is neutral everywhere (designer, 2026-10-27 and 2026-11-03):
 * an archived campaign is restored from the same panel, and danger is for what
 * destroys or fails, warning for what is worth a look. The confirm carries the
 * friction, in words. A source check, so a new Archive button is held to it too.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(__dirname, '../..');

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (p.endsWith('.tsx') && !/\.(test|stories)\.tsx$/.test(p)) out.push(p);
  }
  return out;
}

/** The opening tag of each control that leads with the archive icon. */
function archiveControls(src: string): string[] {
  const out: string[] = [];
  for (const m of src.matchAll(/<IconArchive\s/g)) {
    const before = src.slice(0, m.index);
    const start = Math.max(before.lastIndexOf('<Button'), before.lastIndexOf('<Menu.Item'), before.lastIndexOf('<ActionIcon'));
    if (start >= 0 && m.index! - start < 600) out.push(src.slice(start, m.index));
  }
  return out;
}

describe('Archive', () => {
  it('finds the archive controls it means to check', () => {
    const found = walk(SRC).flatMap((f) => archiveControls(readFileSync(f, 'utf8')));
    // Four since P81-B: the table and the phone list share one row menu.
    expect(found.length).toBeGreaterThanOrEqual(4);
  });

  it('is never drawn in warning, danger or red', () => {
    const loud = walk(SRC).flatMap((f) =>
      archiveControls(readFileSync(f, 'utf8'))
        .filter((tag) => /tone="(warning|danger)"|color="red"/.test(tag))
        .map((tag) => `${f.slice(SRC.length + 1)}: ${tag.replace(/\s+/g, ' ').slice(0, 90)}`),
    );
    expect(loud).toEqual([]);
  });
});
