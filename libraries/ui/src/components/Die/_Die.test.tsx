import type { DieState } from '@arcade/lib-dice';
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render } from '../../test-utils';
import { Die } from '.';

function createMockDie(overrides: Partial<DieState> = {}): DieState {
	return {
		id: 'die-1',
		sides: 6,
		value: 4,
		isHeld: false,
		isRolling: false,
		...overrides,
	};
}

describe('Die', () => {
	it('renders accessible button with aria-pressed false for unheld die', () => {
		const state = createMockDie({ value: 3, isHeld: false });
		const { container, unmount } = render(<Die state={state} index={0} />);

		const button = container.querySelector('button');
		expect(button).not.toBeNull();
		expect(button?.getAttribute('aria-pressed')).toBe('false');
		expect(button?.getAttribute('aria-label')).toBe('Die 1: 3');
		expect(button?.getAttribute('data-held')).toBe('false');

		// Lock indicator should not be rendered when not held
		expect(container.textContent).not.toContain('Held');

		unmount();
	});

	it('renders with aria-pressed true and visible lock badge when held', () => {
		const state = createMockDie({ value: 5, isHeld: true });
		const { container, unmount } = render(<Die state={state} index={2} />);

		const button = container.querySelector('button');
		expect(button?.getAttribute('aria-pressed')).toBe('true');
		expect(button?.getAttribute('aria-label')).toBe('Die 3: 5, held');
		expect(button?.getAttribute('data-held')).toBe('true');
		expect(container.textContent).toContain('Held');

		unmount();
	});

	it('triggers onToggleHold on click', () => {
		const handleToggle = vi.fn();
		const state = createMockDie({ id: 'die-abc', value: 6 });
		const { container, unmount } = render(<Die state={state} onToggleHold={handleToggle} />);

		const button = container.querySelector('button');
		expect(button).not.toBeNull();

		act(() => {
			button?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
		});

		expect(handleToggle).toHaveBeenCalledWith('die-abc');
		unmount();
	});

	it('triggers onToggleHold on Enter and Space keydown events', () => {
		const handleToggle = vi.fn();
		const state = createMockDie({ id: 'die-xyz', value: 2 });
		const { container, unmount } = render(<Die state={state} onToggleHold={handleToggle} />);

		const button = container.querySelector('button');
		expect(button).not.toBeNull();

		act(() => {
			button?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
		});
		expect(handleToggle).toHaveBeenCalledTimes(1);
		expect(handleToggle).toHaveBeenCalledWith('die-xyz');

		act(() => {
			button?.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
		});
		expect(handleToggle).toHaveBeenCalledTimes(2);
		expect(handleToggle).toHaveBeenLastCalledWith('die-xyz');

		// Irrelevant keys should not trigger onToggleHold
		act(() => {
			button?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
		});
		expect(handleToggle).toHaveBeenCalledTimes(2);

		unmount();
	});

	it('reflects rolling state on the 3D cube', () => {
		const state = createMockDie({ value: 1, isRolling: true });
		const { container, unmount } = render(<Die state={state} isRolling={true} />);

		const cube = container.querySelector('[data-face="1"]');
		expect(cube).not.toBeNull();
		expect(cube?.getAttribute('data-rolling')).toBe('true');

		unmount();
	});

	it('renders as non-interactive role="img" when isSelectable is false', () => {
		const state = createMockDie({ value: 4 });
		const handleToggle = vi.fn();
		const { container, unmount } = render(<Die state={state} isSelectable={false} onToggleHold={handleToggle} />);

		const button = container.querySelector('button');
		expect(button).toBeNull();

		const wrapper = container.querySelector('[data-selectable="false"]');
		expect(wrapper).not.toBeNull();
		expect(wrapper?.tagName).toBe('DIV');
		expect(wrapper?.getAttribute('role')).toBe('img');
		expect(wrapper?.getAttribute('aria-label')).toBe('Die: 4');

		act(() => {
			wrapper?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
		});
		expect(handleToggle).not.toHaveBeenCalled();

		unmount();
	});

	it('renders LCR faces with accessible names and glyphs when variant is lcr', () => {
		const leftDie = createMockDie({ value: 4 });
		const dotDie = createMockDie({ value: 2 });
		const { container: leftContainer, unmount: unmountLeft } = render(
			<Die state={leftDie} variant="lcr" index={0} />,
		);
		const leftBtn = leftContainer.querySelector('button');
		expect(leftBtn?.getAttribute('aria-label')).toBe('Die 1: Left');
		expect(leftBtn?.getAttribute('data-variant')).toBe('lcr');
		expect(leftContainer.querySelector('[data-lcr-face="L"]')?.textContent).toBe('L');
		expect(leftContainer.querySelector('[data-lcr-face="C"]')?.textContent).toBe('C');
		expect(leftContainer.querySelector('[data-lcr-face="R"]')?.textContent).toBe('R');
		expect(leftContainer.querySelectorAll('[data-lcr-face="dot"]')).toHaveLength(3);
		unmountLeft();

		const { container: dotContainer, unmount: unmountDot } = render(<Die state={dotDie} variant="lcr" index={1} />);
		expect(dotContainer.querySelector('button')?.getAttribute('aria-label')).toBe('Die 2: Dot');
		unmountDot();
	});
});
