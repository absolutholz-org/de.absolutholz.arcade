import { css } from '@linaria/core';

export const boardArea = css`
	position: relative;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 0.5rem;
	min-height: 0;
	min-width: 0;
	width: 100%;
	max-width: 44rem;
	margin: 0 auto;
	user-select: none;
`;
