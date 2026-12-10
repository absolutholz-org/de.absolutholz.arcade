import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { type CSSProperties, type JSX, useRef } from 'react';
import { TUBE_CAPACITY } from '../../engine/types.js';
import { isTubeComplete } from '../../engine/validator.js';
import * as S from './LiquidSortTube.styles.js';
import type { LiquidSortTubeProps } from './LiquidSortTube.types.js';

export function LiquidSortTube({
	index,
	tube,
	capacity = TUBE_CAPACITY,
	isSelected,
	showPatterns,
	fluidAnimations,
	onSelect,
}: LiquidSortTubeProps): JSX.Element {
	const { t } = useI18n('liquid-sort');
	const lastColorsRef = useRef<Array<number | undefined>>([]);
	const tubeStyle = { '--tube-capacity': capacity } as CSSProperties;
	const complete = isTubeComplete(tube);

	// Preserve the last rendered color per slot so draining segments keep their color while scaling down
	for (let segIdx = 0; segIdx < capacity; segIdx++) {
		if (segIdx < tube.length) {
			lastColorsRef.current[segIdx] = tube[segIdx];
		}
	}

	let contentsText = '';
	if (tube.length === 0) {
		contentsText = t('aria.tubeEmpty');
	} else if (complete) {
		contentsText = t('aria.tubeComplete');
	} else {
		contentsText = tube.map((c) => t(`colors.color${c}` as Parameters<typeof t>[0])).join(', ');
	}

	const ariaLabel = t('aria.tube', { index: String(index + 1), contents: contentsText });
	const fluidAttr = fluidAnimations ? 'true' : 'false';

	return (
		<button
			type="button"
			className={S.tubeContainer}
			style={tubeStyle}
			data-selected={isSelected ? 'true' : 'false'}
			data-complete={complete ? 'true' : 'false'}
			data-fluid={fluidAttr}
			onClick={() => onSelect(index)}
			aria-label={ariaLabel}
			aria-pressed={isSelected}
		>
			<div className={S.lip} aria-hidden="true" />
			<div className={S.tubeBody}>
				{Array.from({ length: capacity }, (_, segIdx) => {
					const isFilled = segIdx < tube.length;
					const isTop = isFilled && segIdx === tube.length - 1;
					const displayColor = isFilled ? tube[segIdx] : lastColorsRef.current[segIdx];

					return (
						<div
							key={segIdx}
							className={S.segment}
							data-color={displayColor !== undefined ? String(displayColor) : undefined}
							data-filled={isFilled ? 'true' : 'false'}
							data-top={isTop ? 'true' : 'false'}
							data-pattern-visible={showPatterns ? 'true' : 'false'}
							data-fluid={fluidAttr}
							aria-hidden="true"
						/>
					);
				})}
			</div>
		</button>
	);
}
