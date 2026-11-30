import type { CSSProperties, JSX } from 'react';
import { LiquidSortTube } from '../LiquidSortTube/index.js';
import * as S from './LiquidSortBoard.styles.js';
import type { LiquidSortBoardProps } from './LiquidSortBoard.types.js';

export function LiquidSortBoard({
	board,
	selectedIndex,
	showPatterns,
	fluidAnimations,
	onSelectTube,
}: LiquidSortBoardProps): JSX.Element {
	const tubeCount = board.length;
	const rackColsNarrow = Math.max(1, Math.ceil(tubeCount / 2));
	const rackColsWide = tubeCount <= 8 ? Math.max(1, tubeCount) : rackColsNarrow;
	const singleRowAt = tubeCount <= 6 ? 'sm' : tubeCount <= 8 ? 'lg' : 'never';
	const rackStyle = {
		'--rack-cols-narrow': rackColsNarrow,
		'--rack-cols-wide': rackColsWide,
	} as CSSProperties;

	return (
		<div className={S.boardWrapper}>
			<section
				className={S.rackContainer}
				data-tubes={tubeCount}
				data-single-row-at={singleRowAt}
				style={rackStyle}
				aria-label="Tubes Rack"
			>
				{board.map((tube, index) => (
					<LiquidSortTube
						// biome-ignore lint/suspicious/noArrayIndexKey: Fixed rack tube slot positions
						key={index}
						index={index}
						tube={tube}
						isSelected={selectedIndex === index}
						isSourceCandidate={false}
						showPatterns={showPatterns}
						fluidAnimations={fluidAnimations}
						onSelect={onSelectTube}
					/>
				))}
			</section>
		</div>
	);
}
