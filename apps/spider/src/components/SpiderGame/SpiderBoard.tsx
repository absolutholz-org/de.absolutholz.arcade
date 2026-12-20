import type { FrenchCard, FrenchSuit } from '@arcade/lib-cards/french';
import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { Button } from '@arcade/lib-ui/components/Button';
import { Icon } from '@arcade/lib-ui/components/Icon';
import { PlayingCard } from '@arcade/lib-ui/components/PlayingCard';
import { PlayingCardCascade } from '@arcade/lib-ui/components/PlayingCardCascade';
import { PlayingCardSlot } from '@arcade/lib-ui/components/PlayingCardSlot';
import { type DragEvent, type JSX, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { type SpiderBoardState, type SpiderMove, TOTAL_COMPLETED_SETS } from '../../engine/types';
import { getMovableRunStartIndex, getRemainingDeals, hasEmptyTableauColumn } from '../../engine/validator';
import * as S from './SpiderGame.styles';

export interface SpiderSelection {
	readonly zone: 'tableau';
	readonly col: number;
	readonly cardIndex: number;
}

export interface SpiderDropTarget {
	readonly zone: 'tableau';
	readonly col: number;
}

export type BoardFocusTarget =
	| { readonly zone: 'stock' }
	| { readonly zone: 'tableau'; readonly col: number; readonly cardIndex: number };

export interface SpiderBoardProps {
	readonly board: SpiderBoardState;
	readonly selection: SpiderSelection | null;
	readonly hintMove: SpiderMove | null;
	readonly focusTarget: BoardFocusTarget;
	readonly requireNonEmptyToDeal: boolean;
	readonly disabled: boolean;
	readonly onFocusChange: (target: BoardFocusTarget) => void;
	readonly onActivateStock: () => void;
	readonly onSelectOrPlaceTableau: (col: number, cardIndex: number) => void;
	readonly onDoubleClickCard: (source: SpiderSelection) => void;
	readonly onDropMove: (source: SpiderSelection, target: SpiderDropTarget) => void;
	readonly onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

const COMPLETED_SLOTS = Array.from({ length: TOTAL_COMPLETED_SETS }, (_, index) => index);

function getCascadeDensity(length: number): 'comfortable' | 'compact' | 'tight' {
	if (length >= 13) return 'tight';
	if (length >= 9) return 'compact';
	return 'comfortable';
}

function isSameFocus(a: BoardFocusTarget, b: BoardFocusTarget): boolean {
	if (a.zone !== b.zone) return false;
	if (a.zone === 'stock' && b.zone === 'stock') return true;
	if (a.zone === 'tableau' && b.zone === 'tableau') return a.col === b.col && a.cardIndex === b.cardIndex;
	return false;
}

function getFocusElementId(target: BoardFocusTarget): string {
	if (target.zone === 'stock') return 'sp-stock';
	return `sp-col-${target.col}-card-${target.cardIndex}`;
}

export function SpiderBoard({
	board,
	selection,
	hintMove,
	focusTarget,
	requireNonEmptyToDeal,
	disabled,
	onFocusChange,
	onActivateStock,
	onSelectOrPlaceTableau,
	onDoubleClickCard,
	onDropMove,
	onKeyDown,
}: SpiderBoardProps): JSX.Element {
	const { t } = useI18n('spider');
	const { t: tCommon } = useI18n('common');
	const boardRef = useRef<HTMLDivElement | null>(null);
	const [dragSource, setDragSource] = useState<SpiderSelection | null>(null);
	const [dragOverKey, setDragOverKey] = useState<string | null>(null);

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

	const handleDragStart = (event: DragEvent<HTMLElement>, source: SpiderSelection) => {
		if (disabled) {
			event.preventDefault();
			return;
		}
		setDragSource(source);
		event.dataTransfer.effectAllowed = 'move';
		event.dataTransfer.setData('application/x-spider-source', JSON.stringify(source));
	};

	const handleDragOver = (event: DragEvent<HTMLElement>, targetKey: string) => {
		if (disabled) return;
		event.preventDefault();
		event.dataTransfer.dropEffect = 'move';
		if (dragOverKey !== targetKey) {
			setDragOverKey(targetKey);
		}
	};

	const handleDrop = (event: DragEvent<HTMLElement>, target: SpiderDropTarget) => {
		event.preventDefault();
		setDragOverKey(null);
		let source = dragSource;
		if (!source) {
			const raw = event.dataTransfer.getData('application/x-spider-source');
			if (raw) {
				try {
					source = JSON.parse(raw) as SpiderSelection;
				} catch {
					source = null;
				}
			}
		}
		setDragSource(null);
		if (source && !disabled) {
			onDropMove(source, target);
		}
	};

	const handleDragEnd = () => {
		setDragSource(null);
		setDragOverKey(null);
	};

	const remainingDeals = getRemainingDeals(board);
	const stockCount = board.stock.length;
	const stockBlockedByEmptyCol = stockCount > 0 && requireNonEmptyToDeal && hasEmptyTableauColumn(board);
	const isHintStock = hintMove?.type === 'deal-row';
	const isStockFocused = isSameFocus(focusTarget, { zone: 'stock' });

	const isHintSourceTableau = (col: number, cardIndex: number) =>
		hintMove?.type === 'tableau-to-tableau' && hintMove.fromCol === col && cardIndex >= hintMove.cardIndex;
	const isHintTargetTableau = (col: number) => hintMove?.type === 'tableau-to-tableau' && hintMove.toCol === col;

	const stockAriaLabel =
		stockCount === 0
			? t('aria.stockEmpty')
			: stockBlockedByEmptyCol
				? t('aria.stockBlockedEmptyColumn', { deals: remainingDeals })
				: t('aria.stockDealRow', { deals: remainingDeals, cards: stockCount });

	return (
		<S.BoardContainer ref={boardRef} role="application" aria-label={t('aria.boardLabel')} onKeyDown={onKeyDown}>
			<S.TopRowGrid role="group" aria-label={t('aria.topRowLabel')}>
				{/* Stacked mobile heading (<= 600px): Completed Sets: X/8 */}
				<S.MobileCompletedHeading>
					{t('status.completedSetsHeading', { count: board.completedSets })}
				</S.MobileCompletedHeading>

				{/* Columns 1-8: 8 Full-Width Completed K->A Set Slots */}
				{COMPLETED_SLOTS.map((slotIndex) => {
					const completedSuit: FrenchSuit | undefined = board.completedSuits[slotIndex];
					if (completedSuit) {
						const suitName = tCommon(`cards.suits.${completedSuit}` as 'cards.suits.spades');
						return (
							<S.PileCell key={`completed-${slotIndex}`}>
								<PlayingCard
									as="div"
									faceUp
									suit={completedSuit}
									rankLabel={tCommon('cards.indices.13')}
									ariaLabel={t('aria.completedSetFilled', { number: slotIndex + 1, suit: suitName })}
								/>
							</S.PileCell>
						);
					}

					return (
						<S.PileCell key={`completed-${slotIndex}`}>
							<PlayingCardSlot
								as="div"
								label={`${slotIndex + 1}`}
								ariaLabel={t('aria.completedSetEmpty', { number: slotIndex + 1 })}
							/>
						</S.PileCell>
					);
				})}

				{/* Column 9: Spacer (desktop only) */}
				<S.TopRowSpacer aria-hidden="true" />

				{/* Column 10: Card-back Stock pile (desktop > 600px) */}
				<S.PileCell data-desktop-stock="true">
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
							onClick={onActivateStock}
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
					{stockCount > 0 && (
						<S.StockBadge aria-hidden="true" data-blocked={stockBlockedByEmptyCol ? 'true' : undefined}>
							{remainingDeals}×10
						</S.StockBadge>
					)}
				</S.PileCell>

				{/* Mobile Deal Button (<= 600px) below the 8 set slots */}
				<S.MobileDealRow>
					<Button
						type="button"
						variant="secondary"
						size="sm"
						leadingIcon={<Icon name="shuffle" size="sm" />}
						disabled={disabled || remainingDeals === 0}
						aria-label={stockAriaLabel}
						onClick={onActivateStock}
					>
						{remainingDeals > 0
							? t('controls.dealCards', { count: remainingDeals })
							: t('controls.dealCardsEmpty')}
					</Button>
				</S.MobileDealRow>
			</S.TopRowGrid>

			<S.TableauScrollContainer>
				<S.TableauGrid role="group" aria-label={t('aria.tableauLabel')}>
					{board.tableau.map((column, colIndex) => {
						const targetKey = `tableau-${colIndex}`;
						const runStart = getMovableRunStartIndex(column);
						const density = getCascadeDensity(column.length);

						return (
							<S.PileCell
								key={targetKey}
								data-tableau-col="true"
								data-drop-target={dragOverKey === targetKey ? 'true' : undefined}
								onDragOver={(e) => handleDragOver(e, targetKey)}
								onDragLeave={() => setDragOverKey(null)}
								onDrop={(e) => handleDrop(e, { zone: 'tableau', col: colIndex })}
							>
								{column.length === 0 ? (
									<PlayingCardSlot
										id={getFocusElementId({ zone: 'tableau', col: colIndex, cardIndex: 0 })}
										as="button"
										ariaLabel={t('aria.tableauColumnEmpty', { number: colIndex + 1 })}
										highlighted={isHintTargetTableau(colIndex)}
										disabled={disabled}
										tabIndex={
											isSameFocus(focusTarget, { zone: 'tableau', col: colIndex, cardIndex: 0 })
												? 0
												: -1
										}
										onFocus={() => onFocusChange({ zone: 'tableau', col: colIndex, cardIndex: 0 })}
										onClick={() => onSelectOrPlaceTableau(colIndex, 0)}
									/>
								) : (
									<PlayingCardCascade
										orientation="vertical"
										density={density}
										ariaLabel={t('aria.tableauColumnLabel', { number: colIndex + 1 })}
										role="group"
									>
										{column.map((card, cardIndex) => {
											const isMovable = card.faceUp && runStart !== -1 && cardIndex >= runStart;
											const isBlocked = card.faceUp && !isMovable;
											const isBottom = cardIndex === column.length - 1;
											const isSelected =
												selection?.zone === 'tableau' &&
												selection.col === colIndex &&
												cardIndex >= selection.cardIndex;
											const isHinted =
												isHintSourceTableau(colIndex, cardIndex) ||
												(isBottom && isHintTargetTableau(colIndex));
											const isFocused = isSameFocus(focusTarget, {
												zone: 'tableau',
												col: colIndex,
												cardIndex,
											});
											const elementId = getFocusElementId({
												zone: 'tableau',
												col: colIndex,
												cardIndex,
											});
											const spokenCard = getCardAriaLabel(card);
											const cardAria = isBlocked
												? `${t('aria.tableauColumnLabel', { number: colIndex + 1 })}, ${t('aria.blockedCard', { card: spokenCard })}`
												: `${t('aria.tableauColumnLabel', { number: colIndex + 1 })}, ${spokenCard}`;

											return (
												<S.DraggableCardWrapper
													key={card.id}
													data-face-down={!card.faceUp ? 'true' : undefined}
													data-blocked={isBlocked ? 'true' : undefined}
													draggable={!disabled && isMovable}
													onDragStart={(e) =>
														handleDragStart(e, {
															zone: 'tableau',
															col: colIndex,
															cardIndex,
														})
													}
													onDragEnd={handleDragEnd}
												>
													{card.faceUp ? (
														<PlayingCard
															id={elementId}
															as="button"
															faceUp
															suit={card.suit}
															rankLabel={getRankLabel(card)}
															ariaLabel={cardAria}
															selected={isSelected}
															ariaPressed={isSelected}
															hinted={isHinted}
															disabled={disabled}
															tabIndex={isFocused ? 0 : -1}
															onFocus={() =>
																onFocusChange({
																	zone: 'tableau',
																	col: colIndex,
																	cardIndex,
																})
															}
															onClick={() => onSelectOrPlaceTableau(colIndex, cardIndex)}
															onDoubleClick={() => {
																if (isMovable) {
																	onDoubleClickCard({
																		zone: 'tableau',
																		col: colIndex,
																		cardIndex,
																	});
																}
															}}
														/>
													) : (
														<PlayingCard
															as="div"
															faceUp={false}
															ariaLabel={`${t('aria.tableauColumnLabel', { number: colIndex + 1 })}, ${t('aria.faceDownCard')}`}
															disabled
														/>
													)}
												</S.DraggableCardWrapper>
											);
										})}
									</PlayingCardCascade>
								)}
							</S.PileCell>
						);
					})}
				</S.TableauGrid>
			</S.TableauScrollContainer>
		</S.BoardContainer>
	);
}
