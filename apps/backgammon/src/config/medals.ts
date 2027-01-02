import type { AchievementDefinition } from '@arcade/lib-medals';

export const BACKGAMMON_MEDAL_DEFINITIONS: readonly AchievementDefinition<'backgammon'>[] = [
	{
		id: 'bg_first_win',
		type: 'standalone',
		tier: 'bronze',
		target: 1,
		titleKey: 'medals.backgammon.first_win.title',
		descriptionKey: 'medals.backgammon.first_win.desc',
		icon: 'trophy-bronze',
		evaluate: ({ updatedBaseStats }) => ({
			unlocked: updatedBaseStats.gamesWon >= 1,
			progress: Math.min(1, updatedBaseStats.gamesWon),
			target: 1,
		}),
	},
	{
		id: 'bg_wins_10',
		type: 'standalone',
		tier: 'silver',
		target: 10,
		titleKey: 'medals.backgammon.wins_10.title',
		descriptionKey: 'medals.backgammon.wins_10.desc',
		icon: 'trophy-silver',
		evaluate: ({ updatedBaseStats }) => ({
			unlocked: updatedBaseStats.gamesWon >= 10,
			progress: Math.min(10, updatedBaseStats.gamesWon),
			target: 10,
		}),
	},
	{
		id: 'bg_gammon',
		type: 'standalone',
		tier: 'gold',
		target: 1,
		titleKey: 'medals.backgammon.gammon.title',
		descriptionKey: 'medals.backgammon.gammon.desc',
		icon: 'star',
		evaluate: ({ updatedCustomStats }) => {
			const count = updatedCustomStats.gammonsWon ?? 0;
			return {
				unlocked: count >= 1,
				progress: Math.min(1, count),
				target: 1,
			};
		},
	},
	{
		id: 'bg_hits_5',
		type: 'standalone',
		tier: 'silver',
		target: 5,
		titleKey: 'medals.backgammon.hits_5.title',
		descriptionKey: 'medals.backgammon.hits_5.desc',
		icon: 'lightning',
		evaluate: ({ updatedCustomStats }) => {
			const maxHits = updatedCustomStats.maxHitsInMatch ?? 0;
			return {
				unlocked: maxHits >= 5,
				progress: Math.min(5, maxHits),
				target: 5,
			};
		},
	},
];
