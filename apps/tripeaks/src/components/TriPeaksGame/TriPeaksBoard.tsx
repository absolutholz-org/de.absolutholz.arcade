import type { FrenchCard } from '@arcade/lib-cards/french';
import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { PlayingCard } from '@arcade/lib-ui/components/PlayingCard';
import { PlayingCardSlot } from '@arcade/lib-ui/components/PlayingCardSlot';
import { type JSX, type KeyboardEvent, useEffect, useRef } from 'react';
import type { TriPeaksBoardState, TriPeaksMove } from '../../engine/types';
import { canMatchRank, getTopWasteCard, isSlotUncovered } from '../../engine/validator';
import * as S from './TriPeaksGame.styles';

export type BoardFocusTarget = { readonly zone: 'stock' } | { readonly zone: 'tableau'; readonly slotIndex: number };

export interface TriPeaksBoardProps {
	readonly board: TriPeaksBoardState;
	readonly hintMove: TriPeaksMove | null;
	readonly focusTarget: BoardFocusTarget;
	readonly disabled: boolean;
	readonly onFocusChange: (target: BoardFocusTarget) => void;
	readonly onPlayCard: (slotIndex: number) => void;
	readonly onDrawStock: () => void;
	readonly onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

function isSameFocus(a: BoardFocusTarget, b: BoardFocusTarget): boolean {
	if (a.zone !== b.zone) return false;
	if (a.zone === 'stock' && b.zone === 'stock') return true;
	if (a.zone === 'tableau' && b.zone === 'tableau') return a.slotIndex === b.slotIndex;
	return false;
}

function getFocusElementId(target: BoardFocusTarget): string {
	if (target.zone === 'stock') return 'tp-stock';
	return `tp-slot-${target.slotIndex}`;
}

export function TriPeaksBoard({
	board,
	hintMove,
	focusTarget,
	disabled,
	onFocusChange,
	onPlayCard,
	onDrawStock,
	onKeyDown,
}: TriPeaksBoardProps): JSX.Element {
	const { t } = useI18n('tripeaks');
	const { t: tCommon } = useI18n('common');
	const boardRef = useRef<HTMLDivElement | null>(null);
	const pyramidScrollRef = useRef<HTMLDivElement | null>(null);

	// Center the scrollable pyramid horizontally on narrow mobile viewports on mount
	useEffect(() => {
		const container = pyramidScrollRef.current;
		if (container && container.scrollWidth > container.clientWidth) {
			container.scrollLeft = Math.round((container.scrollWidth - container.clientWidth) / 2);
		}
	}, []);

	const prevFocusIdRef = useRef<string | null>(null);
	useEffect(() => {
		const nextId = getFocusElementId(focusTarget);
		if (prevFocusIdRef.current !== null && prevFocusIdRef.current !== nextId) {
			const container = boardRef.current;
			if (container?.contains(document.activeElement)) {
				const targetEl = document.getElementById(nextId);
				targetEl?.focus();
			}
		}
		prevFocusIdRef.current = nextId;
	}, [focusTarget]);

	const getRankLabel = (card: FrenchCard): string => tCommon(`cards.indices.${card.rank}` as 'cards.indices.1');

	const getCardAriaLabel = (card: FrenchCard): string =>
		tCommon('cards.labels.card', {
			rank: tCommon(`cards.ranks.${card.rank}` as 'cards.ranks.1'),
			suit: tCommon(`cards.suits.${card.suit}` as 'cards.suits.spades'),
		});

	const topWaste = getTopWasteCard(board);
	const stockCount = board.stock.length;
	const isHintStock = hintMove?.type === 'draw-stock';
	const isStockFocused = isSameFocus(focusTarget, { zone: 'stock' });

	const stockAriaLabel = stockCount === 0 ? t('aria.stockEmpty') : t('aria.stockDrawCard', { count: stockCount });

	return (
		<S.BoardContainer ref={boardRef} role="application" aria-label={t('aria.boardLabel')} onKeyDown={onKeyDown}>
			<S.PyramidScrollContainer ref={pyramidScrollRef}>
				<S.PyramidGrid role="group" aria-label={t('aria.peaksLabel')}>
					{board.tableau.map((slot) => {
						if (slot.card === null) {
							return null;
						}

						const uncovered = isSlotUncovered(board, slot.index);
						const isPlayable =
							!disabled &&
							uncovered &&
							slot.card.faceUp &&
							topWaste !== null &&
							canMatchRank(slot.card.rank, topWaste.rank, board.allowWrap);
						const isHinted = hintMove?.type === 'play-card' && hintMove.slotIndex === slot.index;
						const isFocused = isSameFocus(focusTarget, { zone: 'tableau', slotIndex: slot.index });
						const elementId = getFocusElementId({ zone: 'tableau', slotIndex: slot.index });

						return (
							<S.PyramidSlotCell
								key={`slot-${slot.index}`}
								data-row={String(slot.row)}
								data-col={String(slot.col)}
								data-covered={!uncovered ? 'true' : undefined}
								data-playable={isPlayable ? 'true' : undefined}
							>
								{slot.card.faceUp && uncovered ? (
									<PlayingCard
										id={elementId}
										as="button"
										faceUp
										suit={slot.card.suit}
										rankLabel={getRankLabel(slot.card)}
										ariaLabel={t('aria.peakSlotLabel', {
											row: slot.row + 1,
											card: getCardAriaLabel(slot.card),
										})}
										hinted={isHinted}
										disabled={disabled}
										tabIndex={isFocused ? 0 : -1}
										onFocus={() => onFocusChange({ zone: 'tableau', slotIndex: slot.index })}
										onClick={() => onPlayCard(slot.index)}
									/>
								) : (
									<PlayingCard
										as="div"
										faceUp={slot.card.faceUp}
										suit={slot.card.faceUp ? slot.card.suit : undefined}
										rankLabel={slot.card.faceUp ? getRankLabel(slot.card) : undefined}
										ariaLabel={
											slot.card.faceUp
												? t('aria.coveredCard', { card: getCardAriaLabel(slot.card) })
												: t('aria.faceDownCard')
										}
										disabled
									/>
								)}
							</S.PyramidSlotCell>
						);
					})}
				</S.PyramidGrid>
			</S.PyramidScrollContainer>

			<S.DeckRow role="group" aria-label={t('aria.deckRowLabel')}>
				<S.DeckPileCell>
					{stockCount > 0 ? (
						<PlayingCard
							id={getFocusElementId({ zone: 'stock' })}
							as="button"
							faceUp={false}
							ariaLabel={stockAriaLabel}
							hinted={isHintStock}
							disabled={disabled}
							tabIndex={isStockFocused ? 0 : -1}
							onFocus={() => onFocusChange({ zone: 'stock' })}
							onClick={onDrawStock}
						/>
					) : (
						<PlayingCardSlot
							id={getFocusElementId({ zone: 'stock' })}
							as="button"
							ariaLabel={stockAriaLabel}
							disabled
							tabIndex={isStockFocused ? 0 : -1}
							onFocus={() => onFocusChange({ zone: 'stock' })}
						/>
					)}
					{stockCount > 0 && <S.StockBadge aria-hidden="true">{stockCount}</S.StockBadge>}
				</S.DeckPileCell>

				<S.DeckPileCell>
					{topWaste ? (
						<PlayingCard
							as="div"
							faceUp
							suit={topWaste.suit}
							rankLabel={getRankLabel(topWaste)}
							ariaLabel={t('aria.wasteTopCard', { card: getCardAriaLabel(topWaste) })}
						/>
					) : (
						<PlayingCardSlot as="div" ariaLabel={t('aria.wasteEmpty')} />
					)}
				</S.DeckPileCell>
			</S.DeckRow>
		</S.BoardContainer>
	);
}
