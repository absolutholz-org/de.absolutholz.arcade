import { styled } from '@linaria/react';
import { space } from '../../styles/spacing';
import { themeColor } from '../../styles/theme/theme.utils';
import { PageContainer } from '../PageContainer';
import { Toolbar } from '../Toolbar';

export const Header = styled.header`
	--game-header-height: 3.5rem;
	display: flex;
	align-items: center;
	padding-top: env(safe-area-inset-top, 0px);
	height: calc(var(--game-header-height) + env(safe-area-inset-top, 0px));
	min-height: calc(var(--game-header-height) + env(safe-area-inset-top, 0px));
	border-bottom: 1px solid ${themeColor('container-2')};
	background-color: ${themeColor('surface')};
`;

export const Grid = styled(PageContainer)`
	display: grid;
	grid-template-columns: minmax(0, 1fr) auto;
	align-items: center;
	height: 100%;
	gap: var(--space-2xs);

	&& {
		padding-inline: ${space('xs')};
	}

	@media (max-width: 359px) {
		gap: 0.125rem;
	}

	@media (min-width: 380px) {
		gap: var(--space-xs);
	}
`;

export const LeftTrack = styled.div`
	justify-self: start;
	display: flex;
	align-items: center;
	gap: var(--space-2xs);
	min-width: 0;
	max-width: 100%;

	@media (min-width: 380px) {
		gap: var(--space-xs);
	}

	> button,
	> a {
		flex-shrink: 0;
	}
`;

export const Title = styled.span`
	min-width: 0;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
	font-size: var(--font-size-sm, 0.875rem);
	font-weight: 600;
	color: ${themeColor('text-1')};
	line-height: 1.2;
`;

export const RightTrack = styled(Toolbar)`
	justify-self: end;
`;
