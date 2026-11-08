import { describe, expect, it } from 'vitest';

import {
  GalleryAdapterSettingsSchema,
  GalleryConfigSchema,
  parseGalleryConfigInput,
  parseTypographyOverridesInput,
} from './settingsSchemas';

describe('settingsSchemas', () => {
  it('parses nested gallery config from JSON input', () => {
    const parsed = parseGalleryConfigInput(JSON.stringify({
      mode: 'per-type',
      breakpoints: {
        desktop: {
          image: {
            adapterId: 'classic',
            common: {
              sectionPadding: 24,
              futureSetting: 'preserved',
            },
            adapterSettings: {
              tileGapX: 12,
            },
          },
        },
      },
    }));

    expect(parsed).toEqual({
      mode: 'per-type',
      breakpoints: {
        desktop: {
          image: {
            adapterId: 'classic',
            common: {
              sectionPadding: 24,
              futureSetting: 'preserved',
            },
            adapterSettings: {
              tileGapX: 12,
            },
          },
        },
      },
    });
  });

  it('rejects a gallery config payload that is not an object', () => {
    expect(parseGalleryConfigInput('not-json')).toBeUndefined();
    expect(parseGalleryConfigInput([])).toBeUndefined();
  });

  // [P81-G] One value this build does not know dropped the whole config, and the panel's next save wrote the defaults
  // over the stored one (a stored `masonry` came back `classic`). Now it drops alone and the rest is kept.
  it('drops an unknown or mistyped value alone and keeps the rest of the gallery config', () => {
    const parsed = parseGalleryConfigInput({
      mode: 'a-newer-mode',
      breakpoints: {
        desktop: {
          image: { adapterId: 'masonry', common: { viewportBgType: 'pattern', sectionMaxWidthUnit: 'vmin', sectionPadding: 40, sectionMaxWidth: '12' } },
          video: { adapterId: 'justified' },
        },
      },
    });
    expect(parsed).toBeDefined();
    expect(parsed!.mode).toBeUndefined();
    const image = parsed!.breakpoints!.desktop!.image!;
    expect(image.adapterId).toBe('masonry');
    expect(image.common).toEqual({ sectionPadding: 40 });
    expect(parsed!.breakpoints!.desktop!.video!.adapterId).toBe('justified');
  });

  it('drops invalid known adapter settings while preserving valid and unknown values', () => {
    const parsed = parseGalleryConfigInput({
      mode: 'per-type',
      breakpoints: {
        desktop: {
          image: {
            adapterId: 'compact-grid',
            adapterSettings: {
              gridCardWidth: 180,
              gridCardAspectRatio: 'not-a-ratio',
              gridCardMaxColumns: '3',
              gridCardMinHeight: 220,
              layoutBuilderScope: 'viewport',
              futureAdapterSetting: { preserve: true },
            },
          },
        },
      },
    });

    expect(parsed).toEqual({
      mode: 'per-type',
      breakpoints: {
        desktop: {
          image: {
            adapterId: 'compact-grid',
            adapterSettings: {
              gridCardWidth: 180,
              gridCardMinHeight: 220,
              layoutBuilderScope: 'viewport',
              futureAdapterSetting: { preserve: true },
            },
          },
        },
      },
    });
  });

  it('parses typography overrides from JSON input', () => {
    const parsed = parseTypographyOverridesInput(JSON.stringify({
      heading: {
        fontFamily: 'Merriweather',
        fontWeight: 700,
        textTransform: 'uppercase',
      },
    }));

    expect(parsed).toEqual({
      heading: {
        fontFamily: 'Merriweather',
        fontWeight: 700,
        textTransform: 'uppercase',
      },
    });
  });

  // [P81-G] One invalid value rejected every element's override; now it drops alone.
  it('drops an invalid typography value alone and keeps the rest', () => {
    expect(parseTypographyOverridesInput({
      heading: { fontWeight: '700', fontStyle: 'a-newer-style', color: '#123456' },
      cardTitle: { fontWeight: 600 },
    })).toEqual({
      heading: { color: '#123456' },
      cardTitle: { fontWeight: 600 },
    });
  });

  it('exposes a safe gallery config schema for direct validation', () => {
    const parsed = GalleryConfigSchema.safeParse({
      mode: 'unified',
      breakpoints: {
        mobile: {
          unified: {
            adapterId: 'compact-grid',
          },
        },
      },
    });

    expect(parsed.success).toBe(true);
  });

  it('exposes a safe adapter settings schema for direct validation', () => {
    const parsed = GalleryAdapterSettingsSchema.safeParse({
      gridCardAspectRatio: '5:7',
      gridCardMaxColumns: 4,
      gridCardMinHeight: 220,
      customFutureSetting: ['kept'],
    });

    expect(parsed.success).toBe(true);
    expect(parsed.success ? parsed.data : undefined).toEqual({
      gridCardAspectRatio: '5:7',
      gridCardMaxColumns: 4,
      gridCardMinHeight: 220,
      customFutureSetting: ['kept'],
    });
  });
});