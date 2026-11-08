/**
 * [P81-B] Found on the dev site (2026-11-08): a campaign's company was looked up in the development mock data, so a
 * real company whose slug matched a mock one ("nike", "apple") took the mock's emoji logo and colour, every other
 * company the label emoji, and the name the server sends was never read.
 */
import { describe, it, expect } from 'vitest';
import { buildCompany } from './company';

describe('buildCompany', () => {
  it('takes the server\'s name, with no logo of its own', () => {
    expect(buildCompany('nike', 'Nike Running Club')).toMatchObject({ id: 'nike', name: 'Nike Running Club', logo: '' });
  });

  it('falls back to the slug in title case', () => {
    expect(buildCompany('harbour-lights')).toMatchObject({ name: 'Harbour Lights', logo: '' });
  });

  // [P81-B] Designer, 2026-11-08: no company is no company, not one called "Unknown" with a colour of its own.
  it('builds no name and no colour for a campaign with no company', () => {
    expect(buildCompany('')).toEqual({ id: '', name: '', logo: '', brandColor: '' });
  });

  it('gives each company one colour of its own, the same every time', () => {
    expect(buildCompany('apple').brandColor).toBe(buildCompany('Apple').brandColor);
    expect(buildCompany('apple').brandColor).not.toBe(buildCompany('pear').brandColor);
  });
});
