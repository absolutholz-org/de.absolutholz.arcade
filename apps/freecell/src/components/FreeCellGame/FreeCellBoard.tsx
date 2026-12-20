import { FRENCH_SUITS, type FrenchCard, type FrenchSuit } from '@arcade/lib-cards/french';
import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { PlayingCard } from '@arcade/lib-ui/components/PlayingCard';
import { PlayingCardCascade } from '@arcade/lib-ui/components/PlayingCardCascade';
import { PlayingCardSlot } from '@arcade/lib-ui/components/PlayingCardSlot';
import { type DragEvent, type JSX, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import type { FreeCellBoardState, FreeCellMove, MoveSource, MoveTarget } from '../../engine/types';
import { getMovableRunStartIndex } from '../../engine/validator';
import * as S from './FreeCellGame.styles';

export type BoardFocusTarget =
	| { readonly zone: 'freecell'; readonly index: number }
	| { readonly zone: 'foundation'; readonly suitIndex: number }
	| { readonly zone: 'cascade'; readonly col: number; readonly cardIndex: number };

export interface FreeCellBoardProps {
	readonly board: FreeCellBoardState;
	readonly selection: MoveSource | null;
	readonly hintMove: FreeCellMove | null;
	readonly focusTarget: BoardFocusTarget;
	readonly disabled: boolean;
	readonly onFocusChange: (target: BoardFocusTarget) => void;
	readonly onSelectOrPlaceFreeCell: (index: number) => void;
	readonly onSelectOrPlaceFoundation: (suit: FrenchSuit) => void;
	readonly onSelectOrPlaceCascade: (col: number, cardIndex: number) => void;
	readonly onDoubleClickCard: (source: MoveSource) => void;
	readonly onDropMove: (source: MoveSource, target: MoveTarget) => void;
	readonly onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

function getCascadeDensity(length: number): 'comfortable' | 'compact' | 'tight' {
	if (length >= 13) return 'tight';
	if (length >= 9) return 'compact';
	return 'comfortable';
}

function isSameFocus(a: BoardFocusTarget, b: BoardFocusTarget): boolean {
	if (a.zone !== b.zone) return false;
	if (a.zone === 'freecell' && b.zone === 'freecell') return a.index === b.index;
	if (a.zone === 'foundation' && b.zone === 'foundation') return a.suitIndex === b.suitIndex;
	if (a.zone === 'cascade' && b.zone === 'cascade') return a.col === b.col && a.cardIndex === b.cardIndex;
	return false;
}

function getFocusElementId(target: BoardFocusTarget): string {
	if (target.zone === 'freecell') return `fc-cell-${target.index}`;
	if (target.zone === 'foundation') return `fc-found-${target.suitIndex}`;
	return `fc-col-${target.col}-card-${target.cardIndex}`;
}

export function FreeCellBoard({
	board,
	selection,
	hintMove,
	focusTarget,
	disabled,
	onFocusChange,
	onSelectOrPlaceFreeCell,
	onSelectOrPlaceFoundation,
	onSelectOrPlaceCascade,
	onDoubleClickCard,
	onDropMove,
	onKeyDown,
}: FreeCellBoardProps): JSX.Element {
	const { t } = useI18n('freecell');
	const { t: tCommon } = useI18n('common');
	const boardRef = useRef<HTMLDivElement | null>(null);
	const [dragSource, setDragSource] = useState<MoveSource | null>(null);
	const [dragOverKey, setDragOverKey] = useState<string | null>(null);

	// Sync DOM focus when roving focusTarget changes via keyboard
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

	const handleDragStart = (event: DragEvent<HTMLElement>, source: MoveSource) => {
		if (disabled) {
			event.preventDefault();
			return;
		}
		setDragSource(source);
		event.dataTransfer.effectAllowed = 'move';
		event.dataTransfer.setData('application/x-freecell-source', JSON.stringify(source));
	};

	const handleDragOver = (event: DragEvent<HTMLElement>, targetKey: string) => {
		if (disabled) return;
		event.preventDefault();
		event.dataTransfer.dropEffect = 'move';
		if (dragOverKey !== targetKey) {
			setDragOverKey(targetKey);
		}
	};

	const handleDrop = (event: DragEvent<HTMLElement>, target: MoveTarget) => {
		event.preventDefault();
		setDragOverKey(null);
		let source = dragSource;
		if (!source) {
			const raw = event.dataTransfer.getData('application/x-freecell-source');
			if (raw) {
				try {
					source = JSON.parse(raw) as MoveSource;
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

	const isExpertTwoCells = board.freeCells.length === 2;

	const isHintSourceFreeCell = (index: number) => hintMove?.from.zone === 'freecell' && hintMove.from.index === index;

	const isHintTargetFreeCell = (index: number) => hintMove?.to.zone === 'freecell' && hintMove.to.index === index;

	const isHintTargetFoundation = (suit: FrenchSuit) =>
		hintMove?.to.zone === 'foundation' && hintMove.to.suit === suit;

	const isHintSourceCascade = (col: number, cardIndex: number) =>
		hintMove?.from.zone === 'cascade' && hintMove.from.index === col && cardIndex >= hintMove.from.cardIndex;

	const isHintTargetCascade = (col: number) => hintMove?.to.zone === 'cascade' && hintMove.to.index === col;

	return (
		<S.BoardContainer ref={boardRef} role="application" aria-label={t('aria.boardLabel')} onKeyDown={onKeyDown}>
			<S.TopRowGrid role="group" aria-label={t('aria.topRowLabel')}>
				{board.freeCells.map((card, index) => {
					const targetKey = `freecell-${index}`;
					const isSelected = selection?.zone === 'freecell' && selection.index === index;
					const isFocused = isSameFocus(focusTarget, { zone: 'freecell', index });
					const elementId = getFocusElementId({ zone: 'freecell', index });

					return (
						<S.PileCell
							key={targetKey}
							data-drop-target={dragOverKey === targetKey ? 'true' : undefined}
							onDragOver={(e) => handleDragOver(e, targetKey)}
							onDragLeave={() => setDragOverKey(null)}
							onDrop={(e) => handleDrop(e, { zone: 'freecell', index })}
						>
							{card ? (
								<S.DraggableCardWrapper
									draggable={!disabled}
									onDragStart={(e) => handleDragStart(e, { zone: 'freecell', index })}
									onDragEnd={handleDragEnd}
								>
									<PlayingCard
										id={elementId}
										as="button"
										faceUp
										suit={card.suit}
										rankLabel={getRankLabel(card)}
										ariaLabel={`${t('aria.freeCellLabel', { number: index + 1 })}: ${getCardAriaLabel(card)}`}
										selected={isSelected}
										ariaPressed={isSelected}
										hinted={isHintSourceFreeCell(index)}
										disabled={disabled}
										tabIndex={isFocused ? 0 : -1}
										onFocus={() => onFocusChange({ zone: 'freecell', index })}
										onClick={() => onSelectOrPlaceFreeCell(index)}
										onDoubleClick={() => onDoubleClickCard({ zone: 'freecell', index })}
									/>
								</S.DraggableCardWrapper>
							) : (
								<PlayingCardSlot
									id={elementId}
									as="button"
									ariaLabel={t('aria.freeCellEmpty', { number: index + 1 })}
									highlighted={
										isHintTargetFreeCell(index) ||
										(selection !== null && selection.zone === 'cascade')
									}
									disabled={disabled}
									tabIndex={isFocused ? 0 : -1}
									onFocus={() => onFocusChange({ zone: 'freecell', index })}
									onClick={() => onSelectOrPlaceFreeCell(index)}
								/>
							)}
						</S.PileCell>
					);
				})}

				{isExpertTwoCells && <S.ExpertSpacer aria-hidden="true" />}

				{FRENCH_SUITS.map((suit, suitIndex) => {
					const targetKey = `foundation-${suit}`;
					const pile = board.foundations[suit];
					const topCard = pile.length > 0 ? (pile[pile.length - 1] as FrenchCard) : null;
					const suitName = tCommon(`cards.suits.${suit}` as 'cards.suits.spades');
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
								<PlayingCard
									id={elementId}
									as="button"
									faceUp
									suit={topCard.suit}
									rankLabel={getRankLabel(topCard)}
									ariaLabel={`${t('aria.foundationLabel', { suit: suitName })}: ${getCardAriaLabel(topCard)}`}
									hinted={isHintTargetFoundation(suit)}
									disabled={disabled}
									tabIndex={isFocused ? 0 : -1}
									onFocus={() => onFocusChange({ zone: 'foundation', suitIndex })}
									onClick={() => onSelectOrPlaceFoundation(suit)}
								/>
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
				{board.cascades.map((cascade, colIndex) => {
					const targetKey = `cascade-${colIndex}`;
					const runStart = getMovableRunStartIndex(cascade);
					const density = getCascadeDensity(cascade.length);

					return (
						<S.PileCell
							key={targetKey}
							data-drop-target={dragOverKey === targetKey ? 'true' : undefined}
							onDragOver={(e) => handleDragOver(e, targetKey)}
							onDragLeave={() => setDragOverKey(null)}
							onDrop={(e) => handleDrop(e, { zone: 'cascade', index: colIndex })}
						>
							{cascade.length === 0 ? (
								<PlayingCardSlot
									id={getFocusElementId({ zone: 'cascade', col: colIndex, cardIndex: 0 })}
									as="button"
									ariaLabel={t('aria.cascadeEmpty', { number: colIndex + 1 })}
									highlighted={isHintTargetCascade(colIndex)}
									disabled={disabled}
									tabIndex={
										isSameFocus(focusTarget, { zone: 'cascade', col: colIndex, cardIndex: 0 })
											? 0
											: -1
									}
									onFocus={() => onFocusChange({ zone: 'cascade', col: colIndex, cardIndex: 0 })}
									onClick={() => onSelectOrPlaceCascade(colIndex, 0)}
								/>
							) : (
								<PlayingCardCascade
									orientation="vertical"
									density={density}
									ariaLabel={t('aria.cascadeLabel', { number: colIndex + 1 })}
									role="group"
								>
									{cascade.map((card, cardIndex) => {
										const isMovable = cardIndex >= runStart;
										const isBottom = cardIndex === cascade.length - 1;
										const isSelected =
											selection?.zone === 'cascade' &&
											selection.index === colIndex &&
											cardIndex >= selection.cardIndex;
										const isHinted =
											isHintSourceCascade(colIndex, cardIndex) ||
											(isBottom && isHintTargetCascade(colIndex));
										const isFocused = isSameFocus(focusTarget, {
											zone: 'cascade',
											col: colIndex,
											cardIndex,
										});
										const elementId = getFocusElementId({
											zone: 'cascade',
											col: colIndex,
											cardIndex,
										});

										return (
											<S.DraggableCardWrapper
												key={card.id}
												draggable={!disabled && isMovable}
												onDragStart={(e) =>
													handleDragStart(e, {
														zone: 'cascade',
														index: colIndex,
														cardIndex,
													})
												}
												onDragEnd={handleDragEnd}
											>
												<PlayingCard
													id={elementId}
													as="button"
													faceUp
													suit={card.suit}
													rankLabel={getRankLabel(card)}
													ariaLabel={`${t('aria.cascadeLabel', { number: colIndex + 1 })}, ${getCardAriaLabel(card)}`}
													selected={isSelected}
													ariaPressed={isSelected}
													hinted={isHinted}
													disabled={disabled}
													tabIndex={isFocused ? 0 : -1}
													onFocus={() =>
														onFocusChange({
															zone: 'cascade',
															col: colIndex,
															cardIndex,
														})
													}
													onClick={() => onSelectOrPlaceCascade(colIndex, cardIndex)}
													onDoubleClick={() => {
														if (isBottom) {
															onDoubleClickCard({
																zone: 'cascade',
																index: colIndex,
																cardIndex,
															});
														}
													}}
												/>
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
