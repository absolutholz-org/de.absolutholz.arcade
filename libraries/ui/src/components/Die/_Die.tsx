import { getLcrFace, getLcrFaceName } from '@arcade/lib-dice';
import type { KeyboardEvent, MouseEvent, ReactElement } from 'react';
import { DIE_FACES, type DieFaceValue, FACE_PIP_SLOTS } from './_Die.constants';
import * as S from './_Die.styles';
import type { DieProps } from './_Die.types';

const GRID_SLOTS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export function Die({
	state,
	variant = 'standard',
	index,
	tumbleIndex,
	onToggleHold,
	isRolling,
	isSelectable = true,
	className,
}: DieProps): ReactElement {
	const activeRolling = isRolling ?? state.isRolling;
	const tumbleVariant = ((((tumbleIndex ?? index ?? 0) % 6) + 6) % 6).toString();
	const dieNumber = typeof index === 'number' ? index + 1 : undefined;
	const isLcr = variant === 'lcr';

	// Clamp or fallback to face 1 if value is outside 1..6
	const faceValue = (state.value >= 1 && state.value <= 6 ? state.value : 1) as DieFaceValue;
	const faceLabel = isLcr ? getLcrFaceName(faceValue) : `${state.value}`;

	const label = [
		dieNumber !== undefined ? `Die ${dieNumber}: ` : 'Die: ',
		faceLabel,
		state.isHeld ? ', held' : '',
	].join('');

	const handleClick = (event: MouseEvent<HTMLButtonElement>): void => {
		if (!isSelectable) return;
		event.preventDefault();
		onToggleHold?.(state.id);
	};

	const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>): void => {
		if (!isSelectable) return;
		if (event.key === ' ' || event.key === 'Enter') {
			event.preventDefault();
			onToggleHold?.(state.id);
		}
	};

	const content = (
		<>
			<S.Cube
				data-face={faceValue.toString()}
				data-rolling={activeRolling ? 'true' : 'false'}
				data-tumble={tumbleVariant}
			>
				{DIE_FACES.map((face) => {
					if (isLcr) {
						const lcrFace = getLcrFace(face);
						return (
							<S.Face key={face} data-face-idx={face.toString()} data-variant="lcr">
								{lcrFace === 'dot' ? (
									<S.LcrDot data-lcr-face="dot" aria-hidden="true" />
								) : (
									<S.LcrGlyph data-lcr-face={lcrFace} aria-hidden="true">
										{lcrFace}
									</S.LcrGlyph>
								)}
							</S.Face>
						);
					}
					const activeSlots = FACE_PIP_SLOTS[face];
					return (
						<S.Face key={face} data-face-idx={face.toString()}>
							{GRID_SLOTS.map((slot) => (
								<span key={slot} data-pip={activeSlots.includes(slot) ? 'true' : 'false'} />
							))}
						</S.Face>
					);
				})}
			</S.Cube>
			{state.isHeld ? <S.HeldBadge aria-hidden="true">🔒 Held</S.HeldBadge> : null}
		</>
	);

	if (!isSelectable) {
		return (
			<S.DieWrapper
				as="div"
				className={className}
				data-selectable="false"
				data-variant={variant}
				data-held={state.isHeld ? 'true' : 'false'}
				data-rolling={activeRolling ? 'true' : 'false'}
				data-tumble={tumbleVariant}
				aria-label={label}
				role="img"
			>
				{content}
			</S.DieWrapper>
		);
	}

	return (
		<S.DieWrapper
			type="button"
			className={className}
			data-selectable="true"
			data-variant={variant}
			data-held={state.isHeld ? 'true' : 'false'}
			data-rolling={activeRolling ? 'true' : 'false'}
			data-tumble={tumbleVariant}
			aria-pressed={state.isHeld}
			aria-label={label}
			onClick={handleClick}
			onKeyDown={handleKeyDown}
		>
			{content}
		</S.DieWrapper>
	);
}
