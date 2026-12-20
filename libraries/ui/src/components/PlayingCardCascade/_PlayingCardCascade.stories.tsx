import type { Meta, StoryObj } from '@storybook/react-vite';
import { PlayingCard } from '../PlayingCard';
import type { PlayingCardSuit } from '../PlayingCard/_PlayingCard.types';
import { PlayingCardCascade } from './_PlayingCardCascade';
import {
	PLAYING_CARD_CASCADE_DENSITIES,
	PLAYING_CARD_CASCADE_ORIENTATIONS,
	PLAYING_CARD_CASCADE_ROLES,
} from './_PlayingCardCascade.constants';

interface DemoCardSpec {
	readonly id: string;
	readonly faceUp: boolean;
	readonly rankLabel: string;
	readonly suit: PlayingCardSuit;
	readonly ariaLabel: string;
	readonly selected?: boolean;
}

const COMFORTABLE_PILE: readonly DemoCardSpec[] = [
	{ id: 'c1', faceUp: true, rankLabel: '9', suit: 'spades', ariaLabel: 'Nine of Spades' },
	{ id: 'c2', faceUp: true, rankLabel: '8', suit: 'hearts', ariaLabel: 'Eight of Hearts' },
	{ id: 'c3', faceUp: true, rankLabel: '7', suit: 'clubs', ariaLabel: 'Seven of Clubs' },
	{ id: 'c4', faceUp: true, rankLabel: '6', suit: 'diamonds', ariaLabel: 'Six of Diamonds' },
	{ id: 'c5', faceUp: true, rankLabel: '5', suit: 'spades', ariaLabel: 'Five of Spades', selected: true },
];

const COMPACT_PILE: readonly DemoCardSpec[] = [
	{ id: 'm1', faceUp: false, rankLabel: 'K', suit: 'clubs', ariaLabel: 'Face-down card' },
	{ id: 'm2', faceUp: false, rankLabel: 'Q', suit: 'diamonds', ariaLabel: 'Face-down card' },
	{ id: 'm3', faceUp: true, rankLabel: 'J', suit: 'spades', ariaLabel: 'Jack of Spades' },
	{ id: 'm4', faceUp: true, rankLabel: '10', suit: 'hearts', ariaLabel: 'Ten of Hearts' },
	{ id: 'm5', faceUp: true, rankLabel: '9', suit: 'clubs', ariaLabel: 'Nine of Clubs' },
	{ id: 'm6', faceUp: true, rankLabel: '8', suit: 'diamonds', ariaLabel: 'Eight of Diamonds' },
	{ id: 'm7', faceUp: true, rankLabel: '7', suit: 'spades', ariaLabel: 'Seven of Spades' },
	{ id: 'm8', faceUp: true, rankLabel: '6', suit: 'hearts', ariaLabel: 'Six of Hearts' },
	{ id: 'm9', faceUp: true, rankLabel: '5', suit: 'clubs', ariaLabel: 'Five of Clubs' },
];

const DEEP_TIGHT_PILE: readonly DemoCardSpec[] = [
	{ id: 'd1', faceUp: false, rankLabel: 'A', suit: 'spades', ariaLabel: 'Face-down card' },
	{ id: 'd2', faceUp: false, rankLabel: '2', suit: 'hearts', ariaLabel: 'Face-down card' },
	{ id: 'd3', faceUp: false, rankLabel: '3', suit: 'clubs', ariaLabel: 'Face-down card' },
	{ id: 'd4', faceUp: true, rankLabel: 'K', suit: 'spades', ariaLabel: 'King of Spades' },
	{ id: 'd5', faceUp: true, rankLabel: 'Q', suit: 'hearts', ariaLabel: 'Queen of Hearts' },
	{ id: 'd6', faceUp: true, rankLabel: 'J', suit: 'clubs', ariaLabel: 'Jack of Clubs' },
	{ id: 'd7', faceUp: true, rankLabel: '10', suit: 'diamonds', ariaLabel: 'Ten of Diamonds' },
	{ id: 'd8', faceUp: true, rankLabel: '9', suit: 'spades', ariaLabel: 'Nine of Spades' },
	{ id: 'd9', faceUp: true, rankLabel: '8', suit: 'hearts', ariaLabel: 'Eight of Hearts' },
	{ id: 'd10', faceUp: true, rankLabel: '7', suit: 'clubs', ariaLabel: 'Seven of Clubs' },
	{ id: 'd11', faceUp: true, rankLabel: '6', suit: 'diamonds', ariaLabel: 'Six of Diamonds' },
	{ id: 'd12', faceUp: true, rankLabel: '5', suit: 'spades', ariaLabel: 'Five of Spades' },
	{ id: 'd13', faceUp: true, rankLabel: '4', suit: 'hearts', ariaLabel: 'Four of Hearts' },
	{ id: 'd14', faceUp: true, rankLabel: '3', suit: 'clubs', ariaLabel: 'Three of Clubs' },
	{ id: 'd15', faceUp: true, rankLabel: '2', suit: 'diamonds', ariaLabel: 'Two of Diamonds' },
];

const HORIZONTAL_FAN_PILE: readonly DemoCardSpec[] = [
	{ id: 'h1', faceUp: true, rankLabel: '4', suit: 'hearts', ariaLabel: 'Four of Hearts' },
	{ id: 'h2', faceUp: true, rankLabel: '10', suit: 'spades', ariaLabel: 'Ten of Spades' },
	{ id: 'h3', faceUp: true, rankLabel: 'Q', suit: 'diamonds', ariaLabel: 'Queen of Diamonds' },
];

function renderPile(cards: readonly DemoCardSpec[]) {
	return cards.map((card) => (
		<PlayingCard
			key={card.id}
			faceUp={card.faceUp}
			rankLabel={card.rankLabel}
			suit={card.suit}
			fourColor
			selected={card.selected}
			ariaLabel={card.ariaLabel}
		/>
	));
}

const meta = {
	title: 'Components/PlayingCards/PlayingCardCascade',
	component: PlayingCardCascade,
	argTypes: {
		orientation: {
			control: 'inline-radio',
			options: PLAYING_CARD_CASCADE_ORIENTATIONS,
		},
		density: {
			control: 'select',
			options: [undefined, ...PLAYING_CARD_CASCADE_DENSITIES],
		},
		role: {
			control: 'select',
			options: [undefined, ...PLAYING_CARD_CASCADE_ROLES],
		},
	},
	args: {
		orientation: 'vertical',
		role: 'group',
		ariaLabel: 'Tableau column',
	},
} satisfies Meta<typeof PlayingCardCascade>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ComfortableVertical: Story = {
	decorators: [
		(Story) => (
			<div style={{ width: '6.5rem' }}>
				<Story />
			</div>
		),
	],
	render: (args) => <PlayingCardCascade {...args}>{renderPile(COMFORTABLE_PILE)}</PlayingCardCascade>,
	parameters: {
		docs: {
			description: {
				story: 'Short vertical tableau cascade automatically resolving to `comfortable` density (`2.25rem` exposed step).',
			},
		},
	},
};

export const CompactVertical: Story = {
	decorators: [
		(Story) => (
			<div style={{ width: '6.5rem' }}>
				<Story />
			</div>
		),
	],
	render: (args) => <PlayingCardCascade {...args}>{renderPile(COMPACT_PILE)}</PlayingCardCascade>,
	parameters: {
		docs: {
			description: {
				story: 'Mid-length 9-card cascade automatically resolving to `compact` density (`1.75rem` step) with face-down and face-up cards.',
			},
		},
	},
};

export const DeepTightVertical: Story = {
	decorators: [
		(Story) => (
			<div style={{ width: '6.5rem' }}>
				<Story />
			</div>
		),
	],
	render: (args) => <PlayingCardCascade {...args}>{renderPile(DEEP_TIGHT_PILE)}</PlayingCardCascade>,
	parameters: {
		docs: {
			description: {
				story: 'Deep 15-card solitaire column automatically resolving to `tight` density while maintaining `>= 1.5rem` (24px) WCAG 2.2 AA header clearance on every card.',
			},
		},
	},
};

export const HorizontalFan: Story = {
	args: {
		orientation: 'horizontal',
		ariaLabel: 'Waste pile fan',
	},
	render: (args) => <PlayingCardCascade {...args}>{renderPile(HORIZONTAL_FAN_PILE)}</PlayingCardCascade>,
	parameters: {
		docs: {
			description: {
				story: 'Horizontal overlapping fan suitable for Klondike Draw-3 waste piles.',
			},
		},
	},
};

export const FlatPile: Story = {
	decorators: [
		(Story) => (
			<div style={{ width: '6.5rem' }}>
				<Story />
			</div>
		),
	],
	args: {
		orientation: 'flat',
		ariaLabel: 'Foundation stack',
	},
	render: (args) => <PlayingCardCascade {...args}>{renderPile(HORIZONTAL_FAN_PILE)}</PlayingCardCascade>,
	parameters: {
		docs: {
			description: {
				story: 'Flat stacked pile overlaying cards on the same grid cell for Stock or Foundation stacks.',
			},
		},
	},
};
