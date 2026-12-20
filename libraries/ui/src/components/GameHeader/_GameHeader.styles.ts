import { styled } from '@linaria/react';
import { space } from '../../styles/spacing';
import { themeColor } from '../../styles/theme/theme.utils';
import { PageContainer } from '../PageContainer';
import { Text } from '../Text';

export const Header = styled.header`
	width: 100%;
	min-width: 0;
	max-width: 100%;
	padding-top: env(safe-area-inset-top, 0px);
	border-bottom: 1px solid ${themeColor('container-2')};
	background-color: ${themeColor('surface')};
`;

export const Grid = styled(PageContainer)`
	display: grid;
	grid-template-columns: minmax(0, 1fr) auto;
	align-items: center;
	min-height: 3.5rem;
	gap: var(--space-xs);

	/* Bump specificity (0,2,0) so padding-inline overrides PageContainer regardless of CSS order */
	&& {
		padding-inline: ${space('xs')};
	}
`;

export const LeftTrack = styled.div`
	display: flex;
	align-items: center;
	gap: var(--space-xs);
	min-width: 0;

	> button,
	> a {
		flex-shrink: 0;
	}
`;

export const Title = styled(Text)`
	display: -webkit-box;
	line-clamp: 2;
	-webkit-line-clamp: 2;
	-webkit-box-orient: vertical;
	overflow: hidden;
	font-weight: 600;
	color: ${themeColor('text-1')};

	@media (max-width: 480px) {
		display: block;
		white-space: nowrap;
		text-overflow: ellipsis;
		overflow: hidden;
	}
`;
