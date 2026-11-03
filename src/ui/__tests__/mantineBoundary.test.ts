/**
 * The `src/ui/` import boundary (P78-A).
 *
 * ESLint blocks a direct Mantine import outside `src/ui/` and exempts the
 * files on the generated allow-list. That rule alone can only stop the surface
 * growing; these tests are what make it shrink, by failing on a stale entry
 * and on any attempt to widen the list without a deliberate edit.
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import * as ui from '@/ui';
import {
  BOUNDARY_DIR,
  HELD_ON_MANTINE,
  RESTRICTED_PACKAGES,
  findDirectImporters,
  hasRestrictedImport,
  hasImportFrom,
  MANTINE_PACKAGES,
  namedImports,
  PRIMITIVE_PACKAGES,
  listSourceFiles,
  projectRoot,
  readAllowlist,
} from '../../../scripts/mantine-boundary.mjs';

const allowlist = readAllowlist();

describe('Mantine import boundary', () => {
  it('has a generated allow-list', () => {
    expect(allowlist).not.toBeNull();
    expect(allowlist.restrictedPackages).toEqual(RESTRICTED_PACKAGES);
  });

  it('lists every file that imports Mantine directly', () => {
    const unlisted = findDirectImporters().filter(
      (file) => !allowlist.files.includes(file),
    );
    expect(unlisted).toEqual([]);
  });

  it('carries no stale entries', () => {
    const stale = allowlist.files.filter((file) => {
      const absolute = join(projectRoot, file);
      if (!existsSync(absolute)) return true;
      return !hasRestrictedImport(readFileSync(absolute, 'utf8'));
    });
    expect(stale).toEqual([]);
  });

  it('only shrinks', () => {
    // The generator lowers `maxFiles` to match reality and never raises it, so
    // a file added to `files` trips this until someone edits the ratchet by hand.
    expect(allowlist.files.length).toBeLessThanOrEqual(allowlist.maxFiles);
  });

  it('never lists a file inside the boundary itself', () => {
    const inside = allowlist.files.filter((file) => file.startsWith(`${BOUNDARY_DIR}/`));
    expect(inside).toEqual([]);
  });
});

describe('the @/ui surface', () => {
  it('resolves every exported value', () => {
    const names = Object.keys(ui);
    expect(names.length).toBeGreaterThan(50);
    const unresolved = names.filter((name) => ui[name as keyof typeof ui] === undefined);
    expect(unresolved).toEqual([]);
  });

  it('names Mantine nowhere under src/ui, the barrel included', () => {
    // Mantine only: `@base-ui/react` is restricted from the app but belongs in
    // any framework module, which is where P80-A's components are built. A
    // framework component that reached for Mantine would be building the new
    // layer on the one being removed, and that is what this pins. [P81-A] The
    // barrel's last re-exports, the hooks, moved to the framework.
    const inside = listSourceFiles(BOUNDARY_DIR);
    expect(inside).toContain('src/ui/index.ts');

    const naming = inside.filter((file) => hasImportFrom(readFileSync(join(projectRoot, file), 'utf8'), MANTINE_PACKAGES));
    expect(naming).toEqual([]);
  });

  it('is where every name it exports is taken from, but in the held files', () => {
    // [P81-A] A name taken from Mantine after the barrel flipped it keeps its
    // file on the old component, unseen: the allow-list exempts the whole file.
    // The barrel's export clauses add its type names to its values.
    const exported = new Set([
      ...Object.keys(ui),
      ...namedImports(readFileSync(join(projectRoot, BOUNDARY_DIR, 'index.ts'), 'utf8')).map((spec) => spec.name),
    ]);
    const takenFromMantine = (file: string) =>
      namedImports(readFileSync(join(projectRoot, file), 'utf8'))
        .filter((spec) => spec.from === '@mantine/core' && exported.has(spec.name))
        .map((spec) => spec.name);

    const app = listSourceFiles('src')
      .concat(listSourceFiles('packages'))
      .filter((file) => !file.startsWith(`${BOUNDARY_DIR}/`));
    const unheld = app
      .filter((file) => !(file in HELD_ON_MANTINE))
      .flatMap((file) => takenFromMantine(file).map((name) => `${file}: ${name}`));
    expect(unheld).toEqual([]);

    const released = Object.keys(HELD_ON_MANTINE).filter((file) => !existsSync(join(projectRoot, file)) || takenFromMantine(file).length === 0);
    expect(released, 'a held file that has moved leaves the list').toEqual([]);
  });

  it('keeps the primitive inside the boundary, and out of the app', () => {
    // P80-A: the same rule the ESLint config enforces, as a test that names
    // the files. Base UI arrived with zero importers outside `src/ui/`, and
    // this is what keeps that true through Phase 81's migration.
    const inside = listSourceFiles(BOUNDARY_DIR).filter((file) =>
      hasImportFrom(readFileSync(join(projectRoot, file), 'utf8'), PRIMITIVE_PACKAGES),
    );
    expect(inside.length, 'the framework builds on the primitive somewhere').toBeGreaterThan(0);

    const outside = listSourceFiles('src')
      .concat(listSourceFiles('packages'))
      .filter((file) => !file.startsWith(`${BOUNDARY_DIR}/`))
      .filter((file) => hasImportFrom(readFileSync(join(projectRoot, file), 'utf8'), PRIMITIVE_PACKAGES));
    expect(outside, 'the app must reach the primitive through @/ui').toEqual([]);
  });

  it('excludes Mantine theme plumbing, which belongs to the adapter', () => {
    for (const plumbing of [
      'MantineProvider',
      'useMantineTheme',
      'mergeThemeOverrides',
      'mergeMantineTheme',
      'DEFAULT_THEME',
      'defaultCssVariablesResolver',
      'convertCssVariables',
      'colorsTuple',
    ]) {
      expect(ui).not.toHaveProperty(plumbing);
    }
  });
});
