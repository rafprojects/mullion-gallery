# Release translation review

The reference translations (German, Spanish, French, Russian and Chinese) are machine-written: fine in
development, but not shipped unreviewed (designer, 2026-11-06, `designer-answers-translation-pass-2026-11-06.md`).
Before every release, a native speaker of each language reviews that language's new and changed strings, and the
review is logged below with the reviewer, so it is not skipped once nobody remembers why it is there.

## The check

**T1. Native review of new and changed strings.** For each of the five languages, list what changed since the last
release tag and have a native speaker read every new or changed `msgstr`:

```bash
git diff <last-release-tag> -- wp-plugin/mullion-gallery/languages/mullion-gallery-de_DE.po
```

Expected: each translation says what the English says, in the register the rest of that language uses, with every
`{{placeholder}}` kept, and each plural entry has every form its `Plural-Forms` header counts (three in Russian).
Corrections go into the `.po`, then `wp i18n make-mo` and `wp i18n make-php` (`docs/guides/TRANSLATING.md`).
A language nobody could review is logged as not reviewed, and the release notes say so.

## Log

| Release | Language | Strings reviewed | Result | Reviewed by | Date |
|---|---|---|---|---|---|
| | de_DE | | | | |
| | es_ES | | | | |
| | fr_FR | | | | |
| | ru_RU | | | | |
| | zh_CN | | | | |
