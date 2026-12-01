<?php

/**
 * P81-B: the front end's plural forms.
 *
 * i18next picks a count's form by the language's plural categories: Russian puts 2 to 4 in `few` and 5 to 20 in `many`,
 * and an integer is never `other`. The manifest gave each catalogue key one string, so `key_few` and `key_many` never
 * existed and every Russian count fell back to the singular ("5 слот"). It now gives every plural pair the forms each
 * category needs, from the locale's own gettext plural entry.
 *
 * Covers, for "{{count}} layer" / "{{count}} layers" (the key keeps its old name; P81-I renamed slots to layers):
 *  - Russian: one, few and many each take their own form.
 *  - German: one is singular, and few, many and other are plural.
 *  - Chinese: every form is the one Chinese form.
 *  - With no translation loaded, English: singular for one, plural otherwise.
 */
class Mullion_P81B_Frontend_Plurals_Test extends WP_UnitTestCase {

    private const DOMAIN = 'mullion-gallery';

    public function tearDown(): void {
        unload_textdomain(self::DOMAIN);
        parent::tearDown();
    }

    /** The manifest as the front end receives it, with a locale's translations loaded. */
    private function strings_for(?string $locale): array {
        unload_textdomain(self::DOMAIN);
        if ($locale !== null) {
            $loaded = load_textdomain(self::DOMAIN, dirname(__DIR__) . "/languages/mullion-gallery-{$locale}.mo", $locale);
            $this->assertTrue($loaded, "the {$locale} translations load");
        }
        return Mullion_Frontend_Strings::get_translated();
    }

    public function test_russian_gets_a_form_for_each_category() {
        $s = $this->strings_for('ru_RU');
        $this->assertSame('{{count}} слой', $s['admin_lt_n_slots']);
        $this->assertSame('{{count}} слоя', $s['admin_lt_n_slots_few'] ?? null, '2 to 4');
        $this->assertSame('{{count}} слоёв', $s['admin_lt_n_slots_many'] ?? null, '5 to 20');
    }

    public function test_german_gets_its_singular_and_plural() {
        $s = $this->strings_for('de_DE');
        $this->assertSame('{{count}} Ebene', $s['admin_lt_n_slots']);
        $this->assertSame('{{count}} Ebenen', $s['admin_lt_n_slots_other']);
        $this->assertSame('{{count}} Ebenen', $s['admin_lt_n_slots_many'] ?? null);
    }

    public function test_chinese_gets_its_one_form_everywhere() {
        $s = $this->strings_for('zh_CN');
        $this->assertSame('{{count}} 个图层', $s['admin_lt_n_slots_other']);
        $this->assertSame('{{count}} 个图层', $s['admin_lt_n_slots']);
    }

    public function test_english_falls_back_by_its_own_rule() {
        $s = $this->strings_for(null);
        $this->assertSame('{{count}} layer', $s['admin_lt_n_slots']);
        $this->assertSame('{{count}} layers', $s['admin_lt_n_slots_other']);
        $this->assertSame('{{count}} layers', $s['admin_lt_n_slots_few'] ?? null);
    }

    public function test_a_string_without_a_count_is_unchanged() {
        $s = $this->strings_for('de_DE');
        $this->assertArrayNotHasKey('admin_space_restore_tt_few', $s);
        $this->assertSame('Bereich wiederherstellen', $s['admin_space_restore_tt']);
    }
}
