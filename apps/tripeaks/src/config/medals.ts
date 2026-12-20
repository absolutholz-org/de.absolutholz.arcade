import type { AchievementDefinition, MedalTier } from '@arcade/lib-medals';

function evaluateLadder(value: number, bronze: number, silver: number, gold: number) {
	let currentTier: MedalTier | null = null;
	let nextThreshold: number | null = bronze;

	if (value >= gold) {
		currentTier = 'gold';
		nextThreshold = null;
	} else if (value >= silver) {
		currentTier = 'silver';
		nextThreshold = gold;
	} else if (value >= bronze) {
		currentTier = 'bronze';
		nextThreshold = silver;
	}

	return {
		currentProgress: value,
		currentTier,
		nextThreshold,
		bronzeUnlocked: value >= bronze,
		silverUnlocked: value >= silver,
		goldUnlocked: value >= gold,
	};
}

export const TRIPEAKS_MEDAL_DEFINITIONS: readonly AchievementDefinition<'tripeaks'>[] = [
	{
		id: 'tripeaks_first_win',
		type: 'standalone',
		tier: 'bronze',
		target: 1,
		titleKey: 'medals.tripeaks.first_win.title',
		descriptionKey: 'medals.tripeaks.first_win.desc',
		icon: 'trophy-bronze',
		evaluate: ({ updatedBaseStats }) => ({
			unlocked: updatedBaseStats.gamesWon >= 1,
			progress: Math.min(1, updatedBaseStats.gamesWon),
			target: 1,
		}),
	},
	{
		id: 'tripeaks_victories',
		type: 'ladder',
		tier: 'gold',
		metric: 'games_won',
		thresholds: {
			bronze: 5,
			silver: 25,
			gold: 100,
		},
		titleKey: 'medals.tripeaks.victories.title',
		descriptionKey: 'medals.tripeaks.victories.desc',
		icon: 'trophy-gold',
		evaluate: ({ updatedBaseStats }) => evaluateLadder(updatedBaseStats.gamesWon, 5, 25, 100),
	},
	{
		id: 'tripeaks_streaks',
		type: 'ladder',
		tier: 'gold',
		metric: 'win_streak',
		thresholds: {
			bronze: 3,
			silver: 7,
			gold: 15,
		},
		titleKey: 'medals.tripeaks.streaks.title',
		descriptionKey: 'medals.tripeaks.streaks.desc',
		icon: 'trophy-gold',
		evaluate: ({ updatedBaseStats }) => evaluateLadder(updatedBaseStats.bestStreak, 3, 7, 15),
	},
	{
		id: 'tripeaks_speedrun',
		type: 'ladder',
		tier: 'gold',
		thresholds: {
			bronze: 1,
			silver: 2,
			gold: 3,
		},
		titleKey: 'medals.tripeaks.speedrun.title',
		descriptionKey: 'medals.tripeaks.speedrun.desc',
		icon: 'sparkles',
		evaluate: ({ updatedCustomStats }) => {
			const fastest = updatedCustomStats.fastestWinSeconds ?? null;
			const bronzeUnlocked = fastest !== null && fastest > 0 && fastest <= 180;
			const silverUnlocked = fastest !== null && fastest > 0 && fastest <= 120;
			const goldUnlocked = fastest !== null && fastest > 0 && fastest <= 75;

			let currentTier: MedalTier | null = null;
			let currentProgress = 0;
			let nextThreshold: number | null = 1;

			if (goldUnlocked) {
				currentTier = 'gold';
				currentProgress = 3;
				nextThreshold = null;
			} else if (silverUnlocked) {
				currentTier = 'silver';
				currentProgress = 2;
				nextThreshold = 3;
			} else if (bronzeUnlocked) {
				currentTier = 'bronze';
				currentProgress = 1;
				nextThreshold = 2;
			}

			return {
				currentProgress,
				currentTier,
				nextThreshold,
				bronzeUnlocked,
				silverUnlocked,
				goldUnlocked,
			};
		},
	},
	{
		id: 'tripeaks_flawless',
		type: 'standalone',
		tier: 'gold',
		target: 1,
		titleKey: 'medals.tripeaks.flawless.title',
		descriptionKey: 'medals.tripeaks.flawless.desc',
		icon: 'star',
		evaluate: ({ updatedCustomStats }) => ({
			unlocked: (updatedCustomStats.flawlessMediumPlusWins ?? 0) >= 1,
			progress: Math.min(1, updatedCustomStats.flawlessMediumPlusWins ?? 0),
			target: 1,
		}),
	},
	{
		id: 'tripeaks_combo_king',
		type: 'ladder',
		tier: 'gold',
		thresholds: {
			bronze: 8,
			silver: 12,
			gold: 16,
		},
		titleKey: 'medals.tripeaks.combo_king.title',
		descriptionKey: 'medals.tripeaks.combo_king.desc',
		icon: 'sparkles',
		evaluate: ({ updatedCustomStats }) => evaluateLadder(updatedCustomStats.bestCardStreak ?? 0, 8, 12, 16),
	},
	{
		id: 'tripeaks_nowrap_master',
		type: 'standalone',
		tier: 'gold',
		target: 1,
		titleKey: 'medals.tripeaks.nowrap_master.title',
		descriptionKey: 'medals.tripeaks.nowrap_master.desc',
		icon: 'trophy-gold',
		evaluate: ({ updatedCustomStats }) => ({
			unlocked: (updatedCustomStats.noWrapWins ?? 0) >= 1,
			progress: Math.min(1, updatedCustomStats.noWrapWins ?? 0),
			target: 1,
		}),
	},
];

export default TRIPEAKS_MEDAL_DEFINITIONS;
