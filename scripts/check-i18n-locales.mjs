#!/usr/bin/env node
/**
 * check-i18n-locales.mjs — reference-locale translation-coverage gate.
 *
 * `i18n:check` (generate-frontend-i18n.mjs --check) only proves the English
 * source (src/i18n-strings.en.json) and the generated PHP manifest agree. It
 * says nothing about whether the reference locales actually TRANSLATE those
 * strings — so a new user-facing string can ship English-only (added to the en
 * source + manifest, never harvested into the .po/.mo), silently falling back
 * to English for every non-English site. That is exactly the P62-A regression
 * this gate closes.
 *
 * For every front-end source string (a value in i18n-strings.en.json) this
 * asserts each reference locale's .po contains that msgid with a non-empty,
 * non-fuzzy msgstr. A plural pair (`key` and `key_other`, P81-B) is one entry with
 * `msgid_plural`, and needs every form the locale's Plural-Forms header counts.
 * It reads the committed .po files directly (the .mo/.l10n.php are compiled from
 * them), so it catches the gap before the binaries are built.
 *
 * Exit code: 0 = every locale complete; 1 = at least one missing/untranslated
 * string (details printed). Run via `npm run i18n:check:locales`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const EN_JSON = path.join(ROOT, 'src', 'i18n-strings.en.json');
const LANG_DIR = path.join(ROOT, 'wp-plugin', 'mullion-gallery', 'languages');

/** Reference locales that ship complete (see docs/guides/TRANSLATING.md). */
const LOCALES = ['de_DE', 'es_ES', 'fr_FR', 'ru_RU', 'zh_CN'];

/** How many missing/untranslated examples to print per locale before eliding. */
const SAMPLE = 20;

function unescapePo(s) {
  return s.replace(/\\(["\\ntr])/g, (_, c) => {
    if (c === 'n') return '\n';
    if (c === 't') return '\t';
    if (c === 'r') return '\r';
    return c; // " or \
  });
}

/**
 * Parse a .po file into { map: msgid -> { msgstr, plural, forms, fuzzy }, nplurals }.
 * Handles multi-line strings. A plural entry keeps its `msgid_plural` and every
 * `msgstr[n]` in `forms`, with `msgstr` the first. The header entry (empty msgid)
 * gives `nplurals`.
 */
function parsePo(text) {
  const map = new Map();
  let nplurals = 1;
  const blocks = text.split(/\r?\n[ \t]*\r?\n/);
  for (const block of blocks) {
    let cur = null; // 'msgid' | 'plural' | a form index
    let msgid = '';
    let plural = null;
    const forms = [];
    let sawMsgid = false;
    let fuzzy = false;
    for (const raw of block.split(/\r?\n/)) {
      const line = raw.trim();
      if (line === '') continue;
      if (line.startsWith('#')) {
        if (line.startsWith('#,') && line.includes('fuzzy')) fuzzy = true;
        continue;
      }
      let m;
      if ((m = line.match(/^msgid\s+"(.*)"$/s))) {
        cur = 'msgid';
        msgid = m[1];
        sawMsgid = true;
      } else if ((m = line.match(/^msgid_plural\s+"(.*)"$/s))) {
        cur = 'plural';
        plural = m[1];
      } else if ((m = line.match(/^msgstr(?:\[(\d+)\])?\s+"(.*)"$/s))) {
        cur = Number(m[1] ?? 0);
        forms[cur] = m[2];
      } else if ((m = line.match(/^"(.*)"$/s))) {
        if (cur === 'msgid') msgid += m[1];
        else if (cur === 'plural') plural += m[1];
        else if (typeof cur === 'number') forms[cur] += m[1];
      }
    }
    if (sawMsgid && msgid === '') {
      const header = unescapePo(forms[0] ?? '');
      const n = header.match(/nplurals\s*=\s*(\d+)/);
      if (n) nplurals = Number(n[1]);
    } else if (sawMsgid) {
      const all = Array.from(forms, (f) => unescapePo(f ?? ''));
      map.set(unescapePo(msgid), {
        msgstr: all[0] ?? '',
        plural: plural === null ? null : unescapePo(plural),
        forms: all,
        fuzzy,
      });
    }
  }
  return { map, nplurals };
}

function main() {
  const en = JSON.parse(fs.readFileSync(EN_JSON, 'utf8'));
  // Front-end source strings = the English values. Dedup (shared strings map to
  // one msgid) and drop empties (e.g. an intentionally blank value). A plural
  // pair's `_other` is its singular's msgid_plural, not a msgid of its own.
  const pluralOf = new Map();
  for (const [key, value] of Object.entries(en)) {
    if (!key.endsWith('_other') && typeof en[`${key}_other`] === 'string') pluralOf.set(value, en[`${key}_other`]);
  }
  const plurals = new Set(pluralOf.values());
  const sources = [...new Set(
    Object.entries(en)
      .filter(([key, v]) => typeof v === 'string' && v !== '' && !(key.endsWith('_other') && plurals.has(v) && !pluralOf.has(v)))
      .map(([, v]) => v),
  )];

  let failed = false;
  const summary = [];

  for (const loc of LOCALES) {
    const poPath = path.join(LANG_DIR, `mullion-gallery-${loc}.po`);
    if (!fs.existsSync(poPath)) {
      failed = true;
      summary.push(`${loc}: MISSING .po file (${poPath})`);
      continue;
    }
    const { map: po, nplurals } = parsePo(fs.readFileSync(poPath, 'utf8'));
    const missing = [];
    const untranslated = [];
    const fuzzy = [];
    for (const src of sources) {
      const entry = po.get(src);
      const plural = pluralOf.get(src);
      if (!entry || (plural !== undefined && entry.plural !== plural)) missing.push(src);
      else if (entry.fuzzy) fuzzy.push(src);
      else if (plural !== undefined) {
        // Every form the locale counts, each filled.
        const filled = entry.forms.filter((f) => f.trim() !== '').length;
        if (entry.forms.length !== nplurals || filled !== nplurals) untranslated.push(`${src} (${filled} of ${nplurals} plural forms)`);
      } else if (entry.msgstr.trim() === '') untranslated.push(src);
    }
    const bad = missing.length + untranslated.length + fuzzy.length;
    if (bad === 0) {
      summary.push(`${loc}: ✓ ${sources.length} strings translated`);
    } else {
      failed = true;
      summary.push(
        `${loc}: ✗ ${bad} of ${sources.length} strings not translated ` +
        `(${missing.length} missing msgid, ${untranslated.length} empty msgstr, ${fuzzy.length} fuzzy)`,
      );
      const show = (label, arr) => {
        if (!arr.length) return;
        summary.push(`    ${label}:`);
        for (const s of arr.slice(0, SAMPLE)) {
          summary.push(`      - ${JSON.stringify(s.length > 80 ? s.slice(0, 77) + '…' : s)}`);
        }
        if (arr.length > SAMPLE) summary.push(`      … and ${arr.length - SAMPLE} more`);
      };
      show('missing msgid (never harvested into this locale)', missing);
      show('empty msgstr (untranslated)', untranslated);
      show('fuzzy (excluded from the compiled .mo)', fuzzy);
    }
  }

  console.log('Reference-locale translation coverage (front-end strings):');
  console.log(`  source: ${sources.length} unique English strings from src/i18n-strings.en.json\n`);
  console.log(summary.join('\n'));

  if (failed) {
    console.error(
      '\n✗ i18n locale coverage incomplete. After adding front-end strings, run:\n' +
      '    npm run i18n:generate\n' +
      '    wp i18n make-pot wp-plugin/mullion-gallery wp-plugin/mullion-gallery/languages/mullion-gallery.pot --domain=mullion-gallery --exclude=node_modules,vendor,tests,build --skip-js\n' +
      '      (--skip-js is required: make-pot OOMs on the built Vite bundles, and loses nothing.)\n' +
      '  then translate the new msgstr in each languages/mullion-gallery-*.po and recompile:\n' +
      '    wp i18n make-mo  wp-plugin/mullion-gallery/languages\n' +
      '    wp i18n make-php wp-plugin/mullion-gallery/languages\n' +
      '  See docs/guides/TRANSLATING.md.',
    );
    process.exit(1);
  }
  console.log('\n✓ All reference locales fully translate the front-end strings.');
}

main();
