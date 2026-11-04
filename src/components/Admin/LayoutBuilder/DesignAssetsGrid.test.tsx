import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@/test/test-utils';
import photoControl from '@/components/Galleries/Shared/PhotoControl.module.scss';
import { DesignAssetsGrid } from './DesignAssetsGrid';
import { getAssetFileType } from '@/utils/assetFileType';
import type { AssetLibraryItem } from './BuilderDockContext';

const mockItems: AssetLibraryItem[] = [
    { id: 'a1', name: 'Circle Mask', url: 'https://example.com/circle.png', isUniversal: false, tags: [], uploadedAt: '2025-01-01' },
    { id: 'a2', name: 'Star Mask', url: 'https://example.com/star.svg', isUniversal: true, tags: ['shape'], uploadedAt: '2025-01-01' },
];

describe('DesignAssetsGrid', () => {
    it('shows empty state when no items', () => {
        const { container } = render(<DesignAssetsGrid items={[]} />);

        const msg = screen.getByText(/No design assets/i);
        expect(container).toContainElement(msg);
    });

    it('renders each item image', () => {
        render(<DesignAssetsGrid items={mockItems} />);

        expect(screen.getByAltText('Circle Mask')).toBeDefined();
        expect(screen.getByAltText('Star Mask')).toBeDefined();
    });

    it('calls onSelect with item url when clicked', () => {
        const onSelect = vi.fn();
        render(<DesignAssetsGrid items={mockItems} onSelect={onSelect} />);

        // Click the img — event bubbles up to the Box div which has onClick
        fireEvent.click(screen.getByAltText('Circle Mask'));
        expect(onSelect).toHaveBeenCalledWith(mockItems[0].url);
    });

    it('renders a file-type badge derived from the URL extension', () => {
        render(<DesignAssetsGrid items={mockItems} />);

        expect(screen.getByText('PNG')).toBeDefined();
        expect(screen.getByText('SVG')).toBeDefined();
    });

    // [P81-B] One "More actions" photo control per tile (designer, 2026-11-05, §4). Three faded 16px buttons over
    // the asset were under the target size, took their ink from the image and covered a small tile's picture.
    const handlers = () => ({ onDelete: vi.fn(), onSetUniversal: vi.fn(), onSetTags: vi.fn() });
    const openMore = async (name: string) => {
        fireEvent.click(screen.getByRole('button', { name: `More actions for ${name}` }));
        return screen.findByRole('menu');
    };
    const itemsOf = (menu: HTMLElement) =>
        [...menu.querySelectorAll('[role^="menuitem"]')].map((el) => el.textContent?.trim());

    it('puts a tile\'s actions in one More actions control, drawn as a photo control', () => {
        render(<DesignAssetsGrid items={mockItems} {...handlers()} />);
        const more = screen.getAllByRole('button', { name: /^More actions for / });
        expect(more).toHaveLength(2);
        expect(more[0]!.className).toContain(photoControl.control);
        expect(screen.queryByRole('button', { name: /delete|tags|spaces/i })).toBeNull();
    });

    it('lists Edit tags, Available in all spaces as a checkable item, and Delete…', async () => {
        render(<DesignAssetsGrid items={mockItems} {...handlers()} />);
        const menu = await openMore('Circle Mask');
        expect(itemsOf(menu)).toEqual(['Edit tags', 'Available in all spaces', 'Delete…']);
        expect(within(menu).getByRole('separator')).toBeInTheDocument();
        expect(within(menu).getByRole('menuitemcheckbox', { name: 'Available in all spaces' })).toHaveAttribute('aria-checked', 'false');
    });

    it('shows a shared asset\'s item checked, and toggles it', async () => {
        const h = handlers();
        render(<DesignAssetsGrid items={mockItems} {...h} />);
        const menu = await openMore('Star Mask');
        const shared = within(menu).getByRole('menuitemcheckbox', { name: 'Available in all spaces' });
        expect(shared).toHaveAttribute('aria-checked', 'true');
        fireEvent.click(shared);
        expect(h.onSetUniversal).toHaveBeenCalledWith('a2', false);
    });

    it('hands Delete… to onDelete, which asks first', async () => {
        const h = handlers();
        render(<DesignAssetsGrid items={mockItems} {...h} />);
        const menu = await openMore('Circle Mask');
        fireEvent.click(within(menu).getByRole('menuitem', { name: 'Delete…' }));
        expect(h.onDelete).toHaveBeenCalledWith('a1');
    });

    it('edits tags in a dialog of their own', async () => {
        render(<DesignAssetsGrid items={mockItems} {...handlers()} />);
        const menu = await openMore('Star Mask');
        fireEvent.click(within(menu).getByRole('menuitem', { name: 'Edit tags' }));
        const dialog = await screen.findByRole('dialog', { name: 'Tags for Star Mask' });
        expect(within(dialog).getByText('shape')).toBeInTheDocument();
    });

    it('shows that an asset is in all spaces as a badge, which is not a control', () => {
        render(<DesignAssetsGrid items={mockItems} {...handlers()} />);
        const badges = screen.getAllByRole('img', { name: 'Available in all spaces' });
        expect(badges).toHaveLength(1);
        expect(badges[0]!.closest('[data-asset-id]')).toHaveAttribute('data-asset-id', 'a2');
        expect(badges[0]).not.toHaveAttribute('tabindex');
    });

    it('offers no control when it has no actions', () => {
        render(<DesignAssetsGrid items={mockItems} />);
        expect(screen.queryByRole('button', { name: /More actions/ })).toBeNull();
    });

    it('does not start a drag from its More actions control', () => {
        render(<DesignAssetsGrid items={mockItems} {...handlers()} />);
        const more = screen.getByRole('button', { name: 'More actions for Circle Mask' });
        const tile = more.closest('[data-asset-id]')!;
        const setData = vi.fn();
        fireEvent.pointerDown(more);
        fireEvent.dragStart(tile, { dataTransfer: { setData, effectAllowed: undefined } });
        expect(setData).not.toHaveBeenCalled();
        fireEvent.pointerUp(more);
        fireEvent.pointerDown(tile);
        fireEvent.dragStart(tile, { dataTransfer: { setData, effectAllowed: undefined } });
        expect(setData).toHaveBeenCalled();
    });
});

describe('getAssetFileType', () => {
    it('maps common extensions to short labels', () => {
        expect(getAssetFileType('https://x.com/a.png')).toBe('PNG');
        expect(getAssetFileType('https://x.com/a.JPEG')).toBe('JPG');
        expect(getAssetFileType('https://x.com/a.svg?v=2')).toBe('SVG');
        expect(getAssetFileType('https://x.com/a.webp#frag')).toBe('WEBP');
    });

    it('falls back gracefully for unknown / missing extensions', () => {
        expect(getAssetFileType('https://x.com/noext')).toBe('IMG');
        expect(getAssetFileType('https://x.com/a.heic')).toBe('HEIC');
    });

    // [P81-B] The builder's frame batch: the tiles' edges take our roles, not Mantine's.
    it('uses no Mantine colour, active or not', () => {
        const { container } = render(<DesignAssetsGrid items={mockItems} activeUrl={mockItems[0].url} />);
        // The elements' own styles: the test wrapper's Mantine provider writes a <style> of its own.
        const styles = [...container.querySelectorAll('[style]')].map((el) => el.getAttribute('style')).join(';');
        expect(styles).toContain('--mullion-color-primary-stroke');
        expect(styles).not.toContain('--mantine');
    });
});
