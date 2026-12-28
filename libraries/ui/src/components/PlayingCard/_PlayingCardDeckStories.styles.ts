import { styled } from '@linaria/react';
import { radiusScale } from '../../styles/radius/radius.constants';
import { themeColor } from '../../styles/theme/theme.utils';

export const DeckSection = styled.section`
	display: flex;
	flex-direction: column;
	gap: 1.25rem;
`;

export const DeckHeader = styled.header`
	display: flex;
	flex-direction: column;
	gap: 0.25rem;
`;

export const SuitGroup = styled.div`
	display: flex;
	flex-direction: column;
	gap: 0.5rem;
`;

export const CardGrid = styled.div`
	display: grid;
	gap: 0.5rem;
	grid-template-columns: repeat(auto-fill, minmax(var(--deck-card-width, 5.25rem), 1fr));

	&[data-card-width='narrow'] {
		--deck-card-width: 3.5rem;
	}

	&[data-card-width='compact'] {
		--deck-card-width: 4.5rem;
	}

	&[data-card-width='default'] {
		--deck-card-width: 5.25rem;
	}

	&[data-card-width='large'] {
		--deck-card-width: 6.5rem;
	}
`;

export const TrumpFrame = styled.div`
	border-radius: ${radiusScale.md};

	&[data-trump='true'] {
		outline: 2px solid ${themeColor('status-warning')};
		outline-offset: 2px;
	}
`;

export const UnoFace = styled.div`
	--uno-ink: ${themeColor('text-1')};
	--uno-tint: color-mix(in oklch, ${themeColor('text-1')} 10%, ${themeColor('surface')});
	display: grid;
	grid-template-rows: auto minmax(0, 1fr);
	width: 100%;
	height: 100%;
	color: var(--uno-ink);
	background-color: var(--uno-tint);
	overflow: hidden;

	&[data-uno-color='red'] {
		--uno-ink: ${themeColor('status-danger')};
		--uno-tint: color-mix(in oklch, ${themeColor('status-danger')} 12%, ${themeColor('surface')});
	}

	&[data-uno-color='yellow'] {
		--uno-ink: color-mix(in oklch, ${themeColor('status-warning')} 78%, ${themeColor('text-1')});
		--uno-tint: color-mix(in oklch, ${themeColor('status-warning')} 18%, ${themeColor('surface')});
	}

	&[data-uno-color='green'] {
		--uno-ink: ${themeColor('status-success')};
		--uno-tint: color-mix(in oklch, ${themeColor('status-success')} 12%, ${themeColor('surface')});
	}

	&[data-uno-color='blue'] {
		--uno-ink: ${themeColor('status-info')};
		--uno-tint: color-mix(in oklch, ${themeColor('status-info')} 12%, ${themeColor('surface')});
	}

	&[data-uno-color='wild'] {
		--uno-ink: ${themeColor('text-1')};
		--uno-tint: color-mix(in oklch, ${themeColor('accent')} 10%, ${themeColor('surface')});
	}

	[data-slot='uno-header'] {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: clamp(0.0625rem, 2cqi, 0.25rem);
		padding: clamp(0.1875rem, 5.5cqi, 0.375rem) clamp(0.1875rem, 6cqi, 0.4375rem) clamp(0.0625rem, 2cqi, 0.125rem);
	}

	[data-slot='uno-rank'] {
		font-size: clamp(0.75rem, 30cqi, 1.625rem);
		font-weight: 800;
		letter-spacing: -0.06em;
		font-variant-numeric: tabular-nums;
	}

	[data-slot='uno-badge'] {
		width: clamp(0.5625rem, 22cqi, 1.125rem);
		height: clamp(0.5625rem, 22cqi, 1.125rem);
		flex-shrink: 0;
		display: grid;
		place-items: center;
	}

	[data-slot='uno-center'] {
		display: grid;
		place-items: center;
		min-height: 0;
		padding: 0 clamp(0.125rem, 4cqi, 0.25rem) clamp(0.1875rem, 5cqi, 0.375rem);
	}

	[data-slot='uno-symbol'] {
		font-size: clamp(1.25rem, 58cqi, 3.5rem);
		font-weight: 800;
		line-height: 0.9;
		letter-spacing: -0.05em;
	}

	[data-slot='uno-wild-diamond'] {
		width: clamp(1.25rem, 62cqi, 3.5rem);
		height: clamp(1.25rem, 62cqi, 3.5rem);
	}

	@media (forced-colors: active) {
		color: CanvasText;
		background-color: Canvas;
	}
`;
