import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { styled } from '@linaria/react';

export const BoardShell = styled.div`
	--pyramid-gap: 0.25rem;
	--pyramid-card-w: min(calc((100% - 1.5rem) / 7), 4.75rem);
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: space-between;
	gap: 0.875rem;
	width: 100%;
	max-width: 44rem;
	margin: 0 auto;
	padding: 0.5rem 0.25rem;
	user-select: none;

	@media (min-width: 540px) {
		--pyramid-gap: 0.375rem;
		--pyramid-card-w: min(calc((100% - 2.25rem) / 7), 5.125rem);
		padding: 0.5rem 0.5rem;
	}

	@media (min-width: 768px) {
		--pyramid-gap: 0.5rem;
		--pyramid-card-w: min(calc((100% - 3rem) / 7), 5.375rem);
		gap: 1.125rem;
	}
`;

export const PyramidRegion = styled.div`
	display: flex;
	flex-direction: column;
	align-items: center;
	width: 100%;
	isolation: isolate;
`;

export const PyramidRow = styled.div`
	display: flex;
	justify-content: center;
	align-items: flex-start;
	gap: var(--pyramid-gap);
	width: 100%;
	position: relative;
	pointer-events: none;

	&[data-row='0'] {
		z-index: 1;
	}

	&[data-row='1'] {
		z-index: 2;
		margin-top: calc(var(--pyramid-card-w) * -0.62);
	}

	&[data-row='2'] {
		z-index: 3;
		margin-top: calc(var(--pyramid-card-w) * -0.62);
	}

	&[data-row='3'] {
		z-index: 4;
		margin-top: calc(var(--pyramid-card-w) * -0.62);
	}

	&[data-row='4'] {
		z-index: 5;
		margin-top: calc(var(--pyramid-card-w) * -0.62);
	}

	&[data-row='5'] {
		z-index: 6;
		margin-top: calc(var(--pyramid-card-w) * -0.62);
	}

	&[data-row='6'] {
		z-index: 7;
		margin-top: calc(var(--pyramid-card-w) * -0.62);
	}
`;

export const PyramidSlot = styled.div`
	width: var(--pyramid-card-w);
	flex: 0 0 var(--pyramid-card-w);
	position: relative;
	pointer-events: auto;
	transition:
		opacity 160ms ease,
		transform 160ms ease,
		filter 160ms ease;

	&[data-exposed='false'] {
		opacity: 1;
		filter: brightness(0.55) saturate(0.65);

		/* Override PlayingCard's built-in disabled opacity (0.55) so overlapping rows never bleed through. */
		> button,
		> [data-disabled='true'],
		> :disabled {
			opacity: 1;
			background-color: ${themeColor('surface')};
		}
	}

	&[data-exposed='true'] {
		opacity: 1;
	}

	&[data-pairable='true'] {
		border-radius: 0.5rem;
		box-shadow: 0 0 0 2px ${themeColor('accent')};
		transform: translateY(-0.125rem);
	}

	&[data-removing='true'] {
		opacity: 0;
		transform: scale(0.86) translateY(-0.5rem);
		pointer-events: none;
	}

	@media (prefers-reduced-motion: reduce) {
		transition: none;

		&[data-pairable='true'] {
			transform: none;
		}
	}
`;

export const EmptySlotSpacer = styled.div`
	width: var(--pyramid-card-w);
	flex: 0 0 var(--pyramid-card-w);
	aspect-ratio: 5 / 7;
	pointer-events: none;
	visibility: hidden;
`;

export const DeckRow = styled.div`
	display: flex;
	flex-direction: row;
	justify-content: center;
	align-items: flex-start;
	gap: 1rem;
	width: 100%;
	padding-top: 0.5rem;
	border-top: 1px solid ${themeColor('container-2')};

	@media (min-width: 540px) {
		gap: 1.5rem;
	}
`;

export const DeckPile = styled.div`
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 0.375rem;
	width: clamp(3.5rem, 15vw, 4.25rem);
	flex: 0 0 auto;
	flex-shrink: 0;
	position: relative;

	&[data-pairable='true'] > :first-child {
		border-radius: 0.5rem;
		box-shadow: 0 0 0 2px ${themeColor('accent')};
	}
`;

export const PileMeta = styled.div`
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: flex-start;
	gap: 0.1875rem;
	min-height: 2.625rem;
	font-size: 0.75rem;
	font-weight: 600;
	color: ${themeColor('text-2')};
	font-variant-numeric: tabular-nums;
	text-align: center;
	line-height: 1.2;
	white-space: nowrap;
`;

export const RemovedBadgeWrap = styled.div`
	display: flex;
	align-items: center;
	justify-content: center;
	height: calc(clamp(3.5rem, 15vw, 4.25rem) * 1.4);
	flex: 0 0 auto;
	white-space: nowrap;
`;

export const StatusMetaGroup = styled.div`
	display: flex;
	align-items: center;
	gap: 0.5rem;
	flex-wrap: wrap;
	font-variant-numeric: tabular-nums;
`;

export const DialogActions = styled.div`
	display: flex;
	justify-content: flex-end;
	gap: 0.5rem;
	flex-wrap: wrap;
	width: 100%;
`;
