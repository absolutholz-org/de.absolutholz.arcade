import i18next, { type i18n as I18nInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { SUPPORTED_LANGUAGES } from '../constants/languages.js';
import { deAnagram } from '../locales/de/anagram.js';
import { deBackgammon } from '../locales/de/backgammon.js';
import { deBridges } from '../locales/de/bridges.js';
import { deCascade } from '../locales/de/cascade.js';
import { deClockPatience } from '../locales/de/clock-patience.js';
import { deCodebreaker } from '../locales/de/codebreaker.js';
import { deColorFlood } from '../locales/de/color-flood.js';
import { deColorMap } from '../locales/de/color-map.js';
import { deCommon } from '../locales/de/common.js';
import { deDiceBingo } from '../locales/de/dice-bingo.js';
import { deDropFour } from '../locales/de/drop-four.js';
import { deFreeCell } from '../locales/de/freecell.js';
import { deFutoshiki } from '../locales/de/futoshiki.js';
import { deKlondike } from '../locales/de/klondike.js';
import { deLasers } from '../locales/de/lasers.js';
import { deLiquidSort } from '../locales/de/liquid-sort.js';
import { deMedals } from '../locales/de/medals.js';
import { deMinesweeper } from '../locales/de/minesweeper.js';
import { deNet } from '../locales/de/net.js';
import { deNonogram } from '../locales/de/nonogram.js';
import { dePentominoes } from '../locales/de/pentominoes.js';
import { dePyramid } from '../locales/de/pyramid.js';
import { deSpider } from '../locales/de/spider.js';
import { deStarBattle } from '../locales/de/star-battle.js';
import { deSudoku } from '../locales/de/sudoku.js';
import { deTaxonomy } from '../locales/de/taxonomy.js';
import { deTents } from '../locales/de/tents.js';
import { deTicTacToe } from '../locales/de/tictactoe.js';
import { deTracks } from '../locales/de/tracks.js';
import { deTriPeaks } from '../locales/de/tripeaks.js';
import { deUndead } from '../locales/de/undead.js';
import { deUntangle } from '../locales/de/untangle.js';
import { deWar } from '../locales/de/war.js';
import { enAnagram } from '../locales/en/anagram.js';
import { enBackgammon } from '../locales/en/backgammon.js';
import { enBridges } from '../locales/en/bridges.js';
import { enCascade } from '../locales/en/cascade.js';
import { enClockPatience } from '../locales/en/clock-patience.js';
import { enCodebreaker } from '../locales/en/codebreaker.js';
import { enColorFlood } from '../locales/en/color-flood.js';
import { enColorMap } from '../locales/en/color-map.js';
import { enCommon } from '../locales/en/common.js';
import { enDiceBingo } from '../locales/en/dice-bingo.js';
import { enDropFour } from '../locales/en/drop-four.js';
import { enFreeCell } from '../locales/en/freecell.js';
import { enFutoshiki } from '../locales/en/futoshiki.js';
import { enKlondike } from '../locales/en/klondike.js';
import { enLasers } from '../locales/en/lasers.js';
import { enLiquidSort } from '../locales/en/liquid-sort.js';
import { enMedals } from '../locales/en/medals.js';
import { enMinesweeper } from '../locales/en/minesweeper.js';
import { enNet } from '../locales/en/net.js';
import { enNonogram } from '../locales/en/nonogram.js';
import { enPentominoes } from '../locales/en/pentominoes.js';
import { enPyramid } from '../locales/en/pyramid.js';
import { enSpider } from '../locales/en/spider.js';
import { enStarBattle } from '../locales/en/star-battle.js';
import { enSudoku } from '../locales/en/sudoku.js';
import { enTaxonomy } from '../locales/en/taxonomy.js';
import { enTents } from '../locales/en/tents.js';
import { enTicTacToe } from '../locales/en/tictactoe.js';
import { enTracks } from '../locales/en/tracks.js';
import { enTriPeaks } from '../locales/en/tripeaks.js';
import { enUndead } from '../locales/en/undead.js';
import { enUntangle } from '../locales/en/untangle.js';
import { enWar } from '../locales/en/war.js';
import { frAnagram } from '../locales/fr/anagram.js';
import { frBackgammon } from '../locales/fr/backgammon.js';
import { frBridges } from '../locales/fr/bridges.js';
import { frCascade } from '../locales/fr/cascade.js';
import { frClockPatience } from '../locales/fr/clock-patience.js';
import { frCodebreaker } from '../locales/fr/codebreaker.js';
import { frColorFlood } from '../locales/fr/color-flood.js';
import { frColorMap } from '../locales/fr/color-map.js';
import { frCommon } from '../locales/fr/common.js';
import { frDiceBingo } from '../locales/fr/dice-bingo.js';
import { frDropFour } from '../locales/fr/drop-four.js';
import { frFreeCell } from '../locales/fr/freecell.js';
import { frFutoshiki } from '../locales/fr/futoshiki.js';
import { frKlondike } from '../locales/fr/klondike.js';
import { frLasers } from '../locales/fr/lasers.js';
import { frLiquidSort } from '../locales/fr/liquid-sort.js';
import { frMedals } from '../locales/fr/medals.js';
import { frMinesweeper } from '../locales/fr/minesweeper.js';
import { frNet } from '../locales/fr/net.js';
import { frNonogram } from '../locales/fr/nonogram.js';
import { frPentominoes } from '../locales/fr/pentominoes.js';
import { frPyramid } from '../locales/fr/pyramid.js';
import { frSpider } from '../locales/fr/spider.js';
import { frStarBattle } from '../locales/fr/star-battle.js';
import { frSudoku } from '../locales/fr/sudoku.js';
import { frTaxonomy } from '../locales/fr/taxonomy.js';
import { frTents } from '../locales/fr/tents.js';
import { frTicTacToe } from '../locales/fr/tictactoe.js';
import { frTracks } from '../locales/fr/tracks.js';
import { frTriPeaks } from '../locales/fr/tripeaks.js';
import { frUndead } from '../locales/fr/undead.js';
import { frUntangle } from '../locales/fr/untangle.js';
import { frWar } from '../locales/fr/war.js';
import { ptAnagram } from '../locales/pt/anagram.js';
import { ptBackgammon } from '../locales/pt/backgammon.js';
import { ptBridges } from '../locales/pt/bridges.js';
import { ptCascade } from '../locales/pt/cascade.js';
import { ptClockPatience } from '../locales/pt/clock-patience.js';
import { ptCodebreaker } from '../locales/pt/codebreaker.js';
import { ptColorFlood } from '../locales/pt/color-flood.js';
import { ptColorMap } from '../locales/pt/color-map.js';
import { ptCommon } from '../locales/pt/common.js';
import { ptDiceBingo } from '../locales/pt/dice-bingo.js';
import { ptDropFour } from '../locales/pt/drop-four.js';
import { ptFreeCell } from '../locales/pt/freecell.js';
import { ptFutoshiki } from '../locales/pt/futoshiki.js';
import { ptKlondike } from '../locales/pt/klondike.js';
import { ptLasers } from '../locales/pt/lasers.js';
import { ptLiquidSort } from '../locales/pt/liquid-sort.js';
import { ptMedals } from '../locales/pt/medals.js';
import { ptMinesweeper } from '../locales/pt/minesweeper.js';
import { ptNet } from '../locales/pt/net.js';
import { ptNonogram } from '../locales/pt/nonogram.js';
import { ptPentominoes } from '../locales/pt/pentominoes.js';
import { ptPyramid } from '../locales/pt/pyramid.js';
import { ptSpider } from '../locales/pt/spider.js';
import { ptStarBattle } from '../locales/pt/star-battle.js';
import { ptSudoku } from '../locales/pt/sudoku.js';
import { ptTaxonomy } from '../locales/pt/taxonomy.js';
import { ptTents } from '../locales/pt/tents.js';
import { ptTicTacToe } from '../locales/pt/tictactoe.js';
import { ptTracks } from '../locales/pt/tracks.js';
import { ptTriPeaks } from '../locales/pt/tripeaks.js';
import { ptUndead } from '../locales/pt/undead.js';
import { ptUntangle } from '../locales/pt/untangle.js';
import { ptWar } from '../locales/pt/war.js';
import type { TranslationResources } from '../types/i18n.types.js';
import { resolveInitialLanguage } from '../utils/detection.js';

export const resources: TranslationResources = {
	en: {
		common: enCommon,
		sudoku: enSudoku,
		minesweeper: enMinesweeper,
		nonogram: enNonogram,
		'star-battle': enStarBattle,
		bridges: enBridges,
		tracks: enTracks,
		'liquid-sort': enLiquidSort,
		tents: enTents,
		anagram: enAnagram,
		untangle: enUntangle,
		net: enNet,
		'color-flood': enColorFlood,
		'color-map': enColorMap,
		'dice-bingo': enDiceBingo,
		pentominoes: enPentominoes,
		tictactoe: enTicTacToe,
		'drop-four': enDropFour,
		futoshiki: enFutoshiki,
		codebreaker: enCodebreaker,
		undead: enUndead,
		cascade: enCascade,
		lasers: enLasers,
		freecell: enFreeCell,
		klondike: enKlondike,
		spider: enSpider,
		tripeaks: enTriPeaks,
		war: enWar,
		pyramid: enPyramid,
		'clock-patience': enClockPatience,
		backgammon: enBackgammon,
		medals: enMedals,
		taxonomy: enTaxonomy,
	},
	de: {
		common: deCommon,
		sudoku: deSudoku,
		minesweeper: deMinesweeper,
		nonogram: deNonogram,
		'star-battle': deStarBattle,
		bridges: deBridges,
		tracks: deTracks,
		'liquid-sort': deLiquidSort,
		tents: deTents,
		anagram: deAnagram,
		untangle: deUntangle,
		net: deNet,
		'color-flood': deColorFlood,
		'color-map': deColorMap,
		'dice-bingo': deDiceBingo,
		pentominoes: dePentominoes,
		tictactoe: deTicTacToe,
		'drop-four': deDropFour,
		futoshiki: deFutoshiki,
		codebreaker: deCodebreaker,
		undead: deUndead,
		cascade: deCascade,
		lasers: deLasers,
		freecell: deFreeCell,
		klondike: deKlondike,
		spider: deSpider,
		tripeaks: deTriPeaks,
		war: deWar,
		pyramid: dePyramid,
		'clock-patience': deClockPatience,
		backgammon: deBackgammon,
		medals: deMedals,
		taxonomy: deTaxonomy,
	},
	fr: {
		common: frCommon,
		sudoku: frSudoku,
		minesweeper: frMinesweeper,
		nonogram: frNonogram,
		'star-battle': frStarBattle,
		bridges: frBridges,
		tracks: frTracks,
		'liquid-sort': frLiquidSort,
		tents: frTents,
		anagram: frAnagram,
		untangle: frUntangle,
		net: frNet,
		'color-flood': frColorFlood,
		'color-map': frColorMap,
		'dice-bingo': frDiceBingo,
		pentominoes: frPentominoes,
		tictactoe: frTicTacToe,
		'drop-four': frDropFour,
		futoshiki: frFutoshiki,
		codebreaker: frCodebreaker,
		undead: frUndead,
		cascade: frCascade,
		lasers: frLasers,
		freecell: frFreeCell,
		klondike: frKlondike,
		spider: frSpider,
		tripeaks: frTriPeaks,
		war: frWar,
		pyramid: frPyramid,
		'clock-patience': frClockPatience,
		backgammon: frBackgammon,
		medals: frMedals,
		taxonomy: frTaxonomy,
	},
	pt: {
		common: ptCommon,
		sudoku: ptSudoku,
		minesweeper: ptMinesweeper,
		nonogram: ptNonogram,
		'star-battle': ptStarBattle,
		bridges: ptBridges,
		tracks: ptTracks,
		'liquid-sort': ptLiquidSort,
		tents: ptTents,
		anagram: ptAnagram,
		untangle: ptUntangle,
		net: ptNet,
		'color-flood': ptColorFlood,
		'color-map': ptColorMap,
		'dice-bingo': ptDiceBingo,
		pentominoes: ptPentominoes,
		tictactoe: ptTicTacToe,
		'drop-four': ptDropFour,
		futoshiki: ptFutoshiki,
		codebreaker: ptCodebreaker,
		undead: ptUndead,
		cascade: ptCascade,
		lasers: ptLasers,
		freecell: ptFreeCell,
		klondike: ptKlondike,
		spider: ptSpider,
		tripeaks: ptTriPeaks,
		war: ptWar,
		pyramid: ptPyramid,
		'clock-patience': ptClockPatience,
		backgammon: ptBackgammon,
		medals: ptMedals,
		taxonomy: ptTaxonomy,
	},
};

export const i18n: I18nInstance = i18next.createInstance();

i18n.use(initReactI18next).init({
	resources,
	lng: resolveInitialLanguage(),
	fallbackLng: false,
	supportedLngs: SUPPORTED_LANGUAGES.map((item) => item.code),
	defaultNS: 'common',
	ns: [
		'common',
		'sudoku',
		'minesweeper',
		'nonogram',
		'star-battle',
		'bridges',
		'tracks',
		'liquid-sort',
		'tents',
		'anagram',
		'untangle',
		'net',
		'color-flood',
		'color-map',
		'dice-bingo',
		'pentominoes',
		'tictactoe',
		'drop-four',
		'futoshiki',
		'codebreaker',
		'undead',
		'cascade',
		'lasers',
		'freecell',
		'klondike',
		'spider',
		'tripeaks',
		'war',
		'pyramid',
		'clock-patience',
		'backgammon',
		'medals',
		'taxonomy',
	],
	interpolation: {
		escapeValue: false,
	},
});
