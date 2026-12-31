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

export const CLOCK_PATIENCE_MEDAL_DEFINITIONS: readonly AchievementDefinition<'clock-patience'>[] = [
	{
		id: 'clock_first_win',
		type: 'standalone',
		tier: 'bronze',
		target: 1,
		titleKey: 'medals.clock-patience.first_win.title',
		descriptionKey: 'medals.clock-patience.first_win.desc',
		icon: 'trophy-bronze',
		evaluate: ({ updatedBaseStats }) => ({
			unlocked: updatedBaseStats.gamesWon >= 1,
			progress: Math.min(1, updatedBaseStats.gamesWon),
			target: 1,
		}),
	},
	{
		id: 'clock_victories',
		type: 'ladder',
		tier: 'gold',
		metric: 'games_won',
		thresholds: {
			bronze: 5,
			silver: 25,
			gold: 100,
		},
		titleKey: 'medals.clock-patience.victories.title',
		descriptionKey: 'medals.clock-patience.victories.desc',
		icon: 'trophy-gold',
		evaluate: ({ updatedBaseStats }) => evaluateLadder(updatedBaseStats.gamesWon, 5, 25, 100),
	},
	{
		id: 'clock_streaks',
		type: 'ladder',
		tier: 'gold',
		metric: 'win_streak',
		thresholds: {
			bronze: 2,
			silver: 5,
			gold: 10,
		},
		titleKey: 'medals.clock-patience.streaks.title',
		descriptionKey: 'medals.clock-patience.streaks.desc',
		icon: 'trophy-gold',
		evaluate: ({ updatedBaseStats }) => evaluateLadder(updatedBaseStats.bestStreak, 2, 5, 10),
	},
	{
		id: 'clock_speedrun',
		type: 'ladder',
		tier: 'gold',
		thresholds: {
			bronze: 1,
			silver: 2,
			gold: 3,
		},
		titleKey: 'medals.clock-patience.speedrun.title',
		descriptionKey: 'medals.clock-patience.speedrun.desc',
		icon: 'sparkles',
		evaluate: ({ updatedCustomStats }) => {
			const fastest = updatedCustomStats.fastestWinSeconds ?? null;
			const bronzeUnlocked = fastest !== null && fastest > 0 && fastest <= 120;
			const silverUnlocked = fastest !== null && fastest > 0 && fastest <= 75;
			const goldUnlocked = fastest !== null && fastest > 0 && fastest <= 45;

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
		id: 'clock_flawless',
		type: 'standalone',
		tier: 'gold',
		target: 1,
		titleKey: 'medals.clock-patience.flawless.title',
		descriptionKey: 'medals.clock-patience.flawless.desc',
		icon: 'star',
		evaluate: ({ updatedCustomStats }) => ({
			unlocked: (updatedCustomStats.flawlessWins ?? 0) >= 1,
			progress: Math.min(1, updatedCustomStats.flawlessWins ?? 0),
			target: 1,
		}),
	},
	{
		id: 'clock_expert_champion',
		type: 'standalone',
		tier: 'gold',
		target: 1,
		titleKey: 'medals.clock-patience.expert_champion.title',
		descriptionKey: 'medals.clock-patience.expert_champion.desc',
		icon: 'trophy-gold',
		evaluate: ({ updatedCustomStats }) => ({
			unlocked: (updatedCustomStats.expertWins ?? 0) >= 1,
			progress: Math.min(1, updatedCustomStats.expertWins ?? 0),
			target: 1,
		}),
	},
	{
		id: 'clock_played_10',
		type: 'standalone',
		tier: 'bronze',
		target: 10,
		titleKey: 'medals.clock-patience.played_10.title',
		descriptionKey: 'medals.clock-patience.played_10.desc',
		icon: 'trophy-bronze',
		evaluate: ({ updatedBaseStats }) => ({
			unlocked: updatedBaseStats.gamesPlayed >= 10,
			progress: Math.min(10, updatedBaseStats.gamesPlayed),
			target: 10,
		}),
	},
];

export default CLOCK_PATIENCE_MEDAL_DEFINITIONS;
