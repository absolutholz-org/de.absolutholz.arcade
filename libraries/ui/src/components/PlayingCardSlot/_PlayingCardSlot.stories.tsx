import type { Meta, StoryObj } from '@storybook/react-vite';
import { PlayingCardSlot } from './_PlayingCardSlot';
import { PLAYING_CARD_SLOT_ELEMENTS, PLAYING_CARD_SLOT_SUITS } from './_PlayingCardSlot.constants';

const meta = {
	title: 'Components/PlayingCards/PlayingCardSlot',
	component: PlayingCardSlot,
	decorators: [
		(Story) => (
			<div style={{ width: '6.5rem' }}>
				<Story />
			</div>
		),
	],
	argTypes: {
		suitWatermark: {
			control: 'select',
			options: [undefined, ...PLAYING_CARD_SLOT_SUITS],
		},
		as: {
			control: 'inline-radio',
			options: PLAYING_CARD_SLOT_ELEMENTS,
		},
	},
	args: {
		ariaLabel: 'Empty free cell',
		as: 'button',
		highlighted: false,
		disabled: false,
	},
} satisfies Meta<typeof PlayingCardSlot>;

export default meta;
type Story = StoryObj<typeof meta>;

export const EmptyWell: Story = {
	parameters: {
		docs: {
			description: {
				story: 'Default fluid 5:7 empty card slot well filling its parent column width for FreeCell open cells or empty tableau columns.',
			},
		},
	},
};

export const FoundationSpades: Story = {
	args: {
		suitWatermark: 'spades',
		ariaLabel: 'Empty Spades foundation',
	},
	parameters: {
		docs: {
			description: {
				story: 'Foundation target slot displaying a subtle inline SVG Spades suit watermark.',
			},
		},
	},
};

export const FoundationHearts: Story = {
	args: {
		suitWatermark: 'hearts',
		ariaLabel: 'Empty Hearts foundation',
	},
	parameters: {
		docs: {
			description: {
				story: 'Foundation target slot displaying a subtle inline SVG Hearts suit watermark.',
			},
		},
	},
};

export const HighlightedDropTarget: Story = {
	args: {
		suitWatermark: 'diamonds',
		highlighted: true,
		ariaLabel: 'Empty Diamonds foundation, valid destination',
	},
	parameters: {
		docs: {
			description: {
				story: 'Highlighted valid drop or placement destination with solid accent boundary and Forced Colors Mode support.',
			},
		},
	},
};

export const LabeledSlot: Story = {
	args: {
		label: 'A',
		ariaLabel: 'Empty Ace foundation',
	},
	parameters: {
		docs: {
			description: {
				story: 'Empty card slot displaying a short localized visual label instead of a suit watermark.',
			},
		},
	},
};

export const DisabledSlot: Story = {
	args: {
		suitWatermark: 'clubs',
		disabled: true,
		ariaLabel: 'Locked Clubs foundation',
	},
	parameters: {
		docs: {
			description: {
				story: 'Disabled card slot state when no legal placement or recycle action is available.',
			},
		},
	},
};
