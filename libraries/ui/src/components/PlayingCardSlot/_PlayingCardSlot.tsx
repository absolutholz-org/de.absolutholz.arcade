import type { ReactElement } from 'react';
import { PLAYING_CARD_SLOT_SUIT_PATHS } from './_PlayingCardSlot.constants';
import * as S from './_PlayingCardSlot.styles';
import type { PlayingCardSlotProps } from './_PlayingCardSlot.types';

export function PlayingCardSlot({
	ariaLabel,
	as = 'button',
	suitWatermark,
	label,
	highlighted = false,
	disabled = false,
	children,
	id,
	className,
	tabIndex,
	onClick,
	onKeyDown,
	onPointerDown,
	onPointerUp,
	onFocus,
	onBlur,
}: PlayingCardSlotProps): ReactElement {
	const suitPath = suitWatermark ? PLAYING_CARD_SLOT_SUIT_PATHS[suitWatermark] : undefined;

	const content =
		children ??
		(suitPath ? (
			<svg data-slot="watermark" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
				<path d={suitPath} />
			</svg>
		) : label ? (
			<span data-slot="label" aria-hidden="true">
				{label}
			</span>
		) : null);

	if (as === 'div') {
		return (
			<S.PlayingCardSlot
				as="div"
				id={id}
				className={className}
				role="img"
				aria-label={ariaLabel}
				tabIndex={tabIndex}
				data-highlighted={highlighted ? 'true' : 'false'}
				data-disabled={disabled ? 'true' : 'false'}
				data-interactive="false"
			>
				<span data-slot="inner">{content}</span>
			</S.PlayingCardSlot>
		);
	}

	return (
		<S.PlayingCardSlot
			type="button"
			id={id}
			className={className}
			aria-label={ariaLabel}
			disabled={disabled}
			tabIndex={tabIndex}
			onClick={onClick}
			onKeyDown={onKeyDown}
			onPointerDown={onPointerDown}
			onPointerUp={onPointerUp}
			onFocus={onFocus}
			onBlur={onBlur}
			data-highlighted={highlighted ? 'true' : 'false'}
			data-disabled={disabled ? 'true' : 'false'}
			data-interactive="true"
		>
			<span data-slot="inner">{content}</span>
		</S.PlayingCardSlot>
	);
}
