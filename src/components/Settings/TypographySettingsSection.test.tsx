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
    expect(screen.getByRole('button', { name: /^Gallery Title/ })).toHaveAccessibleName(/^Gallery Title ?, 3 set$/); // P81-I, I2
    const reset = screen.getByRole('button', { name: 'Reset Gallery Title' });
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
    fireEvent.click(screen.getByRole('button', { name: /^Gallery Title/ }));
    const specimen = (await screen.findAllByText('Harbour Gallery', {}, { timeout: 2000 }))[0]!;
    expect(specimen.closest('[aria-hidden="true"]'), 'a preview only, so assistive tech skips it').not.toBeNull();
    expect(getComputedStyle(specimen).color).toBe('rgb(255, 0, 0)');
  });

  // [P81-B] Designer, 2026-11-03: a colour override never applies where a rule fixes the ground, and the panel
  // says so under the Color it does not apply to.
  // [P81-B] Designer, 2026-11-03: "Viewer Title" names a different screen from the one it styles, the gallery's
  // heading, so the labels say Gallery; the saved keys stay, so no stored value moves.
  it('names the gallery heading\'s elements Gallery Title and Gallery Subtitle', () => {
    render(<TypographySettingsSection {...props} typographyOverrides={{}} onResetAll={vi.fn()} onOverrideChange={vi.fn()} />);
    expect(screen.getByRole('button', { name: /^Gallery Title/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Gallery Subtitle/ })).toBeInTheDocument();
    expect(screen.queryByText(/Viewer (Title|Subtitle)/)).toBeNull();
  });

  // [P81-B] Designer, 2026-11-03: the badges keep the ink computed for their own fill, and say so under Color.
  it('says under each badge\'s Color that the badge keeps its own color', async () => {
    render(<TypographySettingsSection {...props} typographyOverrides={{}} onResetAll={vi.fn()} onOverrideChange={vi.fn()} />);
    for (const name of [/^Card Company Name/, /^Access Badge Text/]) {
      fireEvent.click(screen.getByRole('button', { name }));
      expect(await screen.findByText('Not applied on the badge\'s own color.')).toBeTruthy();
      // P81-I, I3: and the Color field says it, as its description.
      expect(screen.getByRole('textbox', { name: /^Color/ })).toHaveAccessibleDescription('Not applied on the badge\'s own color.');
      fireEvent.click(screen.getByRole('button', { name }));
      await waitFor(() => expect(screen.queryByText('Not applied on the badge\'s own color.')).toBeNull());
    }
  });

  it('says under Media Caption\'s Color that the lightbox keeps white on black', async () => {
    render(<TypographySettingsSection {...props} typographyOverrides={{}} onResetAll={vi.fn()} onOverrideChange={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /^Media Caption/ }));
    expect(await screen.findByText('Not applied in the lightbox, which keeps white on black.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Card Title/ }));
    await waitFor(() => expect(screen.queryByText('Not applied in the lightbox, which keeps white on black.')).toBeNull());
  });
});

