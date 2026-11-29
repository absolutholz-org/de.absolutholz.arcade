import type { Meta, StoryObj } from '@storybook/react-vite';
import { GameHeader } from './_GameHeader';

const meta = {
	title: 'Layouts/Game Layout/GameHeader',
	component: GameHeader,
	parameters: {
		layout: 'fullscreen',
	},
} satisfies Meta<typeof GameHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
	args: {
		backHref: '/lobby',
		backLabel: 'Lobby',
		title: 'Easy',
		onOpenSettings: () => {},
	},
};

export const CompactMinimal: Story = {
	name: 'Compact / Minimal',
	args: {
		backHref: '/lobby',
		backLabel: 'Lobby',
		onOpenSettings: () => {},
	},
};

export const LongTitleTruncated: Story = {
	name: 'Long Title / Truncated',
	args: {
		backHref: '/lobby',
		backLabel: 'Lobby',
		title: 'English • 15x15 Expert Master Challenge Mode • Timed',
		onOpenRules: () => {},
		onOpenSettings: () => {},
	},
};
