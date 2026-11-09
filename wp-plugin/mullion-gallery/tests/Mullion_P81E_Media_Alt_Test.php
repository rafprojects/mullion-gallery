<?php
/**
 * P81-E: an image's alt text, its own field (the user's decision, 2026-11-08), and the caption and alt kept across
 * a campaign's export and import.
 *
 *   - Adding a library image copies the attachment's Alternative Text, on the single and the batch route, unless the
 *     request sends its own; the media library lists each attachment's alt.
 *   - An edit stores alt and title as well as the caption, and answers with the updated item, which the media editor
 *     reads back into its list (it used to answer `{message}`, so the list kept the old item until a reload).
 *   - The campaign meta's sanitizer keeps alt.
 *   - JSON and ZIP export carry caption and alt, and both imports restore them.
 *
 * @package Mullion
 */

class Mullion_P81E_Media_Alt_Test extends WP_UnitTestCase {

    private int $admin_id;

    public function setUp(): void {
        parent::setUp();
        $this->admin_id = self::factory()->user->create(['role' => 'administrator']);
        $user = get_user_by('id', $this->admin_id);
        $user->add_cap('manage_mullion');
        foreach (Mullion_CPT::CPT_CAPS as $cap) {
            $user->add_cap($cap);
        }
        wp_set_current_user($this->admin_id);
        Mullion_CPT::register();
    }

    private function create_campaign(array $media = []): int {
        $id = wp_insert_post([
            'post_type'   => 'mullion_campaign',
            'post_title'  => 'Alt Campaign',
            'post_status' => 'publish',
        ]);
        update_post_meta($id, 'status', 'active');
        update_post_meta($id, 'visibility', 'public');
        update_post_meta($id, 'media_items', $media);
        return (int) $id;
    }

    private function create_image_attachment(string $alt): int {
        $id = self::factory()->attachment->create_upload_object(__DIR__ . '/stubs/1x1.jpg');
        update_post_meta($id, '_wp_attachment_image_alt', $alt);
        return (int) $id;
    }

    private function json_request(string $method, string $route, array $body): WP_REST_Response {
        $request = new WP_REST_Request($method, $route);
        $request->set_header('Content-Type', 'application/json');
        $request->set_body(wp_json_encode($body));
        return rest_do_request($request);
    }

    // ── Adding ──────────────────────────────────────────────────────────────────

    public function test_adding_a_library_image_copies_its_alternative_text() {
        $att = $this->create_image_attachment('A heron on a post');
        $cid = $this->create_campaign();

        $response = $this->json_request('POST', "/mullion-gallery/v1/campaigns/{$cid}/media", [
            'type' => 'image', 'source' => 'upload', 'attachmentId' => $att, 'caption' => 'Dawn',
        ]);

        $this->assertSame(201, $response->get_status());
        $media = get_post_meta($cid, 'media_items', true);
        $this->assertSame('A heron on a post', $media[0]['alt']);
        $this->assertSame('Dawn', $media[0]['caption'], 'The caption stays the caption.');
    }

    public function test_alt_sent_with_the_item_wins_over_the_attachments() {
        $att = $this->create_image_attachment('From the library');
        $cid = $this->create_campaign();

        $this->json_request('POST', "/mullion-gallery/v1/campaigns/{$cid}/media", [
            'type' => 'image', 'source' => 'upload', 'attachmentId' => $att, 'alt' => 'Written for this campaign',
        ]);

        $media = get_post_meta($cid, 'media_items', true);
        $this->assertSame('Written for this campaign', $media[0]['alt']);
    }

    public function test_the_batch_route_copies_the_alternative_text_too() {
        $att = $this->create_image_attachment('Boats at the quay');
        $cid = $this->create_campaign();

        $response = $this->json_request('POST', "/mullion-gallery/v1/campaigns/{$cid}/media/batch", [
            'items' => [['type' => 'image', 'source' => 'upload', 'attachmentId' => $att]],
        ]);

        $this->assertSame(201, $response->get_status());
        $media = get_post_meta($cid, 'media_items', true);
        $this->assertSame('Boats at the quay', $media[0]['alt']);
    }

    public function test_the_media_library_lists_each_attachments_alt() {
        $att = $this->create_image_attachment('Nets drying');

        $request  = new WP_REST_Request('GET', '/mullion-gallery/v1/media/library');
        $response = rest_do_request($request);

        $this->assertSame(200, $response->get_status());
        $items = $response->get_data()['items'];
        $mine  = array_values(array_filter($items, fn($item) => (string) $item['id'] === (string) $att));
        $this->assertCount(1, $mine);
        $this->assertSame('Nets drying', $mine[0]['alt']);
    }

    // ── Editing ─────────────────────────────────────────────────────────────────

    public function test_an_edit_stores_alt_and_title_and_answers_with_the_item() {
        $cid = $this->create_campaign([
            ['id' => 'm1', 'type' => 'image', 'source' => 'external', 'url' => 'https://example.com/a.jpg', 'caption' => 'Old', 'order' => 0],
        ]);

        $response = $this->json_request('PUT', "/mullion-gallery/v1/campaigns/{$cid}/media/m1", [
            'caption' => 'New caption', 'alt' => 'A heron on a post', 'title' => 'Heron',
        ]);

        $this->assertSame(200, $response->get_status());
        $data = $response->get_data();
        $this->assertSame('m1', $data['id'], 'The editor replaces the item by the id it gets back.');
        $this->assertSame('New caption', $data['caption']);
        $this->assertSame('A heron on a post', $data['alt']);
        $this->assertSame('Heron', $data['title']);

        $stored = get_post_meta($cid, 'media_items', true)[0];
        $this->assertSame('A heron on a post', $stored['alt']);
        $this->assertSame('Heron', $stored['title']);
    }

    public function test_the_campaign_meta_sanitizer_keeps_alt() {
        $clean = Mullion_CPT::sanitize_media_items([
            ['id' => 'm1', 'type' => 'image', 'source' => 'external', 'url' => 'https://example.com/a.jpg', 'alt' => '<b>A heron</b>'],
        ]);
        $this->assertSame('A heron', $clean[0]['alt']);
    }

    // ── Export and import ───────────────────────────────────────────────────────

    public function test_export_carries_caption_and_alt() {
        $cid = $this->create_campaign([
            ['id' => 'm1', 'type' => 'image', 'source' => 'external', 'url' => 'https://example.com/a.jpg', 'caption' => 'Dawn', 'alt' => 'A heron on a post', 'order' => 0],
        ]);

        $ref = Mullion_Campaign_IO::build_entry($cid, false)['media_references'][0];

        $this->assertSame('Dawn', $ref['caption']);
        $this->assertSame('A heron on a post', $ref['alt']);
    }

    public function test_json_import_restores_caption_and_alt() {
        $result = Mullion_Campaign_IO::import_entry([
            'campaign'         => ['title' => 'Imported', 'description' => ''],
            'media_references' => [
                ['id' => 'm1', 'url' => 'https://example.com/a.jpg', 'type' => 'image', 'caption' => 'Dawn', 'alt' => 'A heron on a post'],
            ],
        ], null, ['via' => 'rest', 'format' => 'json']);

        $this->assertIsArray($result);
        $media = get_post_meta($result['id'], 'media_items', true);
        $this->assertSame('Dawn', $media[0]['caption']);
        $this->assertSame('A heron on a post', $media[0]['alt']);
    }

    public function test_zip_import_restores_caption_and_alt() {
        $refs    = [['id' => 'z1', 'title' => 'Zipped', 'filename' => 'media-z1.jpg', 'caption' => 'Dawn', 'alt' => 'A heron on a post']];
        $tmp_zip = wp_tempnam('p81e-alt.zip');
        $zip     = new ZipArchive();
        $zip->open($tmp_zip, ZipArchive::CREATE | ZipArchive::OVERWRITE);
        $zip->addFromString('manifest.json', wp_json_encode(['version' => 2]));
        $zip->addFromString('media/media-z1.jpg', file_get_contents(__DIR__ . '/stubs/1x1.jpg'));
        $zip->close();
        $zip = new ZipArchive();
        $this->assertTrue($zip->open($tmp_zip) === true);

        $result = Mullion_Campaign_IO::import_entry(
            ['campaign' => ['title' => 'Zip Alt', 'description' => ''], 'media_references' => $refs],
            $zip,
            ['via' => 'rest', 'format' => 'binary']
        );
        $zip->close();
        @unlink($tmp_zip);

        $this->assertIsArray($result);
        $media = get_post_meta($result['id'], 'media_items', true);
        $this->assertSame('Dawn', $media[0]['caption']);
        $this->assertSame('A heron on a post', $media[0]['alt']);
    }
}
