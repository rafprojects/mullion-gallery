import { describe, expect, it } from 'vitest';
import { inUnit, readInherited } from './typographyFields';

function computed(overrides: Partial<Record<keyof CSSStyleDeclaration, string>>): CSSStyleDeclaration {
  return {
    fontFamily: '"Inter", sans-serif', fontSize: '16px', fontWeight: '400', fontStyle: 'normal',
    textTransform: 'none', textDecorationLine: 'none', lineHeight: '22.4px', letterSpacing: 'normal',
    wordSpacing: '0px', color: 'rgb(1, 2, 3)',
    ...overrides,
  } as unknown as CSSStyleDeclaration;
}

const sized = (fontSize: string) => ({ fontSize }) as CSSStyleDeclaration;

// [P81-B] Designer, 2026-11-03: a placeholder is a value the field could take. "normal" is no number, and the
// spacing it stands for is 0, which Word Spacing already showed; Letter Spacing read "normal · theme".
describe('readInherited', () => {
  it('reads an inherited normal letter spacing as 0', () => {
    expect(readInherited(computed({ letterSpacing: 'normal' })).letterSpacing).toBe(0);
  });

  it('keeps a measured letter spacing in px, with the sizes its units are measured against', () => {
    const read = readInherited(computed({ fontSize: '12px', letterSpacing: '0.24px' }), sized('16px'), sized('18px'));
    expect(read).toMatchObject({ fontSize: 12, letterSpacing: 0.24, parentFontSize: 16, rootFontSize: 18 });
  });

  it('reads a line height as the ratio the field takes', () => {
    expect(readInherited(computed({ lineHeight: '22.4px' })).lineHeight).toBe('1.4');
  });
});

// [P81-B] Designer, 2026-11-03 (`designer-answers-typography-third-2026-11-03.md`): a placeholder shows the
// inherited value in the unit the field's slot shows, and without the unit, since the slot already says it.
describe('inUnit', () => {
  it('gives the badges\' 0.24px at 12px as 0.02 in em, the brand brief\'s value', () => {
    expect(inUnit(0.24, 'em', { em: 12, rem: 16 })).toBe('0.02');
    expect(inUnit(0.24, 'px', { em: 12, rem: 16 })).toBe('0.24');
  });

  it('measures em and % against the em basis and rem against the root', () => {
    const basis = { em: 16, rem: 20 };
    expect(inUnit(22, 'px', basis)).toBe('22');
    expect(inUnit(22, 'em', basis)).toBe('1.375');
    expect(inUnit(22, '%', basis)).toBe('137.5');
    expect(inUnit(22, 'rem', basis)).toBe('1.1');
  });

  it('gives a bare 0 in any unit, and nothing for a length it cannot measure', () => {
    expect(inUnit(0, 'em', { em: 12, rem: 16 })).toBe('0');
    expect(inUnit(-0.0001, 'px', { em: 12, rem: 16 })).toBe('0');
    expect(inUnit(Number.NaN, 'px', { em: 12, rem: 16 })).toBeUndefined();
    expect(inUnit(12, 'em', { em: 0, rem: 16 })).toBeUndefined();
    expect(inUnit(12, 'vw', { em: 12, rem: 16 })).toBeUndefined();
  });
});
