import { css } from '@linaria/core';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { radiusScale } from '../../styles/radius/radius.constants';
import { themeColor } from '../../styles/theme/theme.utils';
import { Text } from '../Text';
import { ColorblindPattern } from '.';
import { COLORBLIND_PATTERN_COUNT, COLORBLIND_PATTERN_VARIANTS } from './_ColorblindPattern.constants';

const previewFrame = css`
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 0.75rem;
`;

const swatchBox = css`
	position: relative;
	width: 6rem;
	height: 6rem;
	border-radius: ${radiusScale.md};
	border: 1px solid ${themeColor('container-2')};
	overflow: hidden;

	&[data-variant='tile'] {
		background-color: ${themeColor('rainbow-2')};
		color: oklch(from ${themeColor('rainbow-2')} clamp(0.12, (0.62 - l) * 100, 0.98) 0.02 h);
	}

	&[data-variant='region'] {
		background-color: oklch(from ${themeColor('rainbow-7')} l c h / 0.26);
		color: ${themeColor('text-1')};
	}

	@media (forced-colors: active) {
		border-color: CanvasText;
	}
`;

const meta = {
	component: ColorblindPattern,
	title: 'Components/ColorblindPattern',
	tags: ['autodocs'],
	parameters: {
		layout: 'centered',
		docs: {
			description: {
				component:
					'Decorative geometric SVG pattern overlay supplying 12 non-color visual cues for game tiles, liquid segments, and board regions with full Forced Colors Mode support.',
			},
		},
	},
	decorators: [
		(Story, context) => {
			const safeIndex = Number.isFinite(context.args.index) ? Math.trunc(context.args.index) : 0;
			const normalized =
				((safeIndex % COLORBLIND_PATTERN_COUNT) + COLORBLIND_PATTERN_COUNT) % COLORBLIND_PATTERN_COUNT;
			return (
				<div className={previewFrame}>
					<div className={swatchBox} data-variant={context.args.variant ?? 'tile'}>
						<Story />
					</div>
					<Text variant="small">Pattern #{normalized}</Text>
				</div>
			);
		},
	],
	argTypes: {
		index: {
			control: { type: 'number', min: 0, max: COLORBLIND_PATTERN_COUNT - 1, step: 1 },
			description: 'Zero-based pattern index (normalized modulo 12)',
		},
		variant: {
			control: 'radio',
			options: COLORBLIND_PATTERN_VARIANTS,
			description: 'Overlay opacity preset for solid tiles vs. board regions',
		},
	},
	args: {
		index: 0,
		variant: 'tile',
	},
} satisfies Meta<typeof ColorblindPattern>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
	parameters: {
		docs: {
			description: {
				story: 'Default `tile` variant rendered over a solid themed game tile swatch using contrasting `currentColor` ink.',
			},
		},
	},
	args: {
		index: 0,
		variant: 'tile',
	},
};

export const RegionVariant: Story = {
	parameters: {
		docs: {
			description: {
				story: 'Subtle `region` variant tailored for tinted puzzle board regions where tokens or marks sit above the pattern.',
			},
		},
	},
	args: {
		index: 6,
		variant: 'region',
	},
};

export const PatternPreview: Story = {
	parameters: {
		docs: {
			description: {
				story: 'Interactive swatch for scrubbing across all 12 geometric patterns (0–11) via the Controls panel.',
			},
		},
	},
	args: {
		index: 4,
		variant: 'tile',
	},
};
