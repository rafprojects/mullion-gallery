import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@/test/test-utils';
import { TemplatePickerModal } from './TemplatePickerModal';
import type { ApiClient, CampaignTemplate } from '@/services/apiClient';

const template = (id: string, name: string, source: CampaignTemplate['source']): CampaignTemplate => ({
  id,
  name,
  description: `About ${name}.`,
  source,
  editable: source === 'user',
  settings: { visibility: 'public', galleryOverrides: null, layoutTemplateId: null },
});

function renderPicker() {
  const apiClient = {
    listCampaignTemplates: vi.fn().mockResolvedValue([
      template('t1', 'Client proofing with a request form', 'builtin'),
      template('t2', 'Our event kit from last spring', 'user'),
    ]),
  } as unknown as ApiClient;
  render(<TemplatePickerModal opened onClose={vi.fn()} apiClient={apiClient} onSelect={vi.fn()} />);
}

// [P81-B] Designer, 2026-11-08 (the last colours): a template's name is what someone picks it by, so it takes the
// card's width and wraps to two lines; where it came from is a badge at the card's foot; one hover for every card.
describe('TemplatePickerModal', () => {
  it('lets a name wrap to two lines and puts its badge at the foot, under the description', async () => {
    renderPicker();
    const name = await screen.findByText('Client proofing with a request form');
    expect(name).toHaveAttribute('data-clamp');
    expect(name.getAttribute('style')).toContain('--mullion-line-clamp: 2');
    const description = screen.getByText('About Client proofing with a request form.');
    const badge = screen.getAllByText('Built-in')[0]!;
    expect(description.compareDocumentPosition(badge) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(name.compareDocumentPosition(badge) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('gives every card the same hover, with no per-card colour', async () => {
    renderPicker();
    await screen.findByText('Our event kit from last spring');
    for (const card of screen.getAllByTestId('template-picker-card')) {
      expect(card.getAttribute('style') ?? '').not.toContain('--mullion-glow-color');
    }
  });
});
