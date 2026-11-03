import { describe, expect, it } from 'vitest';
import { readInherited } from './typographyFields';

function computed(overrides: Partial<Record<keyof CSSStyleDeclaration, string>>): CSSStyleDeclaration {
  return {
    fontFamily: '"Inter", sans-serif', fontSize: '16px', fontWeight: '400', fontStyle: 'normal',
    textTransform: 'none', textDecorationLine: 'none', lineHeight: '22.4px', letterSpacing: 'normal',
    wordSpacing: '0px', color: 'rgb(1, 2, 3)',
    ...overrides,
  } as unknown as CSSStyleDeclaration;
}

// [P81-B] Designer, 2026-11-03: a placeholder is a value the field could take. "normal" is no number, and the
// spacing it stands for is 0, which Word Spacing already showed; Letter Spacing read "normal · theme".
describe('readInherited', () => {
  it('reads an inherited normal letter spacing as 0', () => {
    expect(readInherited(computed({ letterSpacing: 'normal' })).letterSpacing).toBe('0');
  });

  it('keeps a measured letter spacing as a length', () => {
    expect(readInherited(computed({ letterSpacing: '0.24px' })).letterSpacing).toBe('0.24px');
  });

  it('reads a line height as the ratio the field takes', () => {
    expect(readInherited(computed({ lineHeight: '22.4px' })).lineHeight).toBe('1.4');
  });
});
