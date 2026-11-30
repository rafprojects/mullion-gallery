/**
 * WP-CLI against the dev site, for the checks' own test data and for putting back what a check changes.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import type { APIRequestContext } from '@playwright/test';

const WP_PATH = process.env.MULLION_DEVSITE_WP_PATH;

/** Run a WP-CLI command and return its trimmed output. */
export function wp(...args: string[]): string {
  if (!WP_PATH) throw new Error('Set MULLION_DEVSITE_WP_PATH to the dev site\'s WordPress directory (see the /see-wp skill).');
  return execFileSync('wp', [`--path=${WP_PATH}`, ...args], { encoding: 'utf8', timeout: 60_000 }).trim();
}

/** The plugin's stored settings, as WordPress has them. */
export function settings(): Record<string, unknown> {
  return JSON.parse(wp('option', 'get', 'mullion_settings', '--format=json')) as Record<string, unknown>;
}

/** Set keys of the stored settings, or remove those given as null, in one write. */
export function patchSettings(changes: Record<string, unknown>): void {
  const encoded = Buffer.from(JSON.stringify(changes), 'utf8').toString('base64');
  wp('eval', [
    `$changes = json_decode(base64_decode('${encoded}'), true);`,
    `$settings = get_option('mullion_settings', []);`,
    `foreach ($changes as $key => $value) { if ($value === null) { unset($settings[$key]); } else { $settings[$key] = $value; } }`,
    `update_option('mullion_settings', $settings);`,
  ].join(' '));
}

/** Keep the stored settings now, and return a function that puts them back exactly. */
export function keepSettings(): () => void {
  const before = wp('option', 'get', 'mullion_settings', '--format=json');
  return () => {
    wp('option', 'update', 'mullion_settings', before, '--format=json');
  };
}

/**
 * A space's stored overrides exactly as the database holds them. Read through `$wpdb` and base64, since `wp db query`
 * prints MySQL's batch format, which escapes backslashes and would alter the JSON.
 */
function rawOverrides(id: number): string {
  const encoded = wp('eval', `global $wpdb; echo base64_encode((string) $wpdb->get_var($wpdb->prepare("SELECT settings_overrides FROM {$wpdb->prefix}mullion_spaces WHERE id = %d", ${id})));`);
  return Buffer.from(encoded, 'base64').toString('utf8');
}

function writeOverrides(id: number, json: string): void {
  const encoded = Buffer.from(json, 'utf8').toString('base64');
  wp('eval', `global $wpdb; $wpdb->update($wpdb->prefix . 'mullion_spaces', ['settings_overrides' => base64_decode('${encoded}')], ['id' => ${id}]);`);
  wp('cache', 'flush');
}

/**
 * Keep a space's stored overrides now, and return a function that puts them back exactly. A gallery in a space saves
 * its Settings panel to the space's overrides, writing every overridable key, so a check that saves there keeps them.
 */
export function keepSpace(id: number): () => void {
  const before = rawOverrides(id);
  return () => writeOverrides(id, before);
}

/** A space's stored overrides, parsed; an empty or unreadable value is an empty object. */
export function spaceOverrides(id: number): Record<string, unknown> {
  try {
    const parsed = JSON.parse(rawOverrides(id)) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** Set one key of a space's stored overrides, written whole, as WordPress would. */
export function setSpaceOverride(id: number, key: string, value: unknown): void {
  writeOverrides(id, JSON.stringify({ ...spaceOverrides(id), [key]: value }));
}

/** One key of a space's stored overrides, or undefined. */
export function spaceOverride(id: number, key: string): unknown {
  return spaceOverrides(id)[key];
}

/** A page with the given shortcodes, made once and reused by later runs, found by its slug. */
export function qaPage(slug: string, title: string, shortcodes: string[]): string {
  const found = wp('post', 'list', '--post_type=page', `--name=${slug}`, '--field=url');
  if (found) return found;
  const content = shortcodes.map((s) => `<!-- wp:shortcode -->\n${s}\n<!-- /wp:shortcode -->`).join('\n\n');
  wp('post', 'create', '--post_type=page', '--post_status=publish', `--post_name=${slug}`, `--post_title=${title}`, `--post_content=${content}`);
  return wp('post', 'list', '--post_type=page', `--name=${slug}`, '--field=url');
}

/**
 * Where the screenshots for a person's review go: `DEVSITE_OUT`, or an ignored folder beside the specs. Not under
 * `test-results/`, which Playwright empties at the start of every run.
 */
export function shotsDir(): string {
  const dir = process.env.DEVSITE_OUT ?? 'e2e-devsite/.shots';
  mkdirSync(dir, { recursive: true });
  return dir;
}

/**
 * A request to the plugin's REST API, made inside WordPress as the given user (the signed-in administrator unless
 * another login is named; WP-CLI takes an email too), through the same routes, permissions and sanitizing as the
 * browser's, with no nonce to fetch.
 */
export function rest<T = unknown>(method: string, route: string, body?: unknown, user = process.env.MULLION_DEVSITE_USER ?? ''): { status: number; data: T } {
  const encoded = Buffer.from(JSON.stringify(body ?? {}), 'utf8').toString('base64');
  const [path, search = ''] = route.split('?');
  const query = Buffer.from(JSON.stringify(Object.fromEntries(new URLSearchParams(search))), 'utf8').toString('base64');
  const php = [
    // No check sends mail: a request, an approval or a grant can email someone, so mail is switched off for the call.
    `add_filter('pre_wp_mail', '__return_false');`,
    // The plugin's admin routes read the cookie session's nonce from the server headers, as a browser sends it.
    `$_SERVER['HTTP_X_WP_NONCE'] = wp_create_nonce('wp_rest');`,
    `$r = new WP_REST_Request('${method}', '/mullion-gallery/v1${path}');`,
    `$r->set_query_params(json_decode(base64_decode('${query}'), true));`,
    `$r->set_header('Content-Type', 'application/json');`,
    `$r->set_body(base64_decode('${encoded}'));`,
    `$res = rest_do_request($r);`,
    `echo wp_json_encode(['status' => $res->get_status(), 'data' => rest_get_server()->response_to_data($res, false)]);`,
  ].join(' ');
  return JSON.parse(wp('eval', php, `--user=${user}`)) as { status: number; data: T };
}

/**
 * Delete attachments through the site itself, with the signed-in administrator's session. WP-CLI runs as the user, who
 * cannot remove the files the web server wrote, so its deletes left every upload's photos behind (P81-I, I23).
 */
export async function deleteAttachmentsThroughSite(request: APIRequestContext, ids: number[]): Promise<void> {
  if (ids.length === 0) return;
  const nonce = (await (await request.get('/wp-admin/admin-ajax.php?action=rest-nonce')).text()).trim();
  for (const id of ids) {
    const res = await request.delete(`/wp-json/wp/v2/media/${id}?force=true`, { headers: { 'X-WP-Nonce': nonce } });
    if (!res.ok() && res.status() !== 404) throw new Error(`Deleting attachment ${id} answered ${res.status()}: ${await res.text()}`);
  }
}

/** The media library's images, oldest first: the photos the checks put in their campaigns. */
export function libraryImages(): Array<{ id: number; url: string }> {
  const rows = JSON.parse(wp('post', 'list', '--post_type=attachment', '--post_mime_type=image', '--orderby=ID', '--order=ASC', '--fields=ID,guid', '--format=json')) as Array<{ ID: number; guid: string }>;
  return rows.map((row) => ({ id: Number(row.ID), url: row.guid }));
}

/**
 * A published campaign with the given photos, made once and reused by later runs, found by its title. `photos` is a
 * count, taken from the start of the library, or the attachment ids to use.
 */
export function qaCampaign(title: string, options: { photos?: number | number[]; spaceId?: number; visibility?: 'public' | 'private'; cover?: number } = {}): number {
  const found = wp('post', 'list', '--post_type=mullion_campaign', '--post_status=any', `--title=${title}`, '--field=ID');
  let id = Number(found.split('\n')[0]);
  if (!found) {
    const created = rest<{ id: string | number }>('POST', '/campaigns', {
      title,
      description: `${title}: test data for the dev-site checks.`,
      status: 'active',
      visibility: options.visibility ?? 'public',
      ...(options.spaceId ? { space_id: options.spaceId } : {}),
      ...(options.cover ? { thumbnailId: options.cover } : {}),
    });
    if (created.status !== 201) throw new Error(`Could not create the campaign "${title}": ${JSON.stringify(created)}`);
    id = Number(created.data.id);
  }
  if (rest<{ items: unknown[] }>('GET', `/campaigns/${id}/media`).data.items.length === 0) {
    // A photo chosen from the library is stored as an upload naming its attachment.
    const library = libraryImages();
    const chosen = Array.isArray(options.photos)
      ? options.photos.map((pick) => library.find((photo) => photo.id === pick)!).filter(Boolean)
      : library.slice(0, options.photos ?? 4);
    for (const photo of chosen) {
      const added = rest('POST', `/campaigns/${id}/media`, { type: 'image', source: 'upload', attachmentId: photo.id, url: photo.url });
      if (added.status >= 300) throw new Error(`Could not add photo ${photo.id} to "${title}": ${JSON.stringify(added)}`);
    }
  }
  return id;
}

/** A layout template, made once and reused by later runs, found by its name. Returns its id. */
export function qaTemplate(name: string): string {
  const list = rest<Array<{ id: string; name: string }> | { items: Array<{ id: string; name: string }> }>('GET', '/admin/layout-templates');
  const items = Array.isArray(list.data) ? list.data : list.data.items;
  const found = items.find((template) => template.name === name);
  if (found) return found.id;
  const created = rest<{ id: string }>('POST', '/admin/layout-templates', { name });
  if (created.status >= 300) throw new Error(`Could not create the template "${name}": ${JSON.stringify(created)}`);
  return created.data.id;
}

/** Keep a layout template now, and return a function that saves it back as it was. */
export function keepTemplate(id: string): () => void {
  const before = rest<Record<string, unknown>>('GET', `/admin/layout-templates/${id}`).data;
  return () => {
    const put = rest('PUT', `/admin/layout-templates/${id}`, before);
    if (put.status >= 300) throw new Error(`Could not put the template back: ${JSON.stringify(put).slice(0, 300)}`);
  };
}

/**
 * A QA user of the given role, made once and reused, with a fresh random password set on every call, so a check can
 * sign in as them without any password being written down. Only these QA users are ever changed.
 */
export function qaUser(login: string, role: string): { id: number; login: string; password: string } {
  if (!/^mullion-qa-/.test(login)) throw new Error('QA users are named mullion-qa-*, so no real account is touched.');
  const password = `qa-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;
  let id = Number(wp('user', 'list', `--login=${login}`, '--field=ID') || 0);
  if (!id) id = Number(wp('user', 'create', login, `${login}@example.invalid`, `--role=${role}`, '--porcelain', `--user_pass=${password}`));
  else {
    wp('user', 'update', String(id), `--user_pass=${password}`, '--skip-email');
    wp('user', 'set-role', String(id), role);
  }
  return { id, login, password };
}

/** A space, made once and reused, found by its slug. Returns its id. */
export function qaSpace(slug: string, name: string): number {
  const found = rest<Array<{ id: number | string; slug: string }>>('GET', '/spaces?include_archived=1').data;
  const space = (Array.isArray(found) ? found : []).find((s) => s.slug === slug);
  if (space) return Number(space.id);
  const created = rest<{ id: number | string }>('POST', '/spaces', { name, slug });
  if (created.status >= 300) throw new Error(`Could not create the space "${slug}": ${JSON.stringify(created)}`);
  return Number(created.data.id);
}
