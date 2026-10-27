import { describe, expect, it } from 'vitest';
import { resolveSettingsPanelTransition } from './settingsPanelTransition';

// P57-A: maps the `settingsPanelAnimation` setting to the drawer's transition (P81-A: the framework's kinds).
describe('resolveSettingsPanelTransition', () => {
  it('maps slide-left to the drawer slide at 200ms', () => {
    expect(resolveSettingsPanelTransition('slide-left')).toEqual({ transition: 'slide', duration: 200 });
  });

  it('maps fade to the fade transition', () => {
    expect(resolveSettingsPanelTransition('fade')).toEqual({ transition: 'fade', duration: 200 });
  });

  it('maps scale to the scale out of the admin menu corner', () => {
    expect(resolveSettingsPanelTransition('scale')).toEqual({ transition: 'scale-corner', duration: 200 });
  });

  it('maps none to a zero-duration transition (instant, no flash)', () => {
    expect(resolveSettingsPanelTransition('none')).toEqual({ transition: 'fade', duration: 0 });
  });

  it('falls back to the slide for unknown or undefined values', () => {
    expect(resolveSettingsPanelTransition(undefined)).toEqual({ transition: 'slide', duration: 200 });
    expect(resolveSettingsPanelTransition('bogus')).toEqual({ transition: 'slide', duration: 200 });
  });
});
