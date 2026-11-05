<?php

/**
 * P81-B: restoring an archived space.
 *
 * The Spaces table's Archive button sets `archived` and keeps the row, but no
 * route set it back, so an archived space was gone for good from the product's
 * side. POST /spaces/{id}/restore clears it. Whoever could archive the space can
 * restore it: the same check as `require_space_admin`, without its refusal of an
 * archived space, which would refuse every restore.
 *
 * Covers:
 *  - a system admin restores an archived space, which lists again with its slug.
 *  - restoring a space that is not archived changes nothing and succeeds.
 *  - a P75-J successor that took a suffixed slug is untouched by the restore.
 *  - an editor granted the space restores it; one with no grant is refused.
 *  - an unknown space is refused, as the other space routes refuse it.
 */
class Mullion_P81B_Space_Restore_Test extends WP_UnitTestCase {

    private function set_admin_user(): int {
        $user_id = self::factory()->user->create(['role' => 'administrator']);
        $user    = get_user_by('id', $user_id);
        $user->add_cap('manage_mullion');
        wp_set_current_user($user_id);
        return $user_id;
    }

    /** A space editor: manage_mullion without manage_options. */
    private function set_editor_user(): int {
        $user_id = self::factory()->user->create(['role' => 'editor']);
        $user    = get_user_by('id', $user_id);
        $user->add_cap('manage_mullion');
        wp_set_current_user($user_id);
        return $user_id;
    }

    public function setUp(): void {
        parent::setUp();
        $this->set_admin_user();
    }

    private function create(string $name, string $mode = 'delegated'): int {
        $request = new WP_REST_Request('POST', '/mullion-gallery/v1/spaces');
        $request->set_header('Content-Type', 'application/json');
        $request->set_body(wp_json_encode(['name' => $name, 'isolation_mode' => $mode]));
        $response = rest_do_request($request);
        $this->assertSame(201, $response->get_status());
        return (int) $response->get_data()['id'];
    }

    private function archive(int $space_id): void {
        $response = rest_do_request(new WP_REST_Request('DELETE', "/mullion-gallery/v1/spaces/{$space_id}"));
        $this->assertSame(200, $response->get_status());
    }

    private function restore(int $space_id): WP_REST_Response {
        return rest_do_request(new WP_REST_Request('POST', "/mullion-gallery/v1/spaces/{$space_id}/restore"));
    }

    /** The ids the default (active) list returns to the current user. */
    private function listed_ids(): array {
        $response = rest_do_request(new WP_REST_Request('GET', '/mullion-gallery/v1/spaces'));
        return array_map(static fn ($space) => (int) $space['id'], $response->get_data());
    }

    private function grant(int $space_id, int $user_id): void {
        Mullion_DB::update_space($space_id, ['access_grants' => [['userId' => $user_id, 'access_level' => 'viewer']]]);
    }

    public function test_a_system_admin_restores_an_archived_space() {
        $space_id = $this->create('P81B Harbour');
        $this->archive($space_id);
        $this->assertNotContains($space_id, $this->listed_ids(), 'archived spaces leave the list');

        $response = $this->restore($space_id);
        $this->assertSame(200, $response->get_status());
        $this->assertFalse($response->get_data()['archived']);
        $this->assertSame('p81b-harbour', $response->get_data()['slug'], 'the space keeps its slug');
        $this->assertContains($space_id, $this->listed_ids(), 'a restored space lists again');
    }

    public function test_restoring_a_space_that_is_not_archived_changes_nothing() {
        $space_id = $this->create('P81B Active');
        $response = $this->restore($space_id);
        $this->assertSame(200, $response->get_status());
        $this->assertFalse($response->get_data()['archived']);
    }

    public function test_a_successor_with_a_suffixed_slug_is_untouched() {
        $first_id = $this->create('P81B Reuse');
        $this->archive($first_id);
        $second_id = $this->create('P81B Reuse');

        $this->assertSame(200, $this->restore($first_id)->get_status());
        $listed = $this->listed_ids();
        $this->assertContains($first_id, $listed);
        $this->assertContains($second_id, $listed);
        $this->assertSame('p81b-reuse-2', Mullion_DB::get_space($second_id)->slug);
    }

    public function test_an_editor_restores_a_space_they_were_granted() {
        $space_id  = $this->create('P81B Granted');
        $editor_id = self::factory()->user->create(['role' => 'editor']);
        $this->grant($space_id, $editor_id);
        $this->archive($space_id);

        get_user_by('id', $editor_id)->add_cap('manage_mullion');
        wp_set_current_user($editor_id);
        $this->assertSame(200, $this->restore($space_id)->get_status());
        $this->assertSame(0, (int) Mullion_DB::get_space($space_id)->archived);
    }

    public function test_an_editor_without_a_grant_is_refused() {
        $space_id = $this->create('P81B Private');
        $this->archive($space_id);

        $this->set_editor_user();
        $this->assertSame(403, $this->restore($space_id)->get_status());
        $this->assertSame(1, (int) Mullion_DB::get_space($space_id)->archived);
    }

    public function test_an_unknown_space_is_refused() {
        $this->assertSame(403, $this->restore(987654)->get_status());
    }
}
