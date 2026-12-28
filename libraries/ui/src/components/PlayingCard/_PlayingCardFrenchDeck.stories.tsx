import { deCommon } from '@arcade/lib-i18n/locales/de/common';
import { enCommon } from '@arcade/lib-i18n/locales/en/common';
import { frCommon } from '@arcade/lib-i18n/locales/fr/common';
import { ptCommon } from '@arcade/lib-i18n/locales/pt/common';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Text } from '../Text';
import { PlayingCard } from './_PlayingCard';
import { CARD_SUITS } from './_PlayingCard.constants';
import * as S from './_PlayingCardDeckStories.styles';

const LOCALE_DICTS = {
	en: enCommon.cards,
	de: deCommon.cards,
	fr: frCommon.cards,
	pt: ptCommon.cards,
} as const;

const LOCALE_KEYS = Object.keys(LOCALE_DICTS) as (keyof typeof LOCALE_DICTS)[];
const CARD_WIDTH_KEYS = ['narrow', 'compact', 'default', 'large'] as const;
const FRENCH_RANKS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13'] as const;

type FrenchDeckArgs = {
	locale: keyof typeof LOCALE_DICTS;
	fourColor: boolean;
	cardWidth: (typeof CARD_WIDTH_KEYS)[number];
	faceUp: boolean;
};

function FrenchDeckPreview({ locale, fourColor, cardWidth, faceUp }: FrenchDeckArgs) {
	const dict = LOCALE_DICTS[locale];

	return (
		<S.DeckSection>
			<S.DeckHeader>
				<Text variant="h3" as="h2">
					French Deck — 52 Cards ({locale.toUpperCase()})
				</Text>
				<Text variant="small">
					Full deck grouped by suit using Option A split header and localized court letters (
					{dict.indices['11']} / {dict.indices['12']} / {dict.indices['13']}).
				</Text>
			</S.DeckHeader>
			{CARD_SUITS.map((suit) => (
				<S.SuitGroup key={suit}>
					<Text variant="small" as="h3">
						{dict.suits[suit]}
					</Text>
					<S.CardGrid data-card-width={cardWidth}>
						{FRENCH_RANKS.map((rank) => {
							const rankLabel = dict.indices[rank];
							const ariaLabel = faceUp
								? dict.labels.card
										.replace('{{rank}}', dict.ranks[rank])
										.replace('{{suit}}', dict.suits[suit])
								: dict.labels.faceDown;
							return (
								<PlayingCard
									key={`${suit}-${rank}`}
									as="div"
									faceUp={faceUp}
									rankLabel={rankLabel}
									suit={suit}
									fourColor={fourColor}
									ariaLabel={ariaLabel}
								/>
							);
						})}
					</S.CardGrid>
				</S.SuitGroup>
			))}
		</S.DeckSection>
	);
}

const meta = {
	title: 'Components/PlayingCards/French Deck (Localized)',
	component: FrenchDeckPreview,
	argTypes: {
		locale: {
			control: 'inline-radio',
			options: LOCALE_KEYS,
		},
		cardWidth: {
			control: 'inline-radio',
			options: CARD_WIDTH_KEYS,
		},
	},
	args: {
		locale: 'en',
		fourColor: false,
		cardWidth: 'default',
		faceUp: true,
	},
} satisfies Meta<typeof FrenchDeckPreview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FullDeck: Story = {
	parameters: {
		docs: {
			description: {
				story: 'Complete 52-card French deck showing localized corner indices and Option A big court letters (`J/Q/K`, `B/D/K`, `V/D/R`). Switch `locale`, `fourColor`, and `cardWidth` in Controls.',
			},
		},
	},
};
