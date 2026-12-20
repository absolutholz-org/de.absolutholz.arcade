import { FRENCH_SUITS, type FrenchCard, type FrenchSuit } from '@arcade/lib-cards/french';
import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { Icon } from '@arcade/lib-ui/components/Icon';
import { PlayingCard } from '@arcade/lib-ui/components/PlayingCard';
import { PlayingCardCascade } from '@arcade/lib-ui/components/PlayingCardCascade';
import { PlayingCardSlot } from '@arcade/lib-ui/components/PlayingCardSlot';
import { type DragEvent, type JSX, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import type { KlondikeBoardState, KlondikeMove } from '../../engine/types';
import { canDrawStock, canRecycleStock, getMovableRunStartIndex } from '../../engine/validator';
import * as S from './KlondikeGame.styles';

export type KlondikeSelection =
	| { readonly zone: 'waste' }
	| { readonly zone: 'tableau'; readonly col: number; readonly cardIndex: number }
	| { readonly zone: 'foundation'; readonly suit: FrenchSuit };

export type KlondikeDropTarget =
	| { readonly zone: 'tableau'; readonly col: number }
	| { readonly zone: 'foundation'; readonly suit: FrenchSuit };

export type BoardFocusTarget =
	| { readonly zone: 'stock' }
	| { readonly zone: 'waste' }
	| { readonly zone: 'foundation'; readonly suitIndex: number }
	| { readonly zone: 'tableau'; readonly col: number; readonly cardIndex: number };

export interface KlondikeBoardProps {
	readonly board: KlondikeBoardState;
	readonly selection: KlondikeSelection | null;
	readonly hintMove: KlondikeMove | null;
	readonly focusTarget: BoardFocusTarget;
	readonly disabled: boolean;
	readonly onFocusChange: (target: BoardFocusTarget) => void;
	readonly onActivateStock: () => void;
	readonly onSelectWaste: () => void;
	readonly onSelectOrPlaceFoundation: (suit: FrenchSuit) => void;
	readonly onSelectOrPlaceTableau: (col: number, cardIndex: number) => void;
	readonly onDoubleClickCard: (source: KlondikeSelection) => void;
	readonly onDropMove: (source: KlondikeSelection, target: KlondikeDropTarget) => void;
	readonly onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

function getCascadeDensity(length: number): 'comfortable' | 'compact' | 'tight' {
	if (length >= 13) return 'tight';
	if (length >= 9) return 'compact';
	return 'comfortable';
}

function isSameFocus(a: BoardFocusTarget, b: BoardFocusTarget): boolean {
	if (a.zone !== b.zone) return false;
	if (a.zone === 'stock' && b.zone === 'stock') return true;
	if (a.zone === 'waste' && b.zone === 'waste') return true;
	if (a.zone === 'foundation' && b.zone === 'foundation') return a.suitIndex === b.suitIndex;
	if (a.zone === 'tableau' && b.zone === 'tableau') return a.col === b.col && a.cardIndex === b.cardIndex;
	return false;
}

function getFocusElementId(target: BoardFocusTarget): string {
	if (target.zone === 'stock') return 'kl-stock';
	if (target.zone === 'waste') return 'kl-waste';
	if (target.zone === 'foundation') return `kl-found-${target.suitIndex}`;
	return `kl-col-${target.col}-card-${target.cardIndex}`;
}

export function KlondikeBoard({
	board,
	selection,
	hintMove,
	focusTarget,
	disabled,
	onFocusChange,
	onActivateStock,
	onSelectWaste,
	onSelectOrPlaceFoundation,
	onSelectOrPlaceTableau,
	onDoubleClickCard,
	onDropMove,
	onKeyDown,
}: KlondikeBoardProps): JSX.Element {
	const { t } = useI18n('klondike');
	const { t: tCommon } = useI18n('common');
	const boardRef = useRef<HTMLDivElement | null>(null);
	const [dragSource, setDragSource] = useState<KlondikeSelection | null>(null);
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

	const handleDragStart = (event: DragEvent<HTMLElement>, source: KlondikeSelection) => {
		if (disabled) {
			event.preventDefault();
			return;
		}
		setDragSource(source);
		event.dataTransfer.effectAllowed = 'move';
		event.dataTransfer.setData('application/x-klondike-source', JSON.stringify(source));
	};

	const handleDragOver = (event: DragEvent<HTMLElement>, targetKey: string) => {
		if (disabled) return;
		event.preventDefault();
		event.dataTransfer.dropEffect = 'move';
		if (dragOverKey !== targetKey) {
			setDragOverKey(targetKey);
		}
	};

	const handleDrop = (event: DragEvent<HTMLElement>, target: KlondikeDropTarget) => {
		event.preventDefault();
		setDragOverKey(null);
		let source = dragSource;
		if (!source) {
			const raw = event.dataTransfer.getData('application/x-klondike-source');
			if (raw) {
				try {
					source = JSON.parse(raw) as KlondikeSelection;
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

	const stockCount = board.stock.length;
	const stockCanDraw = canDrawStock(board);
	const stockCanRecycle = canRecycleStock(board);
	const stockExhausted =
		!stockCanDraw &&
		board.waste.length > 0 &&
		board.maxStockPasses !== null &&
		board.stockPasses >= board.maxStockPasses;
	const passesRemaining =
		board.maxStockPasses !== null ? Math.max(0, board.maxStockPasses - board.stockPasses) : null;

	const isHintStock = hintMove?.type === 'draw-stock' || hintMove?.type === 'recycle-stock';
	const isHintWaste = hintMove?.type === 'waste-to-tableau' || hintMove?.type === 'waste-to-foundation';
	const isHintTargetFoundation = (suit: FrenchSuit) =>
		(hintMove?.type === 'waste-to-foundation' || hintMove?.type === 'tableau-to-foundation') &&
		hintMove.suit === suit;
	const isHintSourceTableau = (col: number, cardIndex: number) =>
		(hintMove?.type === 'tableau-to-tableau' && hintMove.fromCol === col && cardIndex >= hintMove.cardIndex) ||
		(hintMove?.type === 'tableau-to-foundation' &&
			hintMove.fromCol === col &&
			cardIndex === (board.tableau[col]?.length ?? 1) - 1);
	const isHintTargetTableau = (col: number) =>
		(hintMove?.type === 'waste-to-tableau' ||
			hintMove?.type === 'tableau-to-tableau' ||
			hintMove?.type === 'foundation-to-tableau') &&
		hintMove.toCol === col;

	const stockAriaLabel = stockCanDraw
		? t('aria.stockDraw', { count: stockCount })
		: stockCanRecycle
			? t('aria.stockRecycle')
			: stockExhausted
				? t('aria.stockExhausted')
				: t('aria.stockEmpty');

	const visibleWasteCards =
		board.drawCount === 3 ? board.waste.slice(-3) : board.waste.length > 0 ? board.waste.slice(-1) : [];

	const isWasteSelected = selection?.zone === 'waste';
	const isWasteFocused = isSameFocus(focusTarget, { zone: 'waste' });
	const isStockFocused = isSameFocus(focusTarget, { zone: 'stock' });

	return (
		<S.BoardContainer ref={boardRef} role="application" aria-label={t('aria.boardLabel')} onKeyDown={onKeyDown}>
			<S.TopRowGrid role="group" aria-label={t('aria.topRowLabel')}>
				{/* Column 1: Stock */}
				<S.PileCell>
					{stockCanDraw ? (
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
							highlighted={isHintStock}
							disabled={disabled || !stockCanRecycle}
							tabIndex={isStockFocused ? 0 : -1}
							onFocus={() => onFocusChange({ zone: 'stock' })}
							onClick={onActivateStock}
						>
							{stockCanRecycle ? (
								<Icon name="rotate-ccw" size="md" />
							) : stockExhausted ? (
								<Icon name="x" size="md" />
							) : null}
						</PlayingCardSlot>
					)}
					{stockCount > 0 && <S.StockBadge aria-hidden="true">{stockCount}</S.StockBadge>}
					{passesRemaining !== null && (
						<S.PassLimitBadge
							aria-hidden="true"
							data-exhausted={passesRemaining === 0 ? 'true' : undefined}
						>
							{passesRemaining}/{board.maxStockPasses}
						</S.PassLimitBadge>
					)}
				</S.PileCell>

				{/* Columns 2-3: Waste (spans 2 columns in Draw 3 for horizontal fan, or col 2 + spacer in Draw 1) */}
				{board.drawCount === 3 ? (
					<S.WasteSpanCell>
						{visibleWasteCards.length === 0 ? (
							<S.WasteFanCardSlot>
								<PlayingCardSlot
									id={getFocusElementId({ zone: 'waste' })}
									as="button"
									ariaLabel={t('aria.wasteEmpty')}
									disabled
									tabIndex={isWasteFocused ? 0 : -1}
									onFocus={() => onFocusChange({ zone: 'waste' })}
								/>
							</S.WasteFanCardSlot>
						) : (
							<S.WasteFanTrack role="group" aria-label={t('aria.wasteLabel')}>
								{visibleWasteCards.map((card, fanIndex) => {
									const isTop = fanIndex === visibleWasteCards.length - 1;
									return (
										<S.WasteFanCardSlot key={card.id} data-fan-index={fanIndex}>
											{isTop ? (
												<S.DraggableCardWrapper
													draggable={!disabled}
													onDragStart={(e) => handleDragStart(e, { zone: 'waste' })}
													onDragEnd={handleDragEnd}
												>
													<PlayingCard
														id={getFocusElementId({ zone: 'waste' })}
														as="button"
														faceUp
														suit={card.suit}
														rankLabel={getRankLabel(card)}
														ariaLabel={`${t('aria.wasteLabel')}: ${getCardAriaLabel(card)}`}
														selected={isWasteSelected}
														ariaPressed={isWasteSelected}
														hinted={isHintWaste}
														disabled={disabled}
														tabIndex={isWasteFocused ? 0 : -1}
														onFocus={() => onFocusChange({ zone: 'waste' })}
														onClick={onSelectWaste}
														onDoubleClick={() => onDoubleClickCard({ zone: 'waste' })}
													/>
												</S.DraggableCardWrapper>
											) : (
												<PlayingCard
													as="div"
													faceUp
													suit={card.suit}
													rankLabel={getRankLabel(card)}
													ariaLabel={getCardAriaLabel(card)}
													disabled
												/>
											)}
										</S.WasteFanCardSlot>
									);
								})}
							</S.WasteFanTrack>
						)}
					</S.WasteSpanCell>
				) : (
					<>
						<S.PileCell>
							{visibleWasteCards.length > 0 ? (
								<S.DraggableCardWrapper
									draggable={!disabled}
									onDragStart={(e) => handleDragStart(e, { zone: 'waste' })}
									onDragEnd={handleDragEnd}
								>
									<PlayingCard
										id={getFocusElementId({ zone: 'waste' })}
										as="button"
										faceUp
										suit={(visibleWasteCards[0] as FrenchCard).suit}
										rankLabel={getRankLabel(visibleWasteCards[0] as FrenchCard)}
										ariaLabel={`${t('aria.wasteLabel')}: ${getCardAriaLabel(visibleWasteCards[0] as FrenchCard)}`}
										selected={isWasteSelected}
										ariaPressed={isWasteSelected}
										hinted={isHintWaste}
										disabled={disabled}
										tabIndex={isWasteFocused ? 0 : -1}
										onFocus={() => onFocusChange({ zone: 'waste' })}
										onClick={onSelectWaste}
										onDoubleClick={() => onDoubleClickCard({ zone: 'waste' })}
									/>
								</S.DraggableCardWrapper>
							) : (
								<PlayingCardSlot
									id={getFocusElementId({ zone: 'waste' })}
									as="button"
									ariaLabel={t('aria.wasteEmpty')}
									disabled
									tabIndex={isWasteFocused ? 0 : -1}
									onFocus={() => onFocusChange({ zone: 'waste' })}
								/>
							)}
						</S.PileCell>
						<S.TopRowSpacer aria-hidden="true" />
					</>
				)}

				{/* Columns 4-7: 4 Suit Foundations */}
				{FRENCH_SUITS.map((suit, suitIndex) => {
					const targetKey = `foundation-${suit}`;
					const pile = board.foundations[suit];
					const topCard = pile.length > 0 ? (pile[pile.length - 1] as FrenchCard) : null;
					const suitName = tCommon(`cards.suits.${suit}` as 'cards.suits.spades');
					const isSelected = selection?.zone === 'foundation' && selection.suit === suit;
					const isFocused = isSameFocus(focusTarget, { zone: 'foundation', suitIndex });
					const elementId = getFocusElementId({ zone: 'foundation', suitIndex });

					return (
						<S.PileCell
							key={targetKey}
							data-drop-target={dragOverKey === targetKey ? 'true' : undefined}
							onDragOver={(e) => handleDragOver(e, targetKey)}
							onDragLeave={() => setDragOverKey(null)}
							onDrop={(e) => handleDrop(e, { zone: 'foundation', suit })}
						>
							{topCard ? (
								<S.DraggableCardWrapper
									draggable={!disabled}
									onDragStart={(e) => handleDragStart(e, { zone: 'foundation', suit })}
									onDragEnd={handleDragEnd}
								>
									<PlayingCard
										id={elementId}
										as="button"
										faceUp
										suit={topCard.suit}
										rankLabel={getRankLabel(topCard)}
										ariaLabel={`${t('aria.foundationLabel', { suit: suitName })}: ${getCardAriaLabel(topCard)}`}
										selected={isSelected}
										ariaPressed={isSelected}
										hinted={isHintTargetFoundation(suit)}
										disabled={disabled}
										tabIndex={isFocused ? 0 : -1}
										onFocus={() => onFocusChange({ zone: 'foundation', suitIndex })}
										onClick={() => onSelectOrPlaceFoundation(suit)}
									/>
								</S.DraggableCardWrapper>
							) : (
								<PlayingCardSlot
									id={elementId}
									as="button"
									suitWatermark={suit}
									label={tCommon('cards.indices.1')}
									ariaLabel={t('aria.foundationEmpty', { suit: suitName })}
									highlighted={isHintTargetFoundation(suit)}
									disabled={disabled}
									tabIndex={isFocused ? 0 : -1}
									onFocus={() => onFocusChange({ zone: 'foundation', suitIndex })}
									onClick={() => onSelectOrPlaceFoundation(suit)}
								/>
							)}
						</S.PileCell>
					);
				})}
			</S.TopRowGrid>

			<S.TableauGrid role="group" aria-label={t('aria.tableauLabel')}>
				{board.tableau.map((column, colIndex) => {
					const targetKey = `tableau-${colIndex}`;
					const runStart = getMovableRunStartIndex(column);
					const density = getCascadeDensity(column.length);

					return (
						<S.PileCell
							key={targetKey}
							data-drop-target={dragOverKey === targetKey ? 'true' : undefined}
							onDragOver={(e) => handleDragOver(e, targetKey)}
							onDragLeave={() => setDragOverKey(null)}
							onDrop={(e) => handleDrop(e, { zone: 'tableau', col: colIndex })}
						>
							{column.length === 0 ? (
								<PlayingCardSlot
									id={getFocusElementId({ zone: 'tableau', col: colIndex, cardIndex: 0 })}
									as="button"
									label={tCommon('cards.indices.13')}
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

										return (
											<S.DraggableCardWrapper
												key={card.id}
												data-face-down={!card.faceUp ? 'true' : undefined}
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
														ariaLabel={`${t('aria.tableauColumnLabel', { number: colIndex + 1 })}, ${getCardAriaLabel(card)}`}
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
															if (isBottom) {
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
		</S.BoardContainer>
	);
}
