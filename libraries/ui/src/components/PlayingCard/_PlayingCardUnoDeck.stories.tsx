import type { Meta, StoryObj } from '@storybook/react-vite';
import { Text } from '../Text';
import { PlayingCard } from './_PlayingCard';
import * as S from './_PlayingCardDeckStories.styles';

const CARD_WIDTH_KEYS = ['narrow', 'compact', 'default', 'large'] as const;
const UNO_COLORS = ['red', 'yellow', 'green', 'blue'] as const;
const UNO_COLOR_LABELS: Record<(typeof UNO_COLORS)[number], string> = {
	red: 'Red',
	yellow: 'Yellow',
	green: 'Green',
	blue: 'Blue',
};

const UNO_COLOR_CARDS = [
	{ value: '0', label: 'Zero', copies: 1, symbol: '0', badge: 'circle' },
	{ value: '1', label: 'One', copies: 2, symbol: '1', badge: 'circle' },
	{ value: '2', label: 'Two', copies: 2, symbol: '2', badge: 'circle' },
	{ value: '3', label: 'Three', copies: 2, symbol: '3', badge: 'circle' },
	{ value: '4', label: 'Four', copies: 2, symbol: '4', badge: 'circle' },
	{ value: '5', label: 'Five', copies: 2, symbol: '5', badge: 'circle' },
	{ value: '6', label: 'Six', copies: 2, symbol: '6', badge: 'circle' },
	{ value: '7', label: 'Seven', copies: 2, symbol: '7', badge: 'circle' },
	{ value: '8', label: 'Eight', copies: 2, symbol: '8', badge: 'circle' },
	{ value: '9', label: 'Nine', copies: 2, symbol: '9', badge: 'circle' },
	{ value: '⊘', label: 'Skip', copies: 2, symbol: '⊘', badge: 'skip' },
	{ value: '⇄', label: 'Reverse', copies: 2, symbol: '⇄', badge: 'reverse' },
	{ value: '+2', label: 'Draw Two', copies: 2, symbol: '+2', badge: 'stack' },
] as const;

const UNO_WILD_CARDS = [
	{ value: 'W', label: 'Wild', copies: 4 },
	{ value: '+4', label: 'Wild Draw Four', copies: 4 },
] as const;

function UnoColorBadge({ color, badge }: { color: (typeof UNO_COLORS)[number]; badge: string }) {
	if (badge === 'skip') {
		return (
			<svg
				data-slot="uno-badge"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				strokeWidth="2.5"
				aria-hidden="true"
			>
				<circle cx="12" cy="12" r="8" />
				<line x1="6.5" y1="6.5" x2="17.5" y2="17.5" />
			</svg>
		);
	}
	if (badge === 'reverse') {
		return (
			<svg
				data-slot="uno-badge"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				strokeWidth="2.4"
				strokeLinecap="round"
				strokeLinejoin="round"
				aria-hidden="true"
			>
				<path d="M5 9h14l-3.5-3.5" />
				<path d="M19 15H5l3.5 3.5" />
			</svg>
		);
	}
	if (badge === 'stack') {
		return (
			<svg
				data-slot="uno-badge"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				strokeWidth="2.4"
				aria-hidden="true"
			>
				<rect x="4" y="6" width="10" height="14" rx="2" />
				<rect x="10" y="3" width="10" height="14" rx="2" />
			</svg>
		);
	}

	// Distinct non-color shape per Uno color family for accessibility
	if (color === 'red') {
		return (
			<svg data-slot="uno-badge" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
				<circle cx="12" cy="12" r="8" />
			</svg>
		);
	}
	if (color === 'yellow') {
		return (
			<svg data-slot="uno-badge" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
				<polygon points="12,3 21,19 3,19" />
			</svg>
		);
	}
	if (color === 'green') {
		return (
			<svg data-slot="uno-badge" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
				<rect x="4.5" y="4.5" width="15" height="15" rx="2" />
			</svg>
		);
	}
	return (
		<svg data-slot="uno-badge" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
			<polygon points="12,2.5 21.5,12 12,21.5 2.5,12" />
		</svg>
	);
}

function WildQuadrantIcon() {
	return (
		<svg data-slot="uno-wild-diamond" viewBox="0 0 24 24" aria-hidden="true">
			<path d="M12 2L12 12L2 12Z" style={{ fill: 'var(--color-status-danger)' }} />
			<path d="M12 2L22 12L12 12Z" style={{ fill: 'var(--color-status-warning)' }} />
			<path d="M12 22L22 12L12 12Z" style={{ fill: 'var(--color-status-info)' }} />
			<path d="M12 22L2 12L12 12Z" style={{ fill: 'var(--color-status-success)' }} />
		</svg>
	);
}

type UnoDeckArgs = {
	showDuplicates: boolean;
	cardWidth: (typeof CARD_WIDTH_KEYS)[number];
	faceUp: boolean;
};

function UnoDeckPreview({ showDuplicates, cardWidth, faceUp }: UnoDeckArgs) {
	const totalCards = showDuplicates ? 108 : UNO_COLORS.length * UNO_COLOR_CARDS.length + UNO_WILD_CARDS.length;

	return (
		<S.DeckSection>
			<S.DeckHeader>
				<Text variant="h3" as="h2">
					Uno Deck — {totalCards} Cards
				</Text>
				<Text variant="small">
					Full 108-card deck rendered inside PlayingCard using the Option A split header and distinct
					non-color color-family shapes (circle, triangle, square, diamond).
				</Text>
			</S.DeckHeader>

			{UNO_COLORS.map((color) => (
				<S.SuitGroup key={color}>
					<Text variant="small" as="h3">
						{UNO_COLOR_LABELS[color]}
					</Text>
					<S.CardGrid data-card-width={cardWidth}>
						{UNO_COLOR_CARDS.flatMap((card) => {
							const count = showDuplicates ? card.copies : 1;
							return Array.from({ length: count }, (_, idx) => {
								const copy = idx + 1;
								return (
									<PlayingCard
										key={`${color}-${card.value}-${copy}`}
										as="div"
										faceUp={faceUp}
										ariaLabel={
											faceUp
												? `${UNO_COLOR_LABELS[color]} ${card.label}${count > 1 ? ` (${copy}/${count})` : ''}`
												: 'Face-down card'
										}
									>
										<S.UnoFace data-uno-color={color}>
											<span data-slot="uno-header">
												<span data-slot="uno-rank">{card.value}</span>
												<UnoColorBadge color={color} badge={card.badge} />
											</span>
											<span data-slot="uno-center">
												<span data-slot="uno-symbol">{card.symbol}</span>
											</span>
										</S.UnoFace>
									</PlayingCard>
								);
							});
						})}
					</S.CardGrid>
				</S.SuitGroup>
			))}

			<S.SuitGroup>
				<Text variant="small" as="h3">
					Wild
				</Text>
				<S.CardGrid data-card-width={cardWidth}>
					{UNO_WILD_CARDS.flatMap((card) => {
						const count = showDuplicates ? card.copies : 1;
						return Array.from({ length: count }, (_, idx) => {
							const copy = idx + 1;
							return (
								<PlayingCard
									key={`wild-${card.value}-${copy}`}
									as="div"
									faceUp={faceUp}
									ariaLabel={
										faceUp
											? `${card.label}${count > 1 ? ` (${copy}/${count})` : ''}`
											: 'Face-down card'
									}
								>
									<S.UnoFace data-uno-color="wild">
										<span data-slot="uno-header">
											<span data-slot="uno-rank">{card.value}</span>
											<svg data-slot="uno-badge" viewBox="0 0 24 24" aria-hidden="true">
												<path d="M12 2L22 12L12 22L2 12Z" fill="currentColor" />
											</svg>
										</span>
										<span data-slot="uno-center">
											{card.value === 'W' ? (
												<WildQuadrantIcon />
											) : (
												<span data-slot="uno-symbol">+4</span>
											)}
										</span>
									</S.UnoFace>
								</PlayingCard>
							);
						});
					})}
				</S.CardGrid>
			</S.SuitGroup>
		</S.DeckSection>
	);
}

const meta = {
	title: 'Components/PlayingCards/Uno Deck',
	component: UnoDeckPreview,
	argTypes: {
		cardWidth: {
			control: 'inline-radio',
			options: CARD_WIDTH_KEYS,
		},
	},
	args: {
		showDuplicates: true,
		cardWidth: 'default',
		faceUp: true,
	},
} satisfies Meta<typeof UnoDeckPreview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FullDeck: Story = {
	parameters: {
		docs: {
			description: {
				story: 'Complete 108-card Uno deck (toggle `showDuplicates` for a compact 54-card unique overview). Every color family uses theme tokens plus a distinct non-color shape cue for accessibility.',
			},
		},
	},
};
