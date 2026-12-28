import { deCommon } from '@arcade/lib-i18n/locales/de/common';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Text } from '../Text';
import { PlayingCard } from './_PlayingCard';
import type { CARD_SUITS } from './_PlayingCard.constants';
import * as S from './_PlayingCardDeckStories.styles';

const CARD_WIDTH_KEYS = ['narrow', 'compact', 'default', 'large'] as const;
const DOPPELKOPF_RANKS = ['1', '10', '13', '12', '11', '9'] as const;
const DOPPELKOPF_SUIT_ORDER = ['clubs', 'spades', 'hearts', 'diamonds'] as const;

type Suit = (typeof CARD_SUITS)[number];
type Rank = (typeof DOPPELKOPF_RANKS)[number];

function isDoppelkopfTrump(suit: Suit, rank: Rank): boolean {
	if (suit === 'hearts' && rank === '10') return true; // Dulle
	if (rank === '12' || rank === '11') return true; // Damen & Buben
	return suit === 'diamonds'; // Karo
}

function getDoppelkopfNickname(suit: Suit, rank: Rank): string | undefined {
	if (suit === 'hearts' && rank === '10') return 'Dulle';
	if (suit === 'clubs' && rank === '12') return 'Alte';
	if (suit === 'diamonds' && rank === '1') return 'Fuchs';
	return undefined;
}

type DoppelkopfDeckArgs = {
	includeNines: boolean;
	fourColor: boolean;
	highlightTrumps: boolean;
	cardWidth: (typeof CARD_WIDTH_KEYS)[number];
	faceUp: boolean;
};

function DoppelkopfDeckPreview({ includeNines, fourColor, highlightTrumps, cardWidth, faceUp }: DoppelkopfDeckArgs) {
	const dict = deCommon.cards;
	const ranks = includeNines ? DOPPELKOPF_RANKS : DOPPELKOPF_RANKS.slice(0, -1);
	const totalCards = DOPPELKOPF_SUIT_ORDER.length * ranks.length * 2;

	return (
		<S.DeckSection>
			<S.DeckHeader>
				<Text variant="h3" as="h2">
					Doppelkopf Deck — {totalCards} Cards
				</Text>
				<Text variant="small">
					Double deck (2 copies each of {includeNines ? 'A, 10, K, D, B, 9' : 'A, 10, K, D, B'}) using German
					indices and Option A split-header layout.
				</Text>
			</S.DeckHeader>
			{DOPPELKOPF_SUIT_ORDER.map((suit) => (
				<S.SuitGroup key={suit}>
					<Text variant="small" as="h3">
						{dict.suits[suit]}
					</Text>
					<S.CardGrid data-card-width={cardWidth}>
						{ranks.flatMap((rank) =>
							[1, 2].map((copy) => {
								const nickname = getDoppelkopfNickname(suit, rank);
								const baseLabel = dict.labels.card
									.replace('{{rank}}', dict.ranks[rank])
									.replace('{{suit}}', dict.suits[suit]);
								const ariaLabel = faceUp
									? `${baseLabel}${nickname ? ` (${nickname})` : ''} — Exemplar ${copy}`
									: dict.labels.faceDown;
								const trump = isDoppelkopfTrump(suit, rank);

								return (
									<S.TrumpFrame
										key={`${suit}-${rank}-${copy}`}
										data-trump={highlightTrumps && trump ? 'true' : 'false'}
									>
										<PlayingCard
											as="div"
											faceUp={faceUp}
											rankLabel={dict.indices[rank]}
											suit={suit}
											fourColor={fourColor}
											ariaLabel={ariaLabel}
										/>
									</S.TrumpFrame>
								);
							}),
						)}
					</S.CardGrid>
				</S.SuitGroup>
			))}
		</S.DeckSection>
	);
}

const meta = {
	title: 'Components/PlayingCards/Doppelkopf Deck',
	component: DoppelkopfDeckPreview,
	argTypes: {
		cardWidth: {
			control: 'inline-radio',
			options: CARD_WIDTH_KEYS,
		},
	},
	args: {
		includeNines: true,
		fourColor: false,
		highlightTrumps: false,
		cardWidth: 'default',
		faceUp: true,
	},
} satisfies Meta<typeof DoppelkopfDeckPreview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FullDeck: Story = {
	parameters: {
		docs: {
			description: {
				story: 'Complete 48-card Doppelkopf deck (toggle `includeNines` for 40-card "ohne Neunen"). Includes optional trump outline highlighting (`Herz 10`, `Damen`, `Buben`, `Karo`).',
			},
		},
	},
};
