/**
 * A campaign's company, built from what the server sends: its slug and its name.
 *
 * [P81-B] It has no logo, since the product has nowhere to set one, and one colour hashed from the slug. It used to be
 * looked up in the development mock data, which gave real companies the mock's emoji logos (found on the dev site).
 */
import type { Company } from '@/types';

const titleCase = (value: string) =>
  value.split(/[-_\s]+/).filter(Boolean).map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');

const stringToColor = (value: string) => {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) hash = value.charCodeAt(i) + ((hash << 5) - hash);
  return `hsl(${Math.abs(hash) % 360}, 60%, 45%)`;
};

export function buildCompany(companyId: string, companyName?: string): Company {
  // [P81-B] No company is no company: no name, no colour, nothing for a badge or a brand edge to draw (designer,
  // 2026-11-08). It used to be one called "Unknown", with a colour of its own.
  if (!companyId) return { id: '', name: '', logo: '', brandColor: '' };
  const key = companyId.toLowerCase();
  return { id: key, name: companyName?.trim() || titleCase(companyId), logo: '', brandColor: stringToColor(key) };
}
