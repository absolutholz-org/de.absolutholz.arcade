import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { ColorblindPattern } from '@arcade/lib-ui';
import type { CSSProperties, JSX } from 'react';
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
	const tubeStyle = { '--tube-capacity': capacity } as CSSProperties;
	const complete = isTubeComplete(tube);

	let contentsText = '';
	if (tube.length === 0) {
		contentsText = t('aria.tubeEmpty');
	} else if (complete) {
		contentsText = t('aria.tubeComplete');
	} else {
		contentsText = tube.map((c) => t(`colors.color${c}` as Parameters<typeof t>[0])).join(', ');
	}

	const ariaLabel = t('aria.tube', { index: String(index + 1), contents: contentsText });

	return (
		<button
			type="button"
			className={S.tubeContainer}
			style={tubeStyle}
			data-selected={isSelected ? 'true' : 'false'}
			data-complete={complete ? 'true' : 'false'}
			onClick={() => onSelect(index)}
			aria-label={ariaLabel}
			aria-pressed={isSelected}
		>
			<div className={S.lip} aria-hidden="true" />
			<div className={S.tubeBody}>
				{tube.map((colorId, segIdx) => (
					<div
						// biome-ignore lint/suspicious/noArrayIndexKey: Fixed physical stack order
						key={segIdx}
						className={S.segment}
						data-color={colorId}
						data-fluid={fluidAnimations ? 'true' : 'false'}
					>
						<span
							className={S.patternLayer}
							data-visible={showPatterns ? 'true' : 'false'}
							aria-hidden="true"
						>
							<ColorblindPattern index={colorId} variant="tile" />
						</span>
					</div>
				))}
			</div>
		</button>
	);
}
