import type { AnagramTranslationContract } from '../../schemas/anagram.schema.js';
import { enAnagram } from '../en/anagram.js';

// English placeholder until the fr translation is approved.
export const frAnagram: AnagramTranslationContract = {
	...enAnagram,
	description: 'Formez des mots valides avec vos lettres avant la fin du temps imparti.',
	difficulty: {
		...enAnagram.difficulty,
		easy: 'Facile',
		easyDimensions: '5 Lettres',
		easyDesc: 'Tirages accessibles riches en voyelles (~6–12 mots).',
		medium: 'Moyen',
		mediumDimensions: '6 Lettres',
		mediumDesc: 'Équilibre classique d’anagrammes (~15–25 mots).',
		hard: 'Difficile',
		hardDimensions: '7 Lettres',
		hardDesc: 'Recherche lexicale approfondie (~30–50 mots).',
		expert: 'Expert',
		expertDimensions: '8 Lettres (Min. 4)',
		expertDesc: 'Sans mots de 3 lettres ; accent sur les radicaux complexes.',
		master: 'Maître',
		masterDimensions: '9 Lettres (Min. 4)',
		masterDesc: 'Tirages complets de 9 lettres pour une maîtrise lexicale totale (~20–40 mots).',
	},
};
