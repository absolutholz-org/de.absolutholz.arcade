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

export const OptionGroup = styled.div`
	display: flex;
	flex-direction: column;
	gap: var(--space-xs);
	width: 100%;
`;

export const OptionLabel = styled.span`
	font-size: var(--text-sm, 0.875rem);
	font-weight: 600;
	color: ${themeColor('text-1')};
`;

export const SwitchRow = styled.div`
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: var(--space-md);
	padding: var(--space-sm) var(--space-md);
	border-radius: var(--radius-md);
	background-color: ${themeColor('container-1')};
	border: 1px solid ${themeColor('container-2')};
`;

export const SwitchText = styled.div`
	display: flex;
	flex-direction: column;
	gap: 0.125rem;
`;
