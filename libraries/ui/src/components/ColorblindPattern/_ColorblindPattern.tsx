import type { JSX } from 'react';
import { COLORBLIND_PATTERN_COUNT } from './_ColorblindPattern.constants';
import * as S from './_ColorblindPattern.styles';
import type { ColorblindPatternProps } from './_ColorblindPattern.types';

function renderPatternGeometry(patternIndex: number): JSX.Element {
	switch (patternIndex) {
		case 0:
			// Diagonal stripes (\)
			return (
				<>
					<line x1="0" y1="0" x2="40" y2="40" stroke="currentColor" strokeWidth="3" />
					<line x1="20" y1="0" x2="40" y2="20" stroke="currentColor" strokeWidth="3" />
					<line x1="0" y1="20" x2="20" y2="40" stroke="currentColor" strokeWidth="3" />
				</>
			);
		case 1:
			// Three solid dots
			return (
				<>
					<circle cx="10" cy="12" r="3.5" fill="currentColor" />
					<circle cx="30" cy="12" r="3.5" fill="currentColor" />
					<circle cx="20" cy="28" r="3.5" fill="currentColor" />
				</>
			);
		case 2:
			// Horizontal stripes (=)
			return (
				<>
					<line x1="0" y1="13" x2="40" y2="13" stroke="currentColor" strokeWidth="3" />
					<line x1="0" y1="27" x2="40" y2="27" stroke="currentColor" strokeWidth="3" />
				</>
			);
		case 3:
			// Diagonal solid squares
			return (
				<>
					<rect x="8" y="8" width="9" height="9" fill="currentColor" />
					<rect x="23" y="23" width="9" height="9" fill="currentColor" />
				</>
			);
		case 4:
			// Wavy line (~)
			return <path d="M0 20 Q 10 8, 20 20 T 40 20" fill="none" stroke="currentColor" strokeWidth="3.5" />;
		case 5:
			// Reverse diagonal stripes (/)
			return (
				<>
					<line x1="40" y1="0" x2="0" y2="40" stroke="currentColor" strokeWidth="3" />
					<line x1="20" y1="0" x2="0" y2="20" stroke="currentColor" strokeWidth="3" />
					<line x1="40" y1="20" x2="20" y2="40" stroke="currentColor" strokeWidth="3" />
				</>
			);
		case 6:
			// Hollow ring
			return <circle cx="20" cy="20" r="10" fill="none" stroke="currentColor" strokeWidth="3.5" />;
		case 7:
			// Vertical stripes (|||)
			return (
				<>
					<line x1="10" y1="0" x2="10" y2="40" stroke="currentColor" strokeWidth="3" />
					<line x1="20" y1="0" x2="20" y2="40" stroke="currentColor" strokeWidth="3" />
					<line x1="30" y1="0" x2="30" y2="40" stroke="currentColor" strokeWidth="3" />
				</>
			);
		case 8:
			// Hollow triangle
			return <polygon points="20,7 33,31 7,31" fill="none" stroke="currentColor" strokeWidth="3.5" />;
		case 9:
			// Hollow diamond
			return <polygon points="20,6 34,20 20,34 6,20" fill="none" stroke="currentColor" strokeWidth="3.5" />;
		case 10:
			// Offset plus signs (+) keeping center clear
			return (
				<>
					<line x1="6" y1="11" x2="16" y2="11" stroke="currentColor" strokeWidth="3" />
					<line x1="11" y1="6" x2="11" y2="16" stroke="currentColor" strokeWidth="3" />
					<line x1="24" y1="29" x2="34" y2="29" stroke="currentColor" strokeWidth="3" />
					<line x1="29" y1="24" x2="29" y2="34" stroke="currentColor" strokeWidth="3" />
				</>
			);
		default:
			// Chevron (^)
			return <polyline points="8,26 20,12 32,26" fill="none" stroke="currentColor" strokeWidth="3.5" />;
	}
}

/**
 * Shared decorative SVG overlay providing 12 distinct geometric patterns
 * as non-color visual cues for tiles, liquid segments, and puzzle board regions.
 */
export function ColorblindPattern({ index, variant = 'tile', className }: ColorblindPatternProps): JSX.Element {
	const safeIndex = Number.isFinite(index) ? Math.trunc(index) : 0;
	const patternIndex = ((safeIndex % COLORBLIND_PATTERN_COUNT) + COLORBLIND_PATTERN_COUNT) % COLORBLIND_PATTERN_COUNT;

	return (
		<S.ColorblindPattern
			viewBox="0 0 40 40"
			preserveAspectRatio="xMidYMid slice"
			aria-hidden="true"
			data-variant={variant}
			data-pattern-index={patternIndex}
			className={className}
		>
			{renderPatternGeometry(patternIndex)}
		</S.ColorblindPattern>
	);
}
