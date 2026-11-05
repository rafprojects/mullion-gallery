/**
 * P49-C: i18n bootstrap unit test.
 * Verifies i18next initialises and resolves keys correctly both with and without
 * the window.__MULLION_I18N__ injection present.
 *
 * Keys are resolved bare (via defaultNS: 'mullion'), exactly as production does with
 * useTranslation('mullion') — the 'mullion:' namespace-prefix form is intentionally not
 * used because P60 review disabled nsSeparator/keySeparator so that catalogue keys
 * containing ':' (aspect-ratio options like '..._opt_16:9') resolve verbatim.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

describe('i18n bootstrap', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    delete (window as Window & { __MULLION_I18N__?: unknown }).__MULLION_I18N__;
  });

  it('resolves injected strings from window.__MULLION_I18N__', async () => {
    (window as Window & { __MULLION_I18N__?: unknown }).__MULLION_I18N__ = {
      locale: 'en',
      strings: { close: 'Close', loading: 'Loading…' },
    };

    const { default: i18n } = await import('./i18n');
    expect(i18n.t('close')).toBe('Close');
    expect(i18n.t('loading')).toBe('Loading…');
  });

  it('resolves catalogue keys that contain a colon (nsSeparator disabled)', async () => {
    // Regression guard for the P60 review fix: i18next's default nsSeparator (':')
    // would parse this key as namespace 'set_sg…_opt_16' + key '9' and never match.
    const aspectKey = 'set_sg_compact-grid_gridCardAspectRatio_opt_16:9';
    (window as Window & { __MULLION_I18N__?: unknown }).__MULLION_I18N__ = {
      locale: 'de',
      strings: { [aspectKey]: '16:9 (Breitbild)' },
    };

    const { default: i18n } = await import('./i18n');
    expect(i18n.t(aspectKey)).toBe('16:9 (Breitbild)');
  });

  it('falls back to key when string is not injected', async () => {
    const { default: i18n } = await import('./i18n');
    // Key not in injected strings → key itself is returned (graceful degradation)
    expect(i18n.t('unknownKey')).toBe('unknownKey');
  });

  it('initialises without error when window.__MULLION_I18N__ is absent', async () => {
    const { default: i18n } = await import('./i18n');
    expect(i18n.isInitialized).toBe(true);
  });

  it('loads injected strings under a non-en locale, keeping en defaults as fallback', async () => {
    (window as Window & { __MULLION_I18N__?: unknown }).__MULLION_I18N__ = {
      locale: 'fr',
      strings: { auth_sign_in: 'Se connecter' },
    };

    const { default: i18n } = await import('./i18n');
    expect(i18n.language).toBe('fr');
    // Injected locale string resolves under the active (fr) resource.
    expect(i18n.t('auth_sign_in')).toBe('Se connecter');
    // A key absent from fr falls back to the bundled English default.
    expect(i18n.t('auth_settings')).toBe('Settings');
  });

  // [P81-B] Strings given a count with one form read "1 videos" and "Choose up to 1 files"; each is a pair now.
  it('shows an English count of one in the singular', async () => {
    const { default: i18n } = await import('./i18n');
    expect(i18n.t('campcard_videos', { count: 1 })).toBe('🎬 1 video');
    expect(i18n.t('campcard_videos', { count: 4 })).toBe('🎬 4 videos');
    expect(i18n.t('admin_camp_choose_files', { count: 1 })).toBe('Choose up to 1 file');
    expect(i18n.t('admin_campaign_count', { count: 1 })).toBe('1 campaign');
  });

  // [P81-B] A count takes its language's form. WordPress injects `ru_RU` and the forms its manifest gives each plural
  // pair: `key` for one, `key_few` for 2 to 4 and `key_many` for 5 to 20. Russian never asks for `key_other` with a
  // whole number, which is why every Russian count used to fall back to the singular.
  it('picks a Russian count\'s form by its plural category', async () => {
    (window as Window & { __MULLION_I18N__?: unknown }).__MULLION_I18N__ = {
      locale: 'ru_RU',
      strings: {
        admin_lt_n_slots: '{{count}} слот',
        admin_lt_n_slots_few: '{{count}} слота',
        admin_lt_n_slots_many: '{{count}} слотов',
        admin_lt_n_slots_other: '{{count}} слота',
      },
    };

    const { default: i18n } = await import('./i18n');
    const slots = (count: number) => i18n.t('admin_lt_n_slots', { count });
    expect([1, 3, 5, 21, 12].map(slots)).toEqual(['1 слот', '3 слота', '5 слотов', '21 слот', '12 слотов']);
  });

  it('falls back to en defaults when a non-en locale injects no strings', async () => {
    (window as Window & { __MULLION_I18N__?: unknown }).__MULLION_I18N__ = {
      locale: 'de',
      // strings intentionally omitted → resources[locale].mullion === {}
    };

    const { default: i18n } = await import('./i18n');
    expect(i18n.language).toBe('de');
    // Every key resolves via the en fallback resource.
    expect(i18n.t('auth_settings')).toBe('Settings');
  });
});
