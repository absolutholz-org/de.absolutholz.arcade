import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { styled } from '@linaria/react';

export const BoardContainer = styled.div`
	position: relative;
	display: flex;
	align-items: flex-start;
	justify-content: center;
	width: 100%;
	max-width: 100%;
	min-height: 0;
	overflow: hidden;
`;

export const BoardFrame = styled.div`
	position: relative;
	width: min(
		100%,
		calc((100dvh - var(--game-header-height, 3.5rem) - 8rem) * var(--ratio, 1)),
		calc(var(--columns, 9) * 3.75rem)
	);
	aspect-ratio: var(--columns, 9) / var(--rows, 9);
	max-width: 100%;
	max-height: 100%;
	display: flex;
	align-items: center;
	justify-content: center;
	margin-inline: auto;
`;

export const BoardInset = styled.div`
	position: relative;
	width: 100%;
	height: 100%;
	background: ${themeColor('container-1')};
	border: 2px solid ${themeColor('container-2')};
	border-radius: var(--radius-lg, 0.5rem);
	padding: clamp(2px, 0.5vmin, 4px);
	box-shadow:
		inset 0 2px 4px rgba(0, 0, 0, 0.08),
		0 4px 6px -1px rgba(0, 0, 0, 0.05);
	overflow: hidden;
	display: flex;
	align-items: center;
	justify-content: center;
`;

export const BoardGrid = styled.div`
	display: grid;
	grid-template-rows: repeat(var(--rows, 9), 1fr);
	gap: clamp(1px, 0.35vmin, 2px);
	user-select: none;
	width: 100%;
	height: 100%;
`;

export const BoardRow = styled.div`
	display: grid;
	grid-template-columns: repeat(var(--columns, 9), 1fr);
	gap: clamp(1px, 0.35vmin, 2px);
	min-height: 0;
`;
