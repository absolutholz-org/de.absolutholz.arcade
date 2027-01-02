import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { Button } from '@arcade/lib-ui/components/Button';
import { Text } from '@arcade/lib-ui/components/Text';
import { type JSX, type KeyboardEvent, useRef } from 'react';
import { calculatePipCount } from '../../engine/backgammonEngine.ts';
import type { BackgammonMove, BackgammonPlayer, BackgammonState, MoveSource, MoveTarget } from '../../engine/types.ts';
import * as S from './BackgammonBoard.styles.ts';

export interface BackgammonBoardProps {
	readonly state: BackgammonState;
	readonly selectedSource: MoveSource | null;
	readonly legalDestinations: readonly BackgammonMove[];
	readonly disabled: boolean;
	readonly checkerSymbols: boolean;
	readonly showPipCount: boolean;
	readonly showPointNumbers: boolean;
	readonly isLocalMode: boolean;
	readonly onPointClick: (index: number) => void;
	readonly onBarClick: () => void;
	readonly onBearOffClick: () => void;
	readonly onRollDice: () => void;
	readonly onConfirmTurn: () => void;
	readonly onUndoMove: () => void;
	readonly canConfirm: boolean;
	readonly canUndo: boolean;
}

const P2_OUTER_INDICES = [12, 13, 14, 15, 16, 17] as const;
const P2_HOME_INDICES = [18, 19, 20, 21, 22, 23] as const;
const P1_OUTER_INDICES = [11, 10, 9, 8, 7, 6] as const;
const P1_HOME_INDICES = [5, 4, 3, 2, 1, 0] as const;

const MAX_VISIBLE_STACK = 5;

function CheckerGlyph({ owner }: { readonly owner: BackgammonPlayer }): JSX.Element {
	if (owner === 'player1') {
		return (
			<svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true">
				<title>Player 1 ring</title>
				<circle cx="7" cy="7" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
			</svg>
		);
	}
	return (
		<svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true">
			<title>Player 2 triangle</title>
			<polygon points="7,3 11,11 3,11" fill="currentColor" />
		</svg>
	);
}

export function BackgammonBoard({
	state,
	selectedSource,
	legalDestinations,
	disabled,
	checkerSymbols,
	showPipCount,
	showPointNumbers,
	isLocalMode,
	onPointClick,
	onBarClick,
	onBearOffClick,
	onRollDice,
	onConfirmTurn,
	onUndoMove,
	canConfirm,
	canUndo,
}: BackgammonBoardProps): JSX.Element {
	const { t } = useI18n('backgammon');
	const pointRefs = useRef<Record<number, HTMLButtonElement | null>>({});

	const targetSet = new Set<MoveTarget>(legalDestinations.map((m) => m.to));
	const canBearOffNow = targetSet.has('off');

	const p1Pips = calculatePipCount(state, 'player1');
	const p2Pips = calculatePipCount(state, 'player2');

	const handlePointKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
		let nextIndex: number | null = null;
		if (e.key === 'ArrowRight') nextIndex = (index + 1) % 24;
		else if (e.key === 'ArrowLeft') nextIndex = (index + 23) % 24;
		else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') nextIndex = 23 - index;

		if (nextIndex !== null) {
			e.preventDefault();
			pointRefs.current[nextIndex]?.focus();
		}
	};

	const renderPoint = (index: number, half: 'top' | 'bottom', side: 'left' | 'right') => {
		const pt = state.points[index];
		const count = pt?.count ?? 0;
		const owner = pt?.owner ?? null;
		const pointNumber = index + 1;
		const isSelected = selectedSource === index;
		const isTarget = targetSet.has(index);
		const isLastMove = state.lastMove?.to === index;
		const visibleCount = Math.min(count, MAX_VISIBLE_STACK);
		const isStacked = count >= 2;

		const ownerLabel = owner === 'player1' ? state.player1Name : owner === 'player2' ? state.player2Name : '';
		const baseAria =
			count > 0
				? t('game.pointLabel', { point: pointNumber, count, owner: ownerLabel })
				: t('game.emptyPoint', { point: pointNumber });
		const ariaLabel = isTarget ? `${baseAria} (${t('game.legalDestination')})` : baseAria;

		const isInteractive = !disabled && (isTarget || (owner === state.turn && state.phase === 'moving'));

		return (
			<S.PointButton
				key={`bg-point-${index}`}
				ref={(el) => {
					pointRefs.current[index] = el;
				}}
				type="button"
				data-half={half}
				data-side={side}
				data-parity={index % 2 === 0 ? 'even' : 'odd'}
				data-selected={isSelected ? 'true' : 'false'}
				data-target={isTarget ? 'true' : 'false'}
				data-last-move={isLastMove ? 'true' : 'false'}
				aria-label={ariaLabel}
				aria-pressed={isSelected}
				disabled={!isInteractive && !isSelected}
				onClick={() => onPointClick(index)}
				onKeyDown={(e) => handlePointKeyDown(e, index)}
			>
				{showPointNumbers && <S.PointNumberLabel>{pointNumber}</S.PointNumberLabel>}
				<S.CheckerStack data-half={half} data-side={side}>
					{owner &&
						Array.from({ length: visibleCount }, (_, cIdx) => {
							const isTopmost = cIdx === visibleCount - 1;
							const showCountBadge = isTopmost && count > MAX_VISIBLE_STACK;
							return (
								<S.Checker
									key={`bg-pt-${index}-chk-${cIdx}`}
									data-owner={owner}
									data-stacked={isStacked ? 'true' : 'false'}
									data-side={side}
									data-half={half}
								>
									{showCountBadge ? (
										`×${count}`
									) : checkerSymbols ? (
										<CheckerGlyph owner={owner} />
									) : null}
								</S.Checker>
							);
						})}
				</S.CheckerStack>
			</S.PointButton>
		);
	};

	const renderDiceAndActions = (player: BackgammonPlayer) => {
		const isActiveTurn = state.turn === player && !state.isComplete;
		const canRoll = isActiveTurn && !disabled && (state.phase === 'rolling' || state.phase === 'opening_roll');
		const dice = state.dice;
		const fullDiceList = dice
			? dice[0] === dice[1]
				? [dice[0], dice[0], dice[0], dice[0]]
				: [dice[0], dice[1]]
			: [];
		const remainingCopy = [...state.remainingMoves];

		const diceRender = fullDiceList.map((val, idx) => {
			const remIdx = remainingCopy.indexOf(val);
			const used = remIdx === -1;
			if (!used) remainingCopy.splice(remIdx, 1);
			return (
				<S.DiePipBox key={`die-${player}-${idx}`} data-used={used ? 'true' : 'false'}>
					{val}
				</S.DiePipBox>
			);
		});

		return (
			<>
				<Text as="span" variant="small">
					{player === 'player1' ? state.player1Name : state.player2Name}
					{showPipCount ? ` · ${t('game.pipCount', { count: player === 'player1' ? p1Pips : p2Pips })}` : ''}
				</Text>

				{isActiveTurn && (
					<S.DiceCluster>
						{diceRender}
						{canRoll && (
							<Button type="button" variant="primary" size="sm" onClick={onRollDice}>
								{state.phase === 'opening_roll' ? t('game.openingRoll') : t('game.rollDice')}
							</Button>
						)}
						{canUndo && !disabled && (
							<Button type="button" variant="outline" size="sm" onClick={onUndoMove}>
								{t('game.undoMove')}
							</Button>
						)}
						{canConfirm && !disabled && (
							<Button type="button" variant="primary" size="sm" onClick={onConfirmTurn}>
								{state.phase === 'no_moves' ? t('game.passTurn') : t('game.confirmTurn')}
							</Button>
						)}
					</S.DiceCluster>
				)}
			</>
		);
	};

	const p1BarActive = !disabled && state.turn === 'player1' && state.bar.player1 > 0 && state.phase === 'moving';
	const p2BarActive = !disabled && state.turn === 'player2' && state.bar.player2 > 0 && state.phase === 'moving';

	return (
		<S.BoardShell>
			{/* Player 2 face-to-face strip (rotated 180deg on portrait local viewports only) */}
			<S.Player2Strip data-face-to-face={isLocalMode ? 'true' : 'false'}>
				{renderDiceAndActions('player2')}
			</S.Player2Strip>

			<S.BoardFrame role="region" aria-label={t('game.boardLabel')}>
				<S.Quadrant data-zone="p2-outer">
					{P2_OUTER_INDICES.map((idx) => renderPoint(idx, 'top', 'left'))}
				</S.Quadrant>

				<S.Quadrant data-zone="p2-home">
					{P2_HOME_INDICES.map((idx) => renderPoint(idx, 'top', 'right'))}
				</S.Quadrant>

				<S.BarZone aria-label={t('game.barLabel')}>
					<S.BarButton
						type="button"
						data-selected={selectedSource === 'bar' && state.turn === 'player2' ? 'true' : 'false'}
						disabled={!p2BarActive}
						aria-label={`${state.player2Name} ${t('game.barCount', { count: state.bar.player2 })}`}
						onClick={onBarClick}
					>
						<span>{t('game.barLabel')}</span>
						{state.bar.player2 > 0 ? (
							<S.Checker data-owner="player2" data-in-bar="true">
								{state.bar.player2 > 1 ? (
									`×${state.bar.player2}`
								) : checkerSymbols ? (
									<CheckerGlyph owner="player2" />
								) : null}
							</S.Checker>
						) : (
							<span>0</span>
						)}
					</S.BarButton>

					{state.config.useDoublingCube && (
						<S.CubeBadge aria-label={t('game.cube.label', { value: state.cubeValue })}>
							×{state.cubeValue}
						</S.CubeBadge>
					)}

					<S.BarButton
						type="button"
						data-selected={selectedSource === 'bar' && state.turn === 'player1' ? 'true' : 'false'}
						disabled={!p1BarActive}
						aria-label={`${state.player1Name} ${t('game.barCount', { count: state.bar.player1 })}`}
						onClick={onBarClick}
					>
						<span>{t('game.barLabel')}</span>
						{state.bar.player1 > 0 ? (
							<S.Checker data-owner="player1" data-in-bar="true">
								{state.bar.player1 > 1 ? (
									`×${state.bar.player1}`
								) : checkerSymbols ? (
									<CheckerGlyph owner="player1" />
								) : null}
							</S.Checker>
						) : (
							<span>0</span>
						)}
					</S.BarButton>
				</S.BarZone>

				<S.Quadrant data-zone="p1-outer">
					{P1_OUTER_INDICES.map((idx) => renderPoint(idx, 'bottom', 'left'))}
				</S.Quadrant>

				<S.Quadrant data-zone="p1-home">
					{P1_HOME_INDICES.map((idx) => renderPoint(idx, 'bottom', 'right'))}
				</S.Quadrant>

				<S.BearOffZone
					type="button"
					data-zone="bear-p2"
					data-target={canBearOffNow && state.turn === 'player2' ? 'true' : 'false'}
					disabled={!canBearOffNow || state.turn !== 'player2' || disabled}
					aria-label={`${state.player2Name} ${t('game.borneOffCount', { count: state.borneOff.player2 })}`}
					onClick={onBearOffClick}
				>
					<span>{t('game.bearOffLabel')}</span>
					<span>{state.borneOff.player2}/15</span>
				</S.BearOffZone>

				<S.BearOffZone
					type="button"
					data-zone="bear-p1"
					data-target={canBearOffNow && state.turn === 'player1' ? 'true' : 'false'}
					disabled={!canBearOffNow || state.turn !== 'player1' || disabled}
					aria-label={`${state.player1Name} ${t('game.borneOffCount', { count: state.borneOff.player1 })}`}
					onClick={onBearOffClick}
				>
					<span>{t('game.bearOffLabel')}</span>
					<span>{state.borneOff.player1}/15</span>
				</S.BearOffZone>
			</S.BoardFrame>

			{/* Portrait local mode: dedicated Player 1 strip at bottom */}
			{isLocalMode && (
				<S.PlayerStrip data-strip-mode="portrait-local">{renderDiceAndActions('player1')}</S.PlayerStrip>
			)}

			{/* Landscape / Desktop or Online mode: active player strip at bottom */}
			<S.PlayerStrip data-strip-mode="desktop-or-online" data-local={isLocalMode ? 'true' : 'false'}>
				{renderDiceAndActions(state.turn)}
			</S.PlayerStrip>
		</S.BoardShell>
	);
}
