import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@/test/test-utils';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom/vitest';
import { UnitScrubField } from './UnitScrubField';
import { CSS_WIDTH_UNITS, CSS_HEIGHT_UNITS, CSS_SPACING_UNITS } from '@mullion/shared-utils';

describe('UnitScrubField', () => {
	it('renders label and value', () => {
		render(
			<UnitScrubField
				label="Max Width"
				value={1200}
				unit="px"
				onValueChange={() => { }}
				onUnitChange={() => { }}
				allowedUnits={CSS_WIDTH_UNITS}
			/>,
		);
		expect(screen.getByLabelText('Max Width')).toHaveValue('1200');
	});

	it('renders an empty value as a blank field', () => {
		render(
			<UnitScrubField
				label="Font Size"
				value=""
				unit="px"
				onValueChange={() => { }}
				onUnitChange={() => { }}
				allowedUnits={CSS_SPACING_UNITS}
			/>,
		);
		expect(screen.getByLabelText('Font Size')).toHaveValue('');
	});

	it('renders unit dropdown when multiple units available', () => {
		render(
			<UnitScrubField
				value={100}
				unit="px"
				onValueChange={() => { }}
				onUnitChange={() => { }}
				allowedUnits={CSS_WIDTH_UNITS}
			/>,
		);
		const unitSelect = screen.getByRole('combobox', { name: 'Unit' });
		expect(unitSelect).toBeInTheDocument();
		expect(unitSelect).toHaveTextContent('px');
	});

	it('hides unit selector when only one unit is allowed', () => {
		render(
			<UnitScrubField
				value={16}
				unit="px"
				onValueChange={() => { }}
				onUnitChange={() => { }}
				allowedUnits={['px']}
			/>,
		);
		expect(screen.queryByRole('combobox', { name: 'Unit' })).not.toBeInTheDocument();
	});

	it('calls onUnitChange when a different unit is selected', async () => {
		const user = userEvent.setup();
		const onUnitChange = vi.fn();
		const onValueChange = vi.fn();
		render(
			<UnitScrubField
				value={50}
				unit="px"
				onValueChange={onValueChange}
				onUnitChange={onUnitChange}
				allowedUnits={CSS_SPACING_UNITS}
			/>,
		);
		const unitSelect = screen.getByRole('combobox', { name: 'Unit' });
		await user.click(unitSelect);
		await screen.findByRole('listbox');
		await user.click(screen.getByRole('option', { name: 'em' }));
		expect(onUnitChange).toHaveBeenCalledWith('em', 50);
	});

	it('clamps value when switching to a unit with lower max', async () => {
		const user = userEvent.setup();
		const onValueChange = vi.fn();
		const onUnitChange = vi.fn();
		render(
			<UnitScrubField
				value={3000}
				unit="px"
				onValueChange={onValueChange}
				onUnitChange={onUnitChange}
				allowedUnits={CSS_WIDTH_UNITS}
				max={5000}
			/>,
		);
		const unitSelect = screen.getByRole('combobox', { name: 'Unit' });
		await user.click(unitSelect);
		await screen.findByRole('listbox');
		await user.click(screen.getByRole('option', { name: 'vw' }));
		expect(onValueChange).toHaveBeenCalledWith(100);
		expect(onUnitChange).toHaveBeenCalledWith('vw', 100);
	});

	it('does not clamp when value already fits new unit range', async () => {
		const user = userEvent.setup();
		const onValueChange = vi.fn();
		const onUnitChange = vi.fn();
		render(
			<UnitScrubField
				value={50}
				unit="px"
				onValueChange={onValueChange}
				onUnitChange={onUnitChange}
				allowedUnits={CSS_WIDTH_UNITS}
			/>,
		);
		const unitSelect = screen.getByRole('combobox', { name: 'Unit' });
		await user.click(unitSelect);
		await screen.findByRole('listbox');
		await user.click(screen.getByRole('option', { name: '%' }));
		expect(onValueChange).not.toHaveBeenCalled();
		expect(onUnitChange).toHaveBeenCalledWith('%', 50);
	});

	it('does not clamp an empty value on unit switch', async () => {
		const user = userEvent.setup();
		const onValueChange = vi.fn();
		const onUnitChange = vi.fn();
		render(
			<UnitScrubField
				value=""
				unit="px"
				onValueChange={onValueChange}
				onUnitChange={onUnitChange}
				allowedUnits={CSS_WIDTH_UNITS}
			/>,
		);
		const unitSelect = screen.getByRole('combobox', { name: 'Unit' });
		await user.click(unitSelect);
		await screen.findByRole('listbox');
		await user.click(screen.getByRole('option', { name: 'vw' }));
		expect(onValueChange).not.toHaveBeenCalled();
		expect(onUnitChange).toHaveBeenCalledWith('vw', '');
	});

	it('renders all height units in dropdown', async () => {
		const user = userEvent.setup();
		render(
			<UnitScrubField
				value={80}
				unit="vh"
				onValueChange={() => { }}
				onUnitChange={() => { }}
				allowedUnits={CSS_HEIGHT_UNITS}
			/>,
		);
		const unitSelect = screen.getByRole('combobox', { name: 'Unit' });
		expect(unitSelect).toHaveTextContent('vh');
		await user.click(unitSelect);
		await screen.findByRole('listbox');
		for (const u of CSS_HEIGHT_UNITS) {
			expect(screen.getByRole('option', { name: u })).toBeInTheDocument();
		}
	});

	// [P81-B] Designer, 2026-11-03: within a panel every number label drags or none does, and the Settings sections
	// other than Typography drag on none, so the drag is asked for rather than given to every labelled field.
	it('drags only when asked to, and needs a label to drag', () => {
		const { container, unmount } = render(
			<UnitScrubField label="Blur" value={10} unit="px" onValueChange={() => { }} onUnitChange={() => { }} allowedUnits={['px', 'em']} />,
		);
		expect(screen.getByText('Blur').closest('.mullion-field-label-scrub'), 'not asked').toBeNull();
		unmount();
		const { unmount: unmount2 } = render(
			<UnitScrubField label="Blur" value={10} unit="px" scrubbable onValueChange={() => { }} onUnitChange={() => { }} allowedUnits={['px', 'em']} />,
		);
		expect(screen.getByText('Blur').closest('.mullion-field-label-scrub')).not.toBeNull();
		unmount2();
		render(<UnitScrubField value={10} unit="px" scrubbable onValueChange={() => { }} onUnitChange={() => { }} allowedUnits={['px', 'em']} />);
		expect(container.ownerDocument.querySelector('.mullion-field-label-scrub')).toBeNull();
	});
});
