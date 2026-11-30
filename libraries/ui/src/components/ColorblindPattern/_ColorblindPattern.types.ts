import type { COLORBLIND_PATTERN_VARIANTS } from './_ColorblindPattern.constants';

export type ColorblindPatternVariant = (typeof COLORBLIND_PATTERN_VARIANTS)[number];

export interface ColorblindPatternProps {
	/** Zero-based pattern index normalized modulo 12 across all geometric overlays. */
	index: number;
	/** Surface opacity preset: solid game tiles/liquid segments or subtle board regions. */
	variant?: ColorblindPatternVariant;
	/** Optional visual class hook (no inline `style` prop allowed). */
	className?: string;
}
