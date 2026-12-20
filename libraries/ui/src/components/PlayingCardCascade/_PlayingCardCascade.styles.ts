import { styled } from '@linaria/react';

export const PlayingCardCascade = styled.div`
	--cascade-step: 2.25rem;
	position: relative;

	/* Density tiers guarantee >= 1.5rem (24px) exposed header clearance per WCAG 2.2 AA */
	&[data-density='comfortable'] {
		--cascade-step: 2.25rem;
	}

	&[data-density='compact'] {
		--cascade-step: 1.75rem;
	}

	&[data-density='tight'] {
		--cascade-step: 1.5rem;
	}

	&[data-orientation='vertical'] {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		width: 100%;
		min-width: 0;

		> * {
			width: 100%;
			min-width: 0;
			flex-shrink: 0;
		}

		/* Card aspect-ratio defaults to 5 / 7 (140% height relative to column inline width) */
		> * + * {
			margin-top: calc(var(--cascade-card-height, 140%) * -1 + var(--cascade-step));
		}
	}

	&[data-orientation='horizontal'] {
		display: inline-grid;
		grid-auto-flow: column;
		grid-auto-columns: var(--cascade-step);
		align-items: start;
		width: fit-content;
		max-width: 100%;
		padding-inline-end: calc(var(--cascade-card-width, 5.25rem) - var(--cascade-step));

		> * {
			width: var(--cascade-card-width, 5.25rem);
		}
	}

	&[data-orientation='flat'] {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		width: 100%;
		min-width: 0;

		> * {
			grid-area: 1 / 1;
			width: 100%;
			min-width: 0;
		}
	}
`;
