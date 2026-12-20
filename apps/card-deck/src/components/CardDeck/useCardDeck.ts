import { playCardFlip, playTap, triggerHaptic } from '@arcade/lib-audio';
import { type FrenchDeckCard, isFrenchJoker } from '@arcade/lib-cards/french';
import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
	type CardDeckState,
	clampHandSize,
	createInitialState,
	type DealFaceMode,
	type DeckPresetId,
	dealHand,
	drawOneCard,
	getTotalCardsInShoe,
	hasDrawnCards,
	loadCardDeckState,
	saveCardDeckState,
	setAllHandCardsRevealed,
	shuffleShoe,
	switchPreset,
	toggleHandCardPeek,
} from '../../engine';

export type PendingConfirmAction =
	| { readonly kind: 'shuffle' }
	| { readonly kind: 'preset'; readonly presetId: DeckPresetId };

export function useCardDeck() {
	const { t } = useI18n('common');
	const [state, setState] = useState<CardDeckState>(() => createInitialState('standard-52'));
	const [isHydrated, setIsHydrated] = useState(false);
	const [liveAnnouncement, setLiveAnnouncement] = useState('');
	const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmAction | null>(null);
	const [isRulesOpen, setIsRulesOpen] = useState(false);
	const skipNextSaveRef = useRef(true);

	useEffect(() => {
		let cancelled = false;
		void loadCardDeckState().then((restored) => {
			if (cancelled) return;
			if (restored) {
				setState(restored);
			}
			skipNextSaveRef.current = false;
			setIsHydrated(true);
		});
		return () => {
			cancelled = true;
		};
	}, []);

	useEffect(() => {
		if (!isHydrated || skipNextSaveRef.current) return;
		void saveCardDeckState(state);
	}, [state, isHydrated]);

	const getCardLabel = useCallback(
		(card: FrenchDeckCard): string => {
			if (isFrenchJoker(card)) {
				return card.color === 'red' ? t('tools.card-deck.redJoker') : t('tools.card-deck.blackJoker');
			}
			const rankName = t(`cards.ranks.${card.rank}`);
			const suitName = t(`cards.suits.${card.suit}`);
			return t('cards.labels.card', { rank: rankName, suit: suitName });
		},
		[t],
	);

	const getRankIndexLabel = useCallback(
		(card: FrenchDeckCard): string => {
			if (isFrenchJoker(card)) {
				return t('tools.card-deck.jokerShort');
			}
			return t(`cards.indices.${card.rank}`);
		},
		[t],
	);

	const getPresetLabel = useCallback(
		(presetId: DeckPresetId): string => {
			return t(`tools.card-deck.presets.${presetId}`);
		},
		[t],
	);

	const handleDrawOne = useCallback(() => {
		const result = drawOneCard(state);
		if (!result.drawn) {
			setLiveAnnouncement(t('tools.card-deck.announceEmpty'));
			return;
		}
		playCardFlip();
		triggerHaptic('light');
		setState(result.state);
		setLiveAnnouncement(
			t('tools.card-deck.announceDrawOne', {
				card: getCardLabel(result.drawn),
				remaining: result.state.shoe.length,
			}),
		);
	}, [state, getCardLabel, t]);

	const handleDealHand = useCallback(() => {
		const result = dealHand(state, state.dealCount, state.dealFaceMode);
		if (result.dealt.length === 0) {
			setLiveAnnouncement(t('tools.card-deck.announceEmpty'));
			return;
		}
		playCardFlip();
		triggerHaptic('medium');
		setState(result.state);

		if (state.dealFaceMode === 'face-down') {
			setLiveAnnouncement(
				t('tools.card-deck.announceDealFaceDown', {
					count: result.dealt.length,
					remaining: result.state.shoe.length,
				}),
			);
		} else {
			const cardList = result.dealt.map((item) => getCardLabel(item.card)).join(', ');
			setLiveAnnouncement(
				t('tools.card-deck.announceDealFaceUp', {
					count: result.dealt.length,
					cards: cardList,
					remaining: result.state.shoe.length,
				}),
			);
		}
	}, [state, getCardLabel, t]);

	const handleToggleCardPeek = useCallback(
		(cardId: string) => {
			const target = state.hand.find((item) => item.card.id === cardId);
			if (!target) return;
			const nextRevealed = !target.revealed;
			playCardFlip();
			triggerHaptic('light');
			setState((prev) => toggleHandCardPeek(prev, cardId));
			setLiveAnnouncement(
				nextRevealed
					? t('tools.card-deck.announceCardPeeked', { card: getCardLabel(target.card) })
					: t('tools.card-deck.announceCardHidden'),
			);
		},
		[state.hand, getCardLabel, t],
	);

	const handleRevealAll = useCallback(() => {
		playCardFlip();
		triggerHaptic('light');
		setState((prev) => setAllHandCardsRevealed(prev, true));
	}, []);

	const handleHideAll = useCallback(() => {
		playCardFlip();
		triggerHaptic('light');
		setState((prev) => setAllHandCardsRevealed(prev, false));
	}, []);

	const executeShuffle = useCallback(() => {
		const nextState = shuffleShoe(state);
		playCardFlip();
		triggerHaptic('medium');
		setState(nextState);
		setPendingConfirm(null);
		setLiveAnnouncement(
			t('tools.card-deck.announceShuffled', {
				preset: getPresetLabel(nextState.presetId),
				total: getTotalCardsInShoe(nextState),
			}),
		);
	}, [state, getPresetLabel, t]);

	const handleRequestShuffle = useCallback(() => {
		if (hasDrawnCards(state)) {
			setPendingConfirm({ kind: 'shuffle' });
			return;
		}
		executeShuffle();
	}, [state, executeShuffle]);

	const executePresetChange = useCallback(
		(presetId: DeckPresetId) => {
			const nextState = switchPreset(state, presetId);
			playCardFlip();
			triggerHaptic('medium');
			setState(nextState);
			setPendingConfirm(null);
			setLiveAnnouncement(
				t('tools.card-deck.announcePresetChanged', {
					preset: getPresetLabel(presetId),
					total: getTotalCardsInShoe(nextState),
				}),
			);
		},
		[state, getPresetLabel, t],
	);

	const handleRequestPresetChange = useCallback(
		(presetId: DeckPresetId) => {
			if (presetId === state.presetId) return;
			if (hasDrawnCards(state)) {
				setPendingConfirm({ kind: 'preset', presetId });
				return;
			}
			executePresetChange(presetId);
		},
		[state, executePresetChange],
	);

	const handleConfirmPending = useCallback(() => {
		if (!pendingConfirm) return;
		if (pendingConfirm.kind === 'shuffle') {
			executeShuffle();
		} else {
			executePresetChange(pendingConfirm.presetId);
		}
	}, [pendingConfirm, executeShuffle, executePresetChange]);

	const handleCancelPending = useCallback(() => {
		setPendingConfirm(null);
	}, []);

	const handleSetDealCount = useCallback((count: number) => {
		playTap();
		const clamped = clampHandSize(count);
		setState((prev) => ({ ...prev, dealCount: clamped }));
	}, []);

	const handleSetDealFaceMode = useCallback((mode: DealFaceMode) => {
		playTap();
		setState((prev) => ({ ...prev, dealFaceMode: mode }));
	}, []);

	const handleToggleFourColor = useCallback((enabled: boolean) => {
		playTap();
		setState((prev) => ({ ...prev, fourColor: enabled }));
	}, []);

	const totalCards = getTotalCardsInShoe(state);
	const remainingCards = state.shoe.length;
	const drawnTotal = state.hand.length + state.discard.length;
	const hasHiddenInHand = state.hand.some((item) => !item.revealed);
	const hasRevealedInHand = state.hand.some((item) => item.revealed);

	return {
		state,
		totalCards,
		remainingCards,
		drawnTotal,
		hasHiddenInHand,
		hasRevealedInHand,
		liveAnnouncement,
		pendingConfirm,
		isRulesOpen,
		setIsRulesOpen,
		getCardLabel,
		getRankIndexLabel,
		getPresetLabel,
		handleDrawOne,
		handleDealHand,
		handleToggleCardPeek,
		handleRevealAll,
		handleHideAll,
		handleRequestShuffle,
		handleRequestPresetChange,
		handleConfirmPending,
		handleCancelPending,
		handleSetDealCount,
		handleSetDealFaceMode,
		handleToggleFourColor,
	};
}
