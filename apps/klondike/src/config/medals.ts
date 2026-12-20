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

export const KLONDIKE_MEDAL_DEFINITIONS: readonly AchievementDefinition<'klondike'>[] = [
	{
		id: 'klondike_first_win',
		type: 'standalone',
		tier: 'bronze',
		target: 1,
		titleKey: 'medals.klondike.first_win.title',
		descriptionKey: 'medals.klondike.first_win.desc',
		icon: 'trophy-bronze',
		evaluate: ({ updatedBaseStats }) => ({
			unlocked: updatedBaseStats.gamesWon >= 1,
			progress: Math.min(1, updatedBaseStats.gamesWon),
			target: 1,
		}),
	},
	{
		id: 'klondike_victories',
		type: 'ladder',
		tier: 'gold',
		metric: 'games_won',
		thresholds: {
			bronze: 5,
			silver: 25,
			gold: 100,
		},
		titleKey: 'medals.klondike.victories.title',
		descriptionKey: 'medals.klondike.victories.desc',
		icon: 'trophy-gold',
		evaluate: ({ updatedBaseStats }) => evaluateLadder(updatedBaseStats.gamesWon, 5, 25, 100),
	},
	{
		id: 'klondike_streaks',
		type: 'ladder',
		tier: 'gold',
		metric: 'win_streak',
		thresholds: {
			bronze: 3,
			silver: 7,
			gold: 15,
		},
		titleKey: 'medals.klondike.streaks.title',
		descriptionKey: 'medals.klondike.streaks.desc',
		icon: 'trophy-gold',
		evaluate: ({ updatedBaseStats }) => evaluateLadder(updatedBaseStats.bestStreak, 3, 7, 15),
	},
	{
		id: 'klondike_speedrun',
		type: 'ladder',
		tier: 'gold',
		thresholds: {
			bronze: 1,
			silver: 2,
			gold: 3,
		},
		titleKey: 'medals.klondike.speedrun.title',
		descriptionKey: 'medals.klondike.speedrun.desc',
		icon: 'sparkles',
		evaluate: ({ updatedCustomStats }) => {
			const fastest = updatedCustomStats.fastestWinSeconds ?? null;
			const bronzeUnlocked = fastest !== null && fastest > 0 && fastest <= 300;
			const silverUnlocked = fastest !== null && fastest > 0 && fastest <= 180;
			const goldUnlocked = fastest !== null && fastest > 0 && fastest <= 120;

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
		id: 'klondike_flawless',
		type: 'standalone',
		tier: 'gold',
		target: 1,
		titleKey: 'medals.klondike.flawless.title',
		descriptionKey: 'medals.klondike.flawless.desc',
		icon: 'star',
		evaluate: ({ updatedCustomStats }) => ({
			unlocked: (updatedCustomStats.flawlessMediumPlusWins ?? 0) >= 1,
			progress: Math.min(1, updatedCustomStats.flawlessMediumPlusWins ?? 0),
			target: 1,
		}),
	},
	{
		id: 'klondike_draw3_master',
		type: 'standalone',
		tier: 'silver',
		target: 1,
		titleKey: 'medals.klondike.draw3_master.title',
		descriptionKey: 'medals.klondike.draw3_master.desc',
		icon: 'star',
		evaluate: ({ updatedCustomStats }) => ({
			unlocked: (updatedCustomStats.draw3Wins ?? 0) >= 1,
			progress: Math.min(1, updatedCustomStats.draw3Wins ?? 0),
			target: 1,
		}),
	},
	{
		id: 'klondike_strict_champion',
		type: 'standalone',
		tier: 'gold',
		target: 1,
		titleKey: 'medals.klondike.strict_champion.title',
		descriptionKey: 'medals.klondike.strict_champion.desc',
		icon: 'trophy-gold',
		evaluate: ({ updatedCustomStats }) => ({
			unlocked: (updatedCustomStats.expertWins ?? 0) >= 1,
			progress: Math.min(1, updatedCustomStats.expertWins ?? 0),
			target: 1,
		}),
	},
];

export default KLONDIKE_MEDAL_DEFINITIONS;
