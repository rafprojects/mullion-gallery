/**
 * The builder's history rows (P81-B), shared by the header's dropdown and the history panel. The current row takes
 * the select list's selected treatment, the rail and `primary-text`, never a filled ground (designer, 2026-11-03).
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@/test/test-utils';
import '@testing-library/jest-dom/vitest';
import { HistoryList } from './HistoryList';
import type { HistoryEntry } from './BuilderHistoryDropdown';

const ENTRIES: HistoryEntry[] = [
  { id: 'h1', label: 'Add layer', timestamp: 1_000 },
  { id: 'h2', label: 'Rename template', timestamp: 2_000 },
  { id: 'h3', label: 'Move layer', timestamp: 3_000 },
];

function renderList(currentIndex: number, onJump = vi.fn()) {
  render(<HistoryList entries={ENTRIES} currentIndex={currentIndex} isTrimmed={false} onJump={onJump} testIdPrefix="row" />);
  return onJump;
}

const row = (id: string) => screen.getByTestId(`row-${id}`);

describe('HistoryList (P81-B)', () => {
  it('lists the newest entry first and the initial state last', () => {
    renderList(2);
    const names = screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'));
    expect(names).toEqual(['Jump to: Move layer', 'Jump to: Rename template', 'Jump to: Add layer', 'Jump to initial state']);
  });

  it('reports the current entry as the current step, and no other', () => {
    renderList(1);
    expect(row('1')).toHaveAttribute('aria-current', 'step');
    for (const id of ['0', '2', 'initial']) expect(row(id), id).not.toHaveAttribute('aria-current');
  });

  it('reports the initial state as current when every change is undone', () => {
    renderList(-1);
    expect(row('initial')).toHaveAttribute('aria-current', 'step');
    expect(row('0')).not.toHaveAttribute('aria-current');
  });

  it('marks no row with a filled ground or by fading it', () => {
    renderList(1);
    for (const id of ['0', '1', '2', 'initial']) {
      expect(row(id).style.background, id).toBe('');
      expect(row(id).style.backgroundColor, id).toBe('');
      expect(row(id).style.opacity, id).toBe('');
    }
  });

  it('draws an undone entry\'s label in the muted ink, and a live one in the text ink', () => {
    renderList(0);
    expect(screen.getByText('Move layer')).toHaveAttribute('data-mullion-tone', 'muted');
    expect(screen.getByText('Add layer')).not.toHaveAttribute('data-mullion-tone', 'muted');
  });

  it('draws the initial state without a bin, since the row clears nothing', () => {
    renderList(2);
    expect(row('initial').querySelector('svg')).toBeNull();
    expect(row('initial')).toHaveAccessibleName('Jump to initial state');
  });

  it('jumps to the row\'s entry when pressed', () => {
    const onJump = renderList(2);
    fireEvent.click(row('0'));
    fireEvent.click(row('initial'));
    expect(onJump.mock.calls).toEqual([[0], [-1]]);
  });
});
