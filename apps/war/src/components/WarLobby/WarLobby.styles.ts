import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { styled } from '@linaria/react';

export const SetupContainer = styled.section`
	width: 100%;
	max-width: 28rem;
	margin: 0 auto;
	padding: 1.5rem;
	border-radius: 1rem;
	background-color: ${themeColor('surface')};
	border: 1px solid ${themeColor('container-2')};
	display: flex;
	flex-direction: column;
	gap: 1.25rem;
`;

export const SetupForm = styled.form`
	display: flex;
	flex-direction: column;
	gap: 1.25rem;
`;

export const RulesFieldset = styled.fieldset`
	border: 0;
	margin: 0;
	padding: 0;
	display: flex;
	flex-direction: column;
	gap: 1rem;
`;

export const RulesLegend = styled.legend`
	font-size: 0.9375rem;
	font-weight: 700;
	color: ${themeColor('text-1')};
	margin-bottom: 0.5rem;
`;

export const RuleGroup = styled.div`
	display: flex;
	flex-direction: column;
	gap: 0.375rem;
`;

export const RuleLabel = styled.span`
	font-size: 0.875rem;
	font-weight: 600;
	color: ${themeColor('text-2')};
`;
