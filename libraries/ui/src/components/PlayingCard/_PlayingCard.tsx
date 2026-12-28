import { type ReactElement, useId } from 'react';
import { CARD_SELECTED_CHECK_PATH, CARD_SUIT_PATHS, COURT_RANK_LABELS } from './_PlayingCard.constants';
import * as S from './_PlayingCard.styles';
import type { PlayingCardProps } from './_PlayingCard.types';

export function PlayingCard({
	faceUp,
	ariaLabel,
	rankLabel,
	suit,
	fourColor = false,
	children,
	selected = false,
	hinted = false,
	disabled = false,
	as = 'button',
	ariaPressed,
	id,
	className,
	tabIndex,
	onClick,
	onDoubleClick,
	onKeyDown,
	onPointerDown,
	onPointerUp,
	onFocus,
	onBlur,
}: PlayingCardProps): ReactElement {
	const patternId = useId();
	const suitPath = suit ? CARD_SUIT_PATHS[suit] : undefined;
	const isCourt = rankLabel ? COURT_RANK_LABELS.has(rankLabel.toUpperCase()) : false;
	const isWideRank = rankLabel ? rankLabel.length >= 2 : false;

	const faceContent = children ? (
		<span data-slot="custom-face" aria-hidden="true">
			{children}
		</span>
	) : (
		<span data-slot="french-face" data-court={isCourt ? 'true' : 'false'} aria-hidden="true">
			<span data-slot="corner-top">
				{rankLabel ? (
					<span data-slot="rank" data-rank-wide={isWideRank ? 'true' : 'false'}>
						{rankLabel}
					</span>
				) : null}
				{suitPath ? (
					<svg data-slot="corner-pip" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
						<path d={suitPath} />
					</svg>
				) : null}
			</span>
			<span data-slot="center">
				{suitPath ? (
					<svg
						data-slot="center-pip"
						data-watermark={isCourt ? 'true' : 'false'}
						viewBox="0 0 24 24"
						aria-hidden="true"
						focusable="false"
					>
						<path d={suitPath} />
					</svg>
				) : null}
				{isCourt && rankLabel ? <span data-slot="center-rank">{rankLabel}</span> : null}
			</span>
		</span>
	);

	const content = faceUp ? (
		faceContent
	) : (
		<span data-slot="back-wrapper" aria-hidden="true">
			<span data-slot="back-frame">
				<svg viewBox="0 0 60 84" preserveAspectRatio="none" aria-hidden="true" focusable="false">
					<defs>
						<pattern id={patternId} width="12" height="12" patternUnits="userSpaceOnUse">
							<path
								d="M6 0L12 6L6 12L0 6Z"
								fill="none"
								stroke="currentColor"
								strokeOpacity="0.45"
								strokeWidth="1"
							/>
							<circle cx="6" cy="6" r="1.25" fill="currentColor" fillOpacity="0.55" />
						</pattern>
					</defs>
					<rect x="0" y="0" width="60" height="84" fill={`url(#${patternId})`} />
					<rect
						x="4"
						y="4"
						width="52"
						height="76"
						rx="3"
						fill="none"
						stroke="currentColor"
						strokeOpacity="0.6"
						strokeWidth="1.25"
					/>
				</svg>
			</span>
		</span>
	);

	const selectedBadge = selected ? (
		<span data-slot="selected-badge" aria-hidden="true">
			<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
				<path d={CARD_SELECTED_CHECK_PATH} />
			</svg>
		</span>
	) : null;

	if (as === 'div') {
		return (
			<S.PlayingCard
				as="div"
				id={id}
				className={className}
				role="img"
				aria-label={ariaLabel}
				tabIndex={tabIndex}
				data-face-up={faceUp ? 'true' : 'false'}
				data-suit={faceUp && !children ? suit : undefined}
				data-four-color={fourColor ? 'true' : 'false'}
				data-selected={selected ? 'true' : 'false'}
				data-hinted={hinted ? 'true' : 'false'}
				data-interactive="false"
				data-disabled={disabled ? 'true' : 'false'}
			>
				{content}
				{selectedBadge}
			</S.PlayingCard>
		);
	}

	return (
		<S.PlayingCard
			type="button"
			id={id}
			className={className}
			aria-label={ariaLabel}
			aria-pressed={ariaPressed ?? (selected ? true : undefined)}
			disabled={disabled}
			tabIndex={tabIndex}
			onClick={onClick}
			onDoubleClick={onDoubleClick}
			onKeyDown={onKeyDown}
			onPointerDown={onPointerDown}
			onPointerUp={onPointerUp}
			onFocus={onFocus}
			onBlur={onBlur}
			data-face-up={faceUp ? 'true' : 'false'}
			data-suit={faceUp && !children ? suit : undefined}
			data-four-color={fourColor ? 'true' : 'false'}
			data-selected={selected ? 'true' : 'false'}
			data-hinted={hinted ? 'true' : 'false'}
			data-interactive="true"
			data-disabled={disabled ? 'true' : 'false'}
		>
			{content}
			{selectedBadge}
		</S.PlayingCard>
	);
}
