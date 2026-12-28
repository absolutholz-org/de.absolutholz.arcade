import type { Meta, StoryObj } from '@storybook/react-vite';
import { PlayingCard } from './_PlayingCard';
import { CARD_ELEMENTS, CARD_SUITS } from './_PlayingCard.constants';

const meta = {
	title: 'Components/PlayingCards/PlayingCard',
	component: PlayingCard,
	decorators: [
		(Story) => (
			<div style={{ width: '6.5rem' }}>
				<Story />
			</div>
		),
	],
	argTypes: {
		suit: {
			control: 'select',
			options: [undefined, ...CARD_SUITS],
		},
		as: {
			control: 'inline-radio',
			options: CARD_ELEMENTS,
		},
	},
	args: {
		faceUp: true,
		rankLabel: 'A',
		suit: 'spades',
		fourColor: false,
		selected: false,
		hinted: false,
		disabled: false,
		as: 'button',
		ariaLabel: 'Ace of Spades',
	},
} satisfies Meta<typeof PlayingCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FaceUp: Story = {
	parameters: {
		docs: {
			description: {
				story: 'Standard face-up playing card with a split top header (bold rank left, suit pip right) and an oversized center pip or court letter filling the lower body at a 5:7 aspect ratio.',
			},
		},
	},
};

export const FaceDown: Story = {
	args: {
		faceUp: false,
		ariaLabel: 'Face-down card',
	},
	parameters: {
		docs: {
			description: {
				story: 'Face-down playing card displaying a geometric SVG lattice framed by cardstock border tokens so overlapped cards remain countable.',
			},
		},
	},
};

export const FourColorDeck: Story = {
	args: {
		rankLabel: '10',
		suit: 'diamonds',
		fourColor: true,
		ariaLabel: 'Ten of Diamonds',
	},
	parameters: {
		docs: {
			description: {
				story: 'Accessible four-color deck mode mapping Diamonds to `status-info` (blue) and Clubs to `status-success` (green) alongside distinct pip geometry.',
			},
		},
	},
};

export const LocalizedGermanCourt: Story = {
	args: {
		rankLabel: 'D',
		suit: 'hearts',
		ariaLabel: 'Herz Dame',
	},
	parameters: {
		docs: {
			description: {
				story: 'Authentic German (ASS Altenburger) corner index (`D` for Dame) paired with the localized German spoken aria-label.',
			},
		},
	},
};

export const LocalizedFrenchCourt: Story = {
	args: {
		rankLabel: 'V',
		suit: 'spades',
		ariaLabel: 'Valet de Pique',
	},
	parameters: {
		docs: {
			description: {
				story: 'Authentic French (Portrait Français) corner index (`V` for Valet) paired with the localized French spoken aria-label.',
			},
		},
	},
};

export const Selected: Story = {
	args: {
		rankLabel: 'K',
		suit: 'spades',
		selected: true,
		ariaLabel: 'King of Spades',
	},
	parameters: {
		docs: {
			description: {
				story: 'Selected card state combining elevation, accent outline, and a non-color SVG checkmark badge for WCAG 2.2 AA and Forced Colors Mode.',
			},
		},
	},
};

export const Hinted: Story = {
	args: {
		rankLabel: '7',
		suit: 'diamonds',
		fourColor: true,
		hinted: true,
		ariaLabel: 'Seven of Diamonds',
	},
	parameters: {
		docs: {
			description: {
				story: 'Hinted card state highlighting a suggested move with a dashed outline and subtle info surface tint.',
			},
		},
	},
};

export const Disabled: Story = {
	args: {
		rankLabel: '4',
		suit: 'clubs',
		disabled: true,
		ariaLabel: 'Four of Clubs',
	},
	parameters: {
		docs: {
			description: {
				story: 'Disabled card state preventing pointer/keyboard activation when a card is locked or buried.',
			},
		},
	},
};

export const CustomFaceContent: Story = {
	args: {
		faceUp: true,
		suit: undefined,
		rankLabel: undefined,
		ariaLabel: 'Draw Two action card',
		children: (
			<div
				style={{
					display: 'grid',
					placeItems: 'center',
					padding: '0.5rem',
					gap: '0.25rem',
					textAlign: 'center',
				}}
			>
				<span style={{ fontSize: '1.25rem', lineHeight: 1 }}>+2</span>
				<svg
					viewBox="0 0 24 24"
					width="28"
					height="28"
					fill="none"
					stroke="currentColor"
					strokeWidth="2.2"
					aria-hidden="true"
				>
					<rect x="4" y="6" width="10" height="14" rx="2" />
					<rect x="10" y="4" width="10" height="14" rx="2" />
				</svg>
			</div>
		),
	},
	parameters: {
		docs: {
			description: {
				story: 'Custom face `children` passed into the `PlayingCard` shell for non-French card systems (such as Uno, Schafkopf, or Sabacc) while inheriting cardstock borders, selection badges, and CSS-variable geometry.',
			},
		},
	},
};
