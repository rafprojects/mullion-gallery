<?php

/**
 * P81-B: eight settings nothing read are removed (designer, 2026-11-06).
 *
 * The viewer's cover mobile and tablet ratios, close button size and background, description line height and mobile
 * breakpoint, and the auth bar's backdrop blur and mobile breakpoint were stored and offered in Settings, but no part
 * of the product applied them. They go quietly: a stored value is ignored and dropped on the next save, and a request
 * or an imported settings file that includes one is accepted, without the value.
 */
class Mullion_P81B_Removed_Settings_Test extends WP_UnitTestCase {

    private const REMOVED = [
        'modal_cover_mobile_ratio'         => 'modalCoverMobileRatio',
        'modal_cover_tablet_ratio'         => 'modalCoverTabletRatio',
        'modal_close_button_size'          => 'modalCloseButtonSize',
        'modal_close_button_bg_color'      => 'modalCloseButtonBgColor',
        'campaign_description_line_height' => 'campaignDescriptionLineHeight',
        'modal_mobile_breakpoint'          => 'modalMobileBreakpoint',
        'auth_bar_backdrop_blur'           => 'authBarBackdropBlur',
        'auth_bar_mobile_breakpoint'       => 'authBarMobileBreakpoint',
    ];

    /** A value for each, as an old site might have saved it. */
    private const STORED = [
        'modal_cover_mobile_ratio'         => 0.5,
        'modal_cover_tablet_ratio'         => 0.7,
        'modal_close_button_size'          => 40,
        'modal_close_button_bg_color'      => 'rgba(0,0,0,0.4)',
        'campaign_description_line_height' => 1.8,
        'modal_mobile_breakpoint'          => 700,
        'auth_bar_backdrop_blur'           => 4,
        'auth_bar_mobile_breakpoint'       => 700,
    ];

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

    private function post_settings(array $body): WP_REST_Response {
        $request = new WP_REST_Request('POST', '/mullion-gallery/v1/settings');
        $request->set_header('Content-Type', 'application/json');
        $request->set_body(wp_json_encode($body));
        return rest_do_request($request);
    }

    public function test_none_is_served_even_when_a_site_has_one_stored() {
        update_option(Mullion_Settings::OPTION_NAME, self::STORED + ['items_per_page' => 9]);
        $response = rest_do_request(new WP_REST_Request('GET', '/mullion-gallery/v1/settings'));
        $this->assertSame(200, $response->get_status());
        $data = $response->get_data();
        $this->assertSame(9, $data['itemsPerPage'], 'the rest of the stored settings still apply');
        foreach (self::REMOVED as $camel) {
            $this->assertArrayNotHasKey($camel, $data, $camel);
        }
    }

    public function test_a_save_that_includes_one_is_accepted_without_it() {
        $body = ['itemsPerPage' => 11];
        foreach (self::REMOVED as $snake => $camel) {
            $body[$camel] = self::STORED[$snake];
        }
        $response = $this->post_settings($body);
        $this->assertSame(200, $response->get_status(), 'an imported or older settings file is accepted');
        $stored = get_option(Mullion_Settings::OPTION_NAME, []);
        $this->assertSame(11, $stored['items_per_page']);
        foreach (array_keys(self::REMOVED) as $snake) {
            $this->assertArrayNotHasKey($snake, $stored, $snake);
        }
    }

    public function test_a_stored_value_is_dropped_on_the_next_save() {
        update_option(Mullion_Settings::OPTION_NAME, self::STORED + ['items_per_page' => 9]);
        $this->assertSame(200, $this->post_settings(['itemsPerPage' => 12])->get_status());
        $stored = get_option(Mullion_Settings::OPTION_NAME, []);
        foreach (array_keys(self::REMOVED) as $snake) {
            $this->assertArrayNotHasKey($snake, $stored, $snake);
        }
    }
}
