import { type JSX, type KeyboardEvent, useCallback, useEffect, useRef, useState } from 'react';
import { countPorts, getTileShape, hasDirection } from '../../engine/rotator.ts';
import { type Board, type Cell, DIR_EAST, DIR_NORTH, DIR_SOUTH, DIR_WEST } from '../../engine/types.ts';
import * as S from './NetCanvas.styles.ts';

export interface NetCanvasProps {
	board: Board;
	disabled?: boolean;
	highlightPowered?: boolean;
	ariaLabel: string;
	getCellAriaLabel: (cell: Cell) => string;
	onRotateCW: (row: number, col: number) => void;
	onRotateCCW: (row: number, col: number) => void;
	onToggleLock: (row: number, col: number) => void;
}

export function NetCanvas({
	board,
	disabled = false,
	highlightPowered = true,
	ariaLabel,
	getCellAriaLabel,
	onRotateCW,
	onRotateCCW,
	onToggleLock,
}: NetCanvasProps): JSX.Element {
	const { rows, cols, grid } = board;
	const wrapGrid = Boolean(board.wrapGrid);
	const isDense = rows >= 11 || cols >= 11;
	const [focusedRow, setFocusedRow] = useState(board.rootRow);
	const [focusedCol, setFocusedCol] = useState(board.rootCol);
	const gridRef = useRef<HTMLDivElement>(null);

	// Ensure focus is kept within bounds
	useEffect(() => {
		if (focusedRow >= rows) setFocusedRow(rows - 1);
		if (focusedCol >= cols) setFocusedCol(cols - 1);
	}, [rows, cols, focusedRow, focusedCol]);

	const handleKeyDown = useCallback(
		(e: KeyboardEvent<HTMLButtonElement>, r: number, c: number) => {
			if (disabled) return;

			let nextR = r;
			let nextC = c;
			let handled = false;

			switch (e.key) {
				case 'ArrowUp':
					nextR = wrapGrid ? (r - 1 + rows) % rows : Math.max(0, r - 1);
					handled = true;
					break;
				case 'ArrowDown':
					nextR = wrapGrid ? (r + 1) % rows : Math.min(rows - 1, r + 1);
					handled = true;
					break;
				case 'ArrowLeft':
					nextC = wrapGrid ? (c - 1 + cols) % cols : Math.max(0, c - 1);
					handled = true;
					break;
				case 'ArrowRight':
					nextC = wrapGrid ? (c + 1) % cols : Math.min(cols - 1, c + 1);
					handled = true;
					break;
				case 'Enter':
				case ' ':
					e.preventDefault();
					if (grid[r][c].isLocked) return;
					if (e.shiftKey) {
						onRotateCCW(r, c);
					} else {
						onRotateCW(r, c);
					}
					return;
				case 'l':
				case 'L':
					e.preventDefault();
					onToggleLock(r, c);
					return;
				default:
					break;
			}

			if (handled) {
				e.preventDefault();
				setFocusedRow(nextR);
				setFocusedCol(nextC);

				// Focus target element
				const button = gridRef.current?.querySelector<HTMLButtonElement>(
					`[data-row="${nextR}"][data-col="${nextC}"]`,
				);
				button?.focus();
			}
		},
		[cols, disabled, grid, onRotateCCW, onRotateCW, onToggleLock, rows, wrapGrid],
	);

	const renderTileGraphic = (cell: Cell) => {
		const { solutionMask, isPowered, isRoot } = cell;
		const isEnergized = highlightPowered && isPowered;
		const energizedAttr = isEnergized ? 'true' : 'false';
		const _shape = getTileShape(solutionMask);
		const ports = countPorts(solutionMask);

		return (
			<svg
				viewBox="0 0 100 100"
				className={S.tileGraphic}
				style={{ '--tile-angle': `${cell.rotation}deg` } as Record<string, string>}
				aria-hidden="true"
			>
				<title>Net Tile</title>
				{/* Background Cable Tracks */}
				{hasDirection(solutionMask, DIR_NORTH) && (
					<line x1="50" y1="50" x2="50" y2="0" className={S.cableTrack} data-energized={energizedAttr} />
				)}
				{hasDirection(solutionMask, DIR_EAST) && (
					<line x1="50" y1="50" x2="100" y2="50" className={S.cableTrack} data-energized={energizedAttr} />
				)}
				{hasDirection(solutionMask, DIR_SOUTH) && (
					<line x1="50" y1="50" x2="50" y2="100" className={S.cableTrack} data-energized={energizedAttr} />
				)}
				{hasDirection(solutionMask, DIR_WEST) && (
					<line x1="50" y1="50" x2="0" y2="50" className={S.cableTrack} data-energized={energizedAttr} />
				)}

				{/* Foreground Energized Cable Cores */}
				{hasDirection(solutionMask, DIR_NORTH) && (
					<line x1="50" y1="50" x2="50" y2="0" className={S.cableCore} data-energized={energizedAttr} />
				)}
				{hasDirection(solutionMask, DIR_EAST) && (
					<line x1="50" y1="50" x2="100" y2="50" className={S.cableCore} data-energized={energizedAttr} />
				)}
				{hasDirection(solutionMask, DIR_SOUTH) && (
					<line x1="50" y1="50" x2="50" y2="100" className={S.cableCore} data-energized={energizedAttr} />
				)}
				{hasDirection(solutionMask, DIR_WEST) && (
					<line x1="50" y1="50" x2="0" y2="50" className={S.cableCore} data-energized={energizedAttr} />
				)}

				{/* Center Icons & Terminals */}
				{isRoot ? (
					// Central Server Node (keeps upright via counter-rotation)
					<g className={S.counterRotate}>
						<rect
							x="28"
							y="28"
							width="44"
							height="44"
							rx="8"
							strokeWidth="4"
							className={S.nodeBody}
							data-energized={energizedAttr}
						/>
						{/* Server Drive Bays / LEDs */}
						<line
							x1="36"
							y1="38"
							x2="64"
							y2="38"
							className={S.serverBayLine}
							data-energized={energizedAttr}
						/>
						<line
							x1="36"
							y1="46"
							x2="64"
							y2="46"
							className={S.serverBayLine}
							data-energized={energizedAttr}
						/>
						<circle
							cx="37"
							cy="56"
							r="3"
							className={S.serverLed}
							data-led="success"
							data-energized={energizedAttr}
						/>
						<circle
							cx="47"
							cy="56"
							r="3"
							className={S.serverLed}
							data-led="accent"
							data-energized={energizedAttr}
						/>
						<circle
							cx="57"
							cy="56"
							r="3"
							className={S.serverLed}
							data-led="warning"
							data-energized={energizedAttr}
						/>
					</g>
				) : ports === 1 ? (
					// Computer Terminal / Workstation
					<g className={S.counterRotate}>
						<rect
							x="33"
							y="30"
							width="34"
							height="26"
							rx="4"
							strokeWidth="3.5"
							className={S.nodeBody}
							data-energized={energizedAttr}
						/>
						<rect
							x="38"
							y="35"
							width="24"
							height="16"
							rx="2"
							className={S.terminalScreen}
							data-energized={energizedAttr}
						/>
						<line
							x1="50"
							y1="56"
							x2="50"
							y2="65"
							className={S.terminalStand}
							data-energized={energizedAttr}
						/>
						<line
							x1="40"
							y1="65"
							x2="60"
							y2="65"
							strokeLinecap="round"
							className={S.terminalStand}
							data-energized={energizedAttr}
						/>
					</g>
				) : (
					// Junction node
					<circle cx="50" cy="50" r="8" className={S.junctionNode} data-energized={energizedAttr} />
				)}
			</svg>
		);
	};

	const renderWrapIndicators = (cell: Cell) => {
		if (!wrapGrid) return null;

		const { row: r, col: c, currentMask, isPowered } = cell;
		const wrapNorth = r === 0 && hasDirection(currentMask, DIR_NORTH);
		const wrapEast = c === cols - 1 && hasDirection(currentMask, DIR_EAST);
		const wrapSouth = r === rows - 1 && hasDirection(currentMask, DIR_SOUTH);
		const wrapWest = c === 0 && hasDirection(currentMask, DIR_WEST);

		if (!wrapNorth && !wrapEast && !wrapSouth && !wrapWest) {
			return null;
		}

		const isEnergized = highlightPowered && isPowered;
		const energizedAttr = isEnergized ? 'true' : 'false';
		const northConnected = wrapNorth && hasDirection(grid[rows - 1][c].currentMask, DIR_SOUTH);
		const eastConnected = wrapEast && hasDirection(grid[r][0].currentMask, DIR_WEST);
		const southConnected = wrapSouth && hasDirection(grid[0][c].currentMask, DIR_NORTH);
		const westConnected = wrapWest && hasDirection(grid[r][cols - 1].currentMask, DIR_EAST);

		return (
			<svg viewBox="0 0 100 100" className={S.wrapOverlay} aria-hidden="true">
				{wrapNorth && (
					<polygon
						points="50,2 60,14 40,14"
						className={S.wrapChevron}
						data-connected={northConnected ? 'true' : 'false'}
						data-energized={energizedAttr}
					/>
				)}
				{wrapEast && (
					<polygon
						points="98,50 86,40 86,60"
						className={S.wrapChevron}
						data-connected={eastConnected ? 'true' : 'false'}
						data-energized={energizedAttr}
					/>
				)}
				{wrapSouth && (
					<polygon
						points="50,98 60,86 40,86"
						className={S.wrapChevron}
						data-connected={southConnected ? 'true' : 'false'}
						data-energized={energizedAttr}
					/>
				)}
				{wrapWest && (
					<polygon
						points="2,50 14,40 14,60"
						className={S.wrapChevron}
						data-connected={westConnected ? 'true' : 'false'}
						data-energized={energizedAttr}
					/>
				)}
			</svg>
		);
	};

	return (
		/* biome-ignore lint/a11y/useSemanticElements: Net is an interactive 2D grid widget adhering to WAI-ARIA Grid pattern */
		<div
			ref={gridRef}
			role="grid"
			aria-label={ariaLabel}
			aria-rowcount={rows}
			aria-colcount={cols}
			data-wrap={wrapGrid ? 'true' : 'false'}
			data-dense={isDense ? 'true' : 'false'}
			className={S.grid}
			style={{ '--grid-cols': cols, '--grid-rows': rows } as Record<string, number>}
		>
			{grid.map((rowCells, r) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: Fixed 2D grid coordinates serve as stable keys
				// biome-ignore lint/a11y/useSemanticElements: Row role required for WAI-ARIA grid pattern
				// biome-ignore lint/a11y/useFocusableInteractive: Row element in ARIA grid delegates focus to cell children via roving tabIndex
				<div key={`net-row-${r}`} role="row" aria-rowindex={r + 1} className={S.row}>
					{rowCells.map((cell, c) => {
						const isFocused = focusedRow === r && focusedCol === c;
						return (
							// biome-ignore lint/a11y/useSemanticElements: Gridcell role required for WAI-ARIA grid pattern
							<button
								key={cell.id}
								type="button"
								role="gridcell"
								data-row={r}
								data-col={c}
								data-powered={cell.isPowered ? 'true' : 'false'}
								data-locked={cell.isLocked ? 'true' : 'false'}
								data-root={cell.isRoot ? 'true' : 'false'}
								aria-colindex={c + 1}
								aria-label={getCellAriaLabel(cell)}
								tabIndex={isFocused ? 0 : -1}
								disabled={disabled}
								className={S.tileButton}
								onClick={() => {
									if (cell.isLocked || disabled) return;
									setFocusedRow(r);
									setFocusedCol(c);
									onRotateCW(r, c);
								}}
								onContextMenu={(e) => {
									e.preventDefault();
									if (disabled) return;
									setFocusedRow(r);
									setFocusedCol(c);
									onToggleLock(r, c);
								}}
								onKeyDown={(e) => handleKeyDown(e, r, c)}
							>
								{renderTileGraphic(cell)}
								{renderWrapIndicators(cell)}

								{cell.isLocked && (
									<span className={S.lockBadge} aria-hidden="true">
										<svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
											<title>Locked</title>
											<path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z" />
										</svg>
									</span>
								)}
							</button>
						);
					})}
				</div>
			))}
		</div>
	);
}
