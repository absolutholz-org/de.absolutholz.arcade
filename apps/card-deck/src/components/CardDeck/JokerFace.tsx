import type { FrenchColor } from '@arcade/lib-cards/french';
import type { ReactElement } from 'react';
import * as S from './CardDeck.styles';

interface JokerFaceProps {
	color: FrenchColor;
	shortLabel: string;
}

/**
 * Custom vector face for Red and Black Jokers rendered inside `PlayingCard` without OS system emojis.
 */
export function JokerFace({ color, shortLabel }: JokerFaceProps): ReactElement {
	return (
		<span className={S.jokerFace} data-joker-color={color} aria-hidden="true">
			<span className={S.jokerCorner}>{shortLabel}</span>
			<span className={S.jokerCenter}>
				<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
					<path d="M12 2.5l2.75 5.6 6.15.9-4.45 4.35 1.05 6.15L12 16.6l-5.5 2.9 1.05-6.15L3.1 9l6.15-.9L12 2.5z" />
				</svg>
			</span>
			<span className={S.jokerCornerBottom}>{shortLabel}</span>
		</span>
	);
}
