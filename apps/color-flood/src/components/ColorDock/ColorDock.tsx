import { VisuallyHidden } from '@arcade/lib-ui/components/VisuallyHidden';
import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { styled } from '@linaria/react';
import { type CSSProperties, type JSX, useEffect, useRef } from 'react';
import { SHAPE_GLYPHS } from '../../config/shapes.ts';
import { ALL_COLORS, type ColorIndex } from '../../engine/types.ts';

interface ColorDockProps {
	readonly currentColor: ColorIndex;
	readonly colors?: readonly ColorIndex[];
	readonly onSelectColor: (color: ColorIndex) => void;
	readonly disabled?: boolean;
	readonly showColorblindShapes: boolean;
	readonly gridId?: string;
}

const DockContainer = styled.section`
	display: block;
	width: 100%;
	max-width: 32rem;
	margin: 1.5rem auto 0;
`;

const DockList = styled.ul`
	display: grid;
	grid-template-columns: repeat(var(--dock-count, 6), 1fr);
	gap: 0.5rem;
	padding: 0;
	margin: 0;
	list-style: none;
`;

const ColorButton = styled.button`
	position: relative;
	display: grid;
	place-items: center;
	width: 100%;
	aspect-ratio: 1 / 1;
	min-width: 2.75rem;
	min-height: 2.75rem;
	border: 3px solid transparent;
	border-radius: 0.75rem;
	cursor: pointer;
	user-select: none;
	font-weight: 700;
	font-size: 1.25rem;
	box-shadow: 0 0.125rem 0.5rem rgba(0, 0, 0, 0.2);
	transition: transform 0.15s ease, border-color 0.15s ease, opacity 0.15s ease;

	&[data-color='0'] { --flood-color: ${themeColor('rainbow-1')}; }
	&[data-color='1'] { --flood-color: ${themeColor('rainbow-4')}; }
	&[data-color='2'] { --flood-color: ${themeColor('rainbow-3')}; }
	&[data-color='3'] { --flood-color: ${themeColor('rainbow-6')}; }
	&[data-color='4'] { --flood-color: ${themeColor('rainbow-2')}; }
	&[data-color='5'] { --flood-color: ${themeColor('rainbow-5')}; }

	&[data-color] {
		background-color: var(--flood-color);
		color: oklch(from var(--flood-color) clamp(0.12, (0.62 - l) * 100, 0.98) 0.02 h);
	}

	&:hover:not(:disabled) {
		transform: translateY(-0.125rem);
		box-shadow: 0 0.25rem 0.75rem rgba(0, 0, 0, 0.3);
	}

	&:focus-visible {
		outline: 3px solid ${themeColor('accent')};
		outline-offset: 3px;
	}

	&[data-current='true'] {
		opacity: 0.35;
		cursor: not-allowed;
		border-color: ${themeColor('container-2')};
		transform: none;
	}

	&:disabled {
		opacity: 0.3;
		cursor: not-allowed;
		transform: none;
	}

	@media (forced-colors: active) {
		background-color: ButtonFace;
		color: ButtonText;
		border: 2px solid ButtonBorder;
		box-shadow: none;

		&:hover:not(:disabled) {
			border-color: Highlight;
			box-shadow: none;
		}

		&:focus-visible {
			outline: 3px solid Highlight;
			outline-offset: 2px;
		}

		&:disabled {
			opacity: 1;
			border-color: GrayText;
			color: GrayText;
		}

		&[data-current='true'] {
			opacity: 1;
			border: 3px dashed ButtonBorder;
			color: GrayText;
		}
	}
`;

const BadgeSpan = styled.span`
	position: absolute;
	top: 0.25rem;
	right: 0.25rem;
	font-size: 0.625rem;
	line-height: 1;
	opacity: 0.75;
	font-weight: 800;

	@media (forced-colors: active) {
		opacity: 1;
	}
`;

const ShapeSymbolSpan = styled.span`
	line-height: 1;
	pointer-events: none;

	&[data-visible='false'] {
		display: none;
		opacity: 0;
	}

	@media (forced-colors: active) {
		display: inline;
		opacity: 1;
	}
`;

const COLOR_NAMES: Record<ColorIndex, string> = {
	0: 'Coral',
	1: 'Amber',
	2: 'Emerald',
	3: 'Cyan',
	4: 'Indigo',
	5: 'Magenta',
};

export function ColorDock({
	currentColor,
	colors = ALL_COLORS,
	onSelectColor,
	disabled = false,
	showColorblindShapes,
	gridId = 'color-flood-grid',
}: ColorDockProps): JSX.Element {
	const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

	// Keyboard number shortcuts (1-N)
	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			if (disabled) return;
			// Ignore if focusing text fields or inputs
			if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) {
				return;
			}

			const keyNum = Number.parseInt(e.key, 10);
			if (!Number.isNaN(keyNum) && keyNum >= 1 && keyNum <= colors.length) {
				const colorIndex = colors[keyNum - 1];
				if (colorIndex !== currentColor) {
					e.preventDefault();
					onSelectColor(colorIndex);
				}
			}
		};

		window.addEventListener('keydown', handleKeyDown);
		return () => window.removeEventListener('keydown', handleKeyDown);
	}, [currentColor, onSelectColor, disabled, colors]);

	return (
		<DockContainer aria-label="Color selector control dock">
			<DockList data-count={String(colors.length)} style={{ '--dock-count': colors.length } as CSSProperties}>
				{colors.map((color, index) => {
					const isCurrent = color === currentColor;
					const isDisabled = disabled || isCurrent;
					const keyNumber = index + 1;

					return (
						<li key={`color-btn-${color}`} style={{ listStyle: 'none' }}>
							<ColorButton
								ref={(el) => {
									buttonRefs.current[index] = el;
								}}
								type="button"
								data-color={String(color)}
								data-current={isCurrent ? 'true' : 'false'}
								disabled={isDisabled}
								aria-controls={gridId}
								aria-pressed={isCurrent}
								aria-label={`Color ${keyNumber}: ${COLOR_NAMES[color]}${isCurrent ? ' (currently active)' : ''}`}
								onClick={() => onSelectColor(color)}
							>
								<BadgeSpan aria-hidden="true">{keyNumber}</BadgeSpan>
								<ShapeSymbolSpan
									data-visible={showColorblindShapes ? 'true' : 'false'}
									aria-hidden="true"
								>
									{SHAPE_GLYPHS[color]}
								</ShapeSymbolSpan>
								{!showColorblindShapes && <VisuallyHidden>{COLOR_NAMES[color]}</VisuallyHidden>}
							</ColorButton>
						</li>
					);
				})}
			</DockList>
		</DockContainer>
	);
}
