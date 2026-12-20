import { styled } from '@linaria/react';
import { PageContainer } from '../../components/PageContainer';
import { space } from '../../styles/spacing';

export const Shell = styled.div`
	display: flex;
	flex-direction: column;
	min-height: 100dvh;
	width: 100%;
	min-width: 0;
	max-width: 100%;
	overflow-x: clip;
`;

export const StatusZone = styled(PageContainer)`
	margin-block: ${space('xs')};
	min-width: 0;
	max-width: 100%;

	@media (max-width: 480px) {
		&& {
			padding-inline: ${space('xs')};
		}
	}
`;

export const BoardZone = styled.div`
	padding-inline: ${space('xs')};
	width: 100%;
	min-width: 0;
	max-width: 100%;

	@media (max-width: 480px) {
		padding-inline: 0.25rem;
	}
`;

export const ControlsZone = styled(PageContainer)`
	margin-top: ${space('md')};
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: ${space('md')};
	min-width: 0;
	max-width: 100%;

	@media (max-width: 480px) {
		&& {
			padding-inline: ${space('xs')};
		}
	}
`;

export const FooterZone = styled(PageContainer)`
	margin-top: ${space('md')};
`;
