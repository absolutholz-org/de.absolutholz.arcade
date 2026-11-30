import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { styled } from '@linaria/react';

export const RulesContainer = styled.div`
	padding: 1rem;
	max-height: 60vh;
	overflow-y: auto;
	color: ${themeColor('text-1')};
`;
