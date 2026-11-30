import type { AnagramTranslationContract } from '../../schemas/anagram.schema.js';
import { enAnagram } from '../en/anagram.js';

// English placeholder until the de translation is approved.
export const deAnagram: AnagramTranslationContract = {
	...enAnagram,
	description: 'Bilde gültige Wörter aus den Buchstaben, bevor die Zeit abläuft.',
	difficulty: {
		...enAnagram.difficulty,
		easy: 'Leicht',
		easyDimensions: '5 Buchstaben',
		easyDesc: 'Einsteigerfreundliche Buchstabenreihen mit vielen Vokalen (~6–12 Wörter).',
		medium: 'Mittel',
		mediumDimensions: '6 Buchstaben',
		mediumDesc: 'Klassische Anagramm-Balance (~15–25 Wörter).',
		hard: 'Schwer',
		hardDimensions: '7 Buchstaben',
		hardDesc: 'Anspruchsvolle Wortschatzsuche (~30–50 Wörter).',
		expert: 'Experte',
		expertDimensions: '8 Buchstaben (Min. 4)',
		expertDesc: 'Keine 3-Buchstaben-Füllwörter; Fokus auf längere Wortstämme.',
		master: 'Meister',
		masterDimensions: '9 Buchstaben (Min. 4)',
		masterDesc: 'Maximale 9-Buchstaben-Racks für echte Wortakrobaten (~20–40 Wörter).',
	},
};
