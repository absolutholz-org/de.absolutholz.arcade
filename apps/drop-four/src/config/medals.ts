import type { AchievementDefinition } from '@arcade/lib-medals';

export const DROP_FOUR_MEDAL_DEFINITIONS: readonly AchievementDefinition<'drop-four'>[] = [
	{
		id: 'drop_four_first_win',
		type: 'standalone',
		tier: 'bronze',
		target: 1,
		titleKey: 'medals.drop-four.first_win.title',
		descriptionKey: 'medals.drop-four.first_win.desc',
		icon: 'trophy-bronze',
		evaluate: ({ updatedBaseStats }) => ({
			unlocked: updatedBaseStats.gamesWon >= 1,
			progress: Math.min(1, updatedBaseStats.gamesWon),
			target: 1,
		}),
	},
	{
		id: 'drop_four_victories',
		type: 'ladder',
		tier: 'gold',
		metric: 'total_wins',
		thresholds: {
			bronze: 1,
			silver: 10,
			gold: 25,
		},
		titleKey: 'medals.drop-four.victories.title',
		descriptionKey: 'medals.drop-four.victories.desc',
		icon: 'trophy-gold',
		evaluate: ({ updatedBaseStats }) => {
			const wins = updatedBaseStats.gamesWon;
			let currentTier: 'bronze' | 'silver' | 'gold' | null = null;
			let nextThreshold: number | null = 1;

			if (wins >= 25) {
				currentTier = 'gold';
				nextThreshold = null;
			} else if (wins >= 10) {
				currentTier = 'silver';
				nextThreshold = 25;
			} else if (wins >= 1) {
				currentTier = 'bronze';
				nextThreshold = 10;
			}

			return {
				currentProgress: wins,
				currentTier,
				nextThreshold,
				bronzeUnlocked: wins >= 1,
				silverUnlocked: wins >= 10,
				goldUnlocked: wins >= 25,
			};
		},
	},
	{
		id: 'drop_four_diagonal',
		type: 'standalone',
		tier: 'silver',
		target: 1,
		titleKey: 'medals.drop-four.diagonal.title',
		descriptionKey: 'medals.drop-four.diagonal.desc',
		icon: 'star',
		evaluate: ({ updatedCustomStats }) => {
			const count = updatedCustomStats.diagonalWins ?? 0;
			return {
				unlocked: count >= 1,
				progress: Math.min(1, count),
				target: 1,
			};
		},
	},
	{
		id: 'drop_four_quick_win',
		type: 'standalone',
		tier: 'gold',
		target: 1,
		titleKey: 'medals.drop-four.quick_win.title',
		descriptionKey: 'medals.drop-four.quick_win.desc',
		icon: 'lightning',
		evaluate: ({ updatedCustomStats }) => {
			const count = updatedCustomStats.quickWins ?? 0;
			return {
				unlocked: count >= 1,
				progress: Math.min(1, count),
				target: 1,
			};
		},
	},
];
