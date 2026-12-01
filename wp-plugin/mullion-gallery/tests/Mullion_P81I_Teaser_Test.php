<?php
/**
 * P81-I, I21: a private campaign shows everyone a locked card, a teaser, unless it is hidden (the user's decision,
 * 2026-11-30). Until now a signed-out visitor, and a signed-in user without a grant, were sent no private campaign at
 * all, so no real locked card ever appeared. A teaser carries what the locked card shows and nothing more.
 */
class Mullion_P81I_Teaser_Test extends WP_UnitTestCase {

    public function setUp(): void {
        parent::setUp();
        Mullion_CPT::register();
        Mullion_REST_Base::clear_accessible_campaigns_cache();
        add_filter('pre_wp_mail', '__return_true');
    }

    public function tearDown(): void {
        remove_filter('pre_wp_mail', '__return_true');
        parent::tearDown();
    }

    private function campaign(string $title, string $visibility, ?bool $hidden = null): int {
        $id = (int) wp_insert_post(['post_type' => 'mullion_campaign', 'post_title' => $title, 'post_status' => 'publish', 'post_content' => "About {$title}"]);
        update_post_meta($id, 'status', 'active');
        update_post_meta($id, 'visibility', $visibility);
        if ($hidden !== null) {
            update_post_meta($id, 'hidden', $hidden ? '1' : '0');
        }
        update_post_meta($id, 'media_items', [
            ['id' => 'a', 'type' => 'image', 'url' => 'https://example.com/a.jpg'],
            ['id' => 'b', 'type' => 'image', 'url' => 'https://example.com/b.jpg'],
            ['id' => 'c', 'type' => 'video', 'url' => 'https://example.com/c.mp4'],
        ]);
        update_post_meta($id, '_mullion_gallery_overrides', ['adapterId' => 'masonry']);
        return $id;
    }

    private function grant(int $campaign_id, int $user_id): void {
        update_post_meta($campaign_id, 'access_grants', [[
            'userId' => $user_id, 'campaignId' => $campaign_id, 'source' => 'campaign',
            'grantedAt' => gmdate('c'), 'access_level' => 'viewer',
        ]]);
        Mullion_REST_Base::clear_accessible_campaigns_cache();
    }

    /** @return array{items: array<int, array<string, mixed>>, media: array<string, mixed>} */
    private function list_as(int $user_id, bool $teasers = true): array {
        wp_set_current_user($user_id);
        Mullion_REST_Base::clear_accessible_campaigns_cache();
        $req = new WP_REST_Request('GET', '/mullion-gallery/v1/campaigns');
        $req->set_query_params($teasers ? ['include_media' => '1', 'teasers' => '1'] : ['include_media' => '1']);
        $data = rest_do_request($req)->get_data();
        return ['items' => (array) ($data['items'] ?? []), 'media' => (array) ($data['mediaByCampaign'] ?? [])];
    }

    private function find(array $items, int $id): ?array {
        foreach ($items as $item) {
            if ((string) $item['id'] === (string) $id) return $item;
        }
        return null;
    }

    public function test_a_signed_out_visitor_gets_a_private_campaign_as_a_teaser_and_never_a_hidden_one() {
        $teaser = $this->campaign('Teaser', 'private');
        $hidden = $this->campaign('Hidden', 'private', true);
        $public = $this->campaign('Public', 'public');

        $list = $this->list_as(0);
        $item = $this->find($list['items'], $teaser);
        $this->assertNotNull($item, 'a private campaign that is not hidden is listed');
        $this->assertTrue($item['locked']);
        $this->assertSame('Teaser', $item['title']);
        $this->assertSame(2, $item['imageCount']);
        $this->assertSame(1, $item['videoCount']);
        $this->assertArrayNotHasKey('galleryOverrides', $item, 'no gallery settings in a teaser');
        $this->assertArrayNotHasKey('layoutBinding', $item);
        $this->assertArrayNotHasKey((string) $teaser, $list['media'], 'no media in a teaser');

        $this->assertNull($this->find($list['items'], $hidden), 'a hidden campaign is not there at all');
        $this->assertNotNull($this->find($list['items'], $public));
        $this->assertArrayHasKey((string) $public, $list['media']);
    }

    public function test_a_signed_in_user_without_a_grant_gets_the_teaser_and_one_with_a_grant_gets_the_campaign() {
        $teaser = $this->campaign('Teaser', 'private');
        $hidden = $this->campaign('Hidden', 'private', true);
        $outsider = (int) self::factory()->user->create(['role' => 'subscriber']);
        $member = (int) self::factory()->user->create(['role' => 'subscriber']);
        $this->grant($teaser, $member);
        $this->grant($hidden, $member);

        $theirs = $this->list_as($outsider);
        $this->assertTrue($this->find($theirs['items'], $teaser)['locked'] ?? false);
        $this->assertNull($this->find($theirs['items'], $hidden));

        $mine = $this->list_as($member);
        $full = $this->find($mine['items'], $teaser);
        $this->assertArrayNotHasKey('locked', $full, 'a granted user gets the campaign itself');
        $this->assertArrayHasKey('galleryOverrides', $full);
        $this->assertArrayHasKey((string) $teaser, $mine['media']);
        $this->assertNotNull($this->find($mine['items'], $hidden), 'hidden from others, not from those with access');
    }

    public function test_only_the_gallerys_list_asks_for_teasers_so_an_editor_manages_only_what_it_can_open() {
        $teaser = $this->campaign('Teaser', 'private');
        $public = $this->campaign('Public', 'public');
        // A space the editor has no grant for (an unspaced campaign is the editor's to open, as P53-A has it).
        $space = Mullion_DB::insert_space(['name' => 'Elsewhere', 'slug' => 'elsewhere-' . wp_generate_password(6, false), 'isolation_mode' => 'delegated']);
        update_post_meta($teaser, '_mullion_space_id', $space);
        update_post_meta($public, '_mullion_space_id', $space);
        $editor = (int) self::factory()->user->create(['role' => 'subscriber']);
        get_user_by('id', $editor)->add_cap('manage_mullion');

        // The Admin panel's list first, then the gallery's, for the same user: a shared cache entry would fail this.
        $admin = $this->list_as($editor, false);
        $this->assertNull($this->find($admin['items'], $teaser), 'no locked rows in the Admin panel');
        $this->assertNotNull($this->find($admin['items'], $public));
        $gallery = $this->list_as($editor, true);
        $this->assertTrue($this->find($gallery['items'], $teaser)['locked'] ?? false, 'the gallery still shows the locked card');

        $signed_out = $this->list_as(0, false);
        $this->assertNull($this->find($signed_out['items'], $teaser), 'without the flag, signed out sees only public campaigns');
        $this->assertNotNull($this->find($signed_out['items'], $public));
    }

    public function test_an_access_request_for_a_hidden_campaign_finds_nothing() {
        $hidden = $this->campaign('Hidden', 'private', true);
        $teaser = $this->campaign('Teaser', 'private');
        wp_set_current_user(0);
        $ask = function (int $id) {
            $req = new WP_REST_Request('POST', "/mullion-gallery/v1/campaigns/{$id}/access-requests");
            $req->set_header('Content-Type', 'application/json');
            $req->set_body(wp_json_encode(['email' => 'teaser-' . $id . '@example.com']));
            return rest_do_request($req);
        };
        $this->assertSame(404, $ask($hidden)->get_status());
        $this->assertLessThan(300, $ask($teaser)->get_status(), 'a teaser takes requests, as a locked card always has');
    }

    public function test_the_flag_is_saved_only_when_sent_and_reported_to_an_admin() {
        $id = $this->campaign('Flagged', 'private');
        $admin = (int) self::factory()->user->create(['role' => 'administrator']);
        $user = get_user_by('id', $admin);
        $user->add_cap('manage_mullion');
        foreach (Mullion_CPT::CPT_CAPS as $cap) {
            $user->add_cap($cap);
        }
        wp_set_current_user($admin);
        $_SERVER['HTTP_X_WP_NONCE'] = wp_create_nonce('wp_rest');
        $put = function (array $body) use ($id) {
            $req = new WP_REST_Request('PUT', "/mullion-gallery/v1/campaigns/{$id}");
            $req->set_header('Content-Type', 'application/json');
            $req->set_body(wp_json_encode($body));
            return rest_do_request($req);
        };
        $put(['hidden' => true]);
        $this->assertSame('1', get_post_meta($id, 'hidden', true));
        $put(['title' => 'Flagged again']);
        $this->assertSame('1', get_post_meta($id, 'hidden', true), 'an update that leaves it out keeps it');
        $this->assertTrue($this->find($this->list_as($admin)['items'], $id)['hidden']);
        $put(['hidden' => false]);
        $this->assertSame('0', get_post_meta($id, 'hidden', true));
    }
}
