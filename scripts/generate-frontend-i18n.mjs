#!/usr/bin/env node
/**
 * generate-frontend-i18n.mjs — P60-G
 *
 * Bridges the React (i18next) front-end string catalogue into the WordPress
 * gettext pipeline. Reads the canonical English source (src/i18n-strings.en.json)
 * and emits a generated PHP "strings manifest":
 *
 *   wp-plugin/mullion-gallery/includes/i18n/class-mullion-frontend-strings.php
 *
 * Each i18next key becomes an entry mapping to its English default wrapped in
 * __(), which achieves two things at once:
 *   1. `wp i18n make-pot` harvests the English defaults into the .pot, so a
 *      single .po/.mo per locale translates BOTH the PHP and React surfaces.
 *   2. Mullion_Frontend_Strings::get_translated() resolves the active-locale
 *      translation at runtime for injection into window.__MULLION_I18N__.strings.
 *
 * Usage:
 *   node scripts/generate-frontend-i18n.mjs           # (re)write the manifest
 *   node scripts/generate-frontend-i18n.mjs --check    # CI: fail if stale
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

const SOURCE = path.join(projectRoot, 'src', 'i18n-strings.en.json');
const TARGET = path.join(
  projectRoot,
  'wp-plugin',
  'mullion-gallery',
  'includes',
  'i18n',
  'class-mullion-frontend-strings.php',
);
const TEXT_DOMAIN = 'mullion-gallery';

/** Escape a JS string for embedding in a PHP single-quoted literal. */
function phpSingleQuote(value) {
  return `'${String(value).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

/**
 * P81-B: a plural pair is `key` (one) and `key_other` in the catalogue, and one gettext `_n()` entry, so each locale
 * translates every form its language has. i18next asks for a count's form by CLDR category (`key_few` for a Russian
 * 2 to 4, `key_many` for 5 to 20), so each category gets `_n()` at a number in that category: 1, 3, 5, and 2 for
 * `other`. Right for the five reference locales; a language with `zero` or `two` falls back to `key`.
 */
const PLURAL_SAMPLES = [['', 1], ['_few', 3], ['_many', 5], ['_other', 2]];

/** The English strings of every plural pair, and an error for any that a non-plural key also uses. */
function pluralPairs(strings) {
  const pairs = new Map();
  for (const [key, value] of Object.entries(strings)) {
    if (key.endsWith('_other') || strings[`${key}_other`] === undefined) continue;
    pairs.set(key, [value, strings[`${key}_other`]]);
  }
  const plural = new Set([...pairs.values()].flat());
  const clashes = Object.entries(strings).filter(
    ([key, value]) => !pairs.has(key) && !(key.endsWith('_other') && pairs.has(key.slice(0, -6))) && plural.has(value),
  );
  if (clashes.length > 0) {
    throw new Error(
      `Plural English also used by a non-plural key (one gettext msgid cannot be both): ${clashes.map(([k]) => k).join(', ')}`,
    );
  }
  return pairs;
}

function buildManifest(strings) {
  const pairs = pluralPairs(strings);
  const entries = Object.entries(strings)
    .flatMap(([key, value]) => {
      if (key.endsWith('_other') && pairs.has(key.slice(0, -6))) return [];
      const pair = pairs.get(key);
      if (!pair) return [`            ${phpSingleQuote(key)} => __(${phpSingleQuote(value)}, '${TEXT_DOMAIN}'),`];
      const [one, other] = pair.map(phpSingleQuote);
      return PLURAL_SAMPLES.map(
        ([suffix, n]) => `            ${phpSingleQuote(key + suffix)} => _n(${one}, ${other}, ${n}, '${TEXT_DOMAIN}'),`,
      );
    })
    .join('\n');

  return `<?php
/**
 * Mullion_Frontend_Strings — GENERATED FILE, DO NOT EDIT BY HAND.
 *
 * Regenerate with: npm run i18n:generate
 * Source of truth: src/i18n-strings.en.json
 *
 * Bridges the React (i18next) front-end string catalogue into the WordPress
 * gettext pipeline. Each i18next key maps to its English default wrapped in
 * __(), so \`wp i18n make-pot\` harvests the strings into the .pot AND
 * get_translated() can resolve the active-locale translation for injection
 * into window.__MULLION_I18N__.strings (consumed by src/i18n.ts).
 *
 * @package Mullion
 */

if (!defined('ABSPATH')) {
    exit;
}

class Mullion_Frontend_Strings {
    /**
     * i18next key => translated string for the current locale.
     *
     * @return array<string, string>
     */
    public static function get_translated(): array {
        return [
${entries}
        ];
    }
}
`;
}

function main() {
  const check = process.argv.includes('--check');
  const raw = fs.readFileSync(SOURCE, 'utf8');
  const strings = JSON.parse(raw);
  const output = buildManifest(strings);

  if (check) {
    const existing = fs.existsSync(TARGET) ? fs.readFileSync(TARGET, 'utf8') : '';
    if (existing !== output) {
      console.error(
        '✗ class-mullion-frontend-strings.php is stale. Run `npm run i18n:generate` and commit the result.',
      );
      process.exit(1);
    }
    console.log('✓ Front-end i18n manifest is up to date.');
    return;
  }

  fs.mkdirSync(path.dirname(TARGET), { recursive: true });
  fs.writeFileSync(TARGET, output, 'utf8');
  console.log(
    `Generated ${path.relative(projectRoot, TARGET)} (${Object.keys(strings).length} strings).`,
  );
}

main();
