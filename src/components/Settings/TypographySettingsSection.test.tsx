import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@/test/test-utils';
import type { ApiClient } from '@/services/apiClient';
import { TypographySettingsSection } from './TypographySettingsSection';

vi.mock('@/components/Admin/FontLibraryManager', () => ({ FontLibraryManager: () => null }));

const props = {
  apiClient: {} as ApiClient,
  customFonts: [],
  onFontsChange: vi.fn(),
  themeId: 'default-dark',
  texts: { galleryTitle: 'Harbour Gallery' },
};

// [P81-B] Designer, 2026-11-03 (`designer-answers-auth-settings-typography-2026-11-03.md`, section 3): the
// resets are neutral (rule 22) and sit in rows that already exist, a closed element says how much it sets,
// and an open element starts with a specimen of its current style.
describe('TypographySettingsSection', () => {
  it('says how many fields an element sets, with a Reset in its header row only while it sets any', () => {
    const onOverrideChange = vi.fn();
    render(
      <TypographySettingsSection
        {...props}
        typographyOverrides={{ viewerTitle: { fontSize: '28px', fontWeight: 700, color: '#ffffff' } }}
        onResetAll={vi.fn()}
        onOverrideChange={onOverrideChange}
      />,
    );
    expect(screen.getByRole('button', { name: /^Viewer Title/ })).toHaveTextContent(/Viewer Title\s*3 set/);
    const reset = screen.getByRole('button', { name: 'Reset Viewer Title' });
    expect(reset).not.toHaveAttribute('data-mullion-tone', 'danger');
    expect(screen.queryByRole('button', { name: 'Reset Card Title' })).toBeNull();
    fireEvent.click(reset);
    expect(onOverrideChange).toHaveBeenCalledWith('viewerTitle', {});
  });

  it('offers Reset all in the Element Overrides row only while anything is set', () => {
    const onResetAll = vi.fn();
    const { rerender } = render(
      <TypographySettingsSection {...props} typographyOverrides={{}} onResetAll={onResetAll} onOverrideChange={vi.fn()} />,
    );
    expect(screen.getByText('Element Overrides')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /reset all/i })).toBeNull();

    rerender(
      <TypographySettingsSection {...props} typographyOverrides={{ cardTitle: { color: '#ff0000' } }} onResetAll={onResetAll} onOverrideChange={vi.fn()} />,
    );
    const resetAll = screen.getByRole('button', { name: 'Reset all' });
    expect(resetAll).not.toHaveAttribute('data-mullion-tone', 'danger');
    fireEvent.click(resetAll);
    expect(onResetAll).toHaveBeenCalledOnce();
  });

  it('opens an element on a specimen in its current style, with the site text where Settings knows it', async () => {
    render(
      <TypographySettingsSection
        {...props}
        typographyOverrides={{ viewerTitle: { color: 'rgb(255, 0, 0)' } }}
        onResetAll={vi.fn()}
        onOverrideChange={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /^Viewer Title/ }));
    const specimen = (await screen.findAllByText('Harbour Gallery', {}, { timeout: 2000 }))[0]!;
    expect(specimen.closest('[aria-hidden="true"]'), 'a preview only, so assistive tech skips it').not.toBeNull();
    expect(getComputedStyle(specimen).color).toBe('rgb(255, 0, 0)');
  });

  // [P81-B] Designer, 2026-11-03: a colour override never applies where a rule fixes the ground, and the panel
  // says so under the Color it does not apply to.
  it('says under Media Caption\'s Color that the lightbox keeps white on black', async () => {
    render(<TypographySettingsSection {...props} typographyOverrides={{}} onResetAll={vi.fn()} onOverrideChange={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /^Media Caption/ }));
    expect(await screen.findByText('Not applied in the lightbox, which keeps white on black.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Card Title/ }));
    await waitFor(() => expect(screen.queryByText('Not applied in the lightbox, which keeps white on black.')).toBeNull());
  });
});

