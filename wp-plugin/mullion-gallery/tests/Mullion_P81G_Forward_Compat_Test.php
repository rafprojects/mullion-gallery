<?php

/**
 * P81-G: a save keeps what this build does not know (designer, 2026-11-08; user decision the same day).
 *
 * A value this build cannot read (a newer version's theme or adapter, a new option value, an extra breakpoint) is kept
 * when the save leaves it as stored: the request does not send it, or sends it back unchanged. A request that sets a
 * known value still wins. Only what this build retires on purpose goes: `Mullion_Settings::RETIRED_KEYS`, the
 * nested-only legacy keys, and card_config's desktop layer, which is folded into the flat settings.
 */
class Mullion_P81G_Forward_Compat_Test extends WP_UnitTestCase {

    public function setUp(): void {
        parent::setUp();
        $user_id = self::factory()->user->create(['role' => 'administrator']);
        $user    = get_user_by('id', $user_id);
        $user->add_cap('manage_mullion');
        foreach (Mullion_CPT::CPT_CAPS as $cap) {
            $user->add_cap($cap);
        }
        wp_set_current_user($user_id);
    }

    public function tearDown(): void {
        delete_option(Mullion_Settings::OPTION_NAME);
        parent::tearDown();
    }

    private function post(array $body): void {
        $request = new WP_REST_Request('POST', '/mullion-gallery/v1/settings');
        $request->set_header('Content-Type', 'application/json');
        $request->set_body(wp_json_encode($body));
        $this->assertSame(200, rest_do_request($request)->get_status());
    }

    private function stored(): array {
        return get_option(Mullion_Settings::OPTION_NAME, []);
    }

    /** A gallery config as a newer version might have saved it. */
    private function newer_gallery_config(): array {
        $config = Mullion_Settings::get_defaults()['gallery_config'];
        $config['layoutVersion'] = 2;
        $config['breakpoints']['tablet']['image']['adapterId'] = 'a-newer-adapter';
        $config['breakpoints']['desktop']['image']['adapterId'] = 'masonry';
        $config['breakpoints']['desktop']['image']['common'] = ['viewportBgType' => 'pattern', 'sectionPadding' => 40];
        $config['breakpoints']['wide'] = ['image' => ['adapterId' => 'masonry']];
        return $config;
    }

    public function test_the_classic_settings_page_keeps_a_key_it_does_not_know() {
        update_option(Mullion_Settings::OPTION_NAME, ['items_per_page' => 9, 'a_newer_version_setting' => 'kept']);
        // The classic page posts only its registered fields; WordPress stores what the callback returns.
        $saved = Mullion_Settings::sanitize_settings(['items_per_page' => 12]);
        $this->assertSame(12, $saved['items_per_page']);
        $this->assertSame('kept', $saved['a_newer_version_setting'] ?? null);
    }

    public function test_a_theme_this_build_does_not_know_survives_a_save_that_sends_it_back() {
        update_option(Mullion_Settings::OPTION_NAME, ['theme' => 'a-newer-theme', 'items_per_page' => 9]);
        // The panel sends the whole object, the stored theme among it, unchanged.
        $this->post(['theme' => 'a-newer-theme', 'itemsPerPage' => 12]);
        $this->assertSame('a-newer-theme', $this->stored()['theme']);
        $this->assertSame(12, $this->stored()['items_per_page']);
    }

    public function test_a_request_that_picks_a_known_theme_wins() {
        update_option(Mullion_Settings::OPTION_NAME, ['theme' => 'a-newer-theme']);
        $this->post(['theme' => 'default-light']);
        $this->assertSame('default-light', $this->stored()['theme']);
    }

    public function test_a_request_cannot_introduce_a_value_this_build_does_not_know() {
        update_option(Mullion_Settings::OPTION_NAME, ['theme' => 'default-dark']);
        $this->post(['theme' => 'not-a-theme']);
        $this->assertNotSame('not-a-theme', $this->stored()['theme']);
    }

    public function test_the_gallery_config_keeps_what_this_build_does_not_know() {
        update_option(Mullion_Settings::OPTION_NAME, ['gallery_config' => $this->newer_gallery_config(), 'items_per_page' => 9]);
        // The panel reads what it can and sends that back, without what it could not read.
        $sent = $this->newer_gallery_config();
        unset($sent['layoutVersion'], $sent['breakpoints']['wide'], $sent['breakpoints']['desktop']['image']['common']['viewportBgType']);
        $sent['breakpoints']['tablet']['image'] = [];
        $this->post(['galleryConfig' => $sent, 'itemsPerPage' => 12]);

        $config = $this->stored()['gallery_config'];
        $this->assertSame(2, $config['layoutVersion'] ?? null, 'an unknown top-level key');
        $this->assertSame('a-newer-adapter', $config['breakpoints']['tablet']['image']['adapterId'] ?? null, 'an unknown adapter');
        $this->assertSame('pattern', $config['breakpoints']['desktop']['image']['common']['viewportBgType'] ?? null, 'an unknown option value');
        $this->assertSame(40, $config['breakpoints']['desktop']['image']['common']['sectionPadding'] ?? null);
        $this->assertSame('masonry', $config['breakpoints']['desktop']['image']['adapterId'] ?? null);
        $this->assertSame(['image' => ['adapterId' => 'masonry']], $config['breakpoints']['wide'] ?? null, 'an unknown breakpoint');
    }

    public function test_a_request_that_sets_a_known_adapter_over_an_unknown_one_wins() {
        update_option(Mullion_Settings::OPTION_NAME, ['gallery_config' => $this->newer_gallery_config()]);
        $sent = $this->newer_gallery_config();
        $sent['breakpoints']['tablet']['image']['adapterId'] = 'justified';
        $this->post(['galleryConfig' => $sent]);
        $this->assertSame('justified', $this->stored()['gallery_config']['breakpoints']['tablet']['image']['adapterId']);
    }

    public function test_typography_keeps_an_element_and_a_property_it_does_not_know() {
        update_option(Mullion_Settings::OPTION_NAME, ['typography_overrides' => wp_json_encode([
            'cardTitle' => ['fontWeight' => 600, 'aNewerProperty' => 'kept'],
            'aNewerElement' => ['fontWeight' => 300],
        ])]);
        $this->post(['typographyOverrides' => ['cardTitle' => ['fontWeight' => 700]]]);
        $saved = json_decode($this->stored()['typography_overrides'], true);
        $this->assertSame(700, $saved['cardTitle']['fontWeight']);
        $this->assertSame('kept', $saved['cardTitle']['aNewerProperty'] ?? null);
        $this->assertSame(['fontWeight' => 300], $saved['aNewerElement'] ?? null);
    }

    public function test_card_config_keeps_a_breakpoint_and_a_key_it_does_not_know() {
        update_option(Mullion_Settings::OPTION_NAME, ['card_config' => ['breakpoints' => [
            'tablet' => ['cardBorderWidth' => 2, 'aNewerCardKey' => 'kept'],
            'wide' => ['cardBorderWidth' => 6],
        ]]]);
        $this->post(['cardConfig' => ['breakpoints' => ['tablet' => ['cardBorderWidth' => 3]]]]);
        $breakpoints = $this->stored()['card_config']['breakpoints'];
        $this->assertSame(3, $breakpoints['tablet']['cardBorderWidth']);
        $this->assertSame('kept', $breakpoints['tablet']['aNewerCardKey'] ?? null);
        $this->assertSame(['cardBorderWidth' => 6], $breakpoints['wide'] ?? null);
    }

    public function test_what_this_build_retires_on_purpose_still_goes() {
        $nested_only = Mullion_Settings_Sanitizer::get_nested_only_gallery_setting_keys();
        $this->assertNotEmpty($nested_only);
        update_option(Mullion_Settings::OPTION_NAME, [
            'modal_close_button_size' => 40,
            $nested_only[0] => 'legacy',
            'card_config' => ['breakpoints' => ['desktop' => ['cardBorderWidth' => 5]]],
        ]);
        $this->post(['itemsPerPage' => 12]);
        $stored = $this->stored();
        $this->assertArrayNotHasKey('modal_close_button_size', $stored, 'a retired setting');
        $this->assertArrayNotHasKey($nested_only[0], $stored, 'a nested-only legacy key');
        $this->assertArrayNotHasKey('desktop', $stored['card_config']['breakpoints'] ?? [], 'the folded desktop layer');
    }

    /** A space's overrides merge a save over the stored ones, so what a request leaves alone is never re-read. */
    public function test_a_space_save_keeps_an_override_this_build_does_not_know() {
        $space_id = Mullion_DB::insert_space([
            'name'               => 'P81-G Space',
            'slug'               => 'p81g-' . wp_generate_password(6, false),
            'isolation_mode'     => 'open',
            'settings_overrides' => ['theme' => 'a-newer-theme', 'a_newer_override' => 'kept'],
        ]);
        $request = new WP_REST_Request('PUT', "/mullion-gallery/v1/spaces/{$space_id}/settings");
        $request->set_header('Content-Type', 'application/json');
        $request->set_body(wp_json_encode(['itemsPerPage' => 7]));
        $this->assertSame(200, rest_do_request($request)->get_status());

        global $wpdb;
        // phpcs:ignore WordPress.DB.DirectDatabaseQuery, WordPress.DB.PreparedSQL
        $json = $wpdb->get_var($wpdb->prepare('SELECT settings_overrides FROM ' . Mullion_DB::get_spaces_table() . ' WHERE id = %d', $space_id));
        $overrides = json_decode((string) $json, true);
        $this->assertSame(7, $overrides['items_per_page'] ?? null);
        $this->assertSame('a-newer-theme', $overrides['theme'] ?? null);
        $this->assertSame('kept', $overrides['a_newer_override'] ?? null);
    }

    /**
     * Found on the dev site (2026-11-08): the classic page's selects listed only what this build knows, so a stored
     * theme from a newer version had no option and the browser submitted the first one, a known value the save kept.
     * The stored value is offered as one more option, selected, so the page sends it back as it was.
     */
    public function test_the_classic_page_offers_a_stored_value_it_does_not_know_so_a_save_sends_it_back() {
        update_option(Mullion_Settings::OPTION_NAME, ['theme' => 'a-newer-theme', 'gallery_layout' => 'a-newer-layout']);
        foreach (['render_theme_field' => 'a-newer-theme', 'render_layout_field' => 'a-newer-layout'] as $render => $kept) {
            ob_start();
            Mullion_Settings_Core_Fields::$render();
            $html = (string) ob_get_clean();
            $this->assertMatchesRegularExpression('/<option value="' . preg_quote($kept, '/') . '"\s+selected/', $html, $render);
        }

        update_option(Mullion_Settings::OPTION_NAME, ['theme' => 'default-light']);
        ob_start();
        Mullion_Settings_Core_Fields::render_theme_field();
        $html = (string) ob_get_clean();
        $this->assertStringNotContainsString('not available in this version', $html, 'a known value adds nothing');
    }

    public function test_a_stored_value_that_is_not_safe_text_is_not_carried_through() {
        update_option(Mullion_Settings::OPTION_NAME, ['a_newer_version_setting' => '<script>alert(1)</script>']);
        $saved = Mullion_Settings::sanitize_settings([]);
        $this->assertArrayNotHasKey('a_newer_version_setting', $saved);
    }
}
