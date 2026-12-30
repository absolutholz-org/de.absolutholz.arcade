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

export const WAR_MEDAL_DEFINITIONS: readonly AchievementDefinition<'war'>[] = [
	{
		id: 'war_first_win',
		type: 'standalone',
		tier: 'bronze',
		target: 1,
		titleKey: 'medals.war.first_win.title',
		descriptionKey: 'medals.war.first_win.desc',
		icon: 'trophy-bronze',
		evaluate: ({ updatedBaseStats }) => ({
			unlocked: updatedBaseStats.gamesWon >= 1,
			progress: Math.min(1, updatedBaseStats.gamesWon),
			target: 1,
		}),
	},
	{
		id: 'war_victories',
		type: 'ladder',
		tier: 'gold',
		metric: 'total_wins',
		thresholds: {
			bronze: 1,
			silver: 10,
			gold: 25,
		},
		titleKey: 'medals.war.victories.title',
		descriptionKey: 'medals.war.victories.desc',
		icon: 'trophy-gold',
		evaluate: ({ updatedBaseStats }) => evaluateLadder(updatedBaseStats.gamesWon, 1, 10, 25),
	},
	{
		id: 'war_survivor',
		type: 'standalone',
		tier: 'silver',
		target: 2,
		titleKey: 'medals.war.war_survivor.title',
		descriptionKey: 'medals.war.war_survivor.desc',
		icon: 'sparkles',
		evaluate: ({ updatedCustomStats }) => {
			const depth = updatedCustomStats.maxWarDepth ?? 0;
			return {
				unlocked: depth >= 2,
				progress: Math.min(2, depth),
				target: 2,
			};
		},
	},
	{
		id: 'war_classic_conqueror',
		type: 'standalone',
		tier: 'gold',
		target: 1,
		titleKey: 'medals.war.classic_conqueror.title',
		descriptionKey: 'medals.war.classic_conqueror.desc',
		icon: 'star',
		evaluate: ({ updatedCustomStats }) => {
			const count = updatedCustomStats.classicWins ?? 0;
			return {
				unlocked: count >= 1,
				progress: Math.min(1, count),
				target: 1,
			};
		},
	},
];

export default WAR_MEDAL_DEFINITIONS;
