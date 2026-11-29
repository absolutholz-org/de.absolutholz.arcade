import { styled } from '@linaria/react';
import { PageContainer } from '../../components/PageContainer';
import { space } from '../../styles/spacing';

export const Shell = styled.div`
	min-height: 100dvh;
`;

export const StatusZone = styled(PageContainer)`
	margin-bottom: ${space('xs')};
`;

export const BoardZone = styled.div`
	align-items: center;
	display: flex;
	flex-direction: column;
	padding-inline: ${space('xs')};
`;

export const ControlsZone = styled(PageContainer)`
	margin-top: ${space('md')};
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: ${space('md')};
`;

export const FooterZone = styled(PageContainer)`
	margin-top: ${space('md')};
`;
