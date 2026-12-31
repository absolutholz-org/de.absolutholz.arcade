import type { FrenchCard, FrenchRank } from '@arcade/lib-cards/french';
import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { Button } from '@arcade/lib-ui/components/Button';
import { PlayingCard } from '@arcade/lib-ui/components/PlayingCard';
import { PlayingCardSlot } from '@arcade/lib-ui/components/PlayingCardSlot';
import { type JSX, type KeyboardEvent, useEffect, useRef } from 'react';
import { CARDS_PER_PILE, type ClockBoardState, type ClockPileIndex, KING_RANK } from '../../engine/types';
import { canUseRescue, getHintPile } from '../../engine/validator';
import * as S from './ClockPatienceGame.styles';

export interface ClockPatienceBoardProps {
	readonly board: ClockBoardState;
	readonly focusedPile: ClockPileIndex;
	readonly hintedPile: ClockPileIndex | null;
	readonly wrongPile: ClockPileIndex | null;
	readonly highlightTarget: boolean;
	readonly isPaused: boolean;
	readonly disabled: boolean;
	readonly onFocusChange: (pile: ClockPileIndex) => void;
	readonly onActivatePile: (pile: ClockPileIndex) => void;
	readonly onUseRescue: () => void;
	readonly onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

const PILE_ORDER: readonly ClockPileIndex[] = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0];

export function pileIndexToRank(pileIndex: ClockPileIndex): FrenchRank {
	return (pileIndex === 0 ? KING_RANK : pileIndex) as FrenchRank;
}

export function ClockPatienceBoard({
	board,
	focusedPile,
	hintedPile,
	wrongPile,
	highlightTarget,
	isPaused,
	disabled,
	onFocusChange,
	onActivatePile,
	onUseRescue,
	onKeyDown,
}: ClockPatienceBoardProps): JSX.Element {
	const { t } = useI18n('clock-patience');
	const { t: tCommon } = useI18n('common');
	const boardRef = useRef<HTMLDivElement | null>(null);
	const prevFocusRef = useRef<ClockPileIndex | null>(null);

	useEffect(() => {
		if (prevFocusRef.current !== null && prevFocusRef.current !== focusedPile) {
			const container = boardRef.current;
			if (container?.contains(document.activeElement)) {
				const targetEl = document.getElementById(`clock-pile-${focusedPile}`);
				targetEl?.focus();
			}
		}
		prevFocusRef.current = focusedPile;
	}, [focusedPile]);

	const getRankIndexLabel = (rank: FrenchRank): string => tCommon(`cards.indices.${rank}` as 'cards.indices.1');

	const getCardName = (card: FrenchCard): string =>
		tCommon('cards.labels.card', {
			rank: tCommon(`cards.ranks.${card.rank}` as 'cards.ranks.1'),
			suit: tCommon(`cards.suits.${card.suit}` as 'cards.suits.spades'),
		});

	const matchingPile = getHintPile(board);
	const rescueAvailable = canUseRescue(board) && !disabled;

	const activeCardPrompt = isPaused
		? t('status.paused')
		: board.phase === 'idle'
			? t('status.tapCenterToStart')
			: rescueAvailable
				? t('status.rescueAvailable')
				: board.inHand
					? getCardName(board.inHand)
					: board.phase === 'won'
						? t('status.won')
						: t('status.lost');

	return (
		<S.BoardContainer ref={boardRef} role="region" aria-label={t('aria.boardLabel')} onKeyDown={onKeyDown}>
			<S.ActiveCardBar>
				<S.ActiveCardSlotGroup>
					<S.ActiveCardFrame data-active={board.inHand !== null && !isPaused ? 'true' : 'false'}>
						{board.inHand && !isPaused ? (
							<PlayingCard
								as="div"
								faceUp
								rankLabel={getRankIndexLabel(board.inHand.rank)}
								suit={board.inHand.suit}
								selected
								ariaLabel={t('aria.activeCardLabel', { card: getCardName(board.inHand) })}
							/>
						) : (
							<PlayingCardSlot
								as="div"
								label={board.phase === 'idle' ? getRankIndexLabel(KING_RANK) : undefined}
								ariaLabel={t('aria.activeCardEmpty')}
							/>
						)}
					</S.ActiveCardFrame>
					<S.ActiveCardMeta>
						<S.ActiveCardHeading>{t('status.activeCard')}</S.ActiveCardHeading>
						<S.ActiveCardPrompt>{activeCardPrompt}</S.ActiveCardPrompt>
					</S.ActiveCardMeta>
				</S.ActiveCardSlotGroup>

				<S.ActiveCardActions>
					{board.phase === 'idle' && !isPaused && (
						<Button
							type="button"
							variant="primary"
							size="sm"
							onClick={() => onActivatePile(0)}
							disabled={disabled}
						>
							{t('controls.drawCenter')}
						</Button>
					)}
					{rescueAvailable && (
						<Button type="button" variant="primary" size="sm" onClick={onUseRescue}>
							{t('controls.rescueKing')}
						</Button>
					)}
				</S.ActiveCardActions>
			</S.ActiveCardBar>

			<S.ClockFace role="group" aria-label={t('aria.clockFaceLabel')}>
				{PILE_ORDER.map((pileIndex) => {
					const pile = board.piles[pileIndex];
					const hourRank = pileIndexToRank(pileIndex);
					const hourLabel = getRankIndexLabel(hourRank);
					const faceDownCount = pile.faceDown.length;
					const faceUpCount = pile.faceUp.length;
					const topFaceUp = pile.faceUp[faceUpCount - 1] ?? null;
					const isComplete = faceDownCount === 0 && faceUpCount === CARDS_PER_PILE;
					const isHighlightedTarget =
						!isPaused &&
						!disabled &&
						((highlightTarget && matchingPile === pileIndex) || hintedPile === pileIndex);
					const isWrong = wrongPile === pileIndex;
					const isFocused = focusedPile === pileIndex;

					const ariaLabel =
						pileIndex === 0
							? t('aria.centerPileLabel', { faceDown: faceDownCount, faceUp: faceUpCount })
							: t('aria.hourPileLabel', {
									hour: hourLabel,
									faceDown: faceDownCount,
									faceUp: faceUpCount,
								});

					// Show the top face-up card if pile has been completed or has no face-down cards left;
					// otherwise show a face-down card representing the unflipped stack (hide faces while paused).
					const showFaceUp = !isPaused && faceDownCount === 0 && topFaceUp !== null;
					const hasAnyCard = faceDownCount > 0 || topFaceUp !== null;

					return (
						<S.ClockPileAnchor
							key={pileIndex}
							data-hour={pileIndex}
							data-target={isHighlightedTarget ? 'true' : 'false'}
						>
							<S.PileCardStack
								data-target={isHighlightedTarget ? 'true' : 'false'}
								data-complete={isComplete ? 'true' : 'false'}
								data-wrong={isWrong ? 'true' : 'false'}
							>
								{hasAnyCard ? (
									<PlayingCard
										id={`clock-pile-${pileIndex}`}
										as="button"
										faceUp={showFaceUp}
										rankLabel={
											showFaceUp && topFaceUp ? getRankIndexLabel(topFaceUp.rank) : undefined
										}
										suit={showFaceUp && topFaceUp ? topFaceUp.suit : undefined}
										hinted={isHighlightedTarget}
										disabled={disabled}
										tabIndex={isFocused ? 0 : -1}
										ariaLabel={
											isHighlightedTarget
												? `${ariaLabel} (${t('aria.pileTargetHint')})`
												: ariaLabel
										}
										onFocus={() => onFocusChange(pileIndex)}
										onClick={() => onActivatePile(pileIndex)}
									/>
								) : (
									<PlayingCardSlot
										id={`clock-pile-${pileIndex}`}
										as="button"
										label={hourLabel}
										highlighted={isHighlightedTarget}
										disabled={disabled}
										tabIndex={isFocused ? 0 : -1}
										ariaLabel={ariaLabel}
										onFocus={() => onFocusChange(pileIndex)}
										onClick={() => onActivatePile(pileIndex)}
									/>
								)}
							</S.PileCardStack>

							<S.PileFooter aria-hidden="true">
								<S.HourLabel
									data-target={isHighlightedTarget ? 'true' : 'false'}
									data-complete={isComplete ? 'true' : 'false'}
								>
									{hourLabel}
								</S.HourLabel>
								<S.PileCount>
									{faceUpCount}/{CARDS_PER_PILE}
								</S.PileCount>
							</S.PileFooter>
						</S.ClockPileAnchor>
					);
				})}
			</S.ClockFace>
		</S.BoardContainer>
	);
}
