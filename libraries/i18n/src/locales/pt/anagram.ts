import type { AnagramTranslationContract } from '../../schemas/anagram.schema.js';
import { enAnagram } from '../en/anagram.js';

// English placeholder until the pt translation is approved.
export const ptAnagram: AnagramTranslationContract = {
	...enAnagram,
	description: 'Forme palavras válidas com as letras antes que o tempo se esgote.',
	difficulty: {
		...enAnagram.difficulty,
		easy: 'Fácil',
		easyDimensions: '5 Letras',
		easyDesc: 'Conjuntos acessíveis com muitas vogais (~6–12 palavras).',
		medium: 'Médio',
		mediumDimensions: '6 Letras',
		mediumDesc: 'Equilíbrio clássico de anagramas (~15–25 palavras).',
		hard: 'Difícil',
		hardDimensions: '7 Letras',
		hardDesc: 'Busca avançada de vocabulário (~30–50 palavras).',
		expert: 'Especialista',
		expertDimensions: '8 Letras (Mín. 4)',
		expertDesc: 'Sem palavras de 3 letras; foco em radicais complexos.',
		master: 'Mestre',
		masterDimensions: '9 Letras (Mín. 4)',
		masterDesc: 'Conjuntos de 9 letras para domínio completo do vocabulário (~20–40 palavras).',
	},
};
