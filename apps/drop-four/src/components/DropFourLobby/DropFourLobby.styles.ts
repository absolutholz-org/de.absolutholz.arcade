import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { styled } from '@linaria/react';

export const FormContainer = styled.section`
	display: flex;
	flex-direction: column;
	gap: var(--space-lg);
	width: 100%;
	max-width: 28rem;
	margin-inline: auto;
`;

export const ControlWrapper = styled.div`
	width: 100%;
	max-width: 24rem;
	margin-inline: auto;
`;

export const MatchGroup = styled.div`
	display: flex;
	flex-direction: column;
	gap: var(--space-xs);
`;

export const MatchGroupTitle = styled.h4`
	margin: 0;
	font-size: 0.75rem;
	font-weight: 700;
	text-transform: uppercase;
	letter-spacing: 0.06em;
	color: ${themeColor('text-2')};
`;

export const MatchCard = styled.div`
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: var(--space-sm);
	flex-wrap: wrap;
	padding: 0.75rem 0.875rem;
	border-radius: 0.75rem;
	background-color: ${themeColor('container-1')};
	border: 1px solid ${themeColor('container-2')};

	&[data-your-turn="true"] {
		border-color: ${themeColor('accent')};
		background-color: color-mix(in oklch, ${themeColor('accent')} 8%, ${themeColor('container-1')});
	}

	@media (forced-colors: active) {
		border: 1px solid ButtonBorder;

		&[data-your-turn="true"] {
			border: 2px solid Highlight;
		}
	}
`;

export const MatchMeta = styled.div`
	display: flex;
	flex-direction: column;
	gap: 0.125rem;
	min-width: 0;
`;

export const MatchTimestamp = styled.span`
	font-size: 0.75rem;
	color: ${themeColor('text-2')};
`;
