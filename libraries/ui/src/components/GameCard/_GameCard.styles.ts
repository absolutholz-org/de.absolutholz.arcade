import { styled } from '@linaria/react';
import { themeColor } from '../../styles/theme/theme.utils';

export const CardContainer = styled.div`
	position: relative;
	display: flex;
	flex-direction: column;
	width: 100%;
	height: 100%;

	> :first-child {
		height: 100%;
	}
`;

export const Header = styled.div`
	display: flex;
	align-items: center;
	gap: 0.75rem;
	width: 100%;

	&[data-has-favorite='true'] {
		padding-right: 2.75rem;
	}

	&[data-has-offline='true'] {
		padding-right: 2rem;
	}

	&[data-has-favorite='true'][data-has-offline='true'] {
		padding-right: 4.5rem;
	}
`;

export const ActionsWrapper = styled.div`
	position: absolute;
	top: 0.5rem;
	right: 0.5rem;
	z-index: 2;
	display: flex;
	align-items: center;
	justify-content: flex-end;
	gap: 0.125rem;
	min-height: 44px;
	pointer-events: none;
`;

export const FavoriteSlot = styled.div`
	display: flex;
	align-items: center;
	justify-content: center;
	min-width: 44px;
	min-height: 44px;
	pointer-events: auto;
`;

export const OfflineIndicator = styled.span`
	display: inline-flex;
	align-items: center;
	justify-content: center;
	width: 1.5rem;
	height: 1.5rem;
	color: ${themeColor('text-2')};
	pointer-events: auto;

	@media (forced-colors: active) {
		color: CanvasText;
	}
`;

export const Icon = styled.span`
	font-size: 1.75rem;
	line-height: 1;
	flex-shrink: 0;
`;

export const Title = styled.h3`
	font-size: 1.25rem;
	font-weight: 600;
	line-height: 1.3;
	margin: 0;
	color: ${themeColor('text-1')};
	min-width: 0;
`;

export const Description = styled.p`
	font-size: 0.875rem;
	line-height: 1.5;
	color: ${themeColor('text-2')};
	margin: 0;
	flex-grow: 1;
`;

export const Footer = styled.footer`
	display: flex;
	align-items: center;
	gap: 0.5rem;
	flex-wrap: wrap;
	margin-top: auto;
	padding-top: 0.5rem;
	width: 100%;
`;
