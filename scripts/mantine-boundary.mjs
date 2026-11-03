#!/usr/bin/env node
/**
 * mantine-boundary.mjs (P78-A)
 *
 * The data half of the `src/ui/` import boundary. ESLint forbids importing a
 * Mantine package anywhere under src/ or packages/*\/src/ except inside
 * `src/ui/`; the files that already do so are allow-listed, and this module
 * both generates that allow-list and provides the detector the boundary test
 * uses, so the two can never drift apart.
 *
 * The allow-list only ever shrinks. `maxFiles` is a ratchet: this generator
 * lowers it to match reality but never raises it, so adding a direct Mantine
 * import to a new file fails the boundary test until a human edits the number
 * by hand, which is an explicit act with a diff.
 *
 * Usage:
 *   node scripts/mantine-boundary.mjs            # (re)write the allow-list
 *   node scripts/mantine-boundary.mjs --check    # CI: fail if stale
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const projectRoot = path.resolve(__dirname, '..');

export const ALLOWLIST_PATH = path.join(
  projectRoot,
  'eslint-rules',
  'mantine-boundary-allowlist.json',
);

/**
 * The vendor UI packages the boundary restricts. `@mantine/dates` is a declared
 * dependency with zero importers and is deliberately left out. See the P78-A
 * rationale in docs/archive/phases/PHASE78_REPORT.md.
 *
 * [P80-A] `@base-ui/react` joins the list the moment it arrives. The boundary
 * is not about Mantine: it is about the app never naming the vendor behind
 * `@/ui`. Fencing the incoming primitive on its first day costs nothing,
 * because no file outside `src/ui/` imports it yet, and it is the only moment
 * at which that is true.
 */
export const MANTINE_PACKAGES = [
  '@mantine/core',
  '@mantine/form',
  '@mantine/hooks',
  '@mantine/modals',
  '@mantine/notifications',
];

/** The primitive the framework is built on (P78-B), restricted from P80-A. */
export const PRIMITIVE_PACKAGES = ['@base-ui/react'];

export const RESTRICTED_PACKAGES = [...MANTINE_PACKAGES, ...PRIMITIVE_PACKAGES];

/** The one directory allowed to import Mantine directly. */
export const BOUNDARY_DIR = 'src/ui';

/** Roots scanned for direct Mantine imports, repo-relative. */
export const SCAN_ROOTS = ['src', 'packages'];

const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx']);
const SKIP_DIRECTORIES = new Set(['node_modules', 'dist', 'coverage', '__snapshots__']);

/**
 * Matches every position from which a module specifier can reach a Mantine
 * package: static import/export, dynamic import(), and the `typeof import()`
 * type query.
 */
const SPECIFIER_PATTERN = /(?:from|import|require)\s*\(?\s*['"]([^'"]+)['"]/g;

/**
 * Module mocks name a package without importing it, so neither the pattern
 * above nor ESLint sees them, yet a mock of a package that no longer exists
 * fails at run time. They are real coupling and the list counts them, which is
 * why detection is deliberately a superset of what no-restricted-imports
 * flags: an entry lint would not have demanded is harmless, a missing one is
 * not.
 */
const MOCK_PATTERN =
  /\b(?:vi|jest)\s*\.\s*(?:mock|doMock|unmock|importActual|importMock)\s*\(\s*['"]([^'"]+)['"]/g;

const matchesAny = (specifier, packages) =>
  packages.some((pkg) => specifier === pkg || specifier.startsWith(`${pkg}/`));

/** True when a module specifier resolves to one of the restricted packages. */
export function isRestrictedSpecifier(specifier) {
  return matchesAny(specifier, RESTRICTED_PACKAGES);
}

/**
 * True when `source` names one of `packages` in an import or a `vi.mock`.
 *
 * The two boundaries this file serves are not the same shape, which is why
 * the package set is a parameter. `@base-ui/react` may be imported by any
 * framework module under `src/ui/`, because that is where the components are
 * built. A Mantine package may only be named by the barrel, which is the
 * migration ledger: a framework component that reached for Mantine would be
 * building the new layer on the one being removed.
 */
export function hasImportFrom(source, packages) {
  for (const pattern of [SPECIFIER_PATTERN, MOCK_PATTERN]) {
    pattern.lastIndex = 0;
    let match;
    while ((match = pattern.exec(source)) !== null) {
      if (matchesAny(match[1], packages)) return true;
    }
  }
  return false;
}

/** True when `source` names any restricted package. Drives the allow-list. */
export function hasRestrictedImport(source) {
  return hasImportFrom(source, RESTRICTED_PACKAGES);
}

/** A named `import { … } from` or `export { … } from`, type-only included. */
const NAMED_SPECIFIER_PATTERN =
  /(?:import|export)\s+(?:type\s+)?(?:[\w$]+\s*,\s*)?\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/g;

/** Every name `source` imports or re-exports by name, with the module it names. */
export function namedImports(source) {
  const found = [];
  NAMED_SPECIFIER_PATTERN.lastIndex = 0;
  let match;
  while ((match = NAMED_SPECIFIER_PATTERN.exec(source)) !== null) {
    for (const part of match[1].split(',')) {
      const name = part.trim().replace(/^type\s+/, '').split(/\s+as\s+/)[0];
      if (name) found.push({ name, from: match[2] });
    }
  }
  return found;
}

/**
 * [P81-A] Files that still take a name the barrel exports from Mantine, and
 * the batch that moves each. Every other file takes those names from `@/ui`,
 * which the boundary test enforces; this list only shrinks.
 */
export const HELD_ON_MANTINE = {
  'src/components/Auth/AuthBarFloating.tsx': "P81-B's auth bar batch",
  'src/components/Auth/AuthBarMinimal.tsx': "P81-B's auth bar batch",
  'src/components/Auth/LoginForm.tsx': "P81-B's auth bar batch",
  'src/components/Auth/SpaceSwitcher.tsx': "P81-B's auth bar batch",
  'src/components/Common/UnitScrubField.tsx': "P81-B's Typography redesign, onto the number field's unit slot",
  'src/components/Admin/LayoutBuilder/SlotPropertiesPanel.tsx': "P81-B's builder batch, with the flat accordion",
  'src/components/Admin/LayoutBuilder/LayoutBuilderMediaPanel.tsx': "P81-B's builder batch, with the flat accordion",
};

function* walk(dir) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRECTORIES.has(entry.name)) continue;
      yield* walk(full);
    } else if (SOURCE_EXTENSIONS.has(path.extname(entry.name))) {
      yield full;
    }
  }
}

/** Every repo-relative `.ts`/`.tsx` file under `dir`, sorted, forward-slashed. */
export function listSourceFiles(dir) {
  return [...walk(path.join(projectRoot, dir))]
    .map((absolute) => path.relative(projectRoot, absolute).split(path.sep).join('/'))
    .sort();
}

/**
 * Every repo-relative source file outside `src/ui/` that imports a restricted
 * Mantine package directly, sorted, with forward slashes on every platform.
 */
export function findDirectImporters() {
  const found = [];
  for (const root of SCAN_ROOTS) {
    for (const absolute of walk(path.join(projectRoot, root))) {
      const relative = path.relative(projectRoot, absolute).split(path.sep).join('/');
      if (relative === `${BOUNDARY_DIR}` || relative.startsWith(`${BOUNDARY_DIR}/`)) continue;
      if (hasRestrictedImport(fs.readFileSync(absolute, 'utf8'))) found.push(relative);
    }
  }
  return found.sort();
}

/** The committed allow-list, or null when it has not been generated yet. */
export function readAllowlist() {
  if (!fs.existsSync(ALLOWLIST_PATH)) return null;
  return JSON.parse(fs.readFileSync(ALLOWLIST_PATH, 'utf8'));
}

function buildAllowlist(files, previousMaxFiles) {
  return {
    $generated:
      'GENERATED by scripts/mantine-boundary.mjs. Do not edit `files` by hand; run `npm run ui:allowlist`.',
    $contract:
      'Files that reach Mantine directly, by import or by module mock. This list only shrinks: delete an entry when its file stops naming Mantine. `maxFiles` is a ratchet the generator lowers but never raises.',
    restrictedPackages: RESTRICTED_PACKAGES,
    maxFiles: Math.min(previousMaxFiles ?? files.length, files.length),
    files,
  };
}

function serialize(allowlist) {
  return `${JSON.stringify(allowlist, null, 2)}\n`;
}

function main() {
  const check = process.argv.includes('--check');
  const files = findDirectImporters();
  const previous = readAllowlist();
  const output = serialize(buildAllowlist(files, previous?.maxFiles));

  if (check) {
    const existing = previous === null ? '' : fs.readFileSync(ALLOWLIST_PATH, 'utf8');
    if (existing !== output) {
      console.error(
        '✗ The Mantine boundary allow-list is stale. Run `npm run ui:allowlist` and commit the result.',
      );
      process.exit(1);
    }
    console.log(`✓ Mantine boundary allow-list is up to date (${files.length} files).`);
    return;
  }

  fs.mkdirSync(path.dirname(ALLOWLIST_PATH), { recursive: true });
  fs.writeFileSync(ALLOWLIST_PATH, output, 'utf8');
  console.log(
    `Generated ${path.relative(projectRoot, ALLOWLIST_PATH)} (${files.length} files, ratchet ${
      buildAllowlist(files, previous?.maxFiles).maxFiles
    }).`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
