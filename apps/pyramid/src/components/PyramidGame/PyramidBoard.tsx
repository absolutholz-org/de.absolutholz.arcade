import type { FrenchCard } from '@arcade/lib-cards/french';
import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { Badge } from '@arcade/lib-ui/components/Badge';
import { PlayingCard } from '@arcade/lib-ui/components/PlayingCard';
import { PlayingCardSlot } from '@arcade/lib-ui/components/PlayingCardSlot';
import { type JSX, type KeyboardEvent, useEffect, useRef } from 'react';
import {
	PYRAMID_ROWS,
	type PyramidBoardState,
	type PyramidCard,
	type PyramidCardLocation,
	type PyramidMove,
} from '../../engine/types';
import { canDrawStock, canPairSumTo13, canRecycleStock, isExposed } from '../../engine/validator';
import * as S from './PyramidGame.styles';

export type PyramidFocusTarget =
	| { readonly zone: 'pyramid'; readonly index: number }
	| { readonly zone: 'stock' }
	| { readonly zone: 'waste' };

export interface PyramidBoardProps {
	readonly board: PyramidBoardState;
	readonly selection: PyramidCardLocation | null;
	readonly hintMove: PyramidMove | null;
	readonly focusTarget: PyramidFocusTarget;
	readonly disabled: boolean;
	readonly highlightPairableCards: boolean;
	readonly onFocusChange: (target: PyramidFocusTarget) => void;
	readonly onActivatePyramidCard: (index: number) => void;
	readonly onActivateStock: () => void;
	readonly onActivateWaste: () => void;
	readonly onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

function getFocusElementId(target: PyramidFocusTarget): string {
	if (target.zone === 'stock') return 'pyr-stock';
	if (target.zone === 'waste') return 'pyr-waste';
	return `pyr-card-${target.index}`;
}

function isSameFocus(a: PyramidFocusTarget, b: PyramidFocusTarget): boolean {
	if (a.zone !== b.zone) return false;
	if (a.zone === 'pyramid' && b.zone === 'pyramid') {
		return a.index === b.index;
	}
	return true;
}

function isSameLocation(a: PyramidCardLocation | null, b: PyramidCardLocation): boolean {
	if (!a || a.zone !== b.zone) return false;
	if (a.zone === 'pyramid' && b.zone === 'pyramid') {
		return a.index === b.index;
	}
	return true;
}

function isLocationHinted(hintMove: PyramidMove | null, location: PyramidCardLocation): boolean {
	if (!hintMove) return false;
	if (hintMove.type === 'remove-king') {
		return isSameLocation(hintMove.source, location);
	}
	if (hintMove.type === 'remove-pair') {
		return isSameLocation(hintMove.first, location) || isSameLocation(hintMove.second, location);
	}
	return false;
}

function getSelectedCard(board: PyramidBoardState, selection: PyramidCardLocation | null): FrenchCard | null {
	if (!selection) return null;
	if (selection.zone === 'pyramid') {
		const card = board.pyramid[selection.index];
		return card && !card.removed ? card : null;
	}
	if (selection.zone === 'waste') {
		return board.waste[board.waste.length - 1] ?? null;
	}
	return board.stock[board.stock.length - 1] ?? null;
}

export function PyramidBoard({
	board,
	selection,
	hintMove,
	focusTarget,
	disabled,
	highlightPairableCards,
	onFocusChange,
	onActivatePyramidCard,
	onActivateStock,
	onActivateWaste,
	onKeyDown,
}: PyramidBoardProps): JSX.Element {
	const { t } = useI18n('pyramid');
	const { t: tCommon } = useI18n('common');
	const boardRef = useRef<HTMLDivElement | null>(null);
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

	const getCardName = (card: FrenchCard): string =>
		tCommon('cards.labels.card', {
			rank: tCommon(`cards.ranks.${card.rank}` as 'cards.ranks.1'),
			suit: tCommon(`cards.suits.${card.suit}` as 'cards.suits.spades'),
		});

	const selectedCard = getSelectedCard(board, selection);
	const stockCount = board.stock.length;
	const topWaste = board.waste[board.waste.length - 1] ?? null;
	const stockCanDraw = canDrawStock(board);
	const stockCanRecycle = canRecycleStock(board);
	const stockHinted = hintMove?.type === 'draw-stock' || hintMove?.type === 'recycle-stock';
	const stockDisabled = disabled || (!stockCanDraw && !stockCanRecycle);

	const wasteSelected = isSameLocation(selection, { zone: 'waste' });
	const wasteHinted = isLocationHinted(hintMove, { zone: 'waste' });
	const wastePairable =
		highlightPairableCards &&
		selectedCard !== null &&
		topWaste !== null &&
		!wasteSelected &&
		canPairSumTo13(selectedCard, topWaste);

	const rows: PyramidCard[][] = Array.from({ length: PYRAMID_ROWS }, () => []);
	for (const card of board.pyramid) {
		rows[card.row]?.push(card);
	}

	const stockAriaLabel = stockCanDraw
		? t('aria.stockDraw', { count: stockCount })
		: stockCanRecycle
			? t('aria.stockRecycle', { count: board.waste.length })
			: board.waste.length > 0
				? t('aria.stockExhausted')
				: t('aria.stockEmpty');

	const passesBadgeText =
		board.passesRemaining === null
			? t('status.passesUnlimited')
			: board.passesRemaining === 0
				? t('status.lastPass')
				: t('status.passesRemaining', { count: board.passesRemaining });

	const passesBadgeLabel =
		board.passesRemaining === null
			? t('status.passesUnlimited')
			: board.passesRemaining === 0
				? t('status.lastPass')
				: t('status.passesRemaining', { count: board.passesRemaining });

	return (
		<S.BoardShell ref={boardRef} role="application" aria-label={t('aria.boardLabel')} onKeyDown={onKeyDown}>
			<S.PyramidRegion role="region" aria-label={t('aria.pyramidLabel')}>
				{rows.map((rowCards, rowIndex) => (
					<S.PyramidRow key={`pyramid-row-${rowIndex}`} data-row={String(rowIndex)}>
						{rowCards.map((card) => {
							if (card.removed) {
								return <S.EmptySlotSpacer key={`pyramid-empty-${card.index}`} aria-hidden="true" />;
							}

							const exposed = isExposed(board, card.index);
							const location: PyramidCardLocation = { zone: 'pyramid', index: card.index };
							const isSelected = isSameLocation(selection, location);
							const isHinted = isLocationHinted(hintMove, location);
							const isPairable =
								highlightPairableCards &&
								exposed &&
								selectedCard !== null &&
								!isSelected &&
								canPairSumTo13(selectedCard, card);
							const isFocused = isSameFocus(focusTarget, { zone: 'pyramid', index: card.index });
							const cardName = getCardName(card);
							const ariaLabel = exposed
								? t('aria.pyramidCardExposed', { card: cardName, row: card.row + 1 })
								: t('aria.pyramidCardBlocked', { card: cardName, row: card.row + 1 });

							return (
								<S.PyramidSlot
									key={card.id}
									data-exposed={exposed ? 'true' : 'false'}
									data-pairable={isPairable ? 'true' : 'false'}
								>
									<PlayingCard
										id={`pyr-card-${card.index}`}
										as="button"
										faceUp={card.faceUp}
										rankLabel={getRankLabel(card)}
										suit={card.suit}
										ariaLabel={ariaLabel}
										selected={isSelected}
										hinted={isHinted}
										disabled={disabled || !exposed}
										tabIndex={exposed && isFocused ? 0 : -1}
										onFocus={() => {
											if (exposed) {
												onFocusChange({ zone: 'pyramid', index: card.index });
											}
										}}
										onClick={() => {
											if (exposed && !disabled) {
												onFocusChange({ zone: 'pyramid', index: card.index });
												onActivatePyramidCard(card.index);
											}
										}}
									/>
								</S.PyramidSlot>
							);
						})}
					</S.PyramidRow>
				))}
			</S.PyramidRegion>

			<S.DeckRow role="region" aria-label={t('aria.deckRowLabel')}>
				<S.DeckPile>
					{stockCount > 0 ? (
						<PlayingCard
							id="pyr-stock"
							as="button"
							faceUp={false}
							ariaLabel={stockAriaLabel}
							hinted={stockHinted}
							disabled={stockDisabled}
							tabIndex={isSameFocus(focusTarget, { zone: 'stock' }) ? 0 : -1}
							onFocus={() => onFocusChange({ zone: 'stock' })}
							onClick={() => {
								onFocusChange({ zone: 'stock' });
								onActivateStock();
							}}
						/>
					) : (
						<PlayingCardSlot
							id="pyr-stock"
							as="button"
							ariaLabel={stockAriaLabel}
							label={stockCanRecycle ? '↻' : '×'}
							highlighted={stockHinted}
							disabled={stockDisabled}
							tabIndex={isSameFocus(focusTarget, { zone: 'stock' }) ? 0 : -1}
							onFocus={() => onFocusChange({ zone: 'stock' })}
							onClick={() => {
								onFocusChange({ zone: 'stock' });
								onActivateStock();
							}}
						/>
					)}
					<S.PileMeta>
						<span>{t('status.stockLabel', { count: stockCount })}</span>
						<Badge
							as="span"
							size="sm"
							variant="subtle"
							tone={board.passesRemaining === 0 ? 'warning' : 'neutral'}
							screenReaderLabel={passesBadgeLabel}
							tabular
						>
							{passesBadgeText}
						</Badge>
					</S.PileMeta>
				</S.DeckPile>

				<S.DeckPile data-pairable={wastePairable ? 'true' : 'false'}>
					{topWaste ? (
						<PlayingCard
							id="pyr-waste"
							as="button"
							faceUp
							rankLabel={getRankLabel(topWaste)}
							suit={topWaste.suit}
							ariaLabel={t('aria.wasteLabel', { card: getCardName(topWaste) })}
							selected={wasteSelected}
							hinted={wasteHinted}
							disabled={disabled}
							tabIndex={isSameFocus(focusTarget, { zone: 'waste' }) ? 0 : -1}
							onFocus={() => onFocusChange({ zone: 'waste' })}
							onClick={() => {
								onFocusChange({ zone: 'waste' });
								onActivateWaste();
							}}
						/>
					) : (
						<PlayingCardSlot id="pyr-waste" as="div" ariaLabel={t('aria.wasteEmpty')} disabled />
					)}
					<S.PileMeta>
						<span>
							{board.waste.length > 0
								? t('status.wasteCount', { count: board.waste.length })
								: t('status.wasteLabel')}
						</span>
					</S.PileMeta>
				</S.DeckPile>

				<S.RemovedBadgeWrap>
					<Badge
						as="span"
						size="md"
						variant="subtle"
						tone="neutral"
						screenReaderLabel={t('aria.removedLabel', { removed: board.removedCount })}
						tabular
					>
						{t('status.removedProgress', { removed: board.removedCount })}
					</Badge>
				</S.RemovedBadgeWrap>
			</S.DeckRow>
		</S.BoardShell>
	);
}
