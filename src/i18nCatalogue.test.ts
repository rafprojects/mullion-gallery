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
import ts from 'typescript';
import catalogue from './i18n-strings.en.json';

const SRC = path.resolve(__dirname);
// A key, then its fallback in single or double quotes; template-literal fallbacks are left out. `tr` is the builder's.
const CALL = /\btr?\(\s*(['"])([A-Za-z0-9_.-]+)\1\s*,\s*(['"])((?:\\.|(?!\3).)*)\3/g;
// The same call with an options object that has a `count` property, `{ count }` or `count: n`; `total: count` is not one.
const COUNTED = /\btr?\(\s*(['"])([A-Za-z0-9_.-]+)\1\s*,\s*(['"])(?:\\.|(?!\3).)*\3\s*,\s*\{(?:[^}]*,)?\s*count\s*[:,}]/g;

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : sources(full);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

/** Every source file's text, read once for all the checks below. */
const SOURCES = sources(SRC).map((file) => ({ file, text: readFileSync(file, 'utf8') }));

describe('the string catalogue', () => {
  it('has each call\'s English fallback as its own English', () => {
    const strings = catalogue as Record<string, string>;
    const disagreements: string[] = [];
    let calls = 0;
    for (const { file, text } of SOURCES) {
      for (const match of text.matchAll(CALL)) {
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

  // [P81-B] Designer, 2026-11-05: a count is shown in the form its language uses for that number, so every string given
  // `count` is a plural pair, `key` and `key_other`, even where English uses one form ("History (3)"). A string with
  // one form showed "1 campaigns", and in Russian every count took the singular.
  // [P81-B] Designer, 2026-11-08: an emoji or picture character in an interface string is drawn by the platform, outside
  // the theme, inside a translator's string. Pictures are the icon set's, drawn beside the words. User content is not
  // in the catalogue, so it is not held here.
  it('holds no emoji or picture character in any interface string', () => {
    const pictorial = /[\p{Extended_Pictographic}\u2600-\u27BF\u2B00-\u2BFF\u25A0-\u25FF]|\uFE0F/u;
    const found = Object.entries(catalogue as Record<string, string>).filter(([, text]) => pictorial.test(text));
    expect(found).toEqual([]);
  });

  // [P81-B] Found on the dev site (2026-11-08): the catalogue check passed while the viewer drew a label emoji before
  // "Unknown" and a globe, written in the components themselves. Every string and JSX text in the product is read,
  // comments aside; the stories and the developer showcase are not the product.
  it('holds no emoji or picture character in any string a component draws', () => {
    const pictorial = /[\p{Extended_Pictographic}\u2600-\u27BF\u2B00-\u2BFF\u25A0-\u25FF]|\uFE0F/u;
    const found: string[] = [];
    let read = 0;
    for (const { file, text } of SOURCES) {
      if (/\.stories\.tsx?$/.test(file) || file.includes(`${path.sep}showcase${path.sep}`)) continue;
      const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, false, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
      const visit = (node: ts.Node) => {
        if (ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node) || ts.isJsxText(node)) {
          read += 1;
          if (pictorial.test(node.text)) {
            const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
            found.push(`${path.relative(SRC, file)}:${line + 1} ${node.text.trim().slice(0, 40)}`);
          }
        }
        ts.forEachChild(node, visit);
      };
      visit(source);
    }
    expect(read).toBeGreaterThan(10000);
    expect(found).toEqual([]);
  });

  it('has a plural pair for every string given a count', () => {
    const strings = catalogue as Record<string, string>;
    const singular: string[] = [];
    let counted = 0;
    for (const { file, text } of SOURCES) {
      for (const match of text.matchAll(COUNTED)) {
        counted += 1;
        if (strings[`${match[2]}_other`] === undefined) singular.push(`${path.relative(SRC, file)}: ${match[2]}`);
      }
    }
    expect(counted).toBeGreaterThan(60);
    expect(singular).toEqual([]);
  });

  it('pairs every plural form with its singular', () => {
    const strings = catalogue as Record<string, string>;
    const orphans = Object.keys(strings).filter((key) => key.endsWith('_other') && strings[key.slice(0, -6)] === undefined);
    expect(orphans).toEqual([]);
  });
});
