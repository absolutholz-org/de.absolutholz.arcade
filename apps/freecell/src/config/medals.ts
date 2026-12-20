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

export const FREECELL_MEDAL_DEFINITIONS: readonly AchievementDefinition<'freecell'>[] = [
	{
		id: 'freecell_first_win',
		type: 'standalone',
		tier: 'bronze',
		target: 1,
		titleKey: 'medals.freecell.first_win.title',
		descriptionKey: 'medals.freecell.first_win.desc',
		icon: 'trophy-bronze',
		evaluate: ({ updatedBaseStats }) => ({
			unlocked: updatedBaseStats.gamesWon >= 1,
			progress: Math.min(1, updatedBaseStats.gamesWon),
			target: 1,
		}),
	},
	{
		id: 'freecell_victories',
		type: 'ladder',
		tier: 'gold',
		metric: 'games_won',
		thresholds: {
			bronze: 5,
			silver: 25,
			gold: 100,
		},
		titleKey: 'medals.freecell.victories.title',
		descriptionKey: 'medals.freecell.victories.desc',
		icon: 'trophy-gold',
		evaluate: ({ updatedBaseStats }) => evaluateLadder(updatedBaseStats.gamesWon, 5, 25, 100),
	},
	{
		id: 'freecell_streaks',
		type: 'ladder',
		tier: 'gold',
		metric: 'win_streak',
		thresholds: {
			bronze: 3,
			silver: 7,
			gold: 15,
		},
		titleKey: 'medals.freecell.streaks.title',
		descriptionKey: 'medals.freecell.streaks.desc',
		icon: 'trophy-gold',
		evaluate: ({ updatedBaseStats }) => evaluateLadder(updatedBaseStats.bestStreak, 3, 7, 15),
	},
	{
		id: 'freecell_speedrun',
		type: 'ladder',
		tier: 'gold',
		thresholds: {
			bronze: 1,
			silver: 2,
			gold: 3,
		},
		titleKey: 'medals.freecell.speedrun.title',
		descriptionKey: 'medals.freecell.speedrun.desc',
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
		id: 'freecell_flawless',
		type: 'standalone',
		tier: 'gold',
		target: 1,
		titleKey: 'medals.freecell.flawless.title',
		descriptionKey: 'medals.freecell.flawless.desc',
		icon: 'star',
		evaluate: ({ updatedCustomStats }) => ({
			unlocked: (updatedCustomStats.flawlessMediumPlusWins ?? 0) >= 1,
			progress: Math.min(1, updatedCustomStats.flawlessMediumPlusWins ?? 0),
			target: 1,
		}),
	},
	{
		id: 'freecell_minimalist',
		type: 'standalone',
		tier: 'silver',
		target: 1,
		titleKey: 'medals.freecell.minimalist.title',
		descriptionKey: 'medals.freecell.minimalist.desc',
		icon: 'star',
		evaluate: ({ updatedCustomStats }) => ({
			unlocked: (updatedCustomStats.minimalistWins ?? 0) >= 1,
			progress: Math.min(1, updatedCustomStats.minimalistWins ?? 0),
			target: 1,
		}),
	},
	{
		id: 'freecell_tight_master',
		type: 'standalone',
		tier: 'gold',
		target: 1,
		titleKey: 'medals.freecell.tight_master.title',
		descriptionKey: 'medals.freecell.tight_master.desc',
		icon: 'trophy-gold',
		evaluate: ({ updatedCustomStats }) => ({
			unlocked: (updatedCustomStats.expertWins ?? 0) >= 1,
			progress: Math.min(1, updatedCustomStats.expertWins ?? 0),
			target: 1,
		}),
	},
];

export default FREECELL_MEDAL_DEFINITIONS;
