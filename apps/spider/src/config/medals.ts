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

export const SPIDER_MEDAL_DEFINITIONS: readonly AchievementDefinition<'spider'>[] = [
	{
		id: 'spider_first_win',
		type: 'standalone',
		tier: 'bronze',
		target: 1,
		titleKey: 'medals.spider.first_win.title',
		descriptionKey: 'medals.spider.first_win.desc',
		icon: 'trophy-bronze',
		evaluate: ({ updatedBaseStats }) => ({
			unlocked: updatedBaseStats.gamesWon >= 1,
			progress: Math.min(1, updatedBaseStats.gamesWon),
			target: 1,
		}),
	},
	{
		id: 'spider_victories',
		type: 'ladder',
		tier: 'gold',
		metric: 'games_won',
		thresholds: {
			bronze: 5,
			silver: 25,
			gold: 100,
		},
		titleKey: 'medals.spider.victories.title',
		descriptionKey: 'medals.spider.victories.desc',
		icon: 'trophy-gold',
		evaluate: ({ updatedBaseStats }) => evaluateLadder(updatedBaseStats.gamesWon, 5, 25, 100),
	},
	{
		id: 'spider_streaks',
		type: 'ladder',
		tier: 'gold',
		metric: 'win_streak',
		thresholds: {
			bronze: 3,
			silver: 7,
			gold: 15,
		},
		titleKey: 'medals.spider.streaks.title',
		descriptionKey: 'medals.spider.streaks.desc',
		icon: 'trophy-gold',
		evaluate: ({ updatedBaseStats }) => evaluateLadder(updatedBaseStats.bestStreak, 3, 7, 15),
	},
	{
		id: 'spider_speedrun',
		type: 'ladder',
		tier: 'gold',
		thresholds: {
			bronze: 1,
			silver: 2,
			gold: 3,
		},
		titleKey: 'medals.spider.speedrun.title',
		descriptionKey: 'medals.spider.speedrun.desc',
		icon: 'sparkles',
		evaluate: ({ updatedCustomStats }) => {
			const fastest = updatedCustomStats.fastestWinSeconds ?? null;
			const bronzeUnlocked = fastest !== null && fastest > 0 && fastest <= 600;
			const silverUnlocked = fastest !== null && fastest > 0 && fastest <= 360;
			const goldUnlocked = fastest !== null && fastest > 0 && fastest <= 240;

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
		id: 'spider_flawless',
		type: 'standalone',
		tier: 'gold',
		target: 1,
		titleKey: 'medals.spider.flawless.title',
		descriptionKey: 'medals.spider.flawless.desc',
		icon: 'star',
		evaluate: ({ updatedCustomStats }) => ({
			unlocked: (updatedCustomStats.flawlessMediumPlusWins ?? 0) >= 1,
			progress: Math.min(1, updatedCustomStats.flawlessMediumPlusWins ?? 0),
			target: 1,
		}),
	},
	{
		id: 'spider_two_suit_master',
		type: 'standalone',
		tier: 'silver',
		target: 1,
		titleKey: 'medals.spider.two_suit_master.title',
		descriptionKey: 'medals.spider.two_suit_master.desc',
		icon: 'star',
		evaluate: ({ updatedCustomStats }) => ({
			unlocked: (updatedCustomStats.twoSuitPlusWins ?? 0) >= 1,
			progress: Math.min(1, updatedCustomStats.twoSuitPlusWins ?? 0),
			target: 1,
		}),
	},
	{
		id: 'spider_four_suit_champion',
		type: 'standalone',
		tier: 'gold',
		target: 1,
		titleKey: 'medals.spider.four_suit_champion.title',
		descriptionKey: 'medals.spider.four_suit_champion.desc',
		icon: 'trophy-gold',
		evaluate: ({ updatedCustomStats }) => ({
			unlocked: (updatedCustomStats.fourSuitWins ?? 0) >= 1,
			progress: Math.min(1, updatedCustomStats.fourSuitWins ?? 0),
			target: 1,
		}),
	},
];

export default SPIDER_MEDAL_DEFINITIONS;
